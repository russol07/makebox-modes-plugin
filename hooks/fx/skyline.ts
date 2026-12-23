// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, clamp, dot, exp, floor, fract, length, max, mix, picture, pow, res, scene, shader, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

const page = vec3(scene.sample(vec2(0.125, 0.005)).rgb)
const hueA = vec3(scene.sample(vec2(0.375, 0.005)).rgb)
const hueB = vec3(scene.sample(vec2(0.625, 0.005)).rgb)
const hueC = vec3(scene.sample(vec2(0.875, 0.005)).rgb)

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
const tower = (x: number, y: number, size: number, low: number, high: number, seed: number): vec2 => {
  const cell: number = floor(x * size)
  const f: number = fract(x * size)
  const h: number = low + high * pow(hash(vec2(cell, seed)), 1.6)
  const slim: number = 0.03 + 0.12 * hash(vec2(cell, seed + 3.0))
  const body: number = smoothstep(slim, slim + 0.01, f) * (1.0 - smoothstep(1.0 - slim, 1.01 - slim, f)) * (1.0 - smoothstep(h - 0.001, h + 0.001, y))
  const mast: number = (1.0 - smoothstep(0.012, 0.02, abs(f - 0.5))) * (1.0 - smoothstep(h + 0.03, h + 0.035, y)) * smoothstep(0.75, 0.8, hash(vec2(cell, seed + 5.0)))
  const wx: number = f * floor(6.0 + 5.0 * hash(vec2(cell, seed + 1.0)))
  const wy: number = y * 1.6 * size * 7.0
  const lit: number = smoothstep(0.58, 0.62, hash(vec2(floor(wx) + cell * 13.0, floor(wy) + seed)))
  const pane: number = smoothstep(0.18, 0.26, fract(wx)) * (1.0 - smoothstep(0.74, 0.82, fract(wx))) * smoothstep(0.25, 0.33, fract(wy)) * (1.0 - smoothstep(0.7, 0.78, fract(wy)))
  return vec2(max(body, mast), lit * pane * body * (1.0 - smoothstep(h - 0.02, h - 0.012, y)))
}
const town = (x: number, y: number, t: number): vec3 => {
  let c: vec3 = vec3(mix(hueB, page, smoothstep(0.0, 0.62, y)))
  c = vec3(mix(c, hueA, exp(0.0 - y * 6.5) * 0.55))
  c = vec3(mix(c, hueC, exp(0.0 - length(vec2(x - 0.42, y - 0.55)) * 7.0) * 0.35))
  c = vec3(mix(c, mix(hueC, vec3(1.0), 0.4), 1.0 - smoothstep(0.052, 0.055, length(vec2(x - 0.42, y - 0.55)))))
  const a: vec2 = vec2(tower(x + 4.0 + t * 0.0012, y, 13.0, 0.1, 0.34, 1.0))
  c = vec3(mix(c, mix(page, hueB, 0.55), a.x * 0.85))
  c = vec3(mix(c, hueA, a.y * 0.5))
  const b: vec2 = vec2(tower(x + 9.0 + t * 0.002, y, 8.0, 0.06, 0.3, 2.0))
  c = vec3(mix(c, mix(deeper(0.8), hueB, 0.2), b.x))
  c = vec3(mix(c, mix(hueA, hueC, 0.45), b.y * 0.85))
  const d: vec2 = vec2(tower(x + 2.0 + t * 0.003, y, 5.0, 0.02, 0.2, 3.0))
  c = vec3(mix(c, deeper(0.5), d.x))
  return vec3(mix(c, hueC, d.y * 0.95))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const x: number = (uv.x - 0.5) * wide
  const y: number = uv.y - 0.3
  const down: number = max(0.0 - y, 0.0)
  const n: number = noise(vec2(x * 9.0, down * 90.0 + t * 0.5)) - 0.5
  const h: number = max(y, 0.0) + down * 1.15
  const c: vec3 = vec3(town(x + n * 0.05 * smoothstep(0.0, 0.1, down), h, t))
  const wet: vec3 = vec3(mix(c * 0.62, deeper(0.6), smoothstep(0.0, 0.3, down) * 0.8))
  return vec3(mix(wet, c, smoothstep(0.0 - 0.001, 0.001, y)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
