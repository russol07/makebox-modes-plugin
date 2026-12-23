// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, dot, exp, floor, fract, length, mix, picture, res, scene, shader, sin, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
  const p: vec2 = vec2(uv.x * wide, uv.y)
  let c: vec3 = vec3(mix(deeper(0.8), hueB, 0.55 * smoothstep(0.3, 0.85, cloud(vec2(p * 1.1 + t * 0.015)))))
  c = vec3(mix(c, hueA, exp(0.0 - length(vec2(p.x - wide * 0.9, p.y - 1.0)) * 1.7) * 0.6))
  c = vec3(mix(c, hueA, exp(0.0 - length(vec2(p.x - wide * 0.05, p.y)) * 2.1) * 0.35))
  for (let i = 0; i < 22; i++) {
    const h: number = fract(i * 0.618 + 0.13)
    const k: number = fract(i * 0.7549 + 0.41)
    const g: number = fract(i * 0.5698 + 0.07)
    const big: number = 0.022 + 0.125 * h * h * h + 0.03 * k
    const rise: number = fract(k + t * (0.004 + 0.007 * g))
    const m: vec2 = vec2(wide * g + 0.05 * sin(t * 0.17 + i), rise * 1.4 - 0.2)
    const d: number = length(vec2(p - m)) / big
    const soft: number = 0.04 + 0.3 * h
    const disc: number = (1.0 - smoothstep(1.0 - soft, 1.0, d)) * (0.5 + 0.5 * smoothstep(0.35, 0.95 - soft * 0.6, d))
    const show: number = smoothstep(0.0, 0.2, rise) * (1.0 - smoothstep(0.78, 1.0, rise)) * (0.3 + 0.5 * fract(i * 0.381))
    const hue: vec3 = vec3(mix(hueA, hueC, smoothstep(0.35, 0.65, fract(i * 0.433))))
    c = vec3(c + (hue - c * 0.55) * clamp(disc * show + exp(0.0 - d * 1.5) * show * 0.16, 0.0, 1.0))
  }
  return c
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
