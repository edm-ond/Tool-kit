
import os
import re

directory = r"c:\Users\Dart Technologies\Desktop\mental health platform"

# Replacements list: (pattern, replacement)
# This time we use strings that will match the file content exactly for string replacement,
# or proper checks.
# I will use re.sub for all to be safe, but with proper regex escaping where needed,
# OR just simple string replacement for known static strings.

replacements = [
    # Fix the welcome message in ai-widget.html
    # Use re.escape for the search string if using re.sub, or just write regex manually
    (r'<h1 class="welcome-title">How can I help you today\?</h1>', r'<h1 class="welcome-title">Hi, I\'m Sunnie!</h1>'),
    (r'<p class="welcome-subtitle">Your personal mental partner\.</p>', r'<p class="welcome-subtitle">Your personal mental health ally.</p>'),
    
    # Catch any remaining "Mindcare Assistant" in text nodes
    (r'Mindcare Assistant', r'Sunnie'),
    
    # Robots -> Smile
    (r'fa-robot', r'fa-face-smile-beam'),
    
    # Placeholder
    (r'placeholder="Type your message\.\.\."', r'placeholder="Talk to Sunnie..."'),
]

for filename in os.listdir(directory):
    if filename.endswith(".html"):
        filepath = os.path.join(directory, filename)
        with open(filepath, "r", encoding="utf-8") as f:
            content = f.read()
            
        original_content = content
        new_content = content
        
        # 1. Specific welcome message (handling the literal question mark)
        # Using string replace for exact match (removing the backslash from my python string representation)
        new_content = new_content.replace('<h1 class="welcome-title">How can I help you today?</h1>', '<h1 class="welcome-title">Hi, I\'m Sunnie!</h1>')
        new_content = new_content.replace('<p class="welcome-subtitle">Your personal mental partner.</p>', '<p class="welcome-subtitle">Your personal mental health ally.</p>')
        
        # 2. Placeholder
        new_content = new_content.replace('placeholder="Type your message..."', 'placeholder="Talk to Sunnie..."')
        
        # 3. Mindcare Assistant (Global)
        new_content = new_content.replace('Mindcare Assistant', 'Sunnie')
        
        # 4. Robot Icon (Global)
        new_content = new_content.replace('fa-robot', 'fa-face-smile-beam')
        
        # 5. Title (just in case)
        new_content = new_content.replace('<title>AI Assistant</title>', '<title>Sunnie</title>')
        
        # 6. Specific fix for ai-widget header if missed
        new_content = new_content.replace('GPT-4 Performance', 'Sunnie')

        if new_content != original_content:
            with open(filepath, "w", encoding="utf-8") as f:
                f.write(new_content)
            print(f"Updated {filename}")
        else:
            print(f"No changes in {filename}")
