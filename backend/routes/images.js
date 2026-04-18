const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Image = require('../models/Image');

router.get('/', auth, async (req, res) => {
  const images = await Image.find({ userId: req.user.googleId }).sort({ createdAt: 1 });
  res.json(images.map(img => ({ _id: img._id, data: img.data })));
});

router.post('/', auth, async (req, res) => {
  const { data } = req.body;
  const image = await Image.create({ userId: req.user.googleId, data });
  res.json({ _id: image._id, data: image.data });
});

router.delete('/:id', auth, async (req, res) => {
  await Image.findOneAndDelete({ _id: req.params.id, userId: req.user.googleId });
  res.json({ success: true });
});

module.exports = router;