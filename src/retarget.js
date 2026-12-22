// Transfer local rotation deltas only, for explicitly matched, axis-compatible rigs.
export function retargetRotations(three, clip, sourceRig, targetRig, mapping) {
  if (!(clip instanceof three.AnimationClip) || !Number.isFinite(clip.duration) ||
      clip.duration <= 0 || !clip.tracks.length || clip.blendMode !== three.NormalAnimationBlendMode ||
      !sourceRig?.isObject3D || !targetRig?.isObject3D || sourceRig === targetRig ||
      !(mapping instanceof Map) || !mapping.size) {
    throw new TypeError('Expected a normal clip, two separate rest rigs and an explicit bone map')
  }
  const nodes = root => {
    const found = new Map()
    root.traverse(node => found.set(node.name, found.has(node.name) ? null : node))
    return found
  }
  const source = nodes(sourceRig), target = nodes(targetRig), seen = new Set()
  const simple = /^[A-Za-z_][A-Za-z0-9_-]*$/
  const unit = q => Number.isFinite(q.lengthSq()) && Math.abs(q.lengthSq() - 1) < 0.001
  for (const [from, to] of mapping) {
    const a = source.get(from), b = target.get(to)
    if (typeof from !== 'string' || typeof to !== 'string' || !simple.test(from) || !simple.test(to) ||
        !a?.isBone || !b?.isBone || !unit(a.quaternion) || !unit(b.quaternion) || seen.has(to)) {
      throw new TypeError('Bone mapping must be one-to-one with uniquely named rest bones')
    }
    seen.add(to)
    if (Boolean(a.parent?.isBone) !== Boolean(b.parent?.isBone) ||
        (a.parent?.isBone && (!source.get(a.parent.name) || !target.get(b.parent.name) ||
          mapping.get(a.parent.name) !== b.parent.name))) {
      throw new TypeError('Mapped bone parent relationships must match')
    }
  }
  const used = new Set()
  const tracks = clip.tracks.map(track => {
    const match = /^([A-Za-z_][A-Za-z0-9_-]*)\.quaternion$/.exec(track.name)
    if (!(track instanceof three.QuaternionKeyframeTrack) || track.getInterpolation() !== three.InterpolateLinear ||
        !match || !mapping.has(match[1]) || used.has(match[1]) || track.values.length !== 4 * track.times.length ||
        !track.times.length || !track.times.every((t, i) => Number.isFinite(t) && t >= 0 &&
          t <= clip.duration + 1e-6 && (i === 0 || t > track.times[i - 1]))) {
      throw new TypeError('Only unique, mapped linear quaternion tracks are supported')
    }
    const name = match[1], dest = mapping.get(name)
    used.add(name)
    const offset = target.get(dest).quaternion.clone().normalize()
      .multiply(source.get(name).quaternion.clone().normalize().invert())
    const q = new three.Quaternion(), values = new Float32Array(track.values.length)
    for (let i = 0; i < values.length; i += 4) {
      q.fromArray(track.values, i)
      if (!unit(q)) throw new TypeError('Quaternion keys must be finite and normalized')
      q.normalize().premultiply(offset).normalize().toArray(values, i)
    }
    return new three.QuaternionKeyframeTrack(dest + '.quaternion', track.times.slice(), values)
  })
  return new three.AnimationClip(clip.name + '-retargeted', clip.duration, tracks)
}
