const numberFormat = new Intl.NumberFormat('en-US')

export const formatNumber = (n: number) => numberFormat.format(n)

export function plural(n: number, one: string, many: string): string {
  return `${formatNumber(n)} ${n === 1 ? one : many}`
}

export function timeAgo(date: Date | null, now = Date.now()): string {
  if (!date) return 'never'
  const s = Math.max(0, Math.round((now - date.getTime()) / 1000))
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`
  if (s < 86_400) return `${Math.round(s / 3600)} h ago`
  return `${Math.round(s / 86_400)} d ago`
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}
