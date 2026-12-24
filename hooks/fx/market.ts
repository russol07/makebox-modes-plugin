// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, clamp, dot, exp, floor, fract, length, max, min, mix, picture, res, scene, shader, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const candle = (x: number, y: number, s: number, seed: number): vec2 => {
  const id: number = floor(x)
  const f: number = abs(fract(x) - 0.5)
  const a: number = 0.03 + 0.22 * noise(vec2(id * 0.31 + seed, seed)) + 0.08 * hash(vec2(id, seed))
  const b: number = 0.03 + 0.22 * noise(vec2((id + 1.0) * 0.31 + seed, seed)) + 0.08 * hash(vec2(id + 1.0, seed))
  const low: number = min(a, b) * s
  const high: number = max(a, b) * s + 0.012 * s
  const wick: number = 0.03 * s * (0.4 + hash(vec2(id, seed + 5.0)))
  const body: number = (1.0 - smoothstep(0.3, 0.33, f)) * smoothstep(low - 0.002, low, y) * (1.0 - smoothstep(high, high + 0.002, y))
  const thin: number = (1.0 - smoothstep(0.03, 0.06, f)) * smoothstep(low - wick - 0.002, low - wick, y) * (1.0 - smoothstep(high + wick, high + wick + 0.002, y))
  return vec2(max(body, thin * 0.8), smoothstep(0.0 - 0.001, 0.001, b - a))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2((uv.x - 0.5) * wide, uv.y)
  const hz: number = 0.4
  let c: vec3 = vec3(mix(mix(page, hueA, 0.1), deeper(0.5), smoothstep(hz, 1.0, uv.y)))
  c = vec3(c + hueC * exp(0.0 - length(vec2(p.x * 0.6, uv.y - hz)) * 4.5) * 0.16)
  const dy: number = uv.y - 0.66 - 0.2 * (cloud(vec2(p.x * 1.1 + t * 0.04, 3.0)) - 0.5) - 0.05 * p.x
  const line: number = exp(0.0 - abs(dy) * 150.0) + 0.25 * exp(0.0 - abs(dy) * 18.0)
  const fill: number = smoothstep(0.0 - 0.3, 0.0, dy) * (1.0 - smoothstep(0.0, 0.003, dy))
  c = vec3(c + hueC * (line * 0.8 + fill * 0.07) * smoothstep(hz, hz + 0.05, uv.y))
  const depth: number = 0.1 / max(hz - uv.y, 0.001)
  const gx: number = 0.5 - abs(fract(p.x * depth * 3.0) - 0.5)
  const gz: number = 0.5 - abs(fract(depth * 2.5 + t * 0.25) - 0.5)
  const grid: number = max(1.0 - smoothstep(0.0, 0.003 + 0.012 * depth, gx), 1.0 - smoothstep(0.0, 0.004 + 0.06 * depth * depth, gz))
  const ground: number = 1.0 - smoothstep(hz - 0.003, hz, uv.y)
  c = vec3(mix(c, deeper(0.35), ground))
  c = vec3(c + mix(hueA, hueC, 0.2) * grid * exp(0.0 - depth * 0.55) * ground * 0.6)
  for (let i = 0; i < 3; i++) {
    const s: number = 0.5 + 0.3 * i
    const base: number = hz - 0.01 - 0.05 * i
    const cx: number = p.x / s * 7.0 + t * 0.035 * (i + 1.0) + i * 17.0
    const up: vec2 = vec2(candle(cx, uv.y - base, s, i * 4.0 + 2.0))
    const dn: vec2 = vec2(candle(cx, base - uv.y, s, i * 4.0 + 2.0))
    const far: number = 0.16 + 0.1 * i + 0.32 * i * i
    const tall: number = clamp((uv.y - base) / (0.3 * s), 0.0, 1.0)
    c = vec3(mix(c, mix(hueB, hueA, up.y) * far * (0.7 + 0.6 * tall), up.x * smoothstep(0.0, 0.002, uv.y - base)))
    c = vec3(c + mix(hueB, hueA, dn.y) * dn.x * smoothstep(0.0, 0.002, base - uv.y) * exp(0.0 - (base - uv.y) * 9.0) * 0.4 * far)
  }
  return c
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
