// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { atan, clamp, dot, exp, floor, fract, length, mix, picture, pow, res, scene, shader, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const p: vec2 = vec2((uv.x - 0.72) * wide, uv.y - 1.18)
  const r: number = length(p)
  const a: number = atan(p.y, p.x)
  const s: number = t * 0.11
  const one: number = pow(noise(vec2(a * 11.0, r * 0.7 - s)), 2.2) * noise(vec2(a * 5.0 + 3.0, r * 0.4 + s * 0.6)) * 2.2
  const two: number = pow(noise(vec2(a * 21.0 + 9.0, r - s * 1.4)), 2.6) * noise(vec2(a * 7.0 + 1.0, r * 0.5 - s * 0.5)) * 2.2
  const three: number = pow(noise(vec2(a * 34.0 + 4.0, r * 1.3 - s * 1.8)), 3.0) * 1.5
  const fade: number = exp(0.0 - r * 0.95) * 1.7
  let c: vec3 = vec3(mix(page, hueB, clamp((one + 0.35) * fade * 0.8, 0.0, 1.0)))
  c = vec3(mix(c, hueA, clamp(two * fade * 0.95, 0.0, 1.0)))
  c = vec3(mix(c, hueC, clamp(three * fade * 0.7, 0.0, 1.0)))
  return vec3(mix(c, mix(hueC, vec3(1.0), 0.6), clamp(exp(0.0 - r * 5.0) * 1.6, 0.0, 1.0)))
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
