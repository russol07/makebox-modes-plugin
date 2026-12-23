import type { EngineInterface, ThemeSetArgs, ThemeSound } from 'claude-code'

import { makeColors } from './make-colors.js'
import { isDark, mix } from './color.js'
import { soundOf, surfaces } from './modes.js'
import type { Mode } from '../types'

export const SCENE = 'makebox-mode'

/** The mode as one theme, and the lines that would stop the app painting it. */
export function lookOf(mode: Mode): { look: ThemeSetArgs; blocked: string[] } {
  const scheme = isDark(mode.page) ? 'dark' : 'light'
  const { theme, problems } = makeColors({
    label: mode.name,
    only: scheme,
    roles: { accent: mode.accent },
    [scheme]: { gray: { anchors: surfaces(mode) } },
  })
  const card = { radius: mode.radius, padding: 14 }
  const look: ThemeSetArgs = {
    colors: theme,
    overrideColorScheme: scheme,
    backdrop: mode.scene === 'none'
      ? { color: mode.page }
      : { scene: SCENE, glass: { blur: 18, tint: mode.page, opacity: 0.72 } },
    style: {
      Text: { fontFamily: [mode.font] },
      Heading: { fontFamily: [mode.font] },
      UserMessage: { ...card, backgroundColor: mode.bubble },
      AssistantMessage: { ...card, backgroundColor: mix(mode.page, '#ffffff', scheme === 'dark' ? 0.035 : 0.4), color: mode.text },
      ToolUse: { radius: Math.min(mode.radius, 12), paddingX: 10, backgroundColor: mix(mode.page, '#ffffff', scheme === 'dark' ? 0.035 : 0.4), color: mode.text },
    },
  }
  const sound = soundOf(mode.sound) as ThemeSound | undefined
  if (sound) look.sound = sound

  return { look, blocked: problems.filter(line => line.startsWith("Desktop won't paint")) }
}

/** Puts the look on this chat. An older app that knows no sound or style gets the rest. */
export async function putOn($: EngineInterface, mode: Mode): Promise<string | undefined> {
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
