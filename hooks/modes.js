// Everything that checks a design or turns it into colors and sound. The designs themselves come from the website.
// A mode is plain data. The mod and the website read these same files.
import { contrast, HEX, isDark, mix } from './color.js'
import { isPhoto, SCENES } from './scenes.js'

export const SOUNDS = ['off', 'soft', 'bells', 'arcade', 'rain', 'sea']
export const FONTS = ['sans', 'serif', 'mono', 'cursive']

// Names from earlier versions, so a code or a saved mode from them still opens.
const OLD_SCENES = {
  waves: 'sea', stars: 'neural', sun: 'horizon', grid: 'glass', glow: 'liquid',
  mesh: 'liquid', dunes: 'grain', ocean: 'sea', galaxy: 'neural', neon: 'horizon', orbits: 'horizon', bars: 'rays', rain: 'smoke', city: 'rays', paper: 'none',
}
export const SIZES = ['s', 'm', 'l']
// Live blocks in the row above the message box: prices from our website, and days to the New Year.
// These are the ones offered by name; any coin traded for dollars works too.
export const LIVE = ['btc', 'eth', 'sol', 'spx', 'tsla', 'nvda', 'newyear']
export const SPANS = ['1d', '2d', '1m']
export const SPAN_NAME = { '1d': '24h', '2d': '48h', '1m': 'Month' }
export const SYMBOL = /^[a-z0-9]{2,10}$/
const LIVE_NAME = { btc: 'BTC', eth: 'ETH', sol: 'SOL', spx: 'S&P 500', tsla: 'TSLA', nvda: 'NVDA' }

/** One live block as words: its name, its value, and its move if it has one. */
export function liveWords(key, tick, now) {
  if (key === 'newyear') {
    const day = new Date(now), next = day.getFullYear() + 1
    if (day.getMonth() === 0 && day.getDate() === 1) return { name: `Happy ${day.getFullYear()}!`, value: '' }
    const days = Math.ceil((new Date(next, 0, 1).getTime() - now) / 86_400_000)
    return { name: `${days} ${days === 1 ? 'day' : 'days'} to ${next}`, value: '' }
  }
  const name = LIVE_NAME[key] ?? key.toUpperCase()
  if (!tick) return { name, value: '…' }
  const digits = tick.price >= 1000 ? 0 : tick.price >= 1 ? 2 : 4, sign = key === 'spx' ? '' : '$'
  const value = sign + (tick.price >= 1 ? tick.price.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : String(Number(tick.price.toPrecision(3))))
  return { name, value, move: `${tick.change < 0 ? '▼' : '▲'} ${Math.abs(tick.change).toFixed(2)}%`, isUp: tick.change >= 0 }
}
const LOGO_MAX = 40000

export function surfaces(mode) {
  const { page, text } = mode
  const up = isDark(page) ? [0.035, 0.065, 0.085] : [0.35, 0.65, 0.65]
  return {
    'surface-0': page,
    'surface-1': mix(page, '#ffffff', up[0]),
    'surface-2': mix(page, '#ffffff', up[1]),
    'surface-3': mix(page, '#ffffff', up[2]),
    'text-primary': text,
    'text-secondary': mix(text, page, 0.15),
    'text-muted': mix(text, page, 0.27),
  }
}

const line = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max)

/** An https address, or nothing. A bare "etsy.com" gets its https:// back. */
export function cleanUrl(raw) {
  const typed = line(raw, 500)
  const url = /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(typed) ? 'https://' + typed : typed
  return /^https:\/\/[^\s/]+\.[^\s]+$/i.test(url) ? url : ''
}

/** Black or white, whichever reads better on this color. */
export const inkOn = color => (contrast(color, '#ffffff') >= 4.5 ? '#ffffff' : '#000000')

// Only what differs from a plain button is kept, so codes stay short.
const styled = (color, size) => ({
  ...(HEX.test(color ?? '') ? { color: color.toLowerCase() } : {}),
  ...(size === 's' || size === 'l' ? { size } : {}),
})

function cleanButton(raw) {
  const label = line(raw?.label, 24)
  if (!label) return null
  if (raw.type === 'link') {
    const url = cleanUrl(raw.url)
    return url ? { type: 'link', label, url, ...styled(raw.color, raw.size) } : null
  }
  if (raw.type !== 'prompt' && raw.type !== 'form') return null
  const text = line(raw.text, 600)
  if (!text) return null
  return raw.type === 'form' ? { type: 'form', label, text } : { type: 'prompt', label, text, ...styled(raw.color, raw.size) }
}

/** A mode from anywhere, checked and cut to size, or what is wrong with it. */
export function cleanMode(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'This is not a mode code.' }
  const name = line(raw.name, 32)
  if (!name) return { error: 'Give the mode a name.' }
  for (const key of ['page', 'text', 'accent', 'bubble']) {
    if (!HEX.test(raw[key] ?? '')) return { error: `The ${key} color must look like #1a2b3c.` }
  }
  for (const key of ['accent2', 'accent3']) {
    if (raw[key] !== undefined && !HEX.test(raw[key])) return { error: 'Every color must look like #1a2b3c.' }
  }
  const logo = String(raw.logo ?? '')
  if (logo && (logo.length > LOGO_MAX || !/^iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(logo))) return { error: 'The logo must be a small PNG picture.' }
  if (contrast(raw.page, raw.text) < 7) return { error: 'The text is hard to read on this background. Pick a lighter or darker color.' }
  const list = Array.isArray(raw.buttons) ? raw.buttons.slice(0, 6) : []
  const buttons = list.map(cleanButton)
  if (buttons.includes(null)) return { error: 'Every button needs a name, and a link or a text.' }
  if (raw.scene === 'photo' && !isPhoto(raw.photo)) return { error: 'The photo did not come through. Add it again.' }
  const noteUrl = cleanUrl(raw.noteUrl)
  if (raw.noteUrl && !noteUrl) return { error: 'The link of the note does not look right.' }
  const noteStyle = styled(raw.noteColor, raw.noteSize)
  if (noteStyle.color && contrast(raw.page, noteStyle.color) < 3) return { error: 'The note is hard to read in this color.' }
  const live = [...new Set((Array.isArray(raw.live) ? raw.live : []).map(key => String(key).toLowerCase()))].filter(key => SYMBOL.test(key)).slice(0, 4)
  const sym = String(raw.chart?.sym ?? '').toLowerCase()
  const chart = SYMBOL.test(sym) ? { sym, span: SPANS.includes(raw.chart.span) ? raw.chart.span : '1d' } : undefined
  const pick = (value, from) => (from.includes(value) ? value : from[0])
  const slug = line(raw.id || name, 40).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  const mode = {
    id: slug || 'my-mode', name,
    page: raw.page.toLowerCase(), text: raw.text.toLowerCase(), accent: raw.accent.toLowerCase(), accent2: (raw.accent2 ?? mix(raw.accent, raw.bubble, 0.5)).toLowerCase(),
    accent3: (raw.accent3 ?? mix(raw.accent, '#ffffff', 0.6)).toLowerCase(), bubble: raw.bubble.toLowerCase(),
    scene: pick(OLD_SCENES[raw.scene] ?? raw.scene, SCENES), sound: pick(raw.sound, SOUNDS), font: pick(raw.font, FONTS),
    radius: Math.min(24, Math.max(0, Math.round(Number(raw.radius) || 0))),
    note: line(raw.note, 80), logo, buttons,
    ...(raw.scene === 'photo' ? { photo: raw.photo } : {}), ...(live.length ? { live } : {}), ...(chart ? { chart } : {}),
    ...(noteUrl ? { noteUrl } : {}), ...(noteStyle.color ? { noteColor: noteStyle.color } : {}), ...(noteStyle.size ? { noteSize: noteStyle.size } : {}),
  }
  return { mode }
}

const cue = (wave, notes, step = 0.09, gain = 0.3) => ({ layers: [{ wave, notes, step, gain, attack: 0.01, release: 0.35 }] })
const set = (wave, gain) => ({
  send: cue(wave, ['E5'], 0.09, gain), done: cue(wave, ['C5', 'E5', 'G5'], 0.11, gain),
  ask: cue(wave, ['G5', 'E5'], 0.13, gain), error: cue(wave, ['E4', 'C4'], 0.15, gain),
})
const SOUND = {
  soft: { cues: set('sine', 0.25) },
  bells: { cues: set('bell', 0.3) },
  arcade: { cues: set('square', 0.14) },
  rain: { cues: set('sine', 0.2), ambience: { layers: [
    { wave: 'pink', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 2600 } },
    { wave: 'crackle', drone: true, gain: 0.14 },
  ] } },
  sea: { cues: set('sine', 0.2), ambience: { layers: [
    { wave: 'brown', drone: true, gain: 0.3, filter: { type: 'lowpass', hz: 700 }, tremolo: { hz: 0.08, depth: 0.7 } },
  ] } },
}
export const soundOf = name => SOUND[name]
