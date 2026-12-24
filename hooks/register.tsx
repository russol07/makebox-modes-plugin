import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Hex, Library, Mode, ModeButton, Size, SyncView } from '../types'
import { putOn, SCENE } from './look'
import { cleanMode, inkOn } from './modes.js'
import { SCENES, sceneSvg } from './scenes.js'
import { SERVER } from './server.js'
import { ask, collect, forget, isConnected, isOpen, isPaused, leave, pull, push, waiting, type Asked } from './sync'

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

/** What is saved on this computer, with anything broken in it left out. */
async function readSaved($: EngineInterface): Promise<Library> {
  const saved = (await $.store.get(STORE)) as Partial<Library> | undefined
  const good = (raws: unknown) => (Array.isArray(raws) ? raws : []).flatMap(raw => cleanMode(raw).mode ?? [])
  return { own: good(saved?.own), ready: good(saved?.ready), playlist: Array.isArray(saved?.playlist) ? saved.playlist.map(String) : [], everywhere: String(saved?.everywhere ?? '') }
}

/** Shows the designs in this chat, or none of them without a plan, and dresses the chat again if its own design changed. */
async function present($: EngineInterface, saved: Library, isDressing = true): Promise<Library> {
  const id = await read($, current), before = byId(await read($, library), id)
  const lib = (await isOpen($)) ? saved : EMPTY, now = byId(lib, id)
  if (JSON.stringify(lib) !== JSON.stringify(await read($, library))) await update($, library, () => lib) // no drawing for nothing
  if (isDressing && now && JSON.stringify(now) !== JSON.stringify(before)) await putOn($, now)
  if (isDressing && before && !now) await $.theme.clear()
  return lib
}
const loadLibrary = async ($: EngineInterface, isDressing = true) => present($, await readSaved($), isDressing)

async function keepLibrary($: EngineInterface, next: Library): Promise<Library> {
  await $.store.set(STORE, next)
  return present($, next)
}

async function saveLibrary($: EngineInterface, change: (lib: Library) => Library): Promise<void> {
  if (!(await isOpen($))) return
  const next = change(await readSaved($)) // read again first: another chat may have saved
  await keepLibrary($, next)
  await keepLibrary($, await push($, next, change))
}

/** Looks at the website, and draws this chat again if the design it wears was edited there. */
async function refresh($: EngineInterface, isNow = false): Promise<void> {
  const here = await readSaved($), fresh = await pull($, here, isNow)
  await (fresh ? keepLibrary($, fresh) : present($, here))
  // Connected or removed elsewhere: from another chat, or on the website.
  const { state } = await read($, sync), real = !(await isConnected($)) ? 'off' : (await isPaused($)) ? 'paused' : 'on'
  if (state !== 'asking' && state !== real) await show($, { state: real, code: '', url: '' })
}

async function disconnect($: EngineInterface): Promise<void> {
  await keepLibrary($, await leave($, await readSaved($)))
  await show($, { state: 'off', code: '', url: '' })
}

async function show($: EngineInterface, view: SyncView): Promise<void> {
  await update($, sync, () => view)
}

/** Shows the code here and asks every 3 seconds whether the person has agreed. */
async function watch($: EngineInterface, asked: Asked): Promise<void> {
  await show($, { state: 'asking', code: asked.code, url: asked.url })
  const look = async (): Promise<void> => {
    if ((await read($, sync)).code !== asked.code) return // cancelled, asked again, or connected from another chat
    const state = (await isConnected($)) ? 'ready' : await collect($, asked)
    if (state === 'waiting') return void $.clock.after(3000, look)
    await show($, { state: state === 'ready' ? 'on' : 'off', code: '', url: '' })
    if (state === 'ready') await refresh($, true)
    $.ui.toast(state === 'ready' ? 'Connected. Pick a design in the menu above the message box. It is in all your chats now.' : 'The code has ended. Press Connect again.')
  }
  $.clock.after(3000, look)
}
async function cancel($: EngineInterface): Promise<void> {
  await forget($)
  await show($, { state: 'off', code: '', url: '' })
}

/** Asks the website for a code and waits until the person agrees there. */
async function connect($: EngineInterface): Promise<string> {
  const asked = await ask($)
  if (!asked) return 'The website does not answer now. Try again a little later.'
  await watch($, asked)
  return `Open ${asked.url} and check that it shows ${asked.code}. Then press Connect there.`
}

/** What stands between the person and their designs, for Claude to say. */
async function whyClosed($: EngineInterface): Promise<string> {
  if (await isConnected($)) return `This computer is connected, but the plan on ${SERVER} is not active, so designs do not show here. The person's own designs are safe there.`
  const asked = await waiting($)
  return asked && (await $.clock.now()) < asked.until ? `Waiting for the person: open ${asked.url}, check that it shows ${asked.code} and press Connect there.` : 'Not connected yet. Call connect_designs for a link, or the person can press Connect your designs above the message box.'
}

async function choose($: EngineInterface, id: string): Promise<string> {
  const lib = await loadLibrary($) // another chat may have just learned that the plan ended
  const mode = byId(lib, id)
  if (!mode && id !== OFF && !(await isOpen($))) return LOCKED
  if (!mode) {
    await update($, current, () => OFF, { lasts: 'transcript' })
    await $.theme.clear()
    return "This chat is back to Claude's own look."
  }
  const problem = await putOn($, mode)
  await update($, current, () => id, { lasts: 'transcript' })
  return problem ?? `${mode.name} is on in this chat.`
}

async function addMode($: EngineInterface, raw: unknown): Promise<{ id?: string; text: string }> {
  if (!(await isOpen($))) return { text: LOCKED }
  const { mode, error } = cleanMode(raw)
  if (!mode) return { text: error }
  await saveLibrary($, lib => ({
    ...lib,
    own: [mode, ...lib.own.filter(m => m.id !== mode.id)].slice(0, 60),
    playlist: lib.playlist.includes(mode.id) ? lib.playlist : [...lib.playlist, mode.id],
  }))
  return (await isOpen($)) ? { id: mode.id, text: `${mode.name} is in your list.` } : { text: LOCKED } // the website may have just said no
}

/** A whole list from the builder: its modes become the menu, in the same order. */
async function replaceList($: EngineInterface, raws: unknown[]): Promise<string> {
  if (!(await isOpen($))) return LOCKED
  const modes = raws.slice(0, 30).flatMap(raw => cleanMode(raw).mode ?? [])
  if (modes.length === 0) return 'There are no designs in this code.'
  const ids = [...new Set(modes.map(m => m.id))]
  await saveLibrary($, lib => ({
    ...lib, own: [...modes, ...lib.own.filter(m => !ids.includes(m.id))].slice(0, 60), playlist: ids,
  }))
  return `Your list now has ${ids.length} designs. Pick one in the Design menu.`
}

async function addCode($: EngineInterface, code: string): Promise<string> {
  let raw: unknown
  try { raw = JSON.parse(code) } catch { return 'This is not a mode code. Copy it again from the builder.' }
  const many = (raw as { modes?: unknown } | null)?.modes
  if (Array.isArray(many)) return replaceList($, many)
  const added = await addMode($, raw)
  return added.id ? choose($, added.id) : added.text
}

const toggle = ($: EngineInterface, id: string) => saveLibrary($, lib => ({
  ...lib, playlist: lib.playlist.includes(id) ? lib.playlist.filter(x => x !== id) : [...lib.playlist, id],
}))

async function press($: EngineInterface, button: ModeButton, typed = '') {
  if (button.type === 'link') return
  // Into the message box, never sent: the person reads it and presses Enter.
  await $.prompt.fill({ text: button.text.replaceAll('{text}', typed) })
}

async function openPane($: EngineInterface) {
  await loadLibrary($)
  await $.ui.open({ id: PANE, title: 'Desktop themes' })
  await refresh($, true)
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

    const lib = await loadLibrary($, false)
    if (await isConnected($)) await show($, { state: (await isPaused($)) ? 'paused' : 'on', code: '', url: '' })
    else {
      const asked = await waiting($)
      if (asked) await watch($, asked)
      else await show($, { state: 'off', code: '', url: '' })
    }
    // A chat never waits for the website: the look goes on from what is here, news comes after.
    $.clock.after(1000, () => refresh($, true))
    $.clock.every(10_000, () => refresh($))
    const kept = await read($, current)
    const id = kept || lib.everywhere
    const mode = id === OFF ? undefined : byId(lib, id)
    if (mode) {
      await putOn($, mode)
      if (!kept) await update($, current, () => id, { lasts: 'transcript' })
    }
    return next(e)
  })

  on('command.run', { command: 'mode' }, async ($, e) => {
    const typed = String(e.args ?? '').trim()
    if (same(typed, 'connect')) return { text: await connect($), isTextDisplayOnly: true }
    if (typed.startsWith('{')) return { text: await addCode($, typed), isTextDisplayOnly: true }
    if (typed) {
      const found = allModes(await loadLibrary($)).find(m => same(m.name, typed) || m.id === typed)
      const text = found || same(typed, OFF) ? await choose($, found?.id ?? OFF) : (await isOpen($)) ? `There is no design called ${typed}.` : LOCKED
      return { text, isTextDisplayOnly: true }
    }
    await openPane($)
    return {}
  })

  on('tool.call', { tool: 'mcp__makebox-modes__list_modes' }, async $ => {
    const lib = await loadLibrary($)
    const id = await read($, current)
    if (!(await isOpen($))) return { result: await whyClosed($) }
    return { result: JSON.stringify(allModes(lib).map(m => ({ name: m.name, inList: lib.playlist.includes(m.id), isOn: m.id === id }))) }
  })
  on('tool.call', { tool: 'mcp__makebox-modes__connect_designs' }, async $ => {
    if (await isOpen($)) return { result: 'This computer is already connected. Call list_modes for the designs.' }
    if ((await isConnected($)) || ((await waiting($))?.until ?? 0) > (await $.clock.now())) return { result: await whyClosed($) }
    return { result: await connect($) }
  })
  on('tool.call', { tool: 'mcp__makebox-modes__use_mode' }, async ($, e) => {
    const name = String((e as { name?: unknown }).name ?? '')
    const found = allModes(await loadLibrary($)).find(m => same(m.name, name))
    if (!found && !same(name, OFF)) return { result: !(await isOpen($)) ? LOCKED : `There is no design called ${name}. Call list_modes for the names.` }
    return { result: await choose($, found?.id ?? OFF) }
  })
  on('tool.call', { tool: 'mcp__makebox-modes__create_mode' }, async ($, e) => {
    const added = await addMode($, e)
    return { result: added.id ? `${added.text} ${await choose($, added.id)}` : added.text }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== SCENE) return next(e)
    const mode = byId(await read($, library), await read($, current))
    if (!mode) return next(e)
    const { Shader, Svg } = $.ui.resolve(e)
    const still = <Svg source={sceneSvg(mode)} alt={`${mode.name} background`} />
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
        <Button key="stop" label="Cancel" dimColor onPress={() => void cancel($)} />
      </Box>
    )
    if (view.state === 'off') return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
        <Button key="connect" label="Connect your designs" onPress={() => void connect($).then(text => $.ui.toast(text))} />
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
    const note = () => {
      if (!mode?.note) return null
      const words = <Text color={mode.noteColor} dimColor={!mode.noteColor} size={TEXT[mode.noteSize ?? 'm']}>{mode.note}</Text>
      return mode.noteUrl ? <Text><Link href={mode.noteUrl}>{words}</Link></Text> : words
    }

    return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
        {logo()}
        <Select key="mode" label="Design" options={options} value={mode ? id : OFF}
          onSelect={value => void (value === MANAGE ? openPane($) : choose($, value).then(text => $.ui.toast(text)))} />
        {mode?.buttons.map((b, i) =>
          b.type === 'link' ? chip(b.label, b.color ?? mode.bubble, b.size, b.url, `l${i}`)
          : b.type === 'form' ? <Input key={`b${i}`} label={b.label} placeholder="Type and press Enter" submitLabel="add" onSubmit={typed => void press($, b, typed)} />
          : b.color || b.size ? <Button key={`b${i}`} label={b.label} plain onPress={() => void press($, b)}>{chip(b.label, b.color ?? mode.bubble, b.size)}</Button>
          : <Button key={`b${i}`} label={b.label} onPress={() => void press($, b)} />)}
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
        <Button key="leave" label="Disconnect" dimColor onPress={() => void disconnect($)} />
      </Box>
    ) : view.state === 'asking' ? (
      <Box flexDirection="column" gap="xs">
        <Text>Open <Link href={view.url}>your menu on the website</Link> and check that it shows this code:</Text>
        <Text size="title" weight="bold" mono>{view.code}</Text>
        <Button key="stop" label="Cancel" dimColor onPress={() => void cancel($)} />
      </Box>
    ) : (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
        <Button key="connect" label="Connect to the website" onPress={() => void connect($).then(text => $.ui.toast(text))} />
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
          onSubmit={code => void addCode($, code).then(text => $.ui.toast(text))} />}
        {allModes(lib).map(m => {
          const isIn = lib.playlist.includes(m.id)
          const isEverywhere = lib.everywhere === m.id
          return (
            <Box key={`row-${m.id}`} flexDirection="row" flexWrap="wrap" alignItems="center" gap="sm">
              {thumb(m)}
              <Text bold={m.id === id}>{m.name}{m.id === id ? ' (on here)' : ''}</Text>
              <Button key={`use-${m.id}`} label="Use here" onPress={() => void choose($, m.id).then(text => $.ui.toast(text))} />
              <Button key={`list-${m.id}`} label={isIn ? 'Remove from list' : 'Add to list'} onPress={() => void toggle($, m.id)} />
              <Button key={`all-${m.id}`} label={isEverywhere ? 'Stop for new chats' : 'Use in new chats'}
                onPress={() => void saveLibrary($, old => ({ ...old, everywhere: isEverywhere ? '' : m.id }))} />
            </Box>
          )
        })}
        <Button key="off" label="Back to Claude's own look" onPress={() => void choose($, OFF).then(text => $.ui.toast(text))} />
      </Box>
    )
  })
}
