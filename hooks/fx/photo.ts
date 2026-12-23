// Made by fx/build.mjs from fx/effects.ts. Change it there.
// Parts adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0, https://shaders.paper.design. See NOTICE.
// Noise by Dave Hoskins, MIT, https://www.shadertoy.com/view/4djSRW
import { buffer, clamp, cos, dot, floor, fract, max, mix, picture, res, scene, shader, sin, still, time, vec2, vec3, vec4 } from 'claude-code/shader'


const dots = buffer({ size: [256, 160] }, p => vec4(scene.sample(p.uv).rgb, 1.0))
const seen = (q: vec2): vec3 => {
  return vec3(dots.sample(q).rgb)
}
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
const dab = (x: number, y: number, wide: number): vec3 => {
  const cell: number = max(0.01, wide / 160.0)
  const u: number = clamp((x - 80.0) * cell / wide + 0.5, 0.002, 0.998)
  return seen(vec2(u, clamp((y - 50.0) * cell + 0.5, 0.002, 0.998)))
}
const draw = (uv: vec2, wide: number, t: number): vec3 => {
  const cell: number = max(0.01, wide / 160.0) * 1.04
  const drift: vec2 = vec2(0.006 * sin(t * 0.07), 0.006 * cos(t * 0.09))
  const grid: vec2 = vec2((uv.x - 0.5 + drift.x) * wide / cell + 80.0, (uv.y - 0.5 + drift.y) / cell + 50.0)
  const spot: vec2 = vec2(floor(grid) + 0.5)
  const f: vec2 = vec2(grid - spot)
  const a: vec2 = vec2(0.5 * (0.5 - f) * (0.5 - f))
  const b: vec2 = vec2(0.75 - f * f)
  const c: vec2 = vec2(0.5 * (0.5 + f) * (0.5 + f))
  const low: vec3 = vec3(dab(spot.x - 1.0, spot.y - 1.0, wide) * a.x + dab(spot.x, spot.y - 1.0, wide) * b.x + dab(spot.x + 1.0, spot.y - 1.0, wide) * c.x)
  const mid: vec3 = vec3(dab(spot.x - 1.0, spot.y, wide) * a.x + dab(spot.x, spot.y, wide) * b.x + dab(spot.x + 1.0, spot.y, wide) * c.x)
  const top: vec3 = vec3(dab(spot.x - 1.0, spot.y + 1.0, wide) * a.x + dab(spot.x, spot.y + 1.0, wide) * b.x + dab(spot.x + 1.0, spot.y + 1.0, wide) * c.x)
  return vec3(low * a.y + mid * b.y + top * c.y)
}

export default shader({ fps: 30, passes: [dots, picture(p => {
  const uv: vec2 = vec2(p.uv)
  const c: vec3 = vec3(draw(uv, res.x / res.y, still > 0.5 ? 30.0 : time + 30.0))
  const fine: number = (hash(vec2(p.pixel)) - 0.5) * 0.018
  return vec4(vec3(clamp(c + fine, 0.0, 1.0)), 1.0)
})] })
