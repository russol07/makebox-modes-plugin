// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { clamp, dot, exp, floor, fract, length, mix, picture, pow, res, scene, shader, smoothstep, still, time, vec2, vec3, vec4 } from 'claude-code/shader'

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
  const x: number = (uv.x - 0.5) * wide
  const y: number = uv.y
  let c: vec3 = vec3(mix(hueA, hueB, smoothstep(0.46, 0.78, y)))
  c = vec3(mix(c, page, smoothstep(0.66, 1.08, y)))
  const d: number = length(vec2(x - 0.3, y - 0.68))
  c = vec3(mix(c, hueC, exp(0.0 - d * 4.6) * 0.8))
  c = vec3(mix(c, mix(hueC, vec3(1.0), 0.6), 1.0 - smoothstep(0.066, 0.07, d)))
  for (let i = 0; i < 6; i++) {
    const go: number = x + i * 5.3 + t * 0.0012 * (i + 1.0)
    const rough: number = 0.26 * noise(vec2(go * (1.5 + i * 0.35), i)) + 0.09 * noise(vec2(go * (4.6 + i), i + 3.0)) + 0.022 * noise(vec2(go * 17.0, i + 6.0))
    const top: number = 0.55 - i * 0.105 + rough - 0.07
    const deep: number = i / 5.0
    const far: vec3 = vec3(mix(mix(hueA, hueB, 0.62), deeper(0.6), pow(deep, 0.7)))
    const mist: number = smoothstep(0.0, 0.3, top - y) * (0.72 - deep * 0.5) * (0.75 + 0.5 * noise(vec2(x * 2.2 + t * 0.03 + i, y * 5.0)))
    const body: vec3 = vec3(mix(far, mix(hueA, hueC, 0.45), clamp(mist, 0.0, 0.85)))
    c = vec3(mix(c, body, 1.0 - smoothstep(top - 0.0018, top + 0.0018, y)))
  }
  return c
}

export default shader({ fps: 30, passes: [picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
