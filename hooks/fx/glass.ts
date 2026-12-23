// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, cos, dot, floor, fract, length, mix, picture, pow, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const mesh = (at: vec2, t: number, swirl: number): vec3 => {
  let q: vec2 = vec2(at)
  const ring: number = smoothstep(0.0, 1.0, length(vec2(q - 0.5)))
  const mid: number = 1.0 - ring
  q.x += 0.8 * mid * sin(t + 0.4 * q.y) * cos(0.2 * t + 2.4 * q.y)
  q.y += 0.8 * mid * cos(t + 2.0 * q.x)
  q.x += 0.4 * mid * sin(t + 0.8 * q.y) * cos(0.2 * t + 4.8 * q.y)
  q.y += 0.4 * mid * cos(t + 4.0 * q.x)
  q = vec2(turn2(vec2(q - 0.5), 0.0 - 3.0 * swirl * ring) + 0.5)
  const w0: number = 1.0 / (pow(length(vec2(q - vec2(0.5 + 0.5 * sin(t * 0.6), 0.5 + 0.5 * cos(t * 1.05)))), 3.5) + 0.002)
  const w1: number = 1.0 / (pow(length(vec2(q - vec2(0.5 + 0.5 * sin(t * 0.9 + 0.37), 0.5 + 0.5 * cos(t * 1.3 + 0.55)))), 3.5) + 0.002)
  const w2: number = 1.0 / (pow(length(vec2(q - vec2(0.5 + 0.5 * sin(t * 1.2 + 0.74), 0.5 + 0.5 * cos(t * 1.55 + 1.1)))), 3.5) + 0.002)
  const w3: number = 1.0 / (pow(length(vec2(q - vec2(0.5 + 0.5 * sin(t * 0.6 + 2.6), 0.5 + 0.5 * cos(t * 0.8 + 3.2)))), 3.5) + 0.002)
  const w4: number = 1.0 / (pow(length(vec2(q - vec2(0.5 + 0.5 * sin(t * 0.9 + 4.1), 0.5 + 0.5 * cos(t * 1.05 + 5.0)))), 3.5) + 0.002)
  return vec3((page * (w0 + w4) + hueA * w1 + hueB * w2 + hueC * w3) / (w0 + w1 + w2 + w3 + w4))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const rib: number = uv.x * 15.0 * wide
  const f: number = fract(rib)
  const bend: number = f * f * f
  const c: vec3 = vec3(mesh(vec2(uv.x + (bend - 0.35) * 0.17, uv.y), t * 0.1 + 23.0, 0.15))
  const edge: number = smoothstep(0.0, 0.1, f) * smoothstep(1.0, 0.86, f)
  const shine: number = smoothstep(0.55, 0.98, f) * edge
  return vec3(mix(c * (0.8 + 0.2 * edge), vec3(1.0), shine * 0.13))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
