const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');

const YOUTUBE_API_KEY = 'AIzaSyBB7zxW4WeNVVGh_aRJR56oau0gC92NcF0';

router.get('/', async (req, res) => {
  try {
    const { skill } = req.query;
    if (!skill) return res.status(400).json({ error: 'skill query param required' });

    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(skill + ' tutorial')}&key=${YOUTUBE_API_KEY}&type=video&maxResults=6&relevanceLanguage=en&videoEmbeddable=true`;

    const ytRes = await fetch(url);
    const data = await ytRes.json();

    if (!data.items) return res.status(500).json({ error: 'YouTube API error', details: data });

    const videos = data.items.map(item => ({
      id: item.id.videoId,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
      channel: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`
    }));

    res.json({ success: true, videos });
  } catch (err) {
    console.error('YouTube error:', err);
    res.status(500).json({ error: 'Failed to fetch YouTube videos' });
  }
});

module.exports = router;
