import type { Hex, Mode, Scene } from '../types'

export const SCENES: readonly Scene[]
export function sceneSvg(mode: Mode, isStill?: boolean, points?: number[], sides?: number[][]): string
export const PHOTO: { columns: number; rows: number; colors: number }
export function isPhoto(value: unknown): value is string
export function readPhoto(value: string): { colors: Hex[]; dots: number[] }
export function writePhoto(photo: { colors: Hex[]; dots: number[] }): string
