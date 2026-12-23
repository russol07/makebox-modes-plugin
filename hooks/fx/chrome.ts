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
const deeper = (k: number): vec3 => {
  return vec3(mix(page * k, page, smoothstep(0.35, 0.7, dot(page, vec3(0.3, 0.59, 0.11)))))
}
const folds = (at: vec2, s: number): number => {
  let q: vec2 = vec2(at)
  for (let i = 1; i < 6; i++) {
    q.x += 0.62 / i * sin(i * 1.7 * q.y + s + i * 0.7)
    q.y += 0.62 / i * cos(i * 1.5 * q.x - s * 0.8 + i)
  }
  return sin(q.x * 1.3 + q.y * 1.1)
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const s: number = t * 0.07
  const p: vec2 = vec2((uv.x - 0.5) * wide * 1.5, (uv.y - 0.5) * 1.5)
  const h: number = folds(p, s)
  const dx: number = folds(vec2(p.x + 0.02, p.y), s) - h
  const dy: number = folds(vec2(p.x, p.y + 0.02), s) - h
  const n: vec3 = vec3(vec3(0.0 - dx, 0.0 - dy, 0.026) / length(vec3(dx, dy, 0.026)))
  const sky: number = 0.5 + 0.5 * n.y
  const band: number = smoothstep(0.32, 0.5, sky) - smoothstep(0.56, 0.66, sky) * 0.85 + smoothstep(0.78, 0.98, sky)
  let c: vec3 = vec3(mix(deeper(0.55), mix(page, hueB, 0.65), clamp(band * 0.75 + 0.12, 0.0, 1.0)))
  c = vec3(mix(c, hueA, smoothstep(0.0 - 0.1, 0.95, n.x) * 0.55))
  c = vec3(mix(c, hueB, smoothstep(0.1, 0.95, 0.0 - n.x) * 0.55))
  c = vec3(mix(c, hueC, clamp(band - 0.55, 0.0, 1.0) * 0.8))
  const shine: number = pow(clamp(dot(n, vec3(0.42, 0.68, 0.6)), 0.0, 1.0), 16.0)
  return vec3(mix(c, mix(hueC, vec3(1.0), 0.8), clamp(shine * 0.9, 0.0, 1.0)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
