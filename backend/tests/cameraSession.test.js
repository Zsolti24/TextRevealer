const request = require('supertest');
const express = require('express');
const cameraSessionRoutes = require('../routes/cameraSession');

const app = express();
app.use(express.json());
app.use('/api/camera-session', cameraSessionRoutes);

describe('Camera Session', () => {
  let sessionId;

  test('POST / creates a session and returns a sessionId', async () => {
    const res = await request(app).post('/api/camera-session');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('sessionId');
    expect(typeof res.body.sessionId).toBe('string');
    sessionId = res.body.sessionId;
  });

  test('GET /:id/image returns ready:false when no image uploaded yet', async () => {
    const res = await request(app).get(`/api/camera-session/${sessionId}/image`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ready: false });
  });

  test('POST /:id/image stores the image', async () => {
    const res = await request(app)
      .post(`/api/camera-session/${sessionId}/image`)
      .send({ data: 'data:image/jpeg;base64,abc123' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true });
  });

  test('GET /:id/image returns ready:true with image data after upload', async () => {
    const res = await request(app).get(`/api/camera-session/${sessionId}/image`);
    expect(res.status).toBe(200);
    expect(res.body.ready).toBe(true);
    expect(res.body.data).toBe('data:image/jpeg;base64,abc123');
  });

  test('GET /:id/image clears image after pickup (returns ready:false again)', async () => {
    const res = await request(app).get(`/api/camera-session/${sessionId}/image`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ready: false });
  });

  test('POST /:id/image returns 404 for unknown session', async () => {
    const res = await request(app)
      .post('/api/camera-session/nonexistent/image')
      .send({ data: 'abc' });
    expect(res.status).toBe(404);
  });

  test('POST /:id/image returns 400 when data is missing', async () => {
    const { body: { sessionId: id } } = await request(app).post('/api/camera-session');
    const res = await request(app).post(`/api/camera-session/${id}/image`).send({});
    expect(res.status).toBe(400);
  });

  test('GET /:id/image returns 404 for unknown session', async () => {
    const res = await request(app).get('/api/camera-session/nonexistent/image');
    expect(res.status).toBe(404);
  });

  test('each POST / creates a unique sessionId', async () => {
    const a = await request(app).post('/api/camera-session');
    const b = await request(app).post('/api/camera-session');
    expect(a.body.sessionId).not.toBe(b.body.sessionId);
  });
});
