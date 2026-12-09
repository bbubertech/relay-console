/** Join class names, skipping falsy values. Small enough not to need a library. */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}
