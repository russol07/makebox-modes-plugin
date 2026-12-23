// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, dot, exp, floor, fract, max, mix, picture, pow, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
  const s: number = t * 0.05
  const x: number = uv.x * wide
  let c: vec3 = vec3(mix(page, deeper(0.6), uv.y))
  const b1: number = 0.42 + 0.3 * cloud(vec2(x * 0.9 + s, s * 1.4)) + 0.07 * sin(x * 2.2 - s * 4.0)
  const h1: number = uv.y - b1 + 0.12
  const f1: number = 0.45 + 0.55 * noise(vec2(x * 13.0 + s * 5.0, s * 3.0))
  const v1: number = smoothstep(0.0, 0.05, h1) * exp(0.0 - max(h1, 0.0) * 4.2) * f1
  const b2: number = 0.3 + 0.34 * cloud(vec2(x * 0.7 - s + 6.0, s * 1.1 + 2.0))
  const h2: number = uv.y - b2 + 0.08
  const f2: number = 0.45 + 0.55 * noise(vec2(x * 9.0 - s * 6.0, 4.0 + s * 2.0))
  const v2: number = smoothstep(0.0, 0.07, h2) * exp(0.0 - max(h2, 0.0) * 3.1) * f2
  c = vec3(mix(c, hueB, clamp(v2 * 0.95, 0.0, 1.0)))
  c = vec3(mix(c, mix(hueA, hueB, smoothstep(0.05, 0.42, h1)), clamp(v1 * 1.05, 0.0, 1.0)))
  return vec3(mix(c, hueC, clamp(pow(max(v1, 0.0), 3.0) * 0.8, 0.0, 1.0)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
