require('dotenv').config();
const express = require('express');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;
const KEY  = process.env.ANTHROPIC_API_KEY;

if (!KEY) {
  console.error('ERROR: ANTHROPIC_API_KEY is not set in your .env file.');
  process.exit(1);
}

app.use(express.json());
// Disable caching so browser always gets the latest HTML/JS
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.static(path.join(__dirname, 'public')));

/* ── Proxy: POST /api/chat → Anthropic ── */
app.post('/api/chat', async (req, res) => {
  try {
    const { model, max_tokens, system, messages } = req.body;

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':    'application/json',
        'x-api-key':       KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({ model, max_tokens, system, messages })
    });

    const data = await upstream.json();

    if (!upstream.ok) {
      console.error('Anthropic API error:', upstream.status, JSON.stringify(data));
      return res.status(upstream.status).json(data);
    }

    res.json(data);
  } catch (err) {
    console.error('Proxy error:', err);
    res.status(500).json({ error: 'Internal proxy error' });
  }
});

app.listen(PORT, () => {
  console.log(`Consilio demo running at http://localhost:${PORT}`);
});
