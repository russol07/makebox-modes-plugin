// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, atan, clamp, cos, dot, exp, floor, fract, length, max, mix, picture, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const cloud = (q: vec2): number => {
  return 0.55 * noise(q) + 0.28 * noise(vec2(q * 2.1 + 7.3)) + 0.17 * noise(vec2(q * 4.3 + 1.7))
}
const turn2 = (q: vec2, a: number): vec2 => {
  return vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y)
}
const deeper = (k: number): vec3 => {
  return vec3(mix(page * k, page, smoothstep(0.35, 0.7, dot(page, vec3(0.3, 0.59, 0.11)))))
}
const stars = (q: vec2, t: number): number => {
  const i: vec2 = vec2(floor(q))
  const h: number = hash(i)
  const o: vec2 = vec2((hash(vec2(i + 17.3)) - 0.5) * 0.7, (hash(vec2(i + 41.7)) - 0.5) * 0.7)
  const d: number = length(vec2(fract(q) - 0.5 - o))
  const dot1: number = 1.0 - smoothstep(0.0, 0.03 + 0.08 * h * h, d)
  return dot1 * smoothstep(0.45, 1.0, h) * (0.78 + 0.22 * sin(t * 0.7 + h * 40.0))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const o: vec2 = vec2((uv.x - 0.66) * wide, uv.y - 0.62)
  const p: vec2 = vec2(turn2(o, 0.28))
  const r: number = length(p)
  const bent: vec2 = vec2(o * (1.0 + 0.05 / (r * r + 0.03)))
  const sky: number = stars(vec2(bent * 26.0), t) + 0.7 * stars(vec2(bent * 47.0 + 5.0), t)
  const dust: number = smoothstep(0.35, 0.9, cloud(vec2(o * 1.6 + 3.0)))
  let c: vec3 = vec3(mix(deeper(0.7), hueB, dust * 0.28))
  c = vec3(c + mix(hueC, vec3(1.0), 0.5) * sky * 0.7)
  const q: vec2 = vec2(p.x, p.y * 4.4)
  const e: number = length(q)
  const a: number = atan(q.y, q.x) - t * 0.22
  const band: number = noise(vec2(e * 30.0 + 1.6 * cos(a), 4.0 + 1.6 * sin(a))) * 0.6 + noise(vec2(e * 62.0 + 2.6 * cos(a + 1.0), 9.0 + 2.6 * sin(a + 1.0))) * 0.4
  const side: number = 1.0 - 0.62 * p.x / (r + 0.06)
  const disc: number = smoothstep(0.19, 0.25, e) * exp(0.0 - max(e - 0.22, 0.0) * 4.2) * (0.42 + 0.95 * band) * side
  const ring: number = exp(0.0 - abs(r - 0.172) * 70.0) * (0.75 + 0.35 * side)
  const over: number = exp(0.0 - abs(r - 0.215) * 24.0) * smoothstep(0.0 - 0.04, 0.12, p.y) * (0.45 + 0.7 * noise(vec2(r * 60.0, 2.0))) * side
  const haze: number = exp(0.0 - max(r - 0.16, 0.0) * 4.6) * 0.4
  c = vec3(mix(c, hueB, clamp(haze, 0.0, 1.0)))
  const open: number = smoothstep(0.155, 0.166, r)
  c = vec3(c * open)
  const front: number = max(open, 1.0 - smoothstep(0.0 - 0.012, 0.006, p.y))
  const v: number = max(ring * open, max(over * open, disc * front))
  c = vec3(mix(c, hueA, smoothstep(0.02, 0.55, v)))
  c = vec3(mix(c, hueC, smoothstep(0.45, 1.05, v)))
  return vec3(mix(c, vec3(1.0), smoothstep(1.0, 1.7, v) * 0.85))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
