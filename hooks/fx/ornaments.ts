// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, atan, clamp, dot, exp, floor, fract, length, max, mix, picture, pow, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const flakes = (p: vec2, t: number, size: number, speed: number): number => {
  const q: vec2 = vec2(p.x * size + 0.35 * sin(p.y * 3.0 + t * 0.35 + size) + t * 0.05, p.y * size + t * speed)
  const i: vec2 = vec2(floor(q))
  const h: number = hash(vec2(i + size))
  const o: vec2 = vec2((h - 0.5) * 0.6, (hash(vec2(i + 23.1 + size)) - 0.5) * 0.6)
  const d: number = length(vec2(fract(q) - 0.5 - o))
  return (1.0 - smoothstep(0.02, 0.05 + 0.09 * h, d)) * smoothstep(0.25, 0.5, h)
}
const glows = (p: vec2, t: number, size: number, seed: number): vec3 => {
  const q: vec2 = vec2(p.x * size + seed * 3.7 + 0.03 * t, p.y * size + seed * 1.3)
  const i: vec2 = vec2(floor(q))
  const h: number = hash(vec2(i + seed))
  const o: vec2 = vec2((h - 0.5) * 0.3, (hash(vec2(i + 9.1 + seed)) - 0.5) * 0.3)
  const d: number = length(vec2(fract(q) - 0.5 - o))
  const rad: number = 0.14 + 0.16 * hash(vec2(i + 3.3 + seed))
  const disc: number = (1.0 - smoothstep(rad - 0.03, rad, d)) * (0.5 + 0.5 * smoothstep(rad - 0.1, rad - 0.02, d))
  const lit: number = smoothstep(0.42, 0.56, h) * (0.62 + 0.38 * sin(t * 0.8 + h * 50.0))
  const hue: vec3 = vec3(mix(hueA, hueC, smoothstep(0.35, 0.5, fract(h * 13.0))))
  return vec3(hue * disc * lit)
}
const orb = (q: vec2, r: number, hue: vec3, t: number): vec3 => {
  const n: vec2 = vec2(clamp(q / r, 0.0 - 1.0, 1.0))
  const z: number = pow(max(1.0 - dot(n, n), 0.0), 0.5)
  const lit: number = clamp(0.6 * n.y - 0.5 * n.x + 0.62 * z, 0.0, 1.0)
  const shine: number = pow(clamp(0.334 * n.y - 0.278 * n.x + 0.901 * z, 0.0, 1.0), 70.0)
  const rim: number = pow(1.0 - z, 3.0)
  const env: vec3 = vec3(glows(vec2(n * z * 0.9 + 0.3), t, 3.0, 5.0) + glows(vec2(n * z * 1.6 - 0.7), t, 5.0, 8.0))
  const lon: number = atan(n.x, z + 0.0001)
  const belt: number = 1.0 - smoothstep(0.1, 0.13, abs(n.y + 0.05 * sin(lon * 6.0)))
  const grit: number = 0.55 + 0.9 * hash(vec2(floor(lon * 40.0), floor(n.y * 60.0)))
  let c: vec3 = vec3(hue * (0.14 + 0.95 * lit * lit))
  c = vec3(mix(c, hueC * grit * (0.3 + 0.85 * lit), belt))
  c = vec3(c + env * 0.55 + mix(hueC, vec3(1.0), 0.6) * rim * 0.3)
  return vec3(c + vec3(1.0) * shine)
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2((uv.x - 0.5) * wide, uv.y)
  let c: vec3 = vec3(mix(deeper(0.5), mix(page, hueA, 0.16), uv.y * 0.9))
  c = vec3(c + glows(p, t, 2.2, 1.0) * 0.4 + glows(vec2(p + 4.0), t, 3.6, 2.0) * 0.28 + glows(vec2(p + 9.0), t, 6.0, 3.0) * 0.2)
  for (let i = 0; i < 3; i++) {
    const sway: number = 0.06 * sin(t * 0.7 + i * 2.1)
    const fit: number = clamp(wide / 1.4, 0.55, 1.0)
    const bx: number = clamp(wide * (0.77 * i - 0.19 * i * i - 0.38), 0.16 - wide * 0.5, wide * 0.5 - 0.16)
    const rope: number = 0.2 + 0.16 * fract(i * 0.61 + 0.3)
    const r: number = (0.075 + 0.03 * fract(i * 0.43 + 0.1) * 2.0) * fit
    const mid: vec2 = vec2(bx + rope * sway, 1.0 - rope)
    const q: vec2 = vec2(p.x - mid.x, p.y - mid.y)
    const d: number = length(q)
    const hue: vec3 = vec3(mix(hueA, hueB, fract(i * 0.5) * 2.0))
    const line: number = (1.0 - smoothstep(0.001, 0.003, abs(p.x - bx - (1.0 - p.y) * sway))) * smoothstep(mid.y + r, mid.y + r + 0.004, p.y)
    c = vec3(mix(c, mix(hueC, page, 0.35), line * 0.8))
    const cap: number = (1.0 - smoothstep(r * 0.2, r * 0.2 + 0.003, abs(q.x))) * smoothstep(r * 0.9, r * 0.9 + 0.003, q.y) * (1.0 - smoothstep(r * 1.2, r * 1.2 + 0.003, q.y))
    c = vec3(c + hue * exp(0.0 - d * 9.0) * 0.14)
    c = vec3(mix(c, hueC * (0.55 + 0.45 * smoothstep(0.0 - r * 0.2, r * 0.2, 0.0 - q.x)), cap))
    c = vec3(mix(c, orb(q, r, hue, t), 1.0 - smoothstep(r - 0.003, r, d)))
    const g: vec2 = vec2(abs(q.x + r * 0.3), abs(q.y - r * 0.36))
    const glint: number = exp(0.0 - g.x * 260.0) * exp(0.0 - g.y * 34.0) + exp(0.0 - g.y * 260.0) * exp(0.0 - g.x * 34.0)
    c = vec3(c + vec3(1.0) * glint * (0.35 + 0.3 * sin(t * 1.3 + i * 2.0)))
  }
  const fall: number = flakes(p, t, 15.0, 0.5) * 0.4 + flakes(p, t, 8.0, 0.38) * 0.6 + flakes(p, t, 4.5, 0.28) * 0.5
  c = vec3(mix(c, mix(hueC, vec3(1.0), 0.8), clamp(fall, 0.0, 0.85)))
  return vec3(c * (1.0 - 0.3 * smoothstep(0.35, 1.3, length(vec2(p.x * 0.8, p.y - 0.5)))))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
