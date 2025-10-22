import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4019;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Meta API proxy endpoints (to be implemented)
app.get('/api/meta/verify', async (req, res) => {
  // Will verify Meta token
  res.json({ success: true, message: 'Meta token verification endpoint' });
});

// Google Ads API proxy endpoints (to be implemented)
app.get('/api/google/verify', async (req, res) => {
  // Will verify Google Ads credentials
  res.json({ success: true, message: 'Google Ads verification endpoint' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
