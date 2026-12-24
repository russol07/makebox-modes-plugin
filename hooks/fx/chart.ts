// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, clamp, dot, exp, floor, fract, length, max, min, mix, picture, res, scene, shader, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

const page = vec3(scene.sample(vec2(0.125, 0.005)).rgb)
const hueA = vec3(scene.sample(vec2(0.375, 0.005)).rgb)
const hueB = vec3(scene.sample(vec2(0.625, 0.005)).rgb)
const hueC = vec3(scene.sample(vec2(0.875, 0.005)).rgb)

const data = (x: number): number => {
  return scene.sample(vec2(x, 0.016)).r
}
const side = (x: number, row: number): number => {
  return scene.sample(vec2(x, 0.016 + 0.008 * row)).r
}
const hash = (q: vec2): number => {
  let a: vec3 = vec3(fract(vec3(q.x, q.y, q.x) * 0.1031))
  a = vec3(a + dot(a, vec3(a.y + 33.33, a.z + 33.33, a.x + 33.33)))
  return fract((a.x + a.y) * a.z)
}
const noise = (q: vec2): number => {
  const i: vec2 = vec2(floor(q))
  const f: vec2 = vec2(fract(q))
  const u: vec2 = vec2(f * f * (3.0 - 2.0 * f))
  const low: number = mix(hash(i), hash(vec2(i.x + 1.0, i.y)), u.x)
  const high: number = mix(hash(vec2(i.x, i.y + 1.0)), hash(vec2(i.x + 1.0, i.y + 1.0)), u.x)
  return mix(low, high, u.y)
}
const deeper = (k: number): vec3 => {
  return vec3(mix(page * k, page, smoothstep(0.35, 0.7, dot(page, vec3(0.3, 0.59, 0.11)))))
}
const mini = (uv: vec2, left: number, row: number): vec3 => {
  const q: vec2 = vec2((uv.x - left) / 0.26, (uv.y - 0.035) / 0.24)
  const box: number = smoothstep(0.0, 0.02, q.x) * smoothstep(1.0, 0.98, q.x) * smoothstep(0.0, 0.03, q.y) * smoothstep(1.0, 0.97, q.y)
  const core: number = smoothstep(0.015, 0.035, q.x) * smoothstep(0.985, 0.965, q.x) * smoothstep(0.02, 0.05, q.y) * smoothstep(0.98, 0.95, q.y)
  const gx: number = clamp((q.x - 0.07) / 0.84, 0.0, 1.0)
  const ly: number = 0.16 + clamp((side(gx, row) - 0.08) / 0.92, 0.0, 1.0) * 0.64
  const dy: number = q.y - ly
  const within: number = smoothstep(0.06, 0.07, q.x) * (1.0 - smoothstep(0.91, 0.92, q.x))
  const glow: number = exp(0.0 - abs(dy) * 95.0) + 0.22 * exp(0.0 - abs(dy) * 12.0) + smoothstep(ly - 0.6, ly, q.y) * (1.0 - smoothstep(0.0, 0.012, dy)) * 0.2
  const tip: number = exp(0.0 - length(vec2((q.x - 0.91) * 1.6, q.y - 0.16 - clamp((side(1.0, row) - 0.08) / 0.92, 0.0, 1.0) * 0.64)) * 34.0) * 1.3
  const lit: number = smoothstep(0.02, 0.06, side(0.5, row))
  return vec3((glow * within + tip + (box - core) * 0.35) * box * lit, box * lit, smoothstep(0.0 - 0.03, 0.03, side(1.0, row) - side(0.0, row)))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2((uv.x - 0.5) * wide, uv.y)
  const hz: number = 0.3
  const gx: number = clamp(uv.x / 0.94, 0.0, 1.0)
  const inside: number = 1.0 - smoothstep(0.94, 0.944, uv.x)
  const ly: number = hz + 0.1 + data(gx) * 0.42
  const head: number = hz + 0.1 + data(1.0) * 0.42
  const rise: number = smoothstep(0.0 - 0.03, 0.03, data(1.0) - data(0.0))
  const hue: vec3 = vec3(mix(hueB, hueA, rise))
  let c: vec3 = vec3(mix(mix(page, hue, 0.1), deeper(0.5), smoothstep(hz, 1.0, uv.y)))
  const sky: number = smoothstep(hz, hz + 0.02, uv.y)
  const rule: number = 1.0 - smoothstep(0.0, 0.0012, abs(fract((uv.y - hz - 0.1) / 0.105) - 0.5) * 0.105)
  c = vec3(c + mix(page, vec3(1.0), 0.5) * rule * 0.035 * sky)
  const bar: number = floor(gx * 48.0)
  const a: number = data(bar / 48.0)
  const b: number = data(min((bar + 1.0) / 48.0, 1.0))
  const low: number = hz + 0.1 + min(a, b) * 0.42 - 0.004
  const high: number = hz + 0.1 + max(a, b) * 0.42 + 0.004
  const side: number = abs(fract(gx * 48.0) - 0.5)
  const body: number = (1.0 - smoothstep(0.3, 0.34, side)) * smoothstep(low - 0.002, low, uv.y) * (1.0 - smoothstep(high, high + 0.002, uv.y))
  const wick: number = (1.0 - smoothstep(0.03, 0.07, side)) * smoothstep(low - 0.014, low - 0.012, uv.y) * (1.0 - smoothstep(high + 0.012, high + 0.014, uv.y))
  c = vec3(mix(c, mix(hueB, hueA, smoothstep(0.0 - 0.002, 0.002, b - a)), max(body, wick * 0.8) * 0.5 * inside * sky))
  const dy: number = uv.y - ly
  const line: number = exp(0.0 - abs(dy) * 170.0) + 0.28 * exp(0.0 - abs(dy) * 20.0)
  const fill: number = smoothstep(ly - 0.42, ly, uv.y) * (1.0 - smoothstep(0.0, 0.003, dy))
  c = vec3(c + mix(hue, hueC, 0.35) * (line * 0.9 + fill * 0.15) * inside * sky)
  const dash: number = (1.0 - smoothstep(0.0006, 0.0018, abs(uv.y - head))) * smoothstep(0.4, 0.5, fract(uv.x * 70.0))
  c = vec3(c + hueC * dash * 0.22)
  const d: number = length(vec2((uv.x - 0.94) * wide, uv.y - head))
  const beat: number = fract(t * 0.5)
  c = vec3(c + mix(hueC, vec3(1.0), 0.5) * (exp(0.0 - d * 130.0) * 1.2 + exp(0.0 - abs(d - 0.05 * beat) * 260.0) * (1.0 - beat) * 0.7))
  const depth: number = 0.1 / max(hz - uv.y, 0.001)
  const gridx: number = 0.5 - abs(fract(p.x * depth * 3.0) - 0.5)
  const gridz: number = 0.5 - abs(fract(depth * 2.5 + t * 0.25) - 0.5)
  const grid: number = max(1.0 - smoothstep(0.0, 0.003 + 0.012 * depth, gridx), 1.0 - smoothstep(0.0, 0.004 + 0.06 * depth * depth, gridz))
  const ground: number = 1.0 - smoothstep(hz - 0.003, hz, uv.y)
  c = vec3(mix(c, deeper(0.35), ground))
  c = vec3(c + mix(hue, hueC, 0.2) * grid * exp(0.0 - depth * 0.55) * ground * 0.55)
  const mirror: number = hz * 2.0 - uv.y - ly
  c = vec3(c + hue * (exp(0.0 - abs(mirror) * 45.0) * 0.3 + smoothstep(0.0 - 0.3, 0.0, mirror) * (1.0 - smoothstep(0.0, 0.004, mirror)) * 0.06) * ground * inside * exp(0.0 - (hz - uv.y) * 5.0))
  const m1: vec3 = vec3(mini(uv, 0.02, 1.0))
  const m2: vec3 = vec3(mini(uv, 0.72, 2.0))
  c = vec3(mix(c, deeper(0.3), max(m1.y, m2.y) * 0.72))
  return vec3(c + mix(mix(hueB, hueA, m1.z), hueC, 0.25) * m1.x * 0.9 + mix(mix(hueB, hueA, m2.z), hueC, 0.25) * m2.x * 0.9)
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
