import re
from pathlib import Path

def patch(path: str, replacements):
    p = Path(path)
    s = p.read_text(encoding='utf-8')
    for a, b in replacements:
        if a not in s:
            print('MISS', path, a[:60])
        s = s.replace(a, b)
    p.write_text(s, encoding='utf-8')

patch('src/components/layout/Sidebar.tsx', [
    ("bg-[#070C16]/95", "bg-bg/95"),
])
patch('src/components/layout/AdminShell.tsx', [
    ('className="relative min-h-screen bg-[#070B14]"', 'className="relative min-h-screen bg-bg"'),
    ("bg-[#050910]/95", "bg-bg/95"),
    ("bg-[#050910]/80", "bg-bg/80"),
])
patch('src/pages/ContestArena.tsx', [
    ("bg-[#060A12]/95", "bg-bg/95"),
    ('className="flex h-10 shrink-0 items-center gap-2 border-b border-line bg-[#080E1A] px-3 lg:hidden"', 'className="flex h-10 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 lg:hidden"'),
    ("bg-[#080E1A]/60", "bg-surface/70"),
])
patch('src/pages/ProblemWorkspace.tsx', [
    ("bg-[#080D18]/95", "bg-bg/95"),
])
patch('src/components/solver/ProblemStatement.tsx', [
    ('className="mt-4 space-y-3 text-[13.5px] leading-7 text-[#AEBBCF]"', 'className="mt-4 space-y-3 text-[13.5px] leading-7 text-muted"'),
])
patch('src/components/charts/Charts.tsx', [
    ('className="rounded-xl border border-line-strong bg-[#0D1525]/95 px-3 py-2 shadow-[0_20px_50px_-20px_rgba(0,0,0,.9)] backdrop-blur"',
     'className="rounded-xl border border-line-strong bg-surface/95 px-3 py-2 text-ink shadow-[0_20px_50px_-20px_rgba(0,0,0,.35)] backdrop-blur"'),
    ("formatter: (value: string) => <span style={{ color: '#93A4BC', fontSize: 10 }}>{value}</span>,",
     "formatter: (value: string) => <span style={{ color: 'rgb(var(--muted))', fontSize: 10 }}>{value}</span>,"),
    ('className="rounded-xl border border-white/10 bg-[#0D1525]/95 px-3 py-2 shadow-xl backdrop-blur"',
     'className="rounded-xl border border-line-strong bg-surface/95 px-3 py-2 text-ink shadow-xl backdrop-blur"'),
])
patch('src/components/ui/Button.tsx', [
    ("'border border-line-strong bg-ghost-strong text-ink hover:border-line-strong hover:bg-ghost-strong'",
     "'border border-line-strong bg-ghost text-ink hover:border-line-strong hover:bg-ghost-strong'"),
    ("'text-muted hover:bg-ghost-strong hover:text-ink'",
     "'text-muted hover:bg-ghost hover:text-ink'"),
])
patch('src/index.css', [
    (".recharts-text.recharts-polar-angle-axis-tick-value {\n  font-size: 11px;\n  fill: #93a4bc;\n}",
     ".recharts-text.recharts-polar-angle-axis-tick-value {\n  font-size: 11px;\n  fill: rgb(var(--muted));\n}\n\nhtml[data-theme='light'] .recharts-cartesian-grid line,\nhtml[data-theme='light'] .recharts-polar-grid line {\n  stroke: rgba(15, 23, 42, 0.1);\n}"),
])
patch('src/components/ui/Table.tsx', [
    ("'[&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-white/[0.022]'", "'[&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-ghost'"),
])

print('surfaces patched')