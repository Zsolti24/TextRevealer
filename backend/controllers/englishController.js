const { spawn } = require('child_process');
const path = require('path');

exports.getPercentage = async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ msg: 'Text mező kötelező' });

  const pyPath = path.join(__dirname, '..', 'py_encoders', 'howAccurate.py');

  const result = await new Promise((resolve, reject) => {
    const py = spawn('python3', [pyPath]);
    let output = '';
    py.stdout.on('data', data => output += data.toString());
    py.stderr.on('data', data => console.error('Python error:', data.toString()));

    py.on('close', () => {
      try {
        const parsed = JSON.parse(output);
        resolve(parsed.result);
      } catch {
        resolve('Hiba a feldolgozásnál');
      }
    });

    py.stdin.write(JSON.stringify({ text }));
    py.stdin.end();
  });

  res.json({ result });
};
