import re
from pathlib import Path

root = Path('src')
files = list(root.rglob('*.tsx')) + list(root.rglob('*.ts'))
changed = 0

# Specific hover variants first
patterns = [
    (r'hover:border-white/\[0\.0[6-9]\]', 'hover:border-line-strong'),
    (r'hover:border-white/\[0\.1[02-4]\]', 'hover:border-line-strong'),
    (r'hover:border-white/(?:10|15|20)', 'hover:border-line-strong'),
    (r'hover:bg-white/\[0\.0[2-9]\]', 'hover:bg-ghost-strong'),
    (r'hover:bg-white/10', 'hover:bg-ghost-strong'),
    # divide
    (r'divide-white/\[0\.0[4-6]\]', 'divide-line'),
    # strong borders
    (r'border-white/(?:\[0\.09\]|\[0\.1\]|\[0\.12\]|\[0\.14\]|10|15|20)', 'border-line-strong'),
    # subtle borders
    (r'border-white/\[0\.0[4-8]\]', 'border-line'),
    # strong backgrounds
    (r'bg-white/(?:\[0\.0[5-9]\]|10)', 'bg-ghost-strong'),
    # subtle backgrounds
    (r'bg-white/\[0\.0[01-4]\]', 'bg-ghost'),
]

for path in files:
    text = path.read_text(encoding='utf-8')
    original = text
    for pattern, replacement in patterns:
        text = re.sub(pattern, replacement, text)
    if text != original:
        path.write_text(text, encoding='utf-8')
        changed += 1

print(f'updated {changed} files')

# Mark deliberately dark visual surfaces
p = Path('src/components/shared/ContestCover.tsx')
s = p.read_text(encoding='utf-8')
s = s.replace("<div className={cn('relative overflow-hidden', className)} style={{ background: style.bg }}>",
              "<div className={cn('dark-visual relative overflow-hidden', className)} style={{ background: style.bg }}>")
p.write_text(s, encoding='utf-8')

p = Path('src/components/solver/EditorConsole.tsx')
s = p.read_text(encoding='utf-8')
s = s.replace('<div className="flex h-full min-h-0 flex-col bg-[#0A101D]">',
              '<div className="dark-visual flex h-full min-h-0 flex-col bg-[#0A101D]">')
p.write_text(s, encoding='utf-8')

print('dark visual markers added')