// Small color arithmetic on #rrggbb.
export const HEX = /^#[0-9a-f]{6}$/i
const parts = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))

export function mix(a, b, share) {
  const to = parts(b)
  return '#' + parts(a).map((v, i) => Math.round(v + (to[i] - v) * share).toString(16).padStart(2, '0')).join('')
}

function light(hex) {
  const [r, g, b] = parts(hex).map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a, b) {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export const isDark = hex => light(hex) < 0.18

