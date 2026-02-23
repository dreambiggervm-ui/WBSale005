#!/bin/bash
echo "Starting Backend Server..."
(cd server && npm start) &
SERVER_PID=$!

echo "Starting Frontend Client..."
npm run dev

kill $SERVER_PID
