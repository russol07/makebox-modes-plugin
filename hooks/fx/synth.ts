// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, clamp, dot, exp, floor, fract, length, max, mix, picture, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const stars = (q: vec2, t: number): number => {
  const i: vec2 = vec2(floor(q))
  const h: number = hash(i)
  const o: vec2 = vec2((hash(vec2(i + 17.3)) - 0.5) * 0.7, (hash(vec2(i + 41.7)) - 0.5) * 0.7)
  const d: number = length(vec2(fract(q) - 0.5 - o))
  const dot1: number = 1.0 - smoothstep(0.0, 0.03 + 0.08 * h * h, d)
  return dot1 * smoothstep(0.45, 1.0, h) * (0.78 + 0.22 * sin(t * 0.7 + h * 40.0))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const x: number = (uv.x - 0.5) * wide
  const y: number = uv.y - 0.4
  const up: number = max(y, 0.0)
  let sky: vec3 = vec3(mix(hueB, page, smoothstep(0.0, 0.46, up)))
  sky = vec3(mix(sky, hueA, exp(0.0 - up * 13.0) * 0.6))
  sky = vec3(sky + hueC * stars(vec2(x * 24.0, y * 24.0), t) * smoothstep(0.16, 0.4, y) * 0.7)
  const d: number = length(vec2(x, y - 0.2))
  const cut: number = smoothstep(0.0, 0.05, fract(y * 24.0 - t * 0.12) - 0.62 * (1.0 - smoothstep(0.05, 0.27, y)))
  const sun: number = (1.0 - smoothstep(0.205, 0.209, d)) * cut
  sky = vec3(mix(sky, hueA, exp(0.0 - max(d - 0.2, 0.0) * 8.0) * 0.42))
  sky = vec3(mix(sky, mix(hueA, hueC, smoothstep(0.02, 0.36, y)), sun))
  const hill: number = 0.05 + 0.1 * noise(vec2(x * 5.0 + 3.0, 1.0)) * smoothstep(0.12, 0.6, abs(x)) + 0.03 * noise(vec2(x * 17.0, 4.0))
  const peak: number = hill * smoothstep(0.1, 0.4, abs(x))
  sky = vec3(mix(sky, deeper(0.45), 1.0 - smoothstep(peak - 0.002, peak + 0.002, y)))
  const down: number = max(0.0 - y, 0.0005)
  const z: number = 0.11 / down
  const gx: number = abs(fract(x * z * 7.0 + 0.5) - 0.5)
  const gz: number = abs(fract(z * 2.4 + t * 0.4) - 0.5)
  const thin: number = 0.014 + z * 0.02
  const far: number = exp(0.0 - z * 0.3)
  const wire: number = max(1.0 - smoothstep(0.0, thin * 1.6, gx), 1.0 - smoothstep(0.0, thin * 2.2, 0.5 - gz)) * far
  const soft: number = max(exp(0.0 - gx * 9.0), exp(0.0 - (0.5 - gz) * 7.0)) * far
  let land: vec3 = vec3(mix(deeper(0.5), hueB, exp(0.0 - down * 11.0) * 0.55 + soft * 0.3))
  land = vec3(mix(land, hueA, clamp(wire, 0.0, 1.0) * 0.9))
  return vec3(mix(land, sky, smoothstep(0.0 - 0.001, 0.001, y)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
