// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { abs, atan, clamp, cos, dot, exp, floor, fract, length, mix, picture, pow, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
  const o: vec2 = vec2((uv.x - 0.5) * wide + 0.07 * sin(t * 0.21), uv.y - 0.52 + 0.04 * cos(t * 0.17))
  const r: number = length(o) + 0.0001
  const z: number = 0.32 / r + t * 0.55
  const af: number = fract(atan(o.y, o.x) / 6.2832 + 0.5 + 0.03 * sin(z * 0.25))
  const fog: number = smoothstep(0.03, 0.5, r)
  const near: number = smoothstep(0.05, 0.22, r)
  const ribs: number = pow(abs(sin(z * 2.5 * 3.1416)), 30.0) * near
  const rails: number = pow(abs(sin(af * 3.1416 * 16.0)), 60.0)
  const h: number = hash(vec2(floor(af * 16.0) + 3.0, floor(z * 2.5) + 3.0))
  const lit: number = smoothstep(0.5, 0.56, h) * (0.55 + 0.45 * sin(t * 1.4 + h * 60.0))
  const inx: number = fract(af * 16.0)
  const inz: number = fract(z * 2.5)
  const pad: number = smoothstep(0.0, 0.14, inx) * smoothstep(1.0, 0.86, inx) * smoothstep(0.0, 0.14, inz) * smoothstep(1.0, 0.86, inz)
  const lane: number = floor(af * 120.0)
  const hs: number = hash(vec2(lane, 7.0))
  const run: number = fract(z * (0.12 + 0.2 * hs) + hs * 9.0)
  const streak: number = smoothstep(0.84, 1.0, hs) * pow(run, 6.0) * (1.0 - smoothstep(0.25, 0.5, abs(fract(af * 120.0) - 0.5)))
  let c: vec3 = vec3(deeper(0.45) * (0.5 + 0.5 * fog))
  c = vec3(c + mix(page, hueB, 0.5) * (0.1 + 0.16 * noise(vec2(af * 40.0, z * 1.5))) * fog)
  c = vec3(c + hueB * (ribs * 0.75 + rails * 0.22) * fog)
  c = vec3(c + mix(hueA, hueB, fract(h * 7.0)) * lit * pad * fog * 0.6)
  c = vec3(c + mix(hueC, vec3(1.0), 0.4) * streak * fog)
  return vec3(c + mix(hueC, vec3(1.0), 0.3) * exp(0.0 - r * 8.0) * 0.6 + hueA * exp(0.0 - r * 2.8) * 0.24)
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
