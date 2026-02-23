const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;
const DATA_DIR = path.join(__dirname, '..', 'data');

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' })); // Increase limit for large reports

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helper to get file path
const getFilePath = (key) => path.join(DATA_DIR, `${key}.json`);

// GET /api/data/:key - Read data
app.get('/api/data/:key', (req, res) => {
    const key = req.params.key;
    const filePath = getFilePath(key);

    if (fs.existsSync(filePath)) {
        try {
            const data = fs.readFileSync(filePath, 'utf8');
            res.json(JSON.parse(data));
        } catch (err) {
            console.error(`Error reading ${key}:`, err);
            res.status(500).json({ error: 'Failed to read data' });
        }
    } else {
        res.json(null); // Return null if not found (mimics localStorage/IDB behavior)
    }
});

// POST /api/data/:key - Write data
app.post('/api/data/:key', (req, res) => {
    const key = req.params.key;
    const filePath = getFilePath(key);
    const data = req.body;

    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        res.json({ success: true });
    } catch (err) {
        console.error(`Error writing ${key}:`, err);
        res.status(500).json({ error: 'Failed to write data' });
    }
});

// DELETE /api/data/:key - Delete data
app.delete('/api/data/:key', (req, res) => {
    const key = req.params.key;
    const filePath = getFilePath(key);

    if (fs.existsSync(filePath)) {
        try {
            fs.unlinkSync(filePath);
            res.json({ success: true });
        } catch (err) {
            console.error(`Error deleting ${key}:`, err);
            res.status(500).json({ error: 'Failed to delete data' });
        }
    } else {
        res.json({ success: true, message: 'File did not exist' });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`Data directory: ${DATA_DIR}`);
});
