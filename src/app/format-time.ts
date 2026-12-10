const time = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const full = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium' })

/** "14:32:05" for today, "8 Dec 14:32:05" otherwise. */
export function clock(date: Date, now = new Date()): string {
  const sameDay = date.toDateString() === now.toDateString()
  return sameDay ? time.format(date) : `${day.format(date)} ${time.format(date)}`
}

export const fullDate = (date: Date) => full.format(date)
