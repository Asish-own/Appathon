const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');

const SHEETDB_URL = 'https://sheetdb.io/api/v1/jck95fm74qzmn';

// Signup
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, goal, skills } = req.body;

    // Check if user already exists
    const checkRes = await fetch(`${SHEETDB_URL}/search?email=${encodeURIComponent(email)}`);
    const existing = await checkRes.json();
    if (existing && existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const userData = {
      data: {
        id: Date.now().toString(),
        name: name || '',
        email: email || '',
        password: password || '',
        goal: goal || '',
        skills: skills || '',
        verifiedSkills: '',
        skillLevels: '',
        scores: '',
        testHistory: '',
        lastTestedSkill: '',
        logs: '',
        createdAt: new Date().toISOString()
      }
    };

    const createRes = await fetch(SHEETDB_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });

    const result = await createRes.json();
    res.status(201).json({ success: true, user: userData.data });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Signup failed' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const searchRes = await fetch(
      `${SHEETDB_URL}/search?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`
    );
    const users = await searchRes.json();

    if (!users || users.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({ success: true, user: users[0] });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
