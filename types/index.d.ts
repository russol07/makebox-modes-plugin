export type Hex = `#${string}`
export type Size = 's' | 'm' | 'l'
export type ModeButton =
  | { type: 'link'; label: string; url: string; color?: Hex; size?: Size }
  | { type: 'prompt'; label: string; text: string; color?: Hex; size?: Size }
  | { type: 'form'; label: string; text: string }
export type Scene = 'horizon' | 'aurora' | 'sea' | 'glass' | 'liquid' | 'silk' | 'neural' | 'rays' | 'grain' | 'smoke'
  | 'blackhole' | 'spiral' | 'planet' | 'synth' | 'skyline' | 'peaks' | 'winter' | 'newyear' | 'sakura' | 'bokeh' | 'window' | 'reef' | 'chrome' | 'contour' | 'halftone' | 'lava' | 'ornaments' | 'warp' | 'market'
  | 'photo' | 'none'
export type SoundName = 'off' | 'soft' | 'bells' | 'arcade' | 'rain' | 'sea'
export type Font = 'sans' | 'serif' | 'mono' | 'cursive'
/** A live block in the row above the message box. */
export type Live = 'btc' | 'eth' | 'sol' | 'spx' | 'tsla' | 'nvda' | 'newyear'
/** The last prices the website gave, by block. */
export type Ticks = { [key: string]: { price: number; change: number } }
export type Mode = {
  id: string; name: string; page: Hex; text: Hex; accent: Hex; accent2: Hex; accent3: Hex; bubble: Hex
  scene: Scene; sound: SoundName; font: Font; radius: number; note: string; logo: string; buttons: ModeButton[]
  photo?: string; live?: Live[]; noteUrl?: string; noteColor?: Hex; noteSize?: Size
}
/** own: made by the person; ready: ours, sent by the website while the plan is active. */
export type Library = { own: Mode[]; ready: Mode[]; playlist: string[]; everywhere: string }

/** What the pane shows of the connection to the website. */
export type SyncView = { state: 'off' | 'asking' | 'on' | 'paused'; code: string; url: string }

declare module 'claude-code' {
  interface PluginState {
    'makebox-modes': { current: Shaped<string>; library: Shaped<Library>; sync: Shaped<SyncView>; ticks: Shaped<Ticks> }
  }
}
