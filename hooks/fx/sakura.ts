// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, atan, clamp, cos, dot, exp, floor, fract, length, max, mix, picture, pow, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const petals = (p: vec2, t: number, size: number, speed: number): vec2 => {
  const q: vec2 = vec2(p.x * size + t * speed * 0.45 + 0.4 * sin(p.y * 2.4 + t * 0.4 + size), p.y * size + t * speed)
  const i: vec2 = vec2(floor(q))
  const h: number = hash(vec2(i + size))
  const o: vec2 = vec2((h - 0.5) * 0.45, (hash(vec2(i + 31.7 + size)) - 0.5) * 0.45)
  const f: vec2 = vec2(turn2(vec2(fract(q) - 0.5 - o), t * (0.3 + 0.4 * h) + h * 40.0))
  const flip: number = 1.5 + 0.9 * sin(t * 0.7 + h * 20.0)
  const d: number = length(vec2(f.x * (1.0 + 1.6 * max(f.y, 0.0)), f.y * flip))
  return vec2((1.0 - smoothstep(0.13, 0.155, d)) * smoothstep(0.36, 0.4, h), h)
}
const bloom = (p: vec2, size: number, turn: number): vec2 => {
  const r: number = length(p) / size
  const a: number = atan(p.y, p.x) + turn
  const lobe: number = abs(cos(a * 2.5))
  const edge: number = 0.4 + 0.6 * pow(lobe, 0.55) - 0.1 * smoothstep(0.94, 1.0, lobe)
  return vec2(1.0 - smoothstep(edge - 0.035, edge, r), r + 0.32 * (1.0 - lobe))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2(uv.x * wide, uv.y)
  let c: vec3 = vec3(mix(hueB, page, smoothstep(0.0, 0.75, uv.y + 0.22 * cloud(vec2(p * 1.2 + t * 0.02)))))
  c = vec3(mix(c, hueC, exp(0.0 - length(vec2(p.x - wide * 0.82, p.y - 0.86)) * 2.3) * 0.75))
  c = vec3(mix(c, hueA, exp(0.0 - length(vec2(p.x - 0.1, p.y - 0.05)) * 2.2) * 0.35))
  const far: vec2 = vec2(petals(p, t, 11.0, 0.3))
  c = vec3(mix(c, mix(hueA, page, 0.45), far.x * 0.55))
  const sway: number = 0.008 * sin(t * 0.5)
  const bough: number = 0.985 - 0.2 * p.x - 0.12 * p.x * p.x + 0.022 * sin(p.x * 9.0) + sway * p.x * 2.0
  const thick: number = 0.02 * (1.0 - smoothstep(0.0, 0.95, p.x)) + 0.002
  const twig: number = (1.0 - smoothstep(thick, thick + 0.003, abs(p.y - bough))) * (1.0 - smoothstep(0.86, 0.94, p.x))
  c = vec3(mix(c, mix(vec3(0.24, 0.13, 0.13), hueA, 0.18), twig))
  for (let i = 0; i < 14; i++) {
    const h: number = hash(vec2(i, 3.0))
    const x: number = 0.03 + i * 0.066
    const m: vec2 = vec2(x, 0.985 - 0.2 * x - 0.12 * x * x + 0.022 * sin(x * 9.0) + sway * x * 2.0 + (h - 0.6) * 0.17)
    const b: vec2 = vec2(bloom(vec2(p - m), 0.05 + 0.034 * hash(vec2(i, 8.0)), h * 6.0))
    const leaf: vec3 = vec3(mix(hueA * vec3(0.9, 0.55, 0.68), mix(hueA, vec3(1.0), 0.3), smoothstep(0.1, 0.7, b.y)))
    c = vec3(mix(c, mix(leaf, vec3(0.98, 0.8, 0.36), 1.0 - smoothstep(0.09, 0.14, length(vec2(p - m)) / 0.06)), b.x))
  }
  const near: vec2 = vec2(petals(p, t, 5.0, 0.26))
  return vec3(mix(c, mix(mix(hueA, vec3(1.0), 0.45), hueA, near.y * 0.6), near.x * 0.92))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
