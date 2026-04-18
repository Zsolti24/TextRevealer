import sys
import json

def atbash_encrypt(text):
    result = []
    for char in text:
        if char.isupper():
            result.append(chr(ord('Z') - (ord(char) - ord('A'))))
        elif char.islower():
            result.append(chr(ord('z') - (ord(char) - ord('a'))))
        else:
            result.append(char)
    return ''.join(result)

input_data = json.load(sys.stdin)
text = input_data.get('text', '')

encoded = atbash_encrypt(text)

print(json.dumps({"result": encoded}))
