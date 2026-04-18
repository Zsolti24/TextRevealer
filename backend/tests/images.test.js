const request = require('supertest');
const express = require('express');

const mockImages = [];
jest.mock('../models/Image', () => ({
  find:            jest.fn(),
  create:          jest.fn(),
  findOneAndDelete: jest.fn(),
}));
jest.mock('../middleware/auth', () => (req, res, next) => {
  req.user = { googleId: 'test-google-id-123' };
  next();
});

const Image = require('../models/Image');
const imageRoutes = require('../routes/images');

const app = express();
app.use(express.json());
app.use('/api/images', imageRoutes);

describe('Image Routes', () => {
  beforeEach(() => jest.clearAllMocks());

  test('GET / returns images for the authenticated user', async () => {
    Image.find.mockReturnValue({
      sort: jest.fn().mockResolvedValue([
        { _id: 'img1', data: 'data:image/jpeg;base64,aaa' },
      ]),
    });
    const res = await request(app).get('/api/images');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]._id).toBe('img1');
    expect(Image.find).toHaveBeenCalledWith({ userId: 'test-google-id-123' });
  });

  test('GET / returns empty array when user has no images', async () => {
    Image.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });
    const res = await request(app).get('/api/images');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('POST / saves image and returns it', async () => {
    Image.create.mockResolvedValue({ _id: 'img2', data: 'data:image/jpeg;base64,bbb' });
    const res = await request(app)
      .post('/api/images')
      .send({ data: 'data:image/jpeg;base64,bbb' });
    expect(res.status).toBe(200);
    expect(res.body._id).toBe('img2');
    expect(Image.create).toHaveBeenCalledWith({
      userId: 'test-google-id-123',
      data: 'data:image/jpeg;base64,bbb',
    });
  });

  test('DELETE /:id removes the image and returns success', async () => {
    Image.findOneAndDelete.mockResolvedValue({ _id: 'img1' });
    const res = await request(app).delete('/api/images/img1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true });
    expect(Image.findOneAndDelete).toHaveBeenCalledWith({
      _id: 'img1',
      userId: 'test-google-id-123',
    });
  });

  test('DELETE /:id only deletes images belonging to the authenticated user', async () => {
    Image.findOneAndDelete.mockResolvedValue(null);
    const res = await request(app).delete('/api/images/someone-elses-image');
    expect(res.status).toBe(200);
    expect(Image.findOneAndDelete).toHaveBeenCalledWith({
      _id: 'someone-elses-image',
      userId: 'test-google-id-123',
    });
  });
});
