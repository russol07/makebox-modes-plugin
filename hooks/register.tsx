import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Hex, Library, Mode, ModeButton, Size, Graph, Span, SyncView, Ticks } from '../types'
import { lookOf, SCENE } from './look'
import { cleanMode, inkOn, LIVE, liveWords, SPAN_NAME, SPANS } from './modes.js'
import { SCENES, sceneSvg } from './scenes.js'
import { SERVER } from './server.js'

const PANE = 'makebox-modes'
const STORE = 'library-v1'
const OFF = 'off' // the person chose Claude's own look; '' means they chose nothing yet
const MANAGE = 'manage'
const TEXT = { s: 'caption', m: 'body', l: 'heading' } as const
const EMPTY: Library = { own: [], ready: [], playlist: [], everywhere: '' }
const LOCKED = 'Designs are not on in this Claude. It is not connected, or the plan on the website is not active. Call list_modes to see which.'
const ROOM = { s: 'xs', m: 'sm', l: 'md' } as const

const current = atom({ plugin: 'makebox-modes', key: 'current' } as const, '', { shape: 'current-1' })
const library = atom({ plugin: 'makebox-modes', key: 'library' } as const, EMPTY, { shape: 'library-2' })

const sync = atom({ plugin: 'makebox-modes', key: 'sync' } as const, { state: 'off', code: '', url: '' } as SyncView, { shape: 'sync-1' })

const allModes = (lib: Library) => [...lib.own, ...lib.ready.filter(m => !lib.own.some(o => o.id === m.id))]
const byId = (lib: Library, id: string) => allModes(lib).find(m => m.id === id)
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

// Everything that touches Claude Code stays in this one file, so that the plugin directory can follow each call.

// ---- The menu here and the menu on the website are kept the same. Only designs travel: never messages, files or names.

const ticks = atom({ plugin: 'makebox-modes', key: 'ticks' } as const, {} as Ticks, { shape: 'ticks-1' })
const graph = atom({ plugin: 'makebox-modes', key: 'graph' } as const, { of: '', points: [], change: 0, sides: [] } as Graph, { shape: 'graph-2' })
// The span the person picked in this chat; empty means the design's own.
const span = atom({ plugin: 'makebox-modes', key: 'span' } as const, '', { shape: 'span-1' })
const spanOf = (mode: Mode, picked: string): Span => (SPANS.includes(picked as Span) ? picked as Span : mode.chart?.span ?? '1d')

const KEY = 'sync-v1', ASKED = 'sync-asked-v1'
type Link = { token: string; version: number; at: number; isBehind: boolean; isPaused?: boolean; readyId?: string }
type Menu = { own: unknown[]; list: string[] | null; version: number; ready?: unknown[] }
type Answer = { status: number; body: any }
type Asked = { code: string; url: string; secret: string; until: number }

async function callWebsite($: EngineInterface, method: string, path: string, token?: string, value?: unknown): Promise<Answer> {
  try {
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    if (token) headers.authorization = `Bearer ${token}`
    const res = await $.http.fetch(`https://modes.makebox.ai${path}`, { method, headers, timeoutMs: 10_000, redirect: 'manual', ...(value === undefined ? {} : { body: JSON.stringify(value) }) })
    return { status: res.status, body: res.text ? JSON.parse(res.text) : {} }
  } catch { return { status: 0, body: {} } }
}

async function readLinkHere($: EngineInterface): Promise<Link | undefined> {
  return (await $.store.get(KEY)) as Link | undefined
}
async function keepLinkHere($: EngineInterface, link: Link): Promise<void> {
  await $.store.set(KEY, link)
}
async function hasLink($: EngineInterface): Promise<boolean> {
  return Boolean((await readLinkHere($))?.token)
}

/** Designs show here only with a plan. Without one they wait on the website. */
async function hasPlanEnded($: EngineInterface): Promise<boolean> {
  return Boolean((await readLinkHere($))?.isPaused)
}

/** Connected, and the plan is active as far as the website last said. */
async function mayShowDesigns($: EngineInterface): Promise<boolean> {
  return (await hasLink($)) && !(await hasPlanEnded($))
}

const checked = (raws: unknown[]) => raws.flatMap(raw => cleanMode(raw).mode ?? [])
const toLibrary = (menu: Menu, here: Library): Library => ({
  own: checked(menu.own), ready: Array.isArray(menu.ready) ? checked(menu.ready) : here.ready, playlist: menu.list ?? here.playlist, everywhere: here.everywhere,
})
/** What stays on this computer after it is disconnected: only changes the website does not have yet. */
const leftover = (link: Link, here: Library): Library =>
  link.isBehind ? { ...here, ready: [] } : { own: [], ready: [], playlist: [], everywhere: '' }
/** Both menus together. A design with one name on both sides is taken from here. */
const join = (here: Library, there: Library): Library => ({
  own: [...here.own, ...there.own.filter(m => !here.own.some(o => o.id === m.id))].slice(0, 60),
  ready: there.ready, playlist: [...new Set([...there.playlist, ...here.playlist])], everywhere: here.everywhere,
})
async function sendMenu($: EngineInterface, link: Link, lib: Library, version: number): Promise<Answer> {
  return callWebsite($, 'PUT', '/api/menu', link.token, { own: lib.own, list: lib.playlist, version })
}

/** The website's menu if it is newer than ours, and ours sent there if it waited. Undefined: nothing to change here. */
async function pullMenu($: EngineInterface, here: Library, isNow = false): Promise<Library | undefined> {
  const link = await readLinkHere($), now = await $.clock.now()
  if (!link?.token || (!isNow && now - link.at < 15_000)) return undefined // another chat has just looked
  await keepLinkHere($, { ...link, at: now })
  const got = await callWebsite($, 'GET', `/api/menu${link.isBehind || !here.ready.length ? '' : `?have=${link.version}&ready=${link.readyId ?? ''}`}`, link.token)
  if (got.status === 401) { await $.store.delete(KEY); $.ui.toast('This Claude is no longer connected to your menu on the website.'); return leftover(link, here) }
  if (got.status === 402) { await keepLinkHere($, { ...link, at: now, isPaused: true, readyId: '' }); return { ...here, ready: [] } }
  if (link.isPaused && (got.status === 200 || got.status === 204)) { link.isPaused = false; await keepLinkHere($, { ...link, at: now }) }
  if (got.status !== 200) return undefined
  const there = toLibrary(got.body, here)
  link.readyId = String(got.body.readyId ?? '')
  if (!link.isBehind) { await keepLinkHere($, { ...link, at: now, version: got.body.version }); return there }
  const both = join(here, there), saved = await sendMenu($, link, both, got.body.version)
  await keepLinkHere($, saved.status === 200 ? { ...link, at: now, version: saved.body.version, isBehind: false } : { ...link, at: now })
  return both
}

/** One change made here, made there too. If the website moved on meanwhile, the change goes on top of what it has. */
async function pushMenu($: EngineInterface, next: Library, change: (lib: Library) => Library): Promise<Library> {
  const link = await readLinkHere($)
  if (!link?.token) return next
  if (link.isBehind) return next // sent whole at the next look
  const first = await sendMenu($, link, next, link.version)
  if (first.status === 200) { await keepLinkHere($, { ...link, version: first.body.version }); return next }
  if (first.status === 409) {
    const again = change(toLibrary(first.body, next)), second = await sendMenu($, link, again, first.body.version)
    if (second.status === 200) { await keepLinkHere($, { ...link, version: second.body.version }); return again }
  }
  if (first.status === 413 || first.status === 400) $.ui.toast(String(first.body.error ?? 'The website did not take this design.'))
  await keepLinkHere($, { ...link, isBehind: true, isPaused: first.status === 402 })
  return next
}

async function askForCode($: EngineInterface): Promise<Asked | undefined> {
  const { status, body } = await callWebsite($, 'POST', '/api/link/start', undefined, { name: 'Claude Code' })
  // The link must lead to our own page, whatever the answer says.
  if (status !== 200 || !String(body.url).startsWith(`${SERVER}/?link=`)) return undefined
  const asked = { code: String(body.code), url: String(body.url), secret: String(body.secret), until: (await $.clock.now()) + Math.min(Number(body.seconds) || 600, 3600) * 1000 }
  await $.store.set(ASKED, asked) // a restart of Claude must not lose what the person agrees to meanwhile
  return asked
}
/** The question that still waits for the person's answer on the website. */
async function readAskedHere($: EngineInterface): Promise<Asked | undefined> {
  return (await $.store.get(ASKED)) as Asked | undefined
}
async function forgetAsked($: EngineInterface): Promise<void> {
  await $.store.delete(ASKED)
}
async function collectAnswer($: EngineInterface, asked: Asked): Promise<'waiting' | 'ready' | 'gone'> {
  if ((await $.clock.now()) > asked.until) { await forgetAsked($); return 'gone' }
  const { status, body } = await callWebsite($, 'POST', '/api/link/finish', undefined, { secret: asked.secret })
  if (status !== 200) return 'waiting'
  if (body.state === 'ready') await keepLinkHere($, { token: String(body.token), version: 0, at: 0, isBehind: true })
  if (body.state !== 'waiting') await forgetAsked($)
  return body.state
}
async function leaveWebsite($: EngineInterface, here: Library): Promise<Library> {
  const link = await readLinkHere($)
  if (link?.token) await callWebsite($, 'POST', '/api/device/leave', link.token, {})
  await $.store.delete(KEY)
  return link ? leftover(link, here) : here
}

// ---- The look of this chat.

/** Puts the look on this chat. An older app that knows no sound or style gets the rest. */
async function putLookOn($: EngineInterface, mode: Mode): Promise<string | undefined> {
  const { look, blocked } = lookOf(mode)
  if (blocked.length > 0) return 'These colors are too close together. Change the background or the text color.'
  try {
    const set = await $.theme.set(look)
    return set.isDrawn ? undefined : 'Colors and background show in the Claude desktop app. Buttons work here too.'
  } catch (error) {
    $.ui.log(String(error))
    const { colors, overrideColorScheme, backdrop } = look
    await $.theme.set({ colors, overrideColorScheme, backdrop })
    return undefined
  }
}

/** What is saved on this computer, with anything broken in it left out. */
async function readSavedLibrary($: EngineInterface): Promise<Library> {
  const saved = (await $.store.get(STORE)) as Partial<Library> | undefined
  const good = (raws: unknown) => (Array.isArray(raws) ? raws : []).flatMap(raw => cleanMode(raw).mode ?? [])
  return { own: good(saved?.own), ready: good(saved?.ready), playlist: Array.isArray(saved?.playlist) ? saved.playlist.map(String) : [], everywhere: String(saved?.everywhere ?? '') }
}

/** Shows the designs in this chat, or none of them without a plan, and dresses the chat again if its own design changed. */
async function presentLibrary($: EngineInterface, saved: Library, isDressing = true): Promise<Library> {
  const id = await read($, current), before = byId(await read($, library), id)
  const lib = (await mayShowDesigns($)) ? saved : EMPTY, now = byId(lib, id)
  if (JSON.stringify(lib) !== JSON.stringify(await read($, library))) await update($, library, () => lib) // no drawing for nothing
  if (isDressing && now && JSON.stringify(now) !== JSON.stringify(before)) await putLookOn($, now)
  if (isDressing && before && !now) await $.theme.clear()
  return lib
}
async function loadLibraryHere($: EngineInterface, isDressing = true): Promise<Library> {
  return presentLibrary($, await readSavedLibrary($), isDressing)
}

async function keepLibraryHere($: EngineInterface, next: Library): Promise<Library> {
  await $.store.set(STORE, next)
  return presentLibrary($, next)
}

async function saveLibraryHere($: EngineInterface, change: (lib: Library) => Library): Promise<void> {
  if (!(await mayShowDesigns($))) return
  const next = change(await readSavedLibrary($)) // the newest copy first: another chat may have saved
  await keepLibraryHere($, next)
  await keepLibraryHere($, await pushMenu($, next, change))
}

/** Looks at the website, and draws this chat again if the design it wears was edited there. */
async function refreshMenu($: EngineInterface, isNow = false): Promise<void> {
  const here = await readSavedLibrary($), fresh = await pullMenu($, here, isNow)
  await (fresh ? keepLibraryHere($, fresh) : presentLibrary($, here))
  // Connected or removed elsewhere: from another chat, or on the website.
  const { state } = await read($, sync), real = !(await hasLink($)) ? 'off' : (await hasPlanEnded($)) ? 'paused' : 'on'
  if (state !== 'asking' && state !== real) await showView($, { state: real, code: '', url: '' })
}

/** The prices and the chart of this chat's design. Asked only when the design shows them. */
async function refreshTicksHere($: EngineInterface): Promise<void> {
  const mode = byId(await read($, library), await read($, current))
  const names = (mode?.live ?? []).filter(key => key !== 'newyear')
  if (names.length > 0) {
    const got = await callWebsite($, 'GET', `/api/ticker?s=${names.join(',')}`)
    const given = got.status === 200 && got.body.prices && typeof got.body.prices === 'object' ? got.body.prices : {}
    const good: Ticks = {}
    for (const key of names) {
      const price = Number(given[key]?.price), change = Number(given[key]?.change)
      if (price > 0 && Number.isFinite(change)) good[key] = { price, change }
    }
    if (got.status === 200 && JSON.stringify(good) !== JSON.stringify(await read($, ticks))) await update($, ticks, () => good)
  }
  if (mode?.scene !== 'chart' || !mode.chart) return
  // the big chart, and a small one for each of the first two other names in the row
  const picked = spanOf(mode, await read($, span)), main = mode.chart.sym
  const all = [main, ...names.filter(key => key !== main).slice(0, 2)], of = `${all.join(',')} ${picked}`
  const got = await callWebsite($, 'GET', `/api/chart?s=${all.join(',')},&span=${picked}`)
  const heights = (raw: unknown): number[] => {
    const points = Array.isArray(raw) ? raw.slice(0, 200).map(Number) : []
    return points.length > 1 && points.every(v => v >= 0 && v <= 1) ? points : []
  }
  const charts = got.status === 200 && got.body.charts && typeof got.body.charts === 'object' ? got.body.charts : {}
  const points = heights(charts[main]?.points)
  if (points.length === 0) return
  const next: Graph = { of, points, change: Number(charts[main]?.change) || 0, sides: all.slice(1).map(key => heights(charts[key]?.points)) }
  if (JSON.stringify(next) !== JSON.stringify(await read($, graph))) await update($, graph, () => next)
}

/** The next span of the chart, for this chat only. */
async function turnSpanHere($: EngineInterface): Promise<void> {
  const mode = byId(await read($, library), await read($, current))
  if (!mode?.chart) return
  const now = spanOf(mode, await read($, span))
  await update($, span, () => SPANS[(SPANS.indexOf(now) + 1) % SPANS.length], { lasts: 'transcript' })
  await refreshTicksHere($)
}

async function disconnectHere($: EngineInterface): Promise<void> {
  await keepLibraryHere($, await leaveWebsite($, await readSavedLibrary($)))
  await showView($, { state: 'off', code: '', url: '' })
}

async function showView($: EngineInterface, view: SyncView): Promise<void> {
  await update($, sync, () => view)
}

/** Shows the code here and asks every 3 seconds whether the person has agreed. */
async function watchAnswer($: EngineInterface, asked: Asked): Promise<void> {
  await showView($, { state: 'asking', code: asked.code, url: asked.url })
  const look = async (): Promise<void> => {
    if ((await read($, sync)).code !== asked.code) return // cancelled, asked again, or connected from another chat
    const state = (await hasLink($)) ? 'ready' : await collectAnswer($, asked)
    if (state === 'waiting') return void $.clock.after(3000, look)
    await showView($, { state: state === 'ready' ? 'on' : 'off', code: '', url: '' })
    if (state === 'ready') await refreshMenu($, true)
    $.ui.toast(state === 'ready' ? 'Connected. Pick a design in the menu above the message box. It is in all your chats now.' : 'The code has ended. Press Connect again.')
  }
  $.clock.after(3000, look)
}
async function cancelAsking($: EngineInterface): Promise<void> {
  await forgetAsked($)
  await showView($, { state: 'off', code: '', url: '' })
}

/** Asks the website for a code and waits until the person agrees there. */
async function connectHere($: EngineInterface): Promise<string> {
  const asked = await askForCode($)
  if (!asked) return 'The website does not answer now. Try again a little later.'
  await watchAnswer($, asked)
  return `Open ${asked.url} and check that it shows ${asked.code}. Then press Connect there.`
}

/** What stands between the person and their designs, for Claude to say. */
async function explainClosed($: EngineInterface): Promise<string> {
  if (await hasLink($)) return `This computer is connected, but the plan on ${SERVER} is not active, so designs do not show here. The person's own designs are safe there.`
  const asked = await readAskedHere($)
  return asked && (await $.clock.now()) < asked.until ? `Waiting for the person: open ${asked.url}, check that it shows ${asked.code} and press Connect there.` : 'Not connected yet. Call connect_designs for a link, or the person can press Connect your designs above the message box.'
}

async function chooseDesign($: EngineInterface, id: string): Promise<string> {
  const lib = await loadLibraryHere($) // another chat may have just learned that the plan ended
  const mode = byId(lib, id)
  if (!mode && id !== OFF && !(await mayShowDesigns($))) return LOCKED
  if (!mode) {
    await update($, current, () => OFF, { lasts: 'transcript' })
    await $.theme.clear()
    return "This chat is back to Claude's own look."
  }
  const problem = await putLookOn($, mode)
  await update($, current, () => id, { lasts: 'transcript' })
  await refreshTicksHere($)
  return problem ?? `${mode.name} is on in this chat.`
}

async function addDesign($: EngineInterface, raw: unknown): Promise<{ id?: string; text: string }> {
  if (!(await mayShowDesigns($))) return { text: LOCKED }
  const { mode, error } = cleanMode(raw)
  if (!mode) return { text: error }
  await saveLibraryHere($, lib => ({
    ...lib,
    own: [mode, ...lib.own.filter(m => m.id !== mode.id)].slice(0, 60),
    playlist: lib.playlist.includes(mode.id) ? lib.playlist : [...lib.playlist, mode.id],
  }))
  return (await mayShowDesigns($)) ? { id: mode.id, text: `${mode.name} is in your list.` } : { text: LOCKED } // the website may have just said no
}

/** A whole list from the builder: its modes become the menu, in the same order. */
async function replaceWholeList($: EngineInterface, raws: unknown[]): Promise<string> {
  if (!(await mayShowDesigns($))) return LOCKED
  const modes = raws.slice(0, 30).flatMap(raw => cleanMode(raw).mode ?? [])
  if (modes.length === 0) return 'There are no designs in this code.'
  const ids = [...new Set(modes.map(m => m.id))]
  await saveLibraryHere($, lib => ({
    ...lib, own: [...modes, ...lib.own.filter(m => !ids.includes(m.id))].slice(0, 60), playlist: ids,
  }))
  return `Your list now has ${ids.length} designs. Pick one in the Design menu.`
}

async function addDesignCode($: EngineInterface, code: string): Promise<string> {
  let raw: unknown
  try { raw = JSON.parse(code) } catch { return 'This is not a mode code. Copy it again from the builder.' }
  const many = (raw as { modes?: unknown } | null)?.modes
  if (Array.isArray(many)) return replaceWholeList($, many)
  const added = await addDesign($, raw)
  return added.id ? chooseDesign($, added.id) : added.text
}

async function toggleInList($: EngineInterface, id: string): Promise<void> {
  await saveLibraryHere($, lib => ({
    ...lib, playlist: lib.playlist.includes(id) ? lib.playlist.filter(x => x !== id) : [...lib.playlist, id],
  }))
}

async function pressButton($: EngineInterface, button: ModeButton, typed = '') {
  if (button.type === 'link') return
  // Into the message box, never sent: the person reads it and presses Enter.
  await $.prompt.fill({ text: button.text.replaceAll('{text}', typed) })
}

async function openDesignsPane($: EngineInterface) {
  await loadLibraryHere($)
  await $.ui.open({ id: PANE, title: 'Desktop themes' })
  await refreshMenu($, true)
}

const modeSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Short name, up to 32 characters' },
    page: { type: 'string', description: 'Background color, #rrggbb' },
    text: { type: 'string', description: 'Text color, #rrggbb, at least 7:1 contrast with page' },
    accent: { type: 'string', description: 'Accent color, #rrggbb' },
    accent2: { type: 'string', description: 'Second color of the background picture, #rrggbb, different in hue from accent' },
    accent3: { type: 'string', description: 'Brightest light in the background picture, #rrggbb' },
    bubble: { type: 'string', description: "Color of the person's messages, #rrggbb, close to page" },
    scene: { type: 'string', enum: SCENES.filter(name => name !== 'photo') },
    sound: { type: 'string', enum: ['off', 'soft', 'bells', 'arcade', 'rain', 'sea'] },
    font: { type: 'string', enum: ['sans', 'serif', 'mono', 'cursive'] },
    radius: { type: 'number', description: 'Corner radius of messages, 0 to 24' },
    note: { type: 'string', description: 'One short line shown above the message box' },
    noteUrl: { type: 'string', description: 'Optional https address the note opens' },
    noteColor: { type: 'string', description: 'Optional note color, #rrggbb' },
    noteSize: { type: 'string', enum: ['s', 'm', 'l'] },
    live: { type: 'array', maxItems: 4, description: `Live blocks shown above the message box: the price of any coin traded for dollars by its short name (btc, eth, doge), of ${LIVE.slice(3, 6).join(', ')} (spx is the S&P 500), or newyear for the days left to the New Year. Add only when the person asks.`, items: { type: 'string' } },
    chart: { type: 'object', description: 'With scene "chart": the real price chart drawn as the background. sym is a coin or share short name such as btc or spx; span is 1d (24 hours), 2d (48 hours) or 1m (a month).', properties: { sym: { type: 'string' }, span: { type: 'string', enum: [...SPANS] } }, required: ['sym'] },
    buttons: {
      type: 'array', maxItems: 6,
      description: 'link opens an https url; prompt puts text in the message box; form asks for a word and puts it in place of {text}',
      items: { type: 'object', properties: { type: { type: 'string', enum: ['link', 'prompt', 'form'] }, label: { type: 'string' }, url: { type: 'string' }, text: { type: 'string' }, color: { type: 'string', description: 'Optional #rrggbb, for link and prompt' }, size: { type: 'string', enum: ['s', 'm', 'l'] } }, required: ['type', 'label'] },
    },
  },
  required: ['name', 'page', 'text', 'accent', 'accent2', 'bubble'],
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'mode', description: 'Choose how this chat looks, or paste a design code' })
    await $.tool.register({ name: 'list_modes', description: "List the person's desktop designs by name: which are in their menu, and which one is on in this chat. When there are none, says whether this computer still needs connecting. Changes nothing.", isReadOnly: true })
    await $.tool.register({ name: 'connect_designs', description: 'Get a link and a code that connect this computer to the designs the person keeps on modes.makebox.ai. Nothing is connected until the person agrees on that page. Use only when the person asks to connect or set up.' })
    await $.tool.register({
      name: 'use_mode', description: "Put a design on in this chat by its name, or \"off\" for Claude's own look. Changes only how this chat looks. Use only when the person asks.",
      inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
    })
    await $.tool.register({ name: 'create_mode', description: 'Build a design the person described, save it to their account and put it on in this chat. A design of theirs with the same name is replaced. Use only when the person asks for one.', inputSchema: modeSchema })

    const lib = await loadLibraryHere($, false)
    if (await hasLink($)) await showView($, { state: (await hasPlanEnded($)) ? 'paused' : 'on', code: '', url: '' })
    else {
      const asked = await readAskedHere($)
      if (asked) await watchAnswer($, asked)
      else await showView($, { state: 'off', code: '', url: '' })
    }
    // A chat never waits for the website: the look goes on from what is here, news comes after.
    $.clock.after(1000, () => refreshMenu($, true))
    $.clock.every(10_000, () => refreshMenu($))
    $.clock.after(2000, () => refreshTicksHere($))
    $.clock.every(60_000, () => refreshTicksHere($))
    const kept = await read($, current)
    const id = kept || lib.everywhere
    const mode = id === OFF ? undefined : byId(lib, id)
    if (mode) {
      await putLookOn($, mode)
      if (!kept) await update($, current, () => id, { lasts: 'transcript' })
    }
    return next(e)
  })

  on('command.run', { command: 'mode' }, async ($, e) => {
    const typed = String(e.args ?? '').trim()
    if (same(typed, 'connect')) return { text: await connectHere($), isTextDisplayOnly: true }
    if (typed.startsWith('{')) return { text: await addDesignCode($, typed), isTextDisplayOnly: true }
    if (typed) {
      const found = allModes(await loadLibraryHere($)).find(m => same(m.name, typed) || m.id === typed)
      const text = found || same(typed, OFF) ? await chooseDesign($, found?.id ?? OFF) : (await mayShowDesigns($)) ? `There is no design called ${typed}.` : LOCKED
      return { text, isTextDisplayOnly: true }
    }
    await openDesignsPane($)
    return {}
  })

  on('tool.call', { tool: 'mcp__makebox-modes__list_modes' }, async $ => {
    const lib = await loadLibraryHere($)
    const id = await read($, current)
    if (!(await mayShowDesigns($))) return { result: await explainClosed($) }
    return { result: JSON.stringify(allModes(lib).map(m => ({ name: m.name, inList: lib.playlist.includes(m.id), isOn: m.id === id }))) }
  })
  on('tool.call', { tool: 'mcp__makebox-modes__connect_designs' }, async $ => {
    if (await mayShowDesigns($)) return { result: 'This computer is already connected. Call list_modes for the designs.' }
    if ((await hasLink($)) || ((await readAskedHere($))?.until ?? 0) > (await $.clock.now())) return { result: await explainClosed($) }
    return { result: await connectHere($) }
  })
  on('tool.call', { tool: 'mcp__makebox-modes__use_mode' }, async ($, e) => {
    const name = String((e as { name?: unknown }).name ?? '')
    const found = allModes(await loadLibraryHere($)).find(m => same(m.name, name))
    if (!found && !same(name, OFF)) return { result: !(await mayShowDesigns($)) ? LOCKED : `There is no design called ${name}. Call list_modes for the names.` }
    return { result: await chooseDesign($, found?.id ?? OFF) }
  })
  on('tool.call', { tool: 'mcp__makebox-modes__create_mode' }, async ($, e) => {
    const added = await addDesign($, e)
    return { result: added.id ? `${added.text} ${await chooseDesign($, added.id)}` : added.text }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== SCENE) return next(e)
    const mode = byId(await read($, library), await read($, current))
    if (!mode) return next(e)
    const { Shader, Svg } = $.ui.resolve(e)
    const drawn = await read($, graph)
    const isOurs = Boolean(mode.chart) && (drawn.of.startsWith(`${mode.chart?.sym},`) || drawn.of.startsWith(`${mode.chart?.sym} `))
    const still = <Svg source={sceneSvg(mode, false, isOurs ? drawn.points : undefined, isOurs ? drawn.sides : [])} alt={`${mode.name} background`} />
    // The app reads each path from the source, so every effect is written out.
    switch (mode.scene) {
      case 'horizon': return <Shader module="./fx/horizon.ts">{still}</Shader>
      case 'aurora': return <Shader module="./fx/aurora.ts">{still}</Shader>
      case 'sea': return <Shader module="./fx/sea.ts">{still}</Shader>
      case 'glass': return <Shader module="./fx/glass.ts">{still}</Shader>
      case 'liquid': return <Shader module="./fx/liquid.ts">{still}</Shader>
      case 'silk': return <Shader module="./fx/silk.ts">{still}</Shader>
      case 'neural': return <Shader module="./fx/neural.ts">{still}</Shader>
      case 'rays': return <Shader module="./fx/rays.ts">{still}</Shader>
      case 'grain': return <Shader module="./fx/grain.ts">{still}</Shader>
      case 'smoke': return <Shader module="./fx/smoke.ts">{still}</Shader>
      case 'blackhole': return <Shader module="./fx/blackhole.ts">{still}</Shader>
      case 'spiral': return <Shader module="./fx/spiral.ts">{still}</Shader>
      case 'planet': return <Shader module="./fx/planet.ts">{still}</Shader>
      case 'synth': return <Shader module="./fx/synth.ts">{still}</Shader>
      case 'skyline': return <Shader module="./fx/skyline.ts">{still}</Shader>
      case 'peaks': return <Shader module="./fx/peaks.ts">{still}</Shader>
      case 'winter': return <Shader module="./fx/winter.ts">{still}</Shader>
      case 'newyear': return <Shader module="./fx/newyear.ts">{still}</Shader>
      case 'sakura': return <Shader module="./fx/sakura.ts">{still}</Shader>
      case 'bokeh': return <Shader module="./fx/bokeh.ts">{still}</Shader>
      case 'window': return <Shader module="./fx/window.ts">{still}</Shader>
      case 'reef': return <Shader module="./fx/reef.ts">{still}</Shader>
      case 'chrome': return <Shader module="./fx/chrome.ts">{still}</Shader>
      case 'contour': return <Shader module="./fx/contour.ts">{still}</Shader>
      case 'halftone': return <Shader module="./fx/halftone.ts">{still}</Shader>
      case 'lava': return <Shader module="./fx/lava.ts">{still}</Shader>
      case 'ornaments': return <Shader module="./fx/ornaments.ts">{still}</Shader>
      case 'warp': return <Shader module="./fx/warp.ts">{still}</Shader>
      case 'market': return <Shader module="./fx/market.ts">{still}</Shader>
      case 'chart': return <Shader module="./fx/chart.ts">{still}</Shader>
      case 'photo': return <Shader module="./fx/photo.ts">{still}</Shader>
      default: return still
    }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const lib = await read($, library)
    const id = await read($, current)
    const mode = byId(lib, id)
    const { Box, Button, Input, Link, Select, Text } = $.ui.resolve(e)
    // Until this computer is connected, the one next step stands where the menu will be, in every chat.
    const view = await read($, sync)
    if (view.state === 'asking') return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
        <Text>Open <Link href={view.url}>the website</Link>, check the code <Text weight="bold" mono>{view.code}</Text> and press Connect there.</Text>
        <Button key="stop" label="Cancel" dimColor onPress={() => void cancelAsking($)} />
      </Box>
    )
    if (view.state === 'off') return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
        <Button key="connect" label="Connect your designs" onPress={() => void connectHere($).then(text => $.ui.toast(text))} />
      </Box>
    )
    if (view.state === 'paused') return <Text dimColor>Designs are off: the plan on <Link href={SERVER}>the website</Link> is not active.</Text>

    const shown = allModes(lib).filter(m => lib.playlist.includes(m.id) || m.id === id)
    const options = [
      { value: OFF, label: "Claude's own look" },
      ...shown.map(m => ({ value: m.id, label: m.name })),
      { value: MANAGE, label: allModes(lib).length ? 'Edit my list…' : 'Get designs…' },
    ]

    const logo = () => {
      if (!mode?.logo || (e.surface !== 'desktop' && e.surface !== 'terminal')) return null
      const { Image } = $.ui.resolve(e)
      return <Image source={{ png: mode.logo }} columns={12} rows={2} alt={`${mode.name} logo`} />
    }

    /** A colored label of the chosen size, a link when it has an address. */
    const chip = (label: string, color: Hex, size?: Size, url?: string, key?: string) => {
      const words = <Text color={inkOn(color)} size={TEXT[size ?? 'm']} weight="semibold">{label}</Text>
      const edge = e.surface === 'desktop' ? { borderStyle: 'round', borderColor: color } : {}
      return (
        <Box key={key} backgroundColor={color} paddingX={ROOM[size ?? 'm']} {...edge}>
          {url ? <Text color={inkOn(color)}><Link href={url}>{words}</Link></Text> : words}
        </Box>
      )
    }
    const picked = await read($, span)
    const seen = await read($, ticks), now = mode?.live?.includes('newyear') ? await $.clock.now() : 0
    const liveBlocks = () => (mode?.live ?? []).map(key => {
      const words = liveWords(key, seen[key], now)
      return (
        <Text key={`live-${key}`} size="caption">
          <Text weight="bold" color={key === 'newyear' ? mode?.accent3 : undefined}>{words.name}</Text>
          {words.value ? ` ${words.value} ` : ''}
          {words.move ? <Text color={words.isUp ? '#1fbf75' : '#f0506e'}>{words.move}</Text> : null}
        </Text>
      )
    })
    const note = () => {
      if (!mode?.note) return null
      const words = <Text color={mode.noteColor} dimColor={!mode.noteColor} size={TEXT[mode.noteSize ?? 'm']}>{mode.note}</Text>
      return mode.noteUrl ? <Text><Link href={mode.noteUrl}>{words}</Link></Text> : words
    }

    return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
        {logo()}
        <Select key="mode" label="Design" options={options} value={mode ? id : OFF}
          onSelect={value => void (value === MANAGE ? openDesignsPane($) : chooseDesign($, value).then(text => $.ui.toast(text)))} />
        {mode?.buttons.map((b, i) =>
          b.type === 'link' ? chip(b.label, b.color ?? mode.bubble, b.size, b.url, `l${i}`)
          : b.type === 'form' ? <Input key={`b${i}`} label={b.label} placeholder="Type and press Enter" submitLabel="add" onSubmit={typed => void pressButton($, b, typed)} />
          : b.color || b.size ? <Button key={`b${i}`} label={b.label} plain onPress={() => void pressButton($, b)}>{chip(b.label, b.color ?? mode.bubble, b.size)}</Button>
          : <Button key={`b${i}`} label={b.label} onPress={() => void pressButton($, b)} />)}
        {mode?.scene === 'chart' && mode.chart ? <Button key="span" label={`${mode.chart.sym.toUpperCase()} · ${SPAN_NAME[spanOf(mode, picked)]}`} onPress={() => void turnSpanHere($)} /> : null}
        {liveBlocks()}
        {note()}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const lib = await read($, library)
    const id = await read($, current)
    const ui = $.ui.resolve(e)
    const { Box, Button, Input, Link, Text } = ui
    const view = await read($, sync)
    const website = () => view.state === 'on' || view.state === 'paused' ? (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
        {view.state === 'paused' ? <Text>Your plan on <Link href={SERVER}>the website</Link> is not active, so designs are off here. Yours are safe on the website.</Text> : <Text>Connected to your menu on the website.</Text>}
        <Button key="leave" label="Disconnect" dimColor onPress={() => void disconnectHere($)} />
      </Box>
    ) : view.state === 'asking' ? (
      <Box flexDirection="column" gap="xs">
        <Text>Open <Link href={view.url}>your menu on the website</Link> and check that it shows this code:</Text>
        <Text size="title" weight="bold" mono>{view.code}</Text>
        <Button key="stop" label="Cancel" dimColor onPress={() => void cancelAsking($)} />
      </Box>
    ) : (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
        <Button key="connect" label="Connect to the website" onPress={() => void connectHere($).then(text => $.ui.toast(text))} />
        <Text>See every design on <Link href={SERVER}>the website</Link>. Showing them here needs a plan there.</Text>
      </Box>
    )
    const thumb = (m: Mode) => {
      if (e.surface !== 'desktop' && e.surface !== 'vscode') return null
      const { Svg } = $.ui.resolve(e)
      return <Svg source={sceneSvg(m, true)} alt={`${m.name} preview`} width={96} height={60} />
    }

    return (
      <Box flexDirection="column" gap="md">
        {website()}
        {view.state === 'on' ? <Text dimColor>Designs in your list show in the Design menu above the message box.</Text> : null}
        {view.state !== 'on' ? null : <Input key="code" label="Design code" placeholder="Paste a code from the builder" submitLabel="add"
          onSubmit={code => void addDesignCode($, code).then(text => $.ui.toast(text))} />}
        {allModes(lib).map(m => {
          const isIn = lib.playlist.includes(m.id)
          const isEverywhere = lib.everywhere === m.id
          return (
            <Box key={`row-${m.id}`} flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
              {thumb(m)}
              <Text bold={m.id === id}>{m.name}{m.id === id ? ' (on here)' : ''}</Text>
              <Button key={`use-${m.id}`} label="Use here" onPress={() => void chooseDesign($, m.id).then(text => $.ui.toast(text))} />
              <Button key={`list-${m.id}`} label={isIn ? 'Remove from list' : 'Add to list'} onPress={() => void toggleInList($, m.id)} />
              <Button key={`all-${m.id}`} label={isEverywhere ? 'Stop for new chats' : 'Use in new chats'}
                onPress={() => void saveLibraryHere($, old => ({ ...old, everywhere: isEverywhere ? '' : m.id }))} />
            </Box>
          )
        })}
        <Button key="off" label="Back to Claude's own look" onPress={() => void chooseDesign($, OFF).then(text => $.ui.toast(text))} />
      </Box>
    )
  })
}
