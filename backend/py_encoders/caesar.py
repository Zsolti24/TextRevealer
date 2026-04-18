import sys
import json

def caesar_encrypt(text, shift):
    result = []
    for char in text:
        if char.isalpha():
            offset = ord('A') if char.isupper() else ord('a')
            result_char = chr((ord(char) - offset + shift) % 26 + offset)
            result.append(result_char)
        else:
            result.append(char)
    return ''.join(result)

input_data = json.load(sys.stdin)
text = input_data.get('text', '')

returnedValue = []

for shift in range(1, 27):
    value = caesar_encrypt(text, shift)
    returnedValue.append(f"{value}")

print(json.dumps({"result": returnedValue}, ensure_ascii=False))
