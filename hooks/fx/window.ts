// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, clamp, cos, dot, exp, floor, fract, length, max, mix, picture, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const turn2 = (q: vec2, a: number): vec2 => {
  return vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y)
}
const lamps = (p: vec2, wide: number, t: number): vec3 => {
  let c: vec3 = vec3(mix(mix(page, hueB, 0.5), page, smoothstep(0.1, 0.95, p.y)))
  for (let i = 0; i < 17; i++) {
    const h: number = fract(i * 0.7549 + 0.2)
    const g: number = fract(i * 0.5698 + 0.31)
    const m: vec2 = vec2(wide * fract(i * 0.618 + 0.02), 0.04 + 0.78 * g * g)
    const d: number = length(vec2(p - m)) / (0.055 + 0.085 * h)
    const hue: vec3 = vec3(mix(hueA, mix(hueC, mix(hueB, vec3(1.0), 0.25), smoothstep(0.62, 0.7, h)), smoothstep(0.3, 0.38, fract(i * 0.433))))
    c = vec3(c + (hue - c * 0.6) * clamp((1.0 - smoothstep(0.5, 1.0, d)) * 0.5 + exp(0.0 - d * 1.5) * 0.24, 0.0, 1.0))
  }
  return c
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2(uv.x * wide, uv.y)
  const g: vec2 = vec2(turn2(p, 0.52) * 19.0)
  const gi: vec2 = vec2(floor(g))
  const gh: number = hash(gi)
  const gf: vec2 = vec2(turn2(vec2(fract(g) - 0.5 - vec2((hash(vec2(gi + 9.0)) - 0.5) * 0.62, (hash(vec2(gi + 5.0)) - 0.5) * 0.62)), 0.0 - 0.52))
  const gm: number = (1.0 - smoothstep(0.02 + 0.17 * gh * gh, 0.05 + 0.18 * gh * gh, length(gf))) * smoothstep(0.3, 0.34, gh)
  const col: number = floor(p.x * 8.0)
  const ch: number = hash(vec2(col, 2.0))
  const sy: number = p.y * 1.5 + t * (0.035 + 0.05 * ch) + ch * 9.0
  const si: number = floor(sy)
  const sh: number = hash(vec2(col, si))
  const lane: number = (sh - 0.5) * 0.4 + 0.07 * sin(p.y * 17.0 + ch * 9.0)
  const sf: vec2 = vec2((fract(p.x * 8.0) - 0.5 - lane) / 8.0, (fract(sy) - 0.25) / 1.5)
  const sm: number = (1.0 - smoothstep(0.02, 0.023, length(vec2(sf.x * (1.0 + 12.0 * max(sf.y, 0.0)), sf.y * 0.66)))) * smoothstep(0.35, 0.4, sh)
  const trail: number = (1.0 - smoothstep(0.007, 0.012, abs(sf.x))) * smoothstep(0.0, 0.03, sf.y) * (1.0 - smoothstep(0.1, 0.42, sf.y)) * smoothstep(0.35, 0.4, sh)
  const push: vec2 = vec2(gf * gm * (1.0 - trail) * 2.6 + sf * sm * 26.0 + vec2(sf.x * trail * 6.0, 0.0))
  const wet: number = max(max(gm * (1.0 - trail), sm), trail * 0.5)
  const c: vec3 = vec3(lamps(vec2(p.x - push.x, p.y - push.y), wide, t))
  const shine: number = sm * smoothstep(0.004, 0.016, sf.y - sf.x * 0.6) + gm * smoothstep(0.02, 0.2, gf.y - gf.x * 0.5) * 0.55
  const lit: vec3 = vec3(mix(c, mix(c, page, 0.25), 1.0 - wet))
  return vec3(mix(lit, mix(hueC, vec3(1.0), 0.6), clamp(shine * 0.38, 0.0, 1.0)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
