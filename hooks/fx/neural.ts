// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, cos, dot, floor, fract, min, mix, picture, pow, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  let q: vec2 = vec2((uv.x - 0.5) * wide * 0.62, (uv.y - 0.5) * 0.62)
  let push: vec2 = vec2(0.0)
  let sum: vec2 = vec2(0.0)
  let size: number = 8.0
  for (let i = 0; i < 14; i++) {
    q = vec2(turn2(q, 1.0))
    push = vec2(turn2(push, 1.0))
    const layer: vec2 = vec2(q * size + i + push - t * 0.22)
    push = vec2(push + sin(layer))
    sum = vec2(sum + (0.5 + 0.5 * cos(layer)) / size)
    size *= 1.2
  }
  const n: number = min(1.4, pow(1.05 * (sum.x + sum.y) * (sum.x + sum.y), 2.3))
  const c: vec3 = vec3(mix(page, mix(hueB, hueA, smoothstep(0.1, 0.9, n)), clamp(n * 1.25, 0.0, 1.0)))
  return vec3(mix(c, hueC, smoothstep(0.75, 1.4, n)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
