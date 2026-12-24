// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, atan, clamp, dot, exp, floor, fract, length, max, min, mix, picture, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const burst = (p: vec2, t: number, n: number): vec2 => {
  const life: number = t / 8.0 + n * 0.29
  const id: number = floor(life)
  const k: number = fract(life)
  const mid: vec2 = vec2((hash(vec2(id, n + 1.0)) - 0.5) * 1.5, 0.66 + 0.24 * hash(vec2(id, n + 2.0)))
  const q: vec2 = vec2(p.x - mid.x, p.y - mid.y + 0.1 * k * k)
  const r: number = length(q)
  const a: number = atan(q.y, q.x) / 6.2832 + 0.5
  const count: number = 34.0
  const s: number = floor(a * count)
  const h: number = hash(vec2(s, id + n * 7.0))
  const reach: number = (0.2 + 0.1 * hash(vec2(id, n))) * (1.0 - exp(0.0 - k * 5.0)) * (0.55 + 0.45 * h)
  const side: number = abs(fract(a * count) - 0.5) / count * 6.2832 * r
  const thin: number = exp(0.0 - side * side * 260000.0) + 0.35 * exp(0.0 - side * side * 20000.0)
  const tail: number = smoothstep(reach * 0.35, reach, r) * (1.0 - smoothstep(reach, reach + 0.008, r))
  const head: number = exp(0.0 - (r - reach) * (r - reach) * 30000.0)
  const fade: number = smoothstep(0.0, 0.09, k) * (1.0 - smoothstep(0.4, 0.92, k))
  return vec2(thin * (tail * 0.75 + head * 1.2) * fade, exp(0.0 - r * 7.0) * fade)
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2((uv.x - 0.5) * wide, uv.y)
  let c: vec3 = vec3(mix(mix(hueB, page, 0.35), page, smoothstep(0.1, 0.85, uv.y)))
  for (let i = 0; i < 4; i++) {
    const b: vec2 = vec2(burst(p, t, i))
    const hue: vec3 = vec3(mix(hueC, mix(hueA, hueB, fract(i * 0.37)), fract(i * 0.5 + 0.25)))
    c = vec3(mix(c, hue, clamp(b.y * 0.32, 0.0, 1.0)))
    c = vec3(c + mix(hue, vec3(1.0), 0.35) * clamp(b.x, 0.0, 1.0))
  }
  const g1: number = 0.24 + 0.08 * noise(vec2(p.x * 2.0, 1.0))
  c = vec3(mix(c, mix(page, hueB, 0.42), max(pines(p.x + 3.0, p.y - g1 + 0.02, 12.0, 0.17, 1.0), 1.0 - smoothstep(g1 - 0.002, g1 + 0.002, p.y))))
  const g2: number = 0.12 + 0.07 * noise(vec2(p.x * 1.7 + 4.0, 2.0))
  c = vec3(mix(c, mix(mix(hueC, hueB, 0.62), page, 0.42 - 0.3 * smoothstep(0.0, 0.16, g2 - p.y)), 1.0 - smoothstep(g2 - 0.002, g2 + 0.002, p.y)))
  const tx: number = p.x - min(wide * 0.38, wide * 0.5 - 0.2)
  const ty: number = p.y - 0.12
  const down: number = 0.5 - ty
  const saw: number = fract(down / 0.5 * 5.0)
  const edge: number = down * 0.34 * (0.7 + 0.4 * saw)
  const tree: number = (1.0 - smoothstep(edge - 0.003, edge + 0.003, abs(tx))) * smoothstep(0.0, 0.01, down) * smoothstep(0.0, 0.004, ty)
  c = vec3(mix(c, hueC, exp(0.0 - length(vec2(tx, (ty - 0.24) * 0.7)) * 5.0) * 0.32))
  c = vec3(mix(c, mix(deeper(0.55), vec3(0.03, 0.2, 0.13), 0.75) * (0.75 + 0.5 * saw), tree))
  const wrap: vec2 = vec2(tx * 26.0, (ty + tx * 0.22) * 21.0)
  const bulb: vec2 = vec2(floor(wrap))
  const bh: number = hash(bulb)
  const bd: number = length(vec2(fract(wrap) - 0.5))
  const glow: number = (1.0 - smoothstep(0.08, 0.2, bd)) + 0.4 * exp(0.0 - bd * 7.0)
  const warm: vec3 = vec3(mix(mix(hueC, vec3(1.0), 0.3), hueA, smoothstep(0.45, 0.55, fract(bh * 7.0))))
  c = vec3(mix(c, warm, clamp(glow * tree * smoothstep(0.35, 0.4, bh) * (0.72 + 0.28 * sin(t * 1.1 + bh * 30.0)), 0.0, 1.0)))
  const sp: vec2 = vec2(tx, down)
  const sr: number = length(sp)
  const sa: number = abs(fract(atan(sp.x, 0.0 - sp.y) / 6.2832 * 5.0 + 0.5) - 0.5)
  c = vec3(mix(c, mix(hueC, vec3(1.0), 0.5), clamp((1.0 - smoothstep(0.0, 0.004, sr - 0.036 + sa * 0.044)) + exp(0.0 - sr * 20.0) * 0.6, 0.0, 1.0)))
  const fall: number = flakes(p, t, 24.0, 0.75) * 0.45 + flakes(p, t, 13.0, 0.58) * 0.65 + flakes(p, t, 7.0, 0.42) * 0.6
  return vec3(mix(c, mix(hueC, vec3(1.0), 0.8), clamp(fall, 0.0, 0.85)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
