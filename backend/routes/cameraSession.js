const express = require('express');
const router = express.Router();

const sessions = new Map();

setInterval(() => {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [id, s] of sessions) {
    if (s.createdAt < cutoff) sessions.delete(id);
  }
}, 60 * 1000);

router.post('/', (req, res) => {
  const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
  sessions.set(id, { image: null, createdAt: Date.now() });
  res.json({ sessionId: id });
});

router.post('/:id/image', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) return res.status(404).json({ error: 'Session not found or expired' });
  const { data } = req.body;
  if (!data) return res.status(400).json({ error: 'No image data' });
  session.image = data;
  res.json({ success: true });
});

router.get('/:id/image', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) return res.status(404).json({ error: 'Session not found or expired' });
  if (!session.image) return res.json({ ready: false });
  const data = session.image;
  session.image = null;
  res.json({ ready: true, data });
});

module.exports = router;
