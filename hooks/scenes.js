// The still picture of each background: soft lights in the mode's own colors.
// It shows in small previews, under Reduce Motion, and in apps that play no shader.
// Its lowest strip holds the four colors, where the moving shader reads them.
import { mix } from './color.js'

export const SCENES = ['horizon', 'aurora', 'sea', 'glass', 'liquid', 'silk', 'neural', 'rays', 'grain', 'smoke',
  'blackhole', 'spiral', 'planet', 'synth', 'skyline', 'peaks', 'winter', 'newyear', 'sakura', 'bokeh', 'window', 'reef', 'chrome', 'contour', 'halftone', 'lava', 'ornaments', 'warp', 'market', 'chart', 'photo', 'none']

// [color, center x, center y, radius x, radius y, strength], on a 1600 by 1000 picture
// What a chart shows before its real numbers arrive, and in small previews.
export const SAMPLE = Array.from({ length: 96 }, (_, i) => Math.round(Math.min(1, Math.max(0, 0.42 + 0.26 * Math.sin(i / 8) + 0.12 * Math.sin(i / 2.7 + 1) + i / 190 - 0.12)) * 1000) / 1000)
const LIGHTS = {
  chart: [['accent', 800, 420, 1100, 300, 0.28], ['accent3', 1500, 300, 200, 160, 0.5]],
  ornaments: [['accent', 260, 300, 420, 360, 0.5], ['accent3', 1180, 260, 380, 320, 0.5], ['accent2', 1400, 700, 520, 420, 0.45]],
  warp: [['accent2', 800, 480, 1100, 760, 0.55], ['accent', 800, 480, 520, 380, 0.5], ['accent3', 800, 480, 150, 110, 0.95]],
  market: [['accent3', 800, 600, 900, 260, 0.3], ['accent', 800, 820, 1200, 300, 0.3]],
  horizon: [['accent2', 800, 700, 1000, 620, 0.75], ['accent', 800, 720, 760, 260, 0.9], ['accent3', 800, 715, 520, 70, 0.9]],
  aurora: [['accent2', 500, 330, 900, 420, 0.7], ['accent', 620, 500, 900, 190, 0.85], ['accent3', 540, 540, 420, 60, 0.6]],
  sea: [['accent2', 800, 470, 1200, 360, 0.8], ['accent', 800, 540, 900, 170, 0.9], ['accent3', 800, 530, 190, 170, 0.95]],
  glass: [['accent2', 900, 420, 800, 560, 0.85], ['accent', 200, 980, 700, 420, 0.8], ['accent3', 100, 80, 500, 300, 0.7]],
  liquid: [['accent', 1350, 420, 620, 720, 0.8], ['accent2', 800, 300, 760, 520, 0.8], ['accent3', 480, 640, 620, 480, 0.85]],
  silk: [['accent2', 900, 800, 1000, 520, 0.85], ['accent', 1300, 420, 460, 420, 0.6], ['accent2', 300, 120, 600, 260, 0.6]],
  neural: [['accent2', 900, 380, 780, 460, 0.7], ['accent', 950, 380, 330, 200, 0.75], ['accent3', 950, 380, 80, 50, 0.9]],
  rays: [['accent2', 1150, 0, 1300, 1000, 0.8], ['accent', 1150, 0, 700, 620, 0.7], ['accent3', 1150, 0, 330, 300, 0.85]],
  grain: [['accent2', 80, 960, 1000, 800, 0.75], ['accent', 80, 960, 660, 520, 0.9], ['accent', 1580, 40, 560, 420, 0.8], ['accent3', 80, 960, 330, 260, 0.9]],
  smoke: [['accent2', 700, 500, 900, 520, 0.7], ['accent', 420, 260, 560, 340, 0.6], ['accent3', 1150, 300, 420, 260, 0.45]],
  blackhole: [['accent2', 1056, 380, 800, 420, 0.6], ['accent', 1056, 380, 620, 120, 0.95], ['accent3', 960, 370, 300, 60, 0.9]],
  spiral: [['accent2', 960, 400, 760, 400, 0.8], ['accent', 960, 400, 420, 190, 0.8], ['accent3', 960, 400, 130, 80, 1]],
  planet: [['accent2', 500, 700, 1100, 600, 0.4], ['accent', 1120, 360, 420, 380, 0.5]],
  synth: [['accent2', 800, 600, 1400, 460, 0.95], ['accent', 800, 600, 1200, 170, 0.8]],
  skyline: [['accent2', 800, 700, 1500, 640, 0.9], ['accent', 800, 720, 1200, 260, 0.7]],
  peaks: [['accent2', 800, 500, 1500, 560, 0.9], ['accent', 900, 520, 1300, 300, 0.95], ['accent3', 1080, 330, 380, 300, 0.8]],
  winter: [['accent2', 800, 700, 1500, 560, 0.9], ['accent', 900, 330, 900, 170, 0.5], ['accent3', 420, 220, 240, 200, 0.6]],
  newyear: [['accent2', 800, 900, 1400, 560, 0.7], ['accent', 480, 280, 320, 260, 0.6], ['accent3', 1000, 200, 280, 230, 0.6], ['accent3', 1408, 620, 360, 420, 0.4]],
  sakura: [['accent2', 800, 1000, 1500, 640, 0.9], ['accent3', 1310, 140, 700, 460, 0.8], ['accent', 260, 140, 560, 260, 0.75]],
  bokeh: [['accent2', 500, 700, 900, 560, 0.5], ['accent', 1360, 60, 900, 640, 0.6]],
  window: [['accent2', 800, 900, 1400, 600, 0.7]],
  reef: [['accent2', 800, 200, 1500, 900, 0.95], ['accent', 800, 0, 1300, 460, 0.8], ['accent3', 980, 0, 460, 700, 0.45]],
  chrome: [['accent2', 420, 300, 620, 380, 0.8], ['accent', 1200, 640, 640, 360, 0.7], ['accent3', 760, 460, 300, 120, 0.8]],
  contour: [['accent2', 1100, 340, 800, 520, 0.55], ['accent', 1200, 320, 420, 280, 0.45]],
  halftone: [['accent2', 1240, 760, 900, 640, 0.75], ['accent', 1380, 860, 560, 420, 0.8], ['accent3', 1480, 940, 280, 200, 0.7]],
  lava: [['accent2', 800, 700, 1100, 640, 0.7]],
}

// What a few soft lights cannot say: the shapes that make a picture what it is.
const disc = (x, y, r, fill, share = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${share}"/>`
const pine = (x, y, h, fill) => `<path d="M${x} ${y - h}L${x + h * 0.3} ${y}H${x - h * 0.3}Z" fill="${fill}"/>`
const spots = (list, fill, share) => list.map(([x, y, r]) => disc(x, y, r, fill, share)).join('')
const SPOTS = [[180, 820, 90], [420, 640, 60], [650, 880, 110], [900, 700, 70], [1130, 840, 95], [1390, 610, 80], [1500, 900, 60], [300, 420, 45], [1240, 380, 50]]
const DOTS = [[90, 120, 4], [260, 300, 3], [380, 90, 5], [520, 240, 3], [640, 420, 4], [150, 520, 4], [760, 130, 3], [1180, 90, 4], [1330, 260, 3], [1500, 140, 5], [1460, 470, 4], [420, 700, 3], [860, 640, 3]]
const ART = {
  chart: (m, dark, points) => { const line = points.map((v, i) => `${Math.round(i / (points.length - 1) * 1504)} ${Math.round(600 - v * 420)}`).join('L'); return `<path d="M${line}L1504 700H0Z" fill="${m.accent}" opacity=".14"/><path d="M${line}" fill="none" stroke="${m.accent}" stroke-width="5"/>${disc(1504, Math.round(600 - points.at(-1) * 420), 11, m.accent3)}<rect y="700" width="1600" height="300" fill="${dark}"/>` },
  ornaments: m => [[190, 250, 78, m.accent], [990, 345, 88, m.accent2], [1440, 280, 100, m.accent]].map(([x, y, r, fill]) => `<rect x="${x - 1}" width="3" height="${y - r}" fill="${m.accent3}" opacity=".7"/>` + disc(x, y, r, fill) + `<rect x="${x - r}" y="${y - 9}" width="${r * 2}" height="18" fill="${m.accent3}" opacity=".85"/>` + disc(x - r * 0.3, y - r * 0.36, r * 0.14, '#ffffff', 0.8)).join(''),
  warp: m => [520, 360, 230, 130, 60].map((r, i) => `<circle cx="800" cy="480" r="${r}" fill="none" stroke="${i % 2 ? m.accent : m.accent2}" stroke-width="${3 + r / 90}" opacity="${0.25 + i * 0.12}"/>`).join(''),
  market: (m, dark) => `<path d="M0 420L200 380 420 400 640 330 860 350 1080 270 1300 300 1600 220" fill="none" stroke="${m.accent3}" stroke-width="5" opacity=".8"/><rect y="600" width="1600" height="400" fill="${dark}"/>` + Array.from({ length: 14 }, (_, i) => { const up = (i * 7) % 3 !== 0, h = 90 + ((i * 53) % 190); return `<rect x="${60 + i * 110}" y="${640 - h}" width="56" height="${h}" fill="${up ? m.accent : m.accent2}"/><rect x="${85 + i * 110}" y="${610 - h}" width="6" height="${h + 60}" fill="${up ? m.accent : m.accent2}"/>` }).join(''),
  blackhole: (m, dark) => spots(DOTS, m.accent3, 0.7) + disc(1056, 380, 150, m.accent3, 0.9) + disc(1056, 380, 138, dark) + `<ellipse cx="1056" cy="400" rx="430" ry="26" fill="${m.accent3}" opacity=".85"/>`,
  spiral: m => spots(DOTS, m.accent3, 0.8),
  planet: m => spots(DOTS, m.accent3, 0.8) + `<g transform="rotate(24 1120 360)">` + `<ellipse cx="1120" cy="360" rx="400" ry="96" fill="none" stroke="${m.accent3}" stroke-width="46" opacity=".75"/>` + disc(1120, 360, 190, m.accent) + `<path d="M930 360a190 190 0 0 0 380 0Z" fill="${m.accent2}" opacity=".6"/><path d="M720 360a400 96 0 0 0 800 0" fill="none" stroke="${m.accent3}" stroke-width="46" opacity=".9"/></g>`,
  synth: (m, dark) => disc(800, 400, 205, m.accent3) + [470, 510, 550].map((y, i) => `<rect x="560" y="${y}" width="480" height="${10 + i * 6}" fill="${m.accent2}"/>`).join('') + `<rect y="600" width="1600" height="400" fill="${dark}"/>` + [610, 640, 690, 770, 890].map(y => `<path d="M0 ${y}H1600" stroke="${m.accent}" stroke-width="4"/>`).join('') + [-1600, -800, -300, 0, 300, 800, 1600].map(x => `<path d="M${800 + x * 0.12} 600L${800 + x} 1000" stroke="${m.accent}" stroke-width="4"/>`).join(''),
  skyline: (m, dark) => disc(1220, 160, 56, m.accent3) + [[0, 420], [150, 520], [290, 330], [430, 560], [560, 450], [720, 300], [860, 500], [1000, 390], [1150, 540], [1290, 440], [1440, 340]].map(([x, y]) => `<rect x="${x}" y="${y}" width="128" height="${1000 - y}" fill="${dark}"/>` + [0, 1, 2, 3].map(i => `<rect x="${x + 22 + (i % 2) * 50}" y="${y + 40 + i * 58}" width="26" height="30" fill="${i % 2 ? m.accent : m.accent3}" opacity=".85"/>`).join('')).join(''),
  peaks: (m, dark) => disc(1080, 320, 70, m.accent3) + `<path d="M0 560L260 420L520 580L800 440L1120 600L1380 470L1600 560V1000H0Z" fill="${mix(m.accent2, m.page, 0.35)}"/><path d="M0 720L300 600L640 760L1000 610L1300 750L1600 640V1000H0Z" fill="${mix(m.accent2, m.page, 0.65)}"/><path d="M0 860L400 760L820 880L1240 770L1600 860V1000H0Z" fill="${dark}"/>`,
  winter: (m, dark) => disc(330, 220, 62, m.accent3) + `<path d="M0 800Q400 700 800 780T1600 740V1000H0Z" fill="${mix(m.accent3, m.accent2, 0.5)}"/>` + [[80, 900, 440], [250, 930, 330], [1380, 910, 400], [1520, 930, 480]].map(([x, y, h]) => pine(x, y, h, dark)).join('') + `<path d="M0 920Q500 850 900 910T1600 890V1000H0Z" fill="${mix(m.accent3, '#ffffff', 0.4)}"/>` + spots(DOTS, '#ffffff', 0.8),
  newyear: m => [[480, 280, 150, m.accent], [1000, 200, 130, m.accent3]].map(([x, y, r, fill]) => Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, c = Math.cos(a), s = Math.sin(a); return `<path d="M${Math.round(x + c * r * 0.4)} ${Math.round(y + s * r * 0.4)}L${Math.round(x + c * r)} ${Math.round(y + s * r)}" stroke="${fill}" stroke-width="7" stroke-linecap="round"/>` }).join('')).join('') + `<path d="M0 860Q500 790 900 850T1600 820V1000H0Z" fill="${mix(m.accent3, m.accent2, 0.45)}"/>` + pine(1408, 890, 520, '#0c3a28') + spots([[1400, 520, 12], [1370, 610, 12], [1440, 640, 12], [1390, 720, 13], [1460, 760, 13], [1340, 790, 13], [1420, 830, 13]], m.accent3, 1) + spots([[1425, 570, 12], [1350, 690, 12], [1430, 710, 12], [1370, 840, 13], [1490, 840, 13]], m.accent, 1) + disc(1408, 368, 24, m.accent3) + spots(DOTS, '#ffffff', 0.85),
  sakura: m => `<path d="M0 20Q500 90 860 330" fill="none" stroke="#5a3233" stroke-width="16"/>` + spots([[60, 60, 52], [170, 30, 44], [270, 110, 58], [390, 90, 46], [480, 180, 56], [600, 170, 42], [690, 260, 48]], mix(m.accent, '#ffffff', 0.45), 1) + spots([[900, 560, 14], [1120, 720, 18], [700, 780, 15], [1320, 480, 13], [420, 640, 16]], m.accent, 0.8),
  bokeh: m => spots(SPOTS.slice(0, 5), m.accent, 0.45) + spots(SPOTS.slice(5), m.accent3, 0.5),
  window: m => spots(SPOTS.slice(0, 4), m.accent, 0.6) + spots(SPOTS.slice(4, 7), m.accent3, 0.6) + spots(DOTS.map(([x, y, r]) => [x, y, r * 4]), '#ffffff', 0.3),
  reef: m => spots([[300, 700, 16], [340, 560, 11], [1200, 760, 18], [1240, 600, 12], [900, 820, 10]], m.accent3, 0.6),
  contour: m => [140, 230, 330, 440, 560].map(r => `<ellipse cx="1150" cy="330" rx="${r * 1.5}" ry="${r}" fill="none" stroke="${m.accent}" stroke-width="5" opacity=".6"/>`).join(''),
  halftone: m => Array.from({ length: 60 }, (_, i) => { const x = 700 + (i % 10) * 90, y = 480 + Math.floor(i / 10) * 90; return disc(x, y, Math.round(6 + (x + y - 1180) / 45), x + y > 2000 ? m.accent3 : m.accent, 0.85) }).join(''),
  lava: m => spots([[260, 700, 150], [620, 330, 120], [980, 760, 180], [1320, 360, 140]], m.accent, 0.95) + spots([[230, 650, 50], [590, 290, 40], [940, 700, 60], [1280, 320, 46]], m.accent3, 0.6),
}

// A person's photo: 64 colors, then one letter for each of 160 by 100 dots, top row first.
// The app takes no pictures in a background, so the dots are drawn as colored lines and the shader smooths them.
export const PHOTO = { columns: 160, rows: 100, colors: 64 }
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export const isPhoto = value => typeof value === 'string' && value.length === PHOTO.colors * 6 + PHOTO.columns * PHOTO.rows && /^[0-9a-f]{384}[\w-]+$/.test(value)

/** Each dot's color number, and the colors. */
export function readPhoto(value) {
  const colors = Array.from({ length: PHOTO.colors }, (_, i) => '#' + value.slice(i * 6, i * 6 + 6))
  return { colors, dots: Array.from(value.slice(PHOTO.colors * 6), letter => DIGITS.indexOf(letter)) }
}
export const writePhoto = ({ colors, dots }) => colors.map(c => c.slice(1)).join('') + dots.map(d => DIGITS[d]).join('')

function photoSvg(value) {
  const { colors, dots } = readPhoto(value), paths = colors.map(() => ''), at = colors.map(() => null)
  for (let y = 0; y < PHOTO.rows; y++) {
    for (let x = 0; x < PHOTO.columns;) {
      const color = dots[y * PHOTO.columns + x]
      let end = x + 1
      while (end < PHOTO.columns && dots[y * PHOTO.columns + end] === color) end++
      const from = at[color], dx = from ? x - from[0] : 0
      paths[color] += from ? `m${dx}${y - from[1] < 0 ? '' : ' '}${y - from[1]}h${end - x}` : `M${x} ${y}h${end - x}`
      at[color] = [end, y]; x = end
    }
  }
  const lines = paths.map((d, i) => d && `<path stroke="${colors[i]}" d="${d}"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice"><rect width="160" height="100" fill="${colors[0]}"/><g fill="none" stroke-width="1.04" transform="translate(0 .5)">${lines}</g></svg>`
}

/** points: a chart's heights from 0 to 1, oldest first. sides: up to two more charts, drawn small. */
export function sceneSvg(mode, isStill = false, points, sides = []) {
  if (mode.scene === 'photo' && isPhoto(mode.photo)) return photoSvg(mode.photo)
  const lights = LIGHTS[mode.scene] ?? []
  const defs = lights.map(([key,,,,, share], i) => `<radialGradient id="l${i}"><stop stop-color="${mode[key]}" stop-opacity="${share}"/><stop offset="1" stop-color="${mode[key]}" stop-opacity="0"/></radialGradient>`).join('')
  const art = lights.map(([, x, y, rx, ry], i) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#l${i})"/>`).join('')
  const planet = mode.scene === 'horizon' ? `<ellipse cx="800" cy="2060" rx="2100" ry="1340" fill="${mix(mode.page, '#000000', 0.4)}"/>` : ''
  const series = Array.isArray(points) && points.length > 1 ? points : SAMPLE
  const shapes = ART[mode.scene]?.(mode, mix(mode.page, '#000000', 0.45), series) ?? ''
  // a chart's numbers ride in a gray strip, which the moving shader reads left to right
  const gray = v => { const n = Math.round(Math.min(1, Math.max(0, Number(v) || 0)) * 255); return `rgb(${n},${n},${n})` }
  // three thin rows: the big chart lowest, then the small ones; a small one that is absent stays black
  const rows = isStill || mode.scene !== 'chart' ? [] : [series, ...[0, 1].map(i => (Array.isArray(sides[i]) && sides[i].length > 1 ? sides[i].map(v => 0.08 + 0.92 * v) : [0, 0]))]
  const data = rows.map((row, r) => `<linearGradient id="d${r}">${row.map((v, i) => `<stop offset="${Math.round(i / (row.length - 1) * 10000) / 10000}" stop-color="${gray(v)}"/>`).join('')}</linearGradient>`).join('')
  const strips = rows.map((_, r) => `<rect y="${980 - r * 8}" width="1600" height="8" fill="url(#d${r})"/>`).join('')
  const strip = isStill || !art ? '' : ['page', 'accent', 'accent2', 'accent3'].map((key, i) => `<rect x="${i * 400}" y="988" width="400" height="12" fill="${mode[key]}"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="none"><defs>${defs}${data}</defs><rect width="1600" height="1000" fill="${mode.page}"/>${art}${planet}${shapes}${strips}${strip}</svg>`
}
