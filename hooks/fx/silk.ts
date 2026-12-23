// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, cos, dot, floor, fract, mix, picture, pow, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const s: number = t * 0.05 + 7.0
  let q: vec2 = vec2((uv.x - 0.5) * wide * 1.5, (uv.y - 0.5) * 1.5)
  const n: number = noise(vec2(q * 0.8 + s))
  q.x += 0.5 * n * cos(n * 6.28)
  q.y += 0.5 * n * sin(n * 6.28)
  for (let i = 1; i < 8; i++) {
    q.x += 0.85 / i * cos(s + i * 1.5 * q.y)
    q.y += 0.85 / i * cos(s + i * q.x)
  }
  const v: number = 0.5 + 0.5 * sin(q.x * 0.9) * cos(q.y * 0.9)
  const fold: number = pow(0.5 + 0.5 * sin(q.x * 1.7 + q.y * 1.3), 5.0)
  const base: vec3 = vec3(mix(deeper(0.75), mix(page, hueB, 0.85), smoothstep(0.12, 0.55, v)))
  const lit: vec3 = vec3(mix(base, hueA, smoothstep(0.42, 0.85, v) * 0.85))
  return vec3(mix(lit, hueC, fold * smoothstep(0.4, 0.8, v) * 0.7))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
