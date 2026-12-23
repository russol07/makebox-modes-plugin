// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, clamp, dot, exp, floor, fract, length, max, min, mix, picture, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const flakes = (p: vec2, t: number, size: number, speed: number): number => {
  const q: vec2 = vec2(p.x * size + 0.35 * sin(p.y * 3.0 + t * 0.35 + size) + t * 0.05, p.y * size + t * speed)
  const i: vec2 = vec2(floor(q))
  const h: number = hash(vec2(i + size))
  const o: vec2 = vec2((h - 0.5) * 0.6, (hash(vec2(i + 23.1 + size)) - 0.5) * 0.6)
  const d: number = length(vec2(fract(q) - 0.5 - o))
  return (1.0 - smoothstep(0.02, 0.05 + 0.09 * h, d)) * smoothstep(0.25, 0.5, h)
}
const pines = (x: number, y: number, size: number, high: number, seed: number): number => {
  const cell: number = floor(x * size)
  const h: number = hash(vec2(cell, seed))
  const mid: number = 0.5 + (hash(vec2(cell + 9.0, seed)) - 0.5) * 0.2
  const top: number = high * (0.55 + 0.45 * h)
  const down: number = top - y
  const saw: number = fract(down / top * 6.0)
  const half1: number = down / top * min(top * 0.27, 0.35 / size) * (0.72 + 0.42 * saw) * smoothstep(0.0, 0.01, down)
  const away: number = abs(fract(x * size) - mid) / size
  return (1.0 - smoothstep(half1 - 0.002, half1 + 0.002, away)) * smoothstep(0.0, 0.004, down)
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const x: number = (uv.x - 0.5) * wide
  const y: number = uv.y
  const d: number = length(vec2(x + 0.48, y - 0.78))
  let c: vec3 = vec3(mix(hueB, page, smoothstep(0.28, 0.95, y)))
  const veil: number = cloud(vec2(x * 1.3 + t * 0.03, t * 0.02))
  const h: number = y - 0.5 - 0.3 * veil
  c = vec3(mix(c, hueA, smoothstep(0.0, 0.05, h) * exp(0.0 - max(h, 0.0) * 6.0) * (0.35 + 0.65 * noise(vec2(x * 11.0 + t * 0.1, 2.0))) * 0.7))
  c = vec3(mix(c, hueC, exp(0.0 - d * 6.0) * 0.5))
  c = vec3(mix(c, mix(hueC, vec3(1.0), 0.6), 1.0 - smoothstep(0.058, 0.062, d)))
  const snow1: vec3 = vec3(mix(hueC, hueB, 0.55))
  const g1: number = 0.32 + 0.07 * noise(vec2(x * 2.0, 1.0))
  c = vec3(mix(c, mix(hueB, page, 0.35), max(pines(x + 3.0, y - g1 + 0.02, 17.0, 0.15, 1.0), 1.0 - smoothstep(g1 - 0.002, g1 + 0.002, y))))
  const g2: number = 0.22 + 0.08 * noise(vec2(x * 1.6 + 5.0, 2.0))
  c = vec3(mix(c, mix(hueB, page, 0.7), pines(x + 7.0, y - g2 + 0.02, 10.0, 0.25, 2.0)))
  c = vec3(mix(c, mix(snow1, page, 0.35), 1.0 - smoothstep(g2 - 0.002, g2 + 0.002, y)))
  const g3: number = 0.07 + 0.08 * noise(vec2(x * 1.9 + 9.0, 3.0))
  c = vec3(mix(c, deeper(0.55), pines(x + 1.0, y - g3 + 0.02, 5.0, 0.42, 3.0) * smoothstep(0.42, 0.43, abs(floor(x * 5.0) + 0.5) / 5.0 / wide * 2.0)))
  c = vec3(mix(c, mix(snow1, vec3(1.0), 0.12), 1.0 - smoothstep(g3 - 0.002, g3 + 0.002, y)))
  const p: vec2 = vec2(x, y)
  const fall: number = flakes(p, t, 26.0, 0.8) * 0.5 + flakes(p, t, 15.0, 0.62) * 0.7 + flakes(p, t, 8.0, 0.46) * 0.75
  return vec3(mix(c, mix(hueC, vec3(1.0), 0.75), clamp(fall, 0.0, 0.9)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
