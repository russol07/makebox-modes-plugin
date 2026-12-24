// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { atan, clamp, cos, dot, exp, floor, fract, length, mix, picture, pow, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
  const o: vec2 = vec2((uv.x - 0.6) * wide, uv.y - 0.6)
  const p: vec2 = vec2(turn2(o, 0.0 - 0.5))
  const q: vec2 = vec2(p.x, p.y * 2.0)
  const r: number = length(q)
  const a: number = atan(q.y, q.x)
  const wind: number = 11.0 * pow(r + 0.02, 0.42) - t * 0.05
  const swirl: vec2 = vec2(turn2(q, wind * 0.5))
  const dust: number = cloud(vec2(swirl * 7.0))
  const arm: number = pow(0.5 + 0.5 * cos(2.0 * a + wind * 1.0 + dust * 2.2), 1.7)
  const body: number = exp(0.0 - r * 3.1) * 1.5
  const glow: number = body * (0.16 + arm * (0.45 + 0.9 * dust))
  const core: number = exp(0.0 - r * 12.0)
  const sky: number = stars(vec2(o * 24.0), t) + 0.7 * stars(vec2(o * 44.0 + 7.0), t)
  const seeds: number = stars(vec2(swirl * 34.0), t) * body * arm * 1.6
  let c: vec3 = vec3(mix(deeper(0.75), hueB, smoothstep(0.4, 0.95, cloud(vec2(o * 1.4 + 8.0))) * 0.22))
  c = vec3(mix(c, hueB, clamp(glow * 1.25, 0.0, 1.0)))
  c = vec3(mix(c, hueA, clamp(glow * glow * 1.5, 0.0, 0.9)))
  c = vec3(mix(c, mix(hueC, vec3(1.0), 0.35), clamp(core * 1.35 + glow * glow * glow * 0.35, 0.0, 1.0)))
  return vec3(c + mix(hueC, vec3(1.0), 0.5) * clamp(sky * 0.65 + seeds, 0.0, 1.0))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
