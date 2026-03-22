const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');

const SHEETDB_URL = 'https://sheetdb.io/api/v1/jck95fm74qzmn';

// Get all users
router.get('/', async (req, res) => {
  try {
    const response = await fetch(SHEETDB_URL);
    const users = await response.json();
    // Remove passwords before sending
    const safe = users.map(u => {
      const { password, ...rest } = u;
      return rest;
    });
    res.json({ success: true, users: safe });
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get single user by email
router.get('/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const response = await fetch(`${SHEETDB_URL}/search?email=${encodeURIComponent(email)}`);
    const users = await response.json();
    if (!users || users.length === 0) return res.status(404).json({ error: 'User not found' });
    const { password, ...safe } = users[0];
    res.json({ success: true, user: safe });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Update user by email
router.patch('/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const updates = req.body;

    const response = await fetch(`${SHEETDB_URL}/email/${encodeURIComponent(email)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: updates })
    });

    const result = await response.json();
    res.json({ success: true, result });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

module.exports = router;
