// Clocked geometry only. No user strings become code, styles or URLs.
function motionAt(m, frame) {
  const x = Math.max(0, Math.min(1, frame / m.enter))
  const a = m.easing === 'smooth' ? x * x * (3 - 2 * x) : 1 - (1 - x) ** 3
  const d = m.direction === 'right' ? 1 : -1
  const origin = 508 - d * 262 * (1 - a)
  return { a, d, origin, angle: d * a * 2 * Math.PI - Math.PI / 2 }
}
function paintMotion(s, frame, im) {
  const m = s.motion,
    { a, d, origin, angle } = motionAt(m, frame)
  c.save()
  c.lineCap = 'round'
  if (m.preset === 'lens') {
    // A moving aperture becomes the media crop and settles before attribution.
    const y = 916,
      r = 52 + 760 * a ** 2
    rect(56, 594, 904, 662, ink, 42)
    c.clip()
    for (let k = 0; k < 6; k++) {
      c.beginPath()
      c.arc(origin, y, 94 + k * 66, 0, 2 * PI)
      c.strokeStyle = '#594d78'
      c.lineWidth = 3
      c.stroke()
    }
    c.save()
    c.beginPath()
    if (m.shape === 'circle') c.arc(origin, y, r, 0, 2 * PI)
    else {
      c.moveTo(origin - r, y)
      c.lineTo(origin, y - r)
      c.lineTo(origin + r, y)
      c.lineTo(origin, y + r)
      c.closePath()
    }
    c.strokeStyle = gold
    c.lineWidth = 18
    c.stroke()
    c.clip()
    if (im?.naturalWidth) {
      const z =
        Math.max(904 / im.width, 662 / im.height) *
        (1 + (m.zoom / 100) * (1 - a))
      c.drawImage(
        im,
        508 - (im.width * z) / 2,
        925 - (im.height * z) / 2,
        im.width * z,
        im.height * z,
      )
    }
    c.restore()
    c.globalAlpha = cl((a - 0.72) / 0.28)
    rect(56, 1101, 904, 155, '#101928ed')
    print(s.context, 1165, 47, cream)
    print(s.credit, 1219, 36, sky)
  } else if (m.preset === 'relay') {
    const point = (u) => [
      508 + d * (700 * u - 350),
      1055 - 236 * u - m.bend * sin(2 * PI * u),
    ]
    const end = point(a)
    for (let k = 0; k < 7; k++)
      line(106, 660 + k * 94, 905, 660 + k * 94, 2, '#ffffff1c')
    for (let k = 0; k <= 100; k++) {
      const [x, y] = point(k / 100)
      if (k % 4 === 0) dot(x, y, 6, '#826592')
      if (k / 100 <= a) dot(x, y, 9, mint)
    }
    for (let i = 0; i < 2; i++) {
      const [x, y] = point(i)
      dot(x, y, 28, cream)
      dot(x, y, 16, midnight)
      print(
        i ? s.right : s.left,
        i ? 681 : 1217,
        59,
        i ? mint : cream,
        cl(x / 1080) * 560 + 225,
        423,
      )
    }
    dot(...end, 53, '#ffc34d44')
    dot(...end, 29, gold)
    dot(...end, 11, ink)
  } else if (m.preset === 'dial') {
    const pct = s.value / 100
    for (let k = 0; k < 60; k++) {
      const z = (k * PI) / 30 - PI / 2
      local(508, 927, z, () =>
        rect(292, -3, k % 5 === 0 ? 29 : 13, 6, '#e6d8f2aa', 3),
      )
    }
    for (let k = 0; k < m.rings; k++) {
      const rad = 264 - k * 27
      const f = pct * Math.max(0, a - (1 - a) * k * 0.35)
      for (const [end, color] of [
        [1, '#615478'],
        [f, [gold, mint, peach, sky][k]],
      ]) {
        c.beginPath()
        c.arc(508, 927, rad, -PI / 2, -PI / 2 + d * end * PI * 2, d < 0)
        c.strokeStyle = color
        c.lineWidth = 17
        c.stroke()
      }
    }
    const z = (angle + PI / 2) * pct - PI / 2
    dot(508 + 264 * cos(z), 927 + 264 * sin(z), 19, cream)
    print(Math.round(a * s.value) + '%', 957, 125, cream, 508, 316)
    print(s.unit, 1027, 48, mint, 508, 300)
  }
  c.restore()
}
