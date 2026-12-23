// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, atan, clamp, dot, floor, fract, length, max, min, mix, picture, pow, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const net = (q: vec2, t: number): number => {
  const w: vec2 = vec2(q + 0.55 * vec2(noise(vec2(q * 1.3 + t * 0.11)), noise(vec2(q * 1.3 - t * 0.1 + 7.0))))
  const a: number = abs(noise(vec2(w * 1.7 + t * 0.09)) - 0.5)
  const b: number = abs(noise(vec2(w * 2.3 - t * 0.08 + 4.0)) - 0.5)
  return pow(1.0 - clamp(min(a, b) * 2.6, 0.0, 1.0), 7.0) + 0.6 * pow(1.0 - clamp((a + b) * 1.9, 0.0, 1.0), 5.0)
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const x: number = (uv.x - 0.5) * wide
  const y: number = uv.y
  let c: vec3 = vec3(mix(deeper(0.75), hueB, smoothstep(0.0 - 0.1, 1.0, y)))
  c = vec3(mix(c, hueA, smoothstep(0.55, 1.15, y) * 0.4))
  const a: number = atan(x - 0.25, 1.5 - y)
  const beam: number = noise(vec2(a * 9.0 + t * 0.06, 1.0)) * noise(vec2(a * 21.0 - t * 0.08, 5.0))
  c = vec3(mix(c, hueC, clamp(beam * 0.9 * smoothstep(0.05, 1.0, y), 0.0, 0.42)))
  const top: number = max(1.03 - y, 0.03)
  const web: number = net(vec2(x / top * 0.75, 0.6 / top + t * 0.02), t) * smoothstep(0.52, 0.95, y)
  c = vec3(mix(c, mix(hueC, vec3(1.0), 0.4), clamp(web * 0.4, 0.0, 0.55)))
  const bed: number = 0.1 + 0.07 * noise(vec2(x * 2.3, 2.0)) + 0.02 * noise(vec2(x * 9.0, 5.0))
  const floor1: number = 1.0 - smoothstep(bed - 0.012, bed + 0.012, y)
  const spots: number = net(vec2(x * 3.4, (bed - y) * 22.0), t)
  c = vec3(mix(c, mix(mix(deeper(0.7), hueB, 0.45), hueC, clamp(spots * 0.4, 0.0, 0.5)), floor1 * 0.85))
  for (let i = 0; i < 12; i++) {
    const h: number = hash(vec2(i, 21.0))
    const rise: number = fract(h + t * (0.014 + 0.018 * hash(vec2(i, 22.0))))
    const m: vec2 = vec2((hash(vec2(i, 23.0)) - 0.5) * wide + 0.014 * sin(t * 0.9 + i * 2.0), rise * 1.15 - 0.05)
    const d: number = length(vec2(x - m.x, y - m.y)) / (0.006 + 0.014 * h)
    c = vec3(mix(c, mix(hueC, vec3(1.0), 0.5), (1.0 - smoothstep(0.9, 1.0, d)) * (0.14 + 0.6 * smoothstep(0.55, 0.95, d))))
  }
  return c
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
