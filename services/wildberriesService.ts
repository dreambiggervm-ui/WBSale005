
import type { WbCard, WbApiResponse } from '../types';

const API_URL = "https://content-api.wildberries.ru/content/v2/get/cards/list";
const REQUEST_LIMIT = 100;
const REQUEST_INTERVAL_MS = 600;

// Helper function to introduce a delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Function to fetch a single page of cards
async function getCardsPage(token: string, cursor: object, signal?: AbortSignal): Promise<WbApiResponse> {
  const headers = {
    'Authorization': token,
    'Content-Type': 'application/json',
  };

  const body = JSON.stringify({
    settings: {
      cursor: cursor,
      filter: {
        withPhoto: -1
      }
    }
  });

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: headers,
    body: body,
    signal,
  });

  if (!response.ok) {
    let errorMsg = `HTTP error! Status: ${response.status}`;
    try {
        const errorData = await response.json();
        errorMsg = `API Error: ${errorData?.error?.message || response.statusText}`;
    } catch (e) {
        // Ignore if response is not json
    }

    switch (response.status) {
        case 400: throw new Error(`Bad Request. Check your request parameters. Details: ${errorMsg}`);
        case 401: throw new Error(`Unauthorized. Your API token is invalid or expired.`);
        case 403: throw new Error(`Forbidden. You don't have permission to access this resource.`);
        case 429: throw new Error(`Too Many Requests. You have exceeded the API rate limit.`);
        default: throw new Error(errorMsg);
    }
  }

  return await response.json() as WbApiResponse;
}

// Main function to fetch all cards with pagination
export async function fetchAllCards(
  token: string,
  onProgress: (progress: { current: number; total: number }) => void,
  addLog: (message: string) => void,
  signal?: AbortSignal
): Promise<WbCard[]> {
  let allCards: WbCard[] = [];
  let hasMore = true;
  let pageCount = 0;
  let displayTotal = 0; // Use a separate variable for the progress bar total.

  let requestCursor: { limit: number; updatedAt?: string; nmID?: number } = { limit: REQUEST_LIMIT };

  while (hasMore) {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }

    pageCount++;
    addLog(`Fetching page ${pageCount}...`);

    const data = await getCardsPage(token, requestCursor, signal);
    
    if (!data.cards || !data.cursor) {
        throw new Error("Invalid API response structure received.");
    }
    
    if (data.cards.length > 0) {
      allCards.push(...data.cards);
      addLog(`Received ${data.cards.length} cards. Total fetched: ${allCards.length}.`);
    } else {
       addLog('Received a page with 0 cards.');
    }
    
    const { updatedAt, nmID, total } = data.cursor;
    
    // Use the total from the first response for the progress bar, but don't let it be smaller than the current card count.
    if (pageCount === 1) {
      displayTotal = total;
    }
    if (allCards.length > displayTotal) {
        displayTotal = allCards.length;
    }
    
    onProgress({ current: allCards.length, total: displayTotal });
    
    // The 'total' field from the API cursor can be unreliable, leading to premature termination.
    // A more robust pagination strategy is to continue fetching as long as we receive a full page of items.
    if (data.cards.length < REQUEST_LIMIT) {
      hasMore = false;
      addLog(`All cards fetched. Last page contained ${data.cards.length} items.`);
    } else {
      // Prepare cursor for the next request
      requestCursor = {
        limit: REQUEST_LIMIT,
        updatedAt: updatedAt,
        nmID: nmID,
      };
      addLog(`Pausing for ${REQUEST_INTERVAL_MS}ms to respect rate limits...`);
      await delay(REQUEST_INTERVAL_MS);
    }
  }

  if (allCards.length === 0) {
      addLog('No product cards found for this seller.');
  }

  return allCards;
}