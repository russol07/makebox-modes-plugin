// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, dot, floor, fract, length, min, mix, picture, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2(uv.x * wide, uv.y)
  const s: number = t * 0.06
  const wave: number = 0.32 * cloud(vec2(p * 1.3 + s)) + 0.12 * sin(p.x * 1.7 + s * 3.0)
  const d1: number = length(vec2(p.x - 0.05, p.y + 0.05)) + wave
  const d2: number = length(vec2(p.x - wide, p.y - 1.05)) + wave
  const d: number = min(d1, d2 * 1.05)
  const g: number = (hash(vec2(floor(p * 640.0))) - 0.5) * 0.34
  const v: number = 1.0 - smoothstep(0.18, 1.12, d + g * (0.35 + d * 0.5))
  let c: vec3 = vec3(mix(page, hueB, smoothstep(0.0, 0.38, v)))
  c = vec3(mix(c, hueA, smoothstep(0.32, 0.68, v)))
  return vec3(mix(c, hueC, smoothstep(0.66, 1.0, v)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
