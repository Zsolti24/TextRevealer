const request = require('supertest');
const express = require('express');
const { EventEmitter } = require('events');

const app = express();
app.use(express.json());

let mockSpawnImpl;
jest.mock('child_process', () => ({
  spawn: (...args) => mockSpawnImpl(...args),
}));

const encodeController = require('../controllers/encodeController');
app.post('/api/encode/multiple', encodeController.encodeMultiple);

function makeMockProcess(stdout) {
  const proc = new EventEmitter();
  proc.stdout = new EventEmitter();
  proc.stderr = new EventEmitter();
  proc.stdin = { write: jest.fn(), end: jest.fn() };
  setImmediate(() => {
    proc.stdout.emit('data', stdout);
    proc.emit('close');
  });
  return proc;
}

describe('Encode Controller', () => {
  test('returns 400 when body is empty array', async () => {
    const res = await request(app).post('/api/encode/multiple').send([]);
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when body is not an array', async () => {
    const res = await request(app).post('/api/encode/multiple').send({ method: 'caesar', text: 'hi' });
    expect(res.status).toBe(400);
  });

  test('returns empty value when text is blank', async () => {
    const res = await request(app)
      .post('/api/encode/multiple')
      .send([{ method: 'atbash', text: '   ' }]);
    expect(res.status).toBe(200);
    expect(res.body[0]).toEqual({ name: 'atbash', value: '' });
  });

  test('returns empty value when text is missing', async () => {
    const res = await request(app)
      .post('/api/encode/multiple')
      .send([{ method: 'atbash' }]);
    expect(res.status).toBe(200);
    expect(res.body[0].value).toBe('');
  });

  test('calls python and returns parsed result', async () => {
    mockSpawnImpl = () => makeMockProcess(JSON.stringify({ result: 'SVOOL' }));
    const res = await request(app)
      .post('/api/encode/multiple')
      .send([{ method: 'atbash', text: 'HELLO' }]);
    expect(res.status).toBe(200);
    expect(res.body[0]).toEqual({ name: 'atbash', value: 'SVOOL' });
  });

  test('returns processing error when python outputs invalid JSON', async () => {
    mockSpawnImpl = () => makeMockProcess('not json');
    const res = await request(app)
      .post('/api/encode/multiple')
      .send([{ method: 'atbash', text: 'hello' }]);
    expect(res.status).toBe(200);
    expect(res.body[0].value).toBe('Processing error');
  });

  test('handles multiple methods in one request', async () => {
    mockSpawnImpl = () => makeMockProcess(JSON.stringify({ result: 'ok' }));
    const res = await request(app)
      .post('/api/encode/multiple')
      .send([
        { method: 'caesar', text: 'hello' },
        { method: 'atbash', text: 'hello' },
      ]);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].name).toBe('caesar');
    expect(res.body[1].name).toBe('atbash');
  });

  test('handles spawn error gracefully', async () => {
    mockSpawnImpl = () => {
      const proc = new EventEmitter();
      proc.stdout = new EventEmitter();
      proc.stderr = new EventEmitter();
      proc.stdin = { write: jest.fn(), end: jest.fn() };
      setImmediate(() => proc.emit('error', new Error('spawn failed')));
      return proc;
    };
    const res = await request(app)
      .post('/api/encode/multiple')
      .send([{ method: 'caesar', text: 'hello' }]);
    expect(res.status).toBe(200);
    expect(res.body[0].value).toBe('Processing error');
  });
});
