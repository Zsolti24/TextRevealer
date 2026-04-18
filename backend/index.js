require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const encodeRoutes = require('./routes/encode');
const englishRoutes = require('./routes/english');
const imageRoutes = require('./routes/images');
const cameraSessionRoutes = require('./routes/cameraSession');

const app = express();
app.use(cors({
  origin: ['http://localhost:5173', 'http://10.237.92.10:5173', 'https://text-reveal-cf6g-sand.vercel.app'],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    try {
      await mongoose.connection.collection('users').dropIndex('username_1');
      console.log('Dropped stale username_1 index');
    } catch (_) {}
  })
  .catch(err => console.log(err));


app.use('/api/encode', encodeRoutes);

app.use('/api/english', englishRoutes);

app.use('/api/images', imageRoutes);
app.use('/api/camera-session', cameraSessionRoutes);

app.listen(5000, () => console.log('Server running on port 5000'));