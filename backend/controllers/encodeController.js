const { spawn } = require('child_process');
const path = require('path');

exports.encodeMultiple = async (req, res) => {
  const items = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'No items provided' });
  }

  const results = [];

  for (const item of items) {
    const { method, text } = item;

    if (!text || !text.trim()) {
      results.push({ name: method, value: '' });
      continue;
    }

    const pyPath = path.join(__dirname, '..', 'py_encoders', `${method}.py`);

    const result = await new Promise((resolve) => {
      const py = spawn('python3', [pyPath]);
      let output = '';
      py.stdout.on('data', data => output += data.toString());
      py.stderr.on('data', data => console.error('Python error:', data.toString()));

      py.on('close', () => {
        try {
          const parsed = JSON.parse(output);
          resolve({ name: method, value: parsed.result });
        } catch {
          resolve({ name: method, value: 'Processing error' });
        }
      });

      py.on('error', () => resolve({ name: method, value: 'Processing error' }));

      py.stdin.write(JSON.stringify({ text }));
      py.stdin.end();
    });

    results.push(result);
  }

  res.json(results);
};
