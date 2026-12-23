// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, dot, exp, floor, fract, length, max, min, mix, picture, res, scene, shader, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const deeper = (k: number): vec3 => {
  return vec3(mix(page * k, page, smoothstep(0.35, 0.7, dot(page, vec3(0.3, 0.59, 0.11)))))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2((uv.x - 0.5) * wide, uv.y)
  const d: number = length(vec2(p.x, p.y + 1.62)) - 1.98
  const sway: number = 0.75 + 0.35 * cloud(vec2(p.x * 1.6 + t * 0.05, t * 0.04))
  const near: number = exp(0.0 - max(d, 0.0) * 34.0)
  const mid: number = exp(0.0 - max(d, 0.0) * 9.0)
  const far: number = exp(0.0 - max(d, 0.0) * 2.7)
  const focus: number = exp(0.0 - p.x * p.x * 1.5)
  const out: number = smoothstep(0.0 - 0.004, 0.004, d)
  let c: vec3 = vec3(mix(page, hueB, clamp(far * 0.85 * sway * (0.35 + 0.65 * focus), 0.0, 1.0)))
  c = vec3(mix(c, hueA, clamp(mid * sway * (0.25 + 0.75 * focus), 0.0, 1.0)))
  c = vec3(mix(c, mix(hueC, vec3(1.0), 0.55), clamp(near * focus * 1.1, 0.0, 1.0)))
  const inside: vec3 = vec3(mix(deeper(0.55), hueB, exp(min(d, 0.0) * 13.0) * 0.4 * focus))
  return vec3(mix(inside, c, out))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
