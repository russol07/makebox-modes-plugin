import type { Font, Hex, Mode, SoundName } from '../types'

export const SOUNDS: readonly SoundName[]
export const FONTS: readonly Font[]
export function surfaces(mode: Mode): Record<'surface-0' | 'surface-1' | 'surface-2' | 'surface-3' | 'text-primary' | 'text-secondary' | 'text-muted', Hex>
export function cleanMode(raw: unknown): { mode: Mode; error?: undefined } | { mode?: undefined; error: string }
export function soundOf(name: SoundName): any
export function cleanUrl(raw: unknown): string
export function inkOn(color: string): Hex
