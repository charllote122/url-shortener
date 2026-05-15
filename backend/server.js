const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { nanoid } = require('nanoid');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.log(err));

const urlSchema = new mongoose.Schema({
    shortId: { type: String, required: true, unique: true },
    originalUrl: { type: String, required: true },
    clicks: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

const Url = mongoose.model('Url', urlSchema);

app.post('/shorten', async (req, res) => {
    try {
        const { originalUrl } = req.body;
        const shortId = nanoid(6);

        const newUrl = new Url({ shortId, originalUrl });
        await newUrl.save();

        res.json({ shortUrl: `${process.env.BASE_URL}/${shortId}` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/:shortId', async (req, res) => {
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
        res.status(500).json({ error: err.message });
    }
});

app.get('/stats/:shortId', async (req, res) => {
    try {
        const { shortId } = req.params;
        const url = await Url.findOne({ shortId });

        if (url) {
            res.json({ clicks: url.clicks, originalUrl: url.originalUrl });
        } else {
            res.status(404).json({ error: 'URL not found' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
});