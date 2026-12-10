import type { ReactNode } from 'react'

/**
 * Pretty-printed JSON with quiet syntax colours. Built from the value, not by
 * highlighting a string, so nothing from the payload is ever treated as markup.
 */
export function JsonView({ value }: { value: unknown }) {
  return (
    <pre className="overflow-x-auto rounded-control bg-ground/60 p-4 font-mono text-[13px] leading-relaxed text-ink">
      <code>{render(value, 0)}</code>
    </pre>
  )
}

const pad = (depth: number) => '  '.repeat(depth)

function render(value: unknown, depth: number): ReactNode {
  if (value === null) return <span className="text-muted">null</span>
  if (typeof value === 'string') return <span className="text-ok">{JSON.stringify(value)}</span>
  if (typeof value === 'number' || typeof value === 'boolean')
    return <span className="text-route">{String(value)}</span>
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return (
      <>
        {'[\n'}
        {value.map((v, i) => (
          <span key={i}>
            {pad(depth + 1)}
            {render(v, depth + 1)}
            {i < value.length - 1 ? ',\n' : '\n'}
          </span>
        ))}
        {pad(depth)}]
      </>
    )
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return '{}'
    return (
      <>
        {'{\n'}
        {entries.map(([k, v], i) => (
          <span key={k}>
            {pad(depth + 1)}
            <span className="text-ink-2">{JSON.stringify(k)}</span>: {render(v, depth + 1)}
            {i < entries.length - 1 ? ',\n' : '\n'}
          </span>
        ))}
        {pad(depth)}
        {'}'}
      </>
    )
  }
  return String(value)
}
