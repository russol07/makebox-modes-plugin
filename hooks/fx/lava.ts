// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, dot, floor, fract, mix, picture, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2((uv.x - 0.5) * wide, uv.y)
  let sum: number = 0.0
  let lean: vec2 = vec2(0.0)
  for (let i = 0; i < 9; i++) {
    const h: number = hash(vec2(i, 31.0))
    const m: vec2 = vec2((fract(i * 0.618) - 0.5) * wide * 0.96 + 0.07 * sin(t * 0.13 + i * 2.0), 0.5 + 0.56 * sin(t * (0.05 + 0.045 * h) + i * 2.4))
    const q: vec2 = vec2((p.x - m.x) * 1.12, p.y - m.y)
    const w: number = (0.007 + 0.017 * h) / (dot(q, q) + 0.002)
    sum += w
    lean = vec2(lean + q * w)
  }
  const pool: number = 0.022 / (uv.y + 0.03) + 0.014 / (1.05 - uv.y)
  const v: number = sum + pool
  const side: vec2 = vec2(lean / (sum + 0.001))
  const inside: number = smoothstep(0.97, 1.03, v)
  let c: vec3 = vec3(mix(page, hueB, clamp(v * v * 0.6, 0.0, 0.7)))
  let wax: vec3 = vec3(mix(hueA, hueB, smoothstep(0.25, 0.95, 1.0 - uv.y + side.x * 1.5) * 0.55))
  wax = vec3(mix(wax, hueC, smoothstep(1.0, 5.5, v) * 0.42 + 0.5 * smoothstep(0.35, 1.0, uv.y) * smoothstep(1.0, 1.8, v)))
  wax = vec3(mix(wax, mix(hueC, vec3(1.0), 0.4), smoothstep(0.02, 0.16, side.y - side.x * 0.6) * (1.0 - smoothstep(1.0, 1.9, v)) * 0.7))
  return vec3(mix(c, wax, inside))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
