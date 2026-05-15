const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { nanoid } = require('nanoid');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Debug middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

mongoose.connect('mongodb://localhost:27017/urlshortener')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log('MongoDB error:', err));

const urlSchema = new mongoose.Schema({
  shortId: { type: String, required: true, unique: true },
  originalUrl: { type: String, required: true },
  clicks: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const Url = mongoose.model('Url', urlSchema);

app.post('/shorten', async (req, res) => {
  console.log('POST /shorten - Body:', req.body);
  try {
    const { originalUrl } = req.body;
    if (!originalUrl) {
      return res.status(400).json({ error: 'originalUrl is required' });
    }
    const shortId = nanoid(6);
    const newUrl = new Url({ shortId, originalUrl });
    await newUrl.save();
    console.log('Created short URL:', shortId);
    res.json({ shortUrl: `http://localhost:5000/${shortId}` });
  } catch (err) {
    console.error('Error in /shorten:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/:shortId', async (req, res) => {
  console.log('GET /:shortId - ID:', req.params.shortId);
  try {
    const { shortId } = req.params;
    const url = await Url.findOne({ shortId });
    if (url) {
      url.clicks++;
      await url.save();
      return res.redirect(url.originalUrl);
    }
    res.status(404).json({ error: 'URL not found' });
  } catch (err) {
    console.error('Error in redirect:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/stats/:shortId', async (req, res) => {
  console.log('GET /stats/:shortId - ID:', req.params.shortId);
  try {
    const { shortId } = req.params;
    const url = await Url.findOne({ shortId });
    if (url) {
      res.json({ clicks: url.clicks, originalUrl: url.originalUrl });
    } else {
      res.status(404).json({ error: 'URL not found' });
    }
  } catch (err) {
    console.error('Error in stats:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(5000, () => {
  console.log('Server running on port 5000');
});
