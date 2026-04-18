import json
import sys
import re
from nltk.corpus import words
import nltk

# nltk.download('words')

english_words = set(words.words())

def english_word_percentage(sentence):
    # csak 2 vagy több karakter hosszú szavak
    tokens = [w for w in re.findall(r'\b\w+\b', sentence) if len(w) > 1]
    if not tokens:
        return 0.0
    valid_count = sum(1 for word in tokens if word.lower() in english_words)
    return (valid_count / len(tokens)) * 100

input_data = json.load(sys.stdin)
input_text = input_data.get('text', '')
percentage = english_word_percentage(input_text)

print(json.dumps({"result": percentage}))
