// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, clamp, dot, floor, fract, length, mix, picture, res, scene, shader, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const land = (q: vec2, s: number): number => {
  return cloud(vec2(q + s)) * 0.75 + 0.25 * noise(vec2(q * 0.6 - s + 9.0))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const s: number = t * 0.012
  const p: vec2 = vec2(uv.x * wide * 1.5, uv.y * 1.5)
  const h: number = land(p, s)
  const dx: number = land(vec2(p.x + 0.006, p.y), s) - h
  const dy: number = land(vec2(p.x, p.y + 0.006), s) - h
  const steep: number = length(vec2(dx, dy)) / 0.006
  const v: number = h * 20.0
  const wide1: number = 0.0019 * steep * 20.0 + 0.004
  const line1: number = 1.0 - smoothstep(wide1 * 0.45, wide1 * 1.5, abs(fract(v) - 0.5))
  const v5: number = h * 4.0
  const wide5: number = 0.0034 * steep * 4.0 + 0.002
  const line5: number = 1.0 - smoothstep(wide5 * 0.5, wide5 * 1.4, abs(fract(v5 + 0.1) - 0.5))
  const step1: number = floor(v + 0.5) / 20.0
  let c: vec3 = vec3(mix(page, hueB, smoothstep(0.42, 0.95, step1) * 0.62))
  c = vec3(mix(c, hueA, smoothstep(0.6, 0.88, step1) * 0.4))
  const sun: number = clamp(0.5 + (dy - dx) * 26.0, 0.0, 1.0)
  c = vec3(mix(c, mix(page, hueC, 0.3), sun * 0.16))
  c = vec3(mix(c, mix(hueB, hueA, smoothstep(0.35, 0.75, h)), line1 * 0.5))
  return vec3(mix(c, mix(hueA, hueC, smoothstep(0.55, 0.8, h)), line5 * 0.85))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
