// Keeps the menu here and the menu on the website the same. Only designs travel: never messages, files or names.
import type { EngineInterface } from 'claude-code'

import type { Library } from '../types'
import { cleanMode } from './modes.js'
import { SERVER } from './server.js'

const KEY = 'sync-v1', ASKED = 'sync-asked-v1'
type Link = { token: string; version: number; at: number; isBehind: boolean; isPaused?: boolean; readyId?: string }
type Menu = { own: unknown[]; list: string[] | null; version: number; ready?: unknown[] }
type Answer = { status: number; body: any }
export type Asked = { code: string; url: string; secret: string; until: number }

/** Another address is taken for testing on this computer only. */
async function address($: EngineInterface): Promise<string> {
  const test = await $.env.get('MAKEBOX_MODES_SERVER').catch(() => undefined)
  return test && /^http:\/\/127\.0\.0\.1:\d+$/.test(test) ? test : SERVER
}

async function call($: EngineInterface, method: string, path: string, token?: string, value?: unknown): Promise<Answer> {
  try {
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    if (token) headers.authorization = `Bearer ${token}`
    const res = await $.http.fetch((await address($)) + path, { method, headers, timeoutMs: 10_000, redirect: 'manual', ...(value === undefined ? {} : { body: JSON.stringify(value) }) })
    return { status: res.status, body: res.text ? JSON.parse(res.text) : {} }
  } catch { return { status: 0, body: {} } }
}

async function readLink($: EngineInterface): Promise<Link | undefined> {
  return (await $.store.get(KEY)) as Link | undefined
}
async function keep($: EngineInterface, link: Link): Promise<void> {
  await $.store.set(KEY, link)
}
export async function isConnected($: EngineInterface): Promise<boolean> {
  return Boolean((await readLink($))?.token)
}

/** Designs show here only with a plan. Without one they wait on the website. */
export async function isPaused($: EngineInterface): Promise<boolean> {
  return Boolean((await readLink($))?.isPaused)
}

/** Connected, and the plan is active as far as the website last said. */
export async function isOpen($: EngineInterface): Promise<boolean> {
  return (await isConnected($)) && !(await isPaused($))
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
async function send($: EngineInterface, link: Link, lib: Library, version: number): Promise<Answer> {
  return call($, 'PUT', '/api/menu', link.token, { own: lib.own, list: lib.playlist, version })
}

/** The website's menu if it is newer than ours, and ours sent there if it waited. Undefined: nothing to change here. */
export async function pull($: EngineInterface, here: Library, isNow = false): Promise<Library | undefined> {
  const link = await readLink($), now = await $.clock.now()
  if (!link?.token || (!isNow && now - link.at < 15_000)) return undefined // another chat has just looked
  await keep($, { ...link, at: now })
  const got = await call($, 'GET', `/api/menu${link.isBehind || !here.ready.length ? '' : `?have=${link.version}&ready=${link.readyId ?? ''}`}`, link.token)
  if (got.status === 401) { await $.store.delete(KEY); $.ui.toast('This Claude is no longer connected to your menu on the website.'); return leftover(link, here) }
  if (got.status === 402) { await keep($, { ...link, at: now, isPaused: true, readyId: '' }); return { ...here, ready: [] } }
  if (link.isPaused && (got.status === 200 || got.status === 204)) { link.isPaused = false; await keep($, { ...link, at: now }) }
  if (got.status !== 200) return undefined
  const there = toLibrary(got.body, here)
  link.readyId = String(got.body.readyId ?? '')
  if (!link.isBehind) { await keep($, { ...link, at: now, version: got.body.version }); return there }
  const both = join(here, there), saved = await send($, link, both, got.body.version)
  await keep($, saved.status === 200 ? { ...link, at: now, version: saved.body.version, isBehind: false } : { ...link, at: now })
  return both
}

/** One change made here, made there too. If the website moved on meanwhile, the change goes on top of what it has. */
export async function push($: EngineInterface, next: Library, change: (lib: Library) => Library): Promise<Library> {
  const link = await readLink($)
  if (!link?.token) return next
  if (link.isBehind) return next // sent whole at the next look
  const first = await send($, link, next, link.version)
  if (first.status === 200) { await keep($, { ...link, version: first.body.version }); return next }
  if (first.status === 409) {
    const again = change(toLibrary(first.body, next)), second = await send($, link, again, first.body.version)
    if (second.status === 200) { await keep($, { ...link, version: second.body.version }); return again }
  }
  if (first.status === 413 || first.status === 400) $.ui.toast(String(first.body.error ?? 'The website did not take this design.'))
  await keep($, { ...link, isBehind: true, isPaused: first.status === 402 })
  return next
}

export async function ask($: EngineInterface): Promise<Asked | undefined> {
  const { status, body } = await call($, 'POST', '/api/link/start', undefined, { name: 'Claude Code' })
  // The link must lead to our own page, whatever the answer says.
  if (status !== 200 || !String(body.url).startsWith(`${await address($)}/?link=`)) return undefined
  const asked = { code: String(body.code), url: String(body.url), secret: String(body.secret), until: (await $.clock.now()) + Math.min(Number(body.seconds) || 600, 3600) * 1000 }
  await $.store.set(ASKED, asked) // a restart of Claude must not lose what the person agrees to meanwhile
  return asked
}
/** The question that still waits for the person's answer on the website. */
export async function waiting($: EngineInterface): Promise<Asked | undefined> {
  return (await $.store.get(ASKED)) as Asked | undefined
}
export async function forget($: EngineInterface): Promise<void> {
  await $.store.delete(ASKED)
}
export async function collect($: EngineInterface, asked: Asked): Promise<'waiting' | 'ready' | 'gone'> {
  if ((await $.clock.now()) > asked.until) { await forget($); return 'gone' }
  const { status, body } = await call($, 'POST', '/api/link/finish', undefined, { secret: asked.secret })
  if (status !== 200) return 'waiting'
  if (body.state === 'ready') await keep($, { token: String(body.token), version: 0, at: 0, isBehind: true })
  if (body.state !== 'waiting') await forget($)
  return body.state
}
export async function leave($: EngineInterface, here: Library): Promise<Library> {
  const link = await readLink($)
  if (link?.token) await call($, 'POST', '/api/device/leave', link.token, {})
  await $.store.delete(KEY)
  return link ? leftover(link, here) : here
}
