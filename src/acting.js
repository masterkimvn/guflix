// Absolute-time acting beats for procedural rigs. Local gaze axes: +Y up, +Z forward.
function interval(pair) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isFinite) ||
      !Number.isFinite(pair[1] - pair[0]) || pair[1] <= pair[0])
    throw new RangeError('Expected an increasing finite time interval')
  return [...pair]
}
function ramp(time, [start, end]) {
  if (!Number.isFinite(time)) throw new TypeError('Expected finite acting time')
  const x = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return x * x * (3 - 2 * x)
}
function vec(v) {
  if (!Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite))
    throw new TypeError('Expected a finite 3D vector')
  return v
}
function mix(a, b, weight) {
  vec(a); vec(b)
  if (weight === 0) return [...a]
  if (weight === 1) return [...b]
  return vec(a.map((x, i) => x * (1 - weight) + b[i] * weight))
}

export function propTransfer(between) {
  const span = interval(between)
  return (time, from, to) => {
    const weight = ramp(time, span)
    return { weight, position: mix(from, to, weight) }
  }
}

export function gazeBeat({ engage, redirect, release, maxPitch, maxYaw }) {
  const inSpan = interval(engage), turnSpan = interval(redirect), outSpan = interval(release)
  if (inSpan[1] > turnSpan[0] || turnSpan[1] > outSpan[0])
    throw new RangeError('Gaze phases must not overlap')
  if (![maxPitch, maxYaw].every(n => Number.isFinite(n) && n > 0 && n <= Math.PI))
    throw new RangeError('Expected positive gaze limits in radians')
  const clamp = (angle, limit) => Math.max(-limit, Math.min(limit, angle))
  return (time, firstDirection, secondDirection) => {
    const attention = ramp(time, inSpan) * (1 - ramp(time, outSpan))
    const redirectWeight = ramp(time, turnSpan)
    const [x, y, z] = mix(firstDirection, secondDirection, redirectWeight)
    const horizontal = Math.hypot(x, z)
    return {
      pitch: attention && (y || horizontal) ? clamp(-Math.atan2(y, horizontal), maxPitch) * attention : 0,
      yaw: attention && horizontal ? clamp(Math.atan2(x, z), maxYaw) * attention : 0,
      attention,
      redirectWeight,
    }
  }
}
