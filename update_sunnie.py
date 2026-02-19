
import os
import re

directory = r"c:\Users\Dart Technologies\Desktop\mental health platform"

# Replacements list: (pattern, replacement)
replacements = [
    (r'<i class="fa-solid fa-robot"></i>', r'<i class="fa-solid fa-face-smile-beam"></i>'),
    (r'Mindcare Assistant', 'Sunnie'),
    (r'title="Toggle AI Assistant"', 'title="Chat with Sunnie"'),
    (r'placeholder="Type your message..."', 'placeholder="Talk to Sunnie..."'),
    (r'<title>AI Assistant</title>', '<title>Sunnie</title>'),
    # Specific for ai-widget.html if not covered
    (r'<h1 class="welcome-title">How can I help you today\?</h1>', '<h1 class="welcome-title">Hi, I\'m Sunnie!</h1>'),
    (r'<p class="welcome-subtitle">Your personal mental partner\.</p>', '<p class="welcome-subtitle">Your personal mental health ally.</p>'),
    (r'GPT-4 Performance', 'Sunnie'),
    # Also fix icon in ai-widget (which might be different class)
    (r'<i class="fas fa-robot"></i>', r'<i class="fas fa-face-smile-beam"></i>'),
    # Also placeholder
    (r'placeholder="Type your message..."', 'placeholder="Talk to Sunnie..."')
]

for filename in os.listdir(directory):
    if filename.endswith(".html"):
        filepath = os.path.join(directory, filename)
        with open(filepath, "r", encoding="utf-8") as f:
            content = f.read()
            
        original_content = content
        
        # Apply replacements
        new_content = content
        for pattern, replacement in replacements:
            # Use replace for simple strings, re.sub for more complex if needed
            # But here pattern is mostly literal string or simple regex
            # Let's use string replace where possible for simplicity and robust
            if '<' in pattern or '>' in pattern or 'mindcare' in pattern.lower():
                 new_content = new_content.replace(pattern, replacement)
            else:
                 new_content = re.sub(pattern, replacement, new_content)

        # Specifically handle Mindcare Assistant (case insensitive maybe? No, grep showed specific casing)
        new_content = new_content.replace('Mindcare Assistant', 'Sunnie')
        new_content = new_content.replace('fa-solid fa-robot', 'fa-solid fa-face-smile-beam')
        new_content = new_content.replace('fa-robot', 'fa-face-smile-beam') # Catch all

        if new_content != original_content:
            with open(filepath, "w", encoding="utf-8") as f:
                f.write(new_content)
            print(f"Updated {filename}")
        else:
            print(f"No changes in {filename}")
