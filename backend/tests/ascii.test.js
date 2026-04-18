const { execSync } = require('child_process');
const path = require('path');

const pyPath = path.join(__dirname, '..', 'py_encoders', 'ascii.py');

function runAscii(text) {
  const input = JSON.stringify({ text });
  const output = execSync(`python3 "${pyPath}"`, { input, encoding: 'utf8' });
  return JSON.parse(output).result;
}

describe('ASCII Decoder (Python)', () => {
  test('decodes space-separated decimal values', () => {
    expect(runAscii('72 101 108 108 111')).toBe('Hello');
  });

  test('decodes comma-separated values', () => {
    expect(runAscii('72,101,108,108,111')).toBe('Hello');
  });

  test('decodes semicolon-separated values', () => {
    expect(runAscii('72;101;108;108;111')).toBe('Hello');
  });

  test('decodes Hello World', () => {
    expect(runAscii('72 101 108 108 111 32 87 111 114 108 100')).toBe('Hello World');
  });

  test('decodes single character', () => {
    expect(runAscii('65')).toBe('A');
  });

  test('returns empty string for invalid input', () => {
    expect(runAscii('not numbers')).toBe('');
  });

  test('returns empty string for empty input', () => {
    expect(runAscii('')).toBe('');
  });

  test('decodes mixed whitespace separators', () => {
    expect(runAscii('72  101\t108 108 111')).toBe('Hello');
  });

  test('decodes numbers to correct characters', () => {
    expect(runAscii('65 66 67')).toBe('ABC');
  });

  test('decodes special characters', () => {
    expect(runAscii('33 63 46')).toBe('!?.');
  });
});
