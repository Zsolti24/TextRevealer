import sys
import json
import re

def ascii_decode(text):
    tokens = re.split(r'[\s,;]+', text.strip())
    try:
        chars = [chr(int(t)) for t in tokens if t]
        return ''.join(chars)
    except (ValueError, OverflowError):
        return ''

input_data = json.load(sys.stdin)
text = input_data.get('text', '')

decoded = ascii_decode(text)

print(json.dumps({"result": decoded}))
