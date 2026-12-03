import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import { cn } from '../../lib/utils'

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i}>{part.slice(2, -2)}</strong>
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return <code key={i}>{part.slice(1, -1)}</code>
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2 && !part.startsWith('**')) {
          return <em key={i}>{part.slice(1, -1)}</em>
        }
        return <Fragment key={i}>{part}</Fragment>
      })}
    </>
  )
}

type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; level: number; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'pre'; lang: string; code: string }
  | { type: 'quote'; lines: string[] }
  | { type: 'table'; head: string[]; rows: string[][] }

function parse(markdown: string): Block[] {
  const lines = markdown.replace(/\r/g, '').split('\n')
  const blocks: Block[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim()
      const buf: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i])
        i++
      }
      i++
      blocks.push({ type: 'pre', lang, code: buf.join('\n') })
      continue
    }

    if (/^#{1,3}\s+/.test(trimmed)) {
      const level = (trimmed.match(/^#+/)?.[0].length ?? 2)
      blocks.push({ type: 'h', level, text: trimmed.replace(/^#+\s+/, '') })
      i++
      continue
    }

    if (/^>\s?/.test(trimmed)) {
      const buf: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        buf.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      blocks.push({ type: 'quote', lines: buf })
      continue
    }

    if (trimmed.startsWith('|')) {
      const buf: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        buf.push(lines[i].trim())
        i++
      }
      const cells = buf.map((l) => l.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim()))
      const filtered = cells.filter((row) => !row.every((c) => /^:?-{2,}:?$/.test(c) || c === ''))
      if (filtered.length) {
        blocks.push({ type: 'table', head: filtered[0], rows: filtered.slice(1) })
      }
      continue
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''))
        i++
      }
      blocks.push({ type: 'ul', items })
      continue
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      blocks.push({ type: 'ol', items })
      continue
    }

    const buf: string[] = []
    while (i < lines.length) {
      const t = lines[i].trim()
      if (!t || t.startsWith('```') || /^#{1,3}\s+/.test(t) || /^[-*]\s+/.test(t) || /^\d+\.\s+/.test(t) || /^>\s?/.test(t) || t.startsWith('|')) break
      buf.push(lines[i])
      i++
    }
    blocks.push({ type: 'p', text: buf.join('\n') })
  }

  return blocks
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* ignore */
    }
  }
  return (
    <div className="dark-visual relative my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0A1120]">
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-1.5">
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/35">{lang || 'code'}</span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-white/20">NEXUS · SNIPPET</span>
          <button
            onClick={copy}
            className="flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[8.5px] text-white/40 transition hover:bg-white/[0.06] hover:text-white"
            aria-label={copied ? '已复制代码' : '复制代码'}
          >
            {copied ? <Check className="h-2.5 w-2.5 text-green" /> : <Copy className="h-2.5 w-2.5" />}
            {copied ? '已复制' : '复制'}
          </button>
        </div>
      </div>
      <pre className="!m-0 !overflow-x-auto !border-0 !bg-transparent"><code>{code}</code></pre>
    </div>
  )
}

export function Markdown({ content, className }: { content: string; className?: string }) {
  const blocks = useMemo(() => parse(content), [content])

  return (
    <div className={cn('prose-nexus', className)}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'h':
            return block.level <= 2 ? (
              <h2 key={idx}><Inline text={block.text} /></h2>
            ) : (
              <h3 key={idx}><Inline text={block.text} /></h3>
            )
          case 'p':
            return <p key={idx} className="whitespace-pre-line"><Inline text={block.text} /></p>
          case 'ul':
            return (
              <ul key={idx}>
                {block.items.map((item, j) => (
                  <li key={j}><Inline text={item} /></li>
                ))}
              </ul>
            )
          case 'ol':
            return (
              <ol key={idx} className="my-3 list-none space-y-1.5 pl-1">
                {block.items.map((item, j) => (
                  <li key={j} className="relative pl-6">
                    <span className="absolute left-0 top-0.5 font-mono text-[10px] text-brand-300">{j + 1}.</span>
                    <Inline text={item} />
                  </li>
                ))}
              </ol>
            )
          case 'pre':
            return <CodeBlock key={idx} lang={block.lang} code={block.code} />
          case 'quote':
            return (
              <blockquote key={idx} className="my-3 rounded-r-lg border-l-2 border-brand/50 bg-brand/[0.05] py-1 pl-3 pr-2 text-[12px] leading-6 text-[#a9b5c9]">
                {block.lines.map((l, j) => (
                  <p key={j} className="!my-0.5"><Inline text={l} /></p>
                ))}
              </blockquote>
            )
          case 'table':
            return (
              <div key={idx} className="my-3 overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="bg-ghost">
                      {block.head.map((cell, j) => (
                        <th key={j} className="table-head px-3 py-2">{cell}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r} className="border-t border-line">
                        {row.map((cell, c) => (
                          <td key={c} className="px-3 py-2 text-muted"><Inline text={cell} /></td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          default:
            return null
        }
      })}
    </div>
  )
}

export function renderInline(text: string): ReactNode {
  return <Inline text={text} />
}