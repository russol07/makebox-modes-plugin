// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, cos, dot, floor, fract, length, mix, picture, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2(uv.x * wide, uv.y)
  const q: vec2 = vec2(turn2(vec2(p * 38.0), 0.5))
  const m: vec2 = vec2(turn2(vec2(floor(q) + 0.5), 0.0 - 0.5) / 38.0)
  const s: number = t * 0.16
  const wave: number = 0.5 + 0.5 * sin(m.x * 3.1 + 1.6 * sin(m.y * 2.7 + s) + s * 1.3)
  const swell: number = cloud(vec2(m * 1.5 + s * 0.35))
  const corner: number = smoothstep(0.02, 1.05, length(vec2((m.x / wide - 0.32) * 1.2, m.y - 0.62)) * 1.35)
  const v: number = clamp((wave * 0.55 + swell * 0.75 - 0.16) * corner, 0.0, 1.0)
  const size: number = 0.05 + 0.43 * smoothstep(0.08, 0.85, v)
  const d: number = length(vec2(fract(q) - 0.5))
  const dot1: number = 1.0 - smoothstep(size - 0.045, size + 0.045, d)
  const base: vec3 = vec3(mix(page, hueB, smoothstep(0.3, 1.0, v) * 0.28))
  let hue: vec3 = vec3(mix(mix(page, hueB, 0.6), hueB, smoothstep(0.05, 0.4, v)))
  hue = vec3(mix(hue, hueA, smoothstep(0.35, 0.68, v)))
  hue = vec3(mix(hue, hueC, smoothstep(0.62, 0.84, v)))
  return vec3(mix(base, hue, dot1 * smoothstep(0.02, 0.2, v)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
