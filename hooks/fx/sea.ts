// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, clamp, dot, exp, floor, fract, length, max, mix, picture, res, scene, shader, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const sky = (x: number, y: number): vec3 => {
  const d: number = length(vec2(x, (y - 0.035) * 1.15))
  const low: vec3 = vec3(mix(hueA, hueB, smoothstep(0.0, 0.2, y)))
  const all: vec3 = vec3(mix(low, page, smoothstep(0.1, 0.5, y)))
  const glow: vec3 = vec3(mix(all, hueC, exp(0.0 - d * 4.2) * 0.75))
  return vec3(mix(glow, mix(hueC, vec3(1.0), 0.5), 1.0 - smoothstep(0.082, 0.088, d)))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const x: number = (uv.x - 0.5) * wide
  const y: number = uv.y - 0.44
  const far: number = 0.09 / (abs(y) + 0.012)
  const q: vec2 = vec2(x * far * 3.2, far * 6.0 + t * 0.16)
  const n: number = noise(vec2(q.x * 1.1 + t * 0.05, q.y * 2.6)) * 0.6 + noise(vec2(q.x * 2.7 - t * 0.07, q.y * 5.5 + 3.0)) * 0.4 - 0.5
  const down: number = abs(y)
  const seen: vec3 = vec3(sky(x + n * 0.16 * (0.4 + down * 2.0), down * 0.85 + abs(n) * 0.12))
  const path: number = exp(0.0 - x * x / (0.006 + down * 0.05)) * smoothstep(0.02, 0.3, n) * (1.0 - smoothstep(0.1, 0.46, down))
  const water: vec3 = vec3(mix(seen * 0.8, deeper(0.7), smoothstep(0.0, 0.42, down) * 0.72))
  const lit: vec3 = vec3(mix(water, mix(hueC, vec3(1.0), 0.4), clamp(path * 0.95, 0.0, 1.0)))
  return vec3(mix(lit, sky(x, max(y, 0.0)), smoothstep(0.0 - 0.0015, 0.0015, y)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
