// Seekable crossfade for two normal Three.js clips authored for the same rig.
export function clipBlend(three, root, from, to, { start, end }) {
  if (!root?.isObject3D || from === to || from?.uuid === to?.uuid ||
      ![start, end].every(Number.isFinite) || start < 0 || end <= start) {
    throw new RangeError('Expected two distinct clips, one rig and an increasing blend interval')
  }
  const tracks = clip => {
    if (!(clip instanceof three.AnimationClip) || !Number.isFinite(clip.duration) ||
        clip.duration <= 0 || clip.blendMode !== three.NormalAnimationBlendMode || !clip.tracks.length) {
      throw new TypeError('Expected a nonempty normal Three.js animation clip')
    }
    const bindings = new Map()
    for (const track of clip.tracks) {
      if (!((track.ValueTypeName === 'quaternion' && track.getValueSize() === 4) ||
            (track.ValueTypeName === 'vector' && track.getValueSize() === 3)) ||
          track.getInterpolation() !== three.InterpolateLinear || bindings.has(track.name) ||
          !track.times.length || !track.times.every((t, i) => Number.isFinite(t) &&
            t >= 0 && t <= clip.duration + 1e-6 && (i === 0 || t > track.times[i - 1])) ||
          !track.values.every(Number.isFinite)) {
        throw new TypeError('Expected unique finite linear vector or quaternion tracks')
      }
      bindings.set(track.name, track.ValueTypeName)
    }
    return bindings
  }
  const aTracks = tracks(from), bTracks = tracks(to)
  if (aTracks.size !== bTracks.size || [...aTracks].some(([id, type]) => bTracks.get(id) !== type)) {
    throw new TypeError('Both clips must animate the same tracks and value types on the same rig')
  }
  const mixer = new three.AnimationMixer(root)
  const a = mixer.clipAction(from).play(), b = mixer.clipAction(to).play()
  // No elapsed-time fade or loop state: assign local time and weight for each sample.
  let disposed = false
  return {
    sample(time) {
      if (disposed) throw new Error('This clip blend has been disposed')
      if (!Number.isFinite(time)) throw new TypeError('Expected a finite sample time')
      const x = Math.min(1, Math.max(0, (time - start) / (end - start)))
      const weight = x * x * (3 - 2 * x)
      a.time = Math.min(from.duration, Math.max(0, time))
      b.time = Math.min(to.duration, Math.max(0, time - start))
      a.setEffectiveWeight(1 - weight)
      b.setEffectiveWeight(weight)
      mixer.update(0)
      return weight
    },
    dispose() {
      if (disposed) return
      disposed = true
      mixer.stopAllAction().uncacheRoot(root)
    },
  }
}
