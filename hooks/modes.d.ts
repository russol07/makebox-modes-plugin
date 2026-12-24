import type { Font, Hex, Live, Mode, SoundName } from '../types'

export const SOUNDS: readonly SoundName[]
export const FONTS: readonly Font[]
export function surfaces(mode: Mode): Record<'surface-0' | 'surface-1' | 'surface-2' | 'surface-3' | 'text-primary' | 'text-secondary' | 'text-muted', Hex>
export function cleanMode(raw: unknown): { mode: Mode; error?: undefined } | { mode?: undefined; error: string }
export function soundOf(name: SoundName): any
export function cleanUrl(raw: unknown): string
export const LIVE: readonly Live[]
export function liveWords(key: Live, tick: { price: number; change: number } | undefined, now: number): { name: string; value: string; move?: string; isUp?: boolean }
export function inkOn(color: string): Hex
