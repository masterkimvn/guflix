// Trusted first-party compositions. Imported in Node for discovery only.
// Coordinates are relative to a 800 × 600 stage. Templates only select a registered id.
const library = new Map()
let group, a, b, v, q, h, j, photo, dir
function add(id, use, draw) {
  if (library.has(id)) throw Error('Duplicate design ' + id)
  library.set(id, { id, use, group, draw })
}
globalThis.boardKit = {
  library,
  paint(s, frame, img) {
    const m = s.motion
    const entry = library.get(m.design)
    a = s.left
    b = s.right
    v = s.value / 100
    photo = img
    dir = m.direction === 'left' ? -1 : 1
    const progress = (start, end) => {
      let p = cl((frame / m.enter - start) / (end - start))
      return m.easing === 'smooth' ? p * p * (3 - 2 * p) : ease(p)
    }
    q = progress(0, 0.56)
    h = progress(0.22, 0.81)
    j = progress(0.5, 1)
    c.save()
    c.translate(108, 629)
    c.lineCap = 'round'
    c.beginPath()
    c.rect(-40, -60, 880, 729)
    c.clip()
    c.translate(dir * 64 * (q - 1), 0)
    entry.draw()
    c.restore()
  },
}
function box(x, y, w, l, f, r = 18) {
  rect(x - w / 2, y - l / 2, w, l, f, r)
}
function text(str, x, y, w = 345, z = 53, f = cream) {
  txt(str, x, y + z * 0.33, z, f, w)
}
function fade(k, fn) {
  c.save()
  c.globalAlpha *= cl(k)
  fn()
  c.restore()
}
function tag(str, x, y, w = 338, f = mint, z = 49) {
  box(x, y, w, z + 46, f)
  text(str, x, y, w - 30, z, ink)
}
function labels() {
  text(a, 201, 549)
  text(b, 599, 549, 345, 53, gold)
}
function path(points, k = 1, f = mint, width = 10) {
  const n = points.length - 1
  for (let i = 0; i < n; i++) {
    let [x, y] = points[i],
      [X, Y] = points[i + 1],
      u = cl(k * n - i)
    if (u > 0) line(x, y, x + (X - x) * u, y + (Y - y) * u, width, f)
  }
}
function arc(x, y, r, k = 1, f = gold, w = 14, start = -PI / 2) {
  c.beginPath()
  c.arc(x, y, r, start, start + 2 * PI * k)
  c.lineWidth = w
  c.strokeStyle = f
  c.stroke()
}
function tick(x, y, k = h) {
  path(
    [
      [x - 40, y],
      [x - 8, y + 32],
      [x + 52, y - 37],
    ],
    k,
    mint,
    17,
  )
}
function page(x, y, w, l) {
  box(x, y, w, l, cream)
  for (let i = 0; i < 7; i++)
    rect(
      x - w * 0.39,
      y - l * 0.39 + i * l * 0.12,
      w * (i % 3 === 2 ? 0.52 : 0.78),
      l * 0.041,
      '#b5aeaa',
      4,
    )
}
function pair(x, y, u, w = 300) {
  tag(a, x, y, w)
  fade(j, () => tag(b, u, y, w, gold))
}
function pct(x, y, z = 104) {
  text(Math.round(v * 100 * h) + '%', x, y, 330, z, gold)
}
function dots(x, y, n, k = h) {
  for (let i = 0; i < n; i++) dot(x + i * 46, y, 16, i < k * n ? mint : violet)
}
function imageBox(x, y, w, l, zoom = 1, round = 16) {
  if (!photo?.naturalWidth) return
  c.save()
  box(x, y, w, l, ink, round)
  c.clip()
  let z = Math.max(w / photo.width, l / photo.height) * zoom
  c.drawImage(
    photo,
    x - (photo.width * z) / 2,
    y - (photo.height * z) / 2,
    photo.width * z,
    photo.height * z,
  )
  c.restore()
}
function lens(x, y, r, k) {
  dot(x, y, r * k, ink)
  arc(x, y, r * k, 1, gold, 11)
  line(
    x + r * k * 0.73,
    y + r * k * 0.73,
    x + r * k * 1.41,
    y + r * k * 1.41,
    21,
    gold,
  )
}
group = 'evidence'
add('margin-note', 'Connect a document line to a note', () => {
  page(207, 302, 376, 516)
  box(194, 280, 288 * q, 28, gold)
  path(
    [
      [332, 280],
      [421, 280],
      [455, 177],
      [684, 177],
    ],
    h,
  )
  fade(j, () => {
    text(a, 608, 245)
    text(b, 608, 340, 318, 53, mint)
  })
})
add('stamp-check', 'Verify a record with an angled stamp', () => {
  page(400, 312, 520, 538)
  tag(a, 400, 198, 422, sky)
  local(400, 423, -0.19, () => {
    c.scale(1.7 - 0.7 * h, 1.7 - 0.7 * h)
    fade(h, () => {
      box(0, 0, 453, 125, ink)
      text(b, 0, 0, 418, 67, mint)
    })
  })
})
add('pull-quote', 'Expand a quote with an attribution', () => {
  text('“', 98, 134, 114, 201, gold)
  line(104, 253, 104, 253 + 230 * q, 9, mint)
  fade(q, () => text(a, 453, 316, 612, 88))
  fade(j, () => text(b, 489, 456, 536, 49, sky))
})
add('file-stack', 'Pull the current file forward', () => {
  for (let i = 3; i >= 0; i--)
    local(395 + i * 41, 333 - i * 30, (i - 1) * 0.09, () =>
      page(0, 0, 463, 388),
    )
  tag(a, 364, 241, 391)
  box(376, 593 - 163 * h, 534, 151, gold)
  fade(j, () => text(b, 376, 430, 482, 63, ink))
})
add(
  'redline-edit',
  'Strike a superseded line and insert its replacement',
  () => {
    text(a, 400, 194, 660, 91)
    line(72, 194, 72 + 656 * q, 194, 15, red)
    fade(h, () => tag(b, 400, 466 - 52 * h, 632, mint, 76))
  },
)
add('receipt-total', 'Unroll an itemized paper receipt', () => {
  rect(146, 52, 508, 480 * q, cream, 9)
  box(400, 53, 559, 39, violet)
  fade(h, () => {
    text(a, 400, 218, 420, 60, ink)
    for (let i = 0; i < 15; i++) dot(204 + i * 28, 315, 5, ink)
  })
  fade(j, () => text(b, 400, 435, 433, 87, ink))
})
add('magnifier', 'Magnify a specific finding', () => {
  page(301, 275, 451, 447)
  tag(a, 229, 381, 267, ink, 45)
  text(a, 229, 381, 234, 45)
  lens(325 + 179 * h, 236, 151, q)
  fade(j, () => text(b, 504, 236, 244, 56, gold))
})
add('source-chain', 'Connect two linked records', () => {
  page(167, 184, 256, 272)
  path(
    [
      [163, 336],
      [163, 416],
      [482, 416],
    ],
    h,
  )
  fade(h, () => page(630, 408, 257, 279))
  text(a, 584, 119)
  fade(j, () => text(b, 217, 514, 375, 49, gold))
})
add('footnote', 'Open a footnote below a reference', () => {
  tag(a, 378, 136, 592, cream, 70)
  text('*', 703, 110, 82, 102, gold)
  path(
    [
      [703, 161],
      [703, 340],
      [91, 340],
    ],
    h,
    sky,
    5,
  )
  fade(j, () => {
    text('*', 109, 459, 65, 88, gold)
    text(b, 443, 446, 530, 64)
  })
})
add('evidence-lock', 'Align two records before a check appears', () => {
  for (const k of [-1, 1]) page(400 + k * (369 - 186 * q), 247, 307, 344)
  dot(400, 247, 88 * h, ink)
  tick(400, 247, j)
  labels()
})
group = 'comparison'
add('balance-beam', 'Weigh two options on a pivot', () => {
  poly(
    [
      [327, 489],
      [473, 489],
      [400, 299],
    ],
    sky,
  )
  local(400, 298, 0.25 - 0.42 * h, () => {
    line(-350, 0, 350, 0, 16, gold)
    pair(-209, -83, 209, 264)
  })
})
add('venn-overlap', 'Reveal common ground', () => {
  for (const d of [-1, 1]) {
    let x = 400 + d * (263 - 127 * q)
    dot(x, 272, 192, d > 0 ? '#fbc55e88' : '#85f0d099')
    arc(x, 272, 192, h, d > 0 ? gold : mint, 5)
  }
  labels()
})
add('sliding-divider', 'Slide a boundary between alternatives', () => {
  let x = 136 + 324 * h
  rect(24, 107, x - 24, 372, violet, 5)
  rect(x, 107, 776 - x, 372, mint, 5)
  text(a, (x + 24) / 2, 294, x - 55)
  text(b, (x + 776) / 2, 294, 744 - x, 53, ink)
  line(x, 63, x, 517, 8, cream)
  dot(x, 293, 21, gold)
})
add('versus-diagonal', 'Bring competitors in from opposite edges', () => {
  path(
    [
      [621, 34],
      [181, 565],
    ],
    q,
    sky,
  )
  tag(a, 251 * q, 139, 332)
  tag(b, 803 - 253 * h, 461, 332, gold)
  dot(400, 300, 71 * j, ink)
  fade(j, () => text('VS', 400, 300, 89))
})
add('fork-choice', 'Branch from a question into two options', () => {
  dot(400, 133, 73, cream)
  text('?', 400, 133, 91, 88, ink)
  for (const d of [-1, 1])
    path(
      [
        [400, 207],
        [400, 293],
        [400 + 202 * d, 293],
        [400 + 202 * d, 407],
      ],
      q,
    )
  pair(198, 460, 602)
})
add('swap-card', 'Flip one answer into another', () => {
  const k = cos(PI * h)
  local(400, 304, 0, () => {
    c.scale(Math.abs(k), 1)
    box(0, 0, 674, 361, k > 0 ? sky : gold)
    text(k > 0 ? a : b, 0, 0, 609, 91, ink)
  })
  text(h < 0.5 ? 'BEFORE' : 'AFTER', 400, 62, 422, 44)
})
add('parallel-lanes', 'Track two paths to the same finish', () => {
  for (const [k, t] of [q, h].entries()) {
    const y = 174 + k * 242
    text(k ? b : a, 169, y, 281)
    line(345, y, 738, y, 9, violet)
    dot(345 + t * 393, y, 36, k ? gold : mint)
  }
  line(738, 60, 738, 526, 4, cream)
})
add('bridge-gap', 'Close a gap between two sides', () => {
  rect(0, 323, 212, 242, violet)
  rect(588, 323, 212, 242, violet)
  line(212, 321, 212 + 376 * q, 321, 23, mint)
  dot(207 + 376 * h, 279, 31, gold)
  pair(183, 118, 617)
})
add('shared-base', 'Stack two alternatives over a shared base', () => {
  rect(83, 473, 634, 66, sky)
  for (const d of [-1, 1]) {
    const x = 400 + 165 * d
    for (let k = 0; k < 4; k++)
      fade(cl((d < 0 ? q : h) * 4 - k), () =>
        box(x, 427 - k * 61, 261, 47, d < 0 ? mint : gold),
      )
  }
  pair(215, 112, 585)
})
add('two-lenses', 'Focus adjacent fields at different scales', () => {
  for (let i = 0; i < 2; i++) {
    const x = 197 + i * 406
    arc(x, 251, 167, i ? h : q, sky)
    for (let k = 1; k < 4; k++)
      arc(x, 251, k * (i ? 42 : 20), q, i ? gold : mint, 5)
  }
  labels()
})
group = 'data'
add('thermometer', 'Fill a vertical level tube', () => {
  line(176, 108, 176, 473, 77, violet)
  line(176, 473, 176, 473 - 365 * h * v, 51, mint)
  dot(176, 473, 80, mint)
  for (let i = 0; i < 6; i++) line(250, 108 + 73 * i, 302, 108 + 73 * i, 5, sky)
  pct(537, 302, 143)
})
add('waffle-columns', 'Count a hundred blocks by column', () => {
  for (let i = 0; i < 100; i++)
    box(
      46 + Math.floor(i / 10) * 44,
      496 - (i % 10) * 44,
      37,
      37,
      i < Math.round(100 * h * v) ? mint : violet,
      6,
    )
  pct(624, 299, 98)
})
add('battery-level', 'Charge a horizontal battery', () => {
  box(384, 331, 677, 237, cream)
  box(384, 331, 653, 213, ink)
  box(744, 331, 41, 87, cream)
  rect(77, 250, 614 * h * v, 162, mint, 14)
  pct(389, 118)
})
add('pie-share', 'Cut a fraction from a solid circle', () => {
  dot(366, 278, 219, violet)
  c.lineCap = 'butt'
  arc(366, 278, 109, v * h, mint, 218)
  dot(615, 435, 112, ink)
  pct(615, 435, 69)
})
add('ruler-marker', 'Move a precise marker along a scale', () => {
  for (let k = 0; k <= 20; k++)
    line(51 + k * 35, 320, 51 + k * 35, k % 5 ? 365 : 409, 6, sky)
  const x = 51 + 700 * v * h
  poly(
    [
      [x, 301],
      [x - 24, 245],
      [x + 24, 245],
    ],
    gold,
  )
  pct(400, 119)
  text('0', 55, 475, 60, 41)
  text('100', 728, 475, 116, 41)
})
add('waterline', 'Raise a liquid surface in a tank', () => {
  box(400, 300, 436, 520, sky, 29)
  rect(194, 54, 412, 492, ink, 22)
  const y = 534 - 458 * v * h
  rect(203, y, 394, 535 - y, mint, 9)
  box(399, 287, 315, 142, ink)
  pct(400, 287)
})
add('radial-spokes', 'Paint a hundred individual ticks', () => {
  for (let k = 0; k < 100; k++)
    local(399, 302, (k * PI) / 50, () =>
      line(
        0,
        -172,
        0,
        k % 5 ? -233 : -264,
        7,
        k < Math.round(v * h * 100) ? mint : violet,
      ),
    )
  pct(399, 302)
})
add('fraction-line', 'Build a numerator above a fixed denominator', () => {
  text(Math.round(100 * h * v), 231, 198, 314, 174, mint)
  path(
    [
      [129, 505],
      [633, 73],
    ],
    q,
  )
  text('100', 550, 421, 329, 161)
  fade(j, () => pct(698, 196, 61))
})
add('pendulum', 'Sweep a semicircular gauge', () => {
  arc(400, 425, 296, 0.5, violet, 46, PI)
  arc(400, 425, 296, 0.5 * v * h, mint, 46, PI)
  local(400, 425, PI * v * h, () => line(0, 0, -233, 0, 15, cream))
  dot(400, 425, 33, gold)
  pct(400, 529, 74)
})
add('block-stack', 'Build a stack from ten measured rows', () => {
  for (let k = 0; k < 10; k++) {
    box(246, 524 - 50 * k, 343, 38, violet, 7)
    rect(75, 505 - 50 * k, 343 * cl(v * h * 10 - k), 38, mint, 7)
  }
  pct(610, 299)
})
group = 'process'
add('assembly', 'Assemble parts into one unit', () => {
  for (let i = 0; i < 4; i++)
    box(
      400 + (i % 2 ? 1 : -1) * (192 - 114 * q),
      246 + (i < 2 ? -1 : 1) * (171 - 93 * h),
      146,
      146,
      [mint, violet, sky, gold][i],
    )
  labels()
})
add('loop-back', 'Show a cycle with a return point', () => {
  arc(400, 276, 188, q, mint)
  local(400, 276, PI * 2 * h, () => dot(0, -188, 29, gold))
  text(a, 400, 271, 313)
  text(b, 400, 542, 482, 52, gold)
})
add('funnel', 'Filter many inputs to one result', () => {
  poly(
    [
      [93, 130],
      [707, 130],
      [476, 351],
      [476, 428],
      [324, 428],
      [324, 351],
    ],
    violet,
  )
  for (let k = 0; k < 7; k++)
    dot(400 + (k - 3) * 72 * (1 - q), 177 + q * 189, 18, cream)
  dot(400, 433 + 88 * h, 26, gold)
  text(a, 400, 53, 614)
  text(b, 619, 511, 292)
})
add('handover', 'Pass a token between endpoints', () => {
  for (const x of [114, 684]) arc(x, 291, 86, 1, sky)
  dot(114 + 570 * h, 291 - sin(h * PI) * 168, 46, gold)
  pair(197, 479, 603)
})
add('three-stops', 'Advance along a three-stop route', () => {
  path(
    [
      [108, 393],
      [400, 128],
      [690, 393],
    ],
    q,
  )
  for (const [x, y] of [
    [108, 393],
    [400, 128],
    [690, 393],
  ])
    dot(x, y, 31, cream)
  tick(401, 127, j)
  labels()
})
add('checkpoint', 'Clear a barrier before continuing', () => {
  line(74, 331, 726, 331, 8, violet)
  local(398, 363, -1.57 * q, () => line(0, 0, 0, -200, 23, gold))
  dot(87 + 602 * h, 301, 31, mint)
  labels()
})
add('staircase', 'Build a stepwise path', () => {
  for (let k = 0; k < 5; k++) {
    const l = (k + 1) * 72 * cl(5 * q - k)
    rect(78 + k * 128, 481 - l, 122, l, sky, 6)
  }
  dot(128 + 508 * h, 381 - 288 * h, 26, gold)
  labels()
})
add('hub-spokes', 'Distribute a signal from a hub', () => {
  for (let k = 0; k < 6; k++)
    local(400, 266, (k * PI) / 3, () => {
      line(0, 0, 208 * q, 0, 6, sky)
      dot(208, 0, h * 30, mint)
    })
  dot(400, 266, 63, gold)
  labels()
})
add('merge-streams', 'Join two inputs into one path', () => {
  for (const y of [129, 405])
    path(
      [
        [85, y],
        [229, y],
        [425, 267],
        [713, 267],
      ],
      h,
      y === 129 ? mint : sky,
      16,
    )
  dot(713, 267, j * 58, gold)
  labels()
})
add('sequence-cards', 'Turn over three steps in order', () => {
  for (let k = 0; k < 3; k++) {
    let z = [q, h, j][k]
    box(139 + k * 261, 263, 226 * z, 295, sky)
    fade(z, () => text(k + 1, 139 + k * 261, 264, 158, 97, ink))
  }
  labels()
})
group = 'photo'
add('darkroom', 'Develop a print in a tray', () => {
  box(400, 273, 741, 490, cream)
  fade(h, () => imageBox(400, 251, 688, 396, 1, 2))
})
add('contact-strip', 'Lock three film exposures into place', () => {
  for (let k = 0; k < 3; k++) {
    imageBox(
      142 + k * 258,
      245 + (1 - [q, h, j][k]) * 286,
      238,
      401,
      1 + k * 0.35,
      5,
    )
    for (let i = 0; i < 5; i++)
      box(49 + k * 258 + i * 46, 486, 22, 13, cream, 2)
  }
})
add('round-portrait', 'Reveal a portrait inside a circular matte', () => {
  imageBox(400, 256, 458, 458, 1.22 - 0.22 * h, 229)
  arc(400, 256, 241, q, gold, 7)
})
add('venetian', 'Open horizontal shutters over an image', () => {
  imageBox(400, 257, 763, 451)
  for (let i = 0; i < 9; i++)
    rect(15, 29 + 51 * i, 770, 52 * (1 - cl(1.6 * h - 0.075 * i)), midnight)
})
add('postcard', 'Slide a tilted bordered print into view', () =>
  local(400, 248 + (1 - q) * 241, 0.26 - 0.33 * h, () => {
    box(0, 0, 608, 414, cream)
    imageBox(0, -9, 565, 356, 1, 2)
    box(121, -196, 158, 41, '#ffcf7099', 3)
  }),
)
add('zoom-inset', 'Add a detail loupe over a wide shot', () => {
  imageBox(317, 224, 582, 374)
  fade(h, () => {
    dot(606, 332, 166, cream)
    imageBox(606, 332, 310, 310, 1.85, 155)
  })
})
add('curtain-pair', 'Part stage curtains around a still', () => {
  imageBox(399, 246, 776, 452)
  for (let i = 0; i < 2; i++) {
    let w = 394 - 371 * q
    rect(i ? 794 - w : 4, 17, w, 465, '#9a3450', 8)
    line(i ? 794 - w : 4 + w, 26, i ? 794 - w : 4 + w, 472, 9, gold)
  }
})
add('archive-tab', 'Pull a labelled folder down to expose the print', () => {
  imageBox(400, 230, 694, 396)
  let y = 245 + 211 * h
  box(400, y, 755, 423 - 314 * h, gold)
  box(175, y - 216 + 158 * h, 207, 57, gold)
  text(a, 400, y, 636, 45, ink)
})
add('scanner', 'Scan from monochrome to color', () => {
  c.save()
  c.filter = 'grayscale(100%)'
  imageBox(400, 247, 746, 449)
  c.restore()
  c.save()
  rect(25, 21, 750 * h, 454, ink)
  c.clip()
  imageBox(400, 247, 746, 449)
  c.restore()
  line(25 + 750 * h, 22, 25 + 750 * h, 475, 7, mint)
})
add('diptych', 'Pair full context with a closer crop', () => {
  imageBox(219, 255, 402, 462, 1.08)
  fade(q, () => imageBox(609, 255, 344, 462, 1.3 + h))
  text(a, 218, 454, 343, 42)
  text(b, 610, 454, 300, 42)
})
group = 'news'
add('dateline', 'Slide a dated lead under a news masthead', () => {
  rect(48, 88, 711 * q, 84, gold)
  fade(q, () => text(a, 401, 131, 623, 48, ink))
  text(b, 400, 316, 664, 94)
  for (let i = 0; i < 3; i++) rect(61, 419 + i * 49, 655 * h, 13, sky)
})
add('breaking-line', 'Pull a headline out of a central rule', () => {
  line(400 - 351 * q, 300, 400 + 351 * q, 300, 12, gold)
  fade(h, () => {
    text(a, 400, 292 - h * 113, 604, 83)
    text(b, 400, 307 + h * 99, 623, 63, mint)
  })
})
add('dispatch', 'Open a dispatch envelope', () => {
  box(400, 360, 647, 322, violet)
  box(400, 337 - 136 * q, 534, 255, cream)
  text(a, 400, 290 - 136 * q, 489, 51, ink)
  poly(
    [
      [75, 202],
      [400, 391],
      [725, 202],
      [725, 524],
      [75, 524],
    ],
    sky,
  )
  fade(h, () => text(b, 400, 456, 550, 50, ink))
})
add('calendar', 'Flip the top sheet of a calendar', () => {
  box(400, 316, 562, 445, cream)
  rect(119, 90, 562, 103, red)
  for (let x of [227, 573]) line(x, 58, x, 128, 23, ink)
  text(b, 400, 347, 489, 79, ink)
  rect(118, 194, 564, 345 * (1 - h), gold)
  fade(1 - q, () => text(a, 400, 331, 494, 77, ink))
})
add('microphone', 'Bring a speaker identification on air', () => {
  for (let i = 0; i < 19; i++)
    box(65 + i * 37, 237, 14, 32 + Math.abs(sin(i * 3.4 + q * 5)) * 198, sky)
  box(400, 202, 146, 266, cream, 73)
  line(400, 334, 400, 405, 18, cream)
  pair(194, 507, 606)
})
add('ticker-window', 'Settle a ticker into a lower third', () => {
  rect(22, 105, 749 * q, 292, violet)
  fade(h, () => text(a, 400, 252, 647, 93))
  tag(b, 1060 - 662 * j, 447, 639, gold)
})
add('front-page', 'Build a newspaper cover in columns', () => {
  box(400, 300, 601, 545, cream)
  text(a, 400, 111, 531, 66, ink)
  line(137, 163, 131 + 523 * q, 163, 6, ink)
  box(262, 305, 232, 219, violet)
  for (let i = 0; i < 6; i++) rect(402, 203 + i * 36, 241 * h, 15, ink)
  fade(j, () => text(b, 400, 496, 524, 54, ink))
})
add('locator', 'Locate a city with a crosshair', () => {
  for (let k = 1; k < 4; k++) arc(389, 253, 71 * k, 1, violet, 7)
  line(75, 253, 709, 253, 3, sky)
  line(389, 63, 389, 447, 3, sky)
  dot(104 + 285 * q, 102 + 151 * h, 32, gold)
  labels()
})
add('clock-change', 'Move a clock between milestones', () => {
  arc(404, 261, 202, 1, sky)
  for (let k = 0; k < 12; k++)
    local(404, 261, (k * PI) / 6, () => dot(0, -176, 7, gold))
  local(404, 261, h * PI * 1.5, () => line(0, 0, 0, -145, 12, mint))
  line(404, 261, 484, 299, 14, cream)
  labels()
})
add('update-log', 'Insert the latest item above an earlier update', () => {
  line(90, 99, 90, 499, 4, sky)
  for (let i = 0; i < 2; i++) {
    let y = 148 + (i ? 0 : 269 * q)
    dot(90, y, 22, i ? mint : sky)
    fade(i ? h : 1, () => tag(i ? b : a, 455, y, 570, i ? mint : cream))
  }
})
group = 'sports'
add('finish-line', 'Cross a checkered finish', () => {
  for (let i = 0; i < 28; i++)
    box(
      629 + (i % 2) * 41,
      28 + Math.floor(i / 2) * 34,
      41,
      34,
      (i + Math.floor(i / 2)) % 2 ? cream : ink,
      0,
    )
  for (let k = 0; k < 2; k++) {
    line(31, 173 + k * 185, 761, 173 + k * 185, 5, sky)
    dot(67 + (k ? 540 * h : 646 * q), 173 + k * 185, 37, k ? gold : mint)
  }
  labels()
})
add('court-arc', 'Show a basketball arc to the rim', () => {
  line(697, 65, 697, 301, 19, cream)
  line(550, 249, 701, 249, 15, red)
  for (let i = 0; i < 6; i++) line(552 + i * 27, 261, 577 + i * 16, 369, 3, sky)
  local(
    104 + 515 * q,
    381 - 147 * q - 196 * sin(PI * q) + 135 * j,
    q * 6,
    () => {
      dot(0, 0, 52, peach)
      line(-49, 0, 49, 0, 5, ink)
      line(0, -49, 0, 49, 5, ink)
    },
  )
  labels()
})
add('formation', 'Place players on a pitch', () => {
  box(400, 251, 722, 438, '#14504a')
  arc(400, 249, 88, 1, cream, 3)
  line(400, 34, 400, 467, 3, cream)
  for (let i = 0; i < 8; i++) {
    let x = [0, 1, 1, 2, 2, 2, 3, 3][i],
      y = [240, 136, 350, 91, 245, 390, 166, 316][i]
    dot(94 + x * 197 * q, y, 25, i < 4 ? gold : cream)
  }
  labels()
})
add('podium', 'Raise a podium for two finalists', () => {
  for (let i = 0; i < 2; i++) {
    let y = 484 - (i ? 201 * h : 347 * q)
    rect(101 + i * 302, y, 284, 491 - y, i ? sky : gold, 7)
    fade(i ? h : q, () => text(i ? b : a, 243 + i * 302, y + 87, 257, 54, ink))
  }
})
add('stopwatch', 'Start a race timer and mark a lap', () => {
  box(400, 61, 79, 58, cream)
  arc(400, 291, 191, 1, cream, 10)
  arc(400, 291, 167, q * 0.76, mint, 22)
  local(400, 291, q * PI * 1.52, () => line(0, 0, 0, -138, 8, gold))
  tag(a, 400, 305, 235, ink, 45)
  text(a, 400, 305, 210, 42)
  text(b, 400, 562, 633, 52)
})
add('substitution', 'Exchange players with opposing arrows', () => {
  for (let k = 0; k < 2; k++) {
    let y = 160 + k * 256,
      x = k ? 711 - 571 * h : 89 + 571 * q,
      d = k ? -1 : 1
    line(k ? 711 : 89, y, x, y, 16, k ? peach : mint)
    poly(
      [
        [x + 43 * d, y],
        [x - 11 * d, y - 31],
        [x - 11 * d, y + 31],
      ],
      k ? peach : mint,
    )
    text(k ? b : a, 402, y - 64, 521)
  }
})
add('bracket', 'Converge finalists on a bracket', () => {
  tag(a, 197, 121, 325)
  tag(b, 197, 435, 325, gold)
  for (let y of [121, 435])
    path(
      [
        [368, y],
        [502, y],
        [502, 277],
        [609, 277],
      ],
      h,
    )
  text('?', 682, 277, 116, 124)
})
add('stadium-lights', 'Light the arena before a fixture', () => {
  for (let i = 0; i < 2; i++) {
    let x = i ? 678 : 118
    box(x, 91, 163, 68, ink)
    dots(x - 46, 91, 3, i ? h : q)
    fade(i ? h : q, () =>
      poly(
        [
          [x - 70, 129],
          [x + 70, 129],
          [649, 428],
          [158, 428],
        ],
        '#fff2d43b',
      ),
    )
  }
  box(400, 439, 724, 41, mint)
  labels()
})
add('play-route', 'Trace a possession through passing lanes', () => {
  let route = [
    [111, 398],
    [299, 112],
    [448, 340],
    [681, 105],
  ]
  path(route, h, gold)
  for (const [x, y] of route) {
    dot(x, y, 29, cream)
    dot(x, y, 16, ink)
  }
  for (let i = 0; i < 3; i++) {
    let x = 189 + i * 218
    line(x - 21, 202, x + 21, 244, 10, red)
    line(x + 21, 202, x - 21, 244, 10, red)
  }
  labels()
})
add('tennis-rally', 'Bounce a ball across the net', () => {
  rect(51, 399, 701, 54, mint)
  line(400, 231, 400, 399, 12, cream)
  for (let i = 0; i < 7; i++) line(371, 244 + i * 22, 431, 244 + i * 22, 3, sky)
  dot(88 + 618 * h, 370 - 259 * Math.abs(sin(3 * PI * h)), 29, gold)
  labels()
})
group = 'entertainment'
add('clapper', 'Snap a clapper over a title', () => {
  box(400, 345, 603, 309, ink)
  local(101, 192, -0.29 * (1 - q), () => {
    rect(0, -76, 601, 77, cream)
    for (let i = 0; i < 7; i++)
      poly(
        [
          [i * 83, -75],
          [i * 83 + 44, -75],
          [i * 83 + 84, 0],
          [i * 83 + 41, 0],
        ],
        violet,
      )
  })
  text(a, 400, 296, 531, 70)
  fade(h, () => text(b, 400, 415, 524, 55, gold))
})
add('film-reel', 'Spin a film reel into a credit', () => {
  dot(272, 284, 219, sky)
  for (let i = 0; i < 5; i++)
    local(272, 284, i * PI * 0.4 + q * 3, () => dot(0, -127, 64, ink))
  dot(272, 284, 29, gold)
  text(a, 643, 219, 278)
  fade(h, () => text(b, 643, 345, 266, 48, mint))
})
add('spotlight', 'Sweep a spotlight onto a performer label', () => {
  let x = 133 + 283 * q
  poly(
    [
      [283, 19],
      [367, 19],
      [x + 316, 481],
      [x - 194, 481],
    ],
    '#ffdd8844',
  )
  box(364, 33, 196, 49, cream)
  fade(h, () => text(a, 416, 351, 404, 68, gold))
  text(b, 409, 555, 695)
})
add('record-spin', 'Rotate vinyl under a track title', () => {
  dot(373, 269, 242, ink)
  for (let i = 0; i < 11; i++) arc(373, 269, 119 + 11 * i, 1, violet, 2)
  local(373, 269, q * 4, () => {
    dot(0, 0, 109, peach)
    dot(0, 0, 17, ink)
    dot(0, -79, 14, cream)
  })
  line(703, 99, 544, 322, 22, sky)
  labels()
})
add('stage-doors', 'Open two stage doors around a reveal', () => {
  text(a, 400, 268, 476, 78)
  for (let k = 0; k < 2; k++) {
    let w = 355 - 309 * q
    rect(k ? 756 - w : 44, 52, w, 412, '#a04160')
    for (let i = 0; i < 5; i++)
      line(
        (k ? 756 - w : 44) + (w * i) / 5,
        62,
        (k ? 756 - w : 44) + (w * i) / 5,
        455,
        4,
        peach,
      )
  }
  text(b, 400, 537, 692, 47, gold)
})
add('cast-roll', 'Roll a pair of credits into frame', () => {
  line(86, 284, 720, 284, 5, gold)
  text(a, 400, 619 - 428 * q, 607, 76)
  fade(h, () => text(b, 400, 602 - 225 * h, 635, 59, sky))
})
add('ticket-tear', 'Separate the stub from a ticket', () => {
  box(324, 278, 497, 302, gold)
  local(644 + 79 * h, 278 + 178 * h, 0.26 * h, () => {
    box(0, 0, 144, 300, cream)
    for (let k = 0; k < 19; k++) rect(-45, -108 + 12 * k, 90, (k % 3) + 3, ink)
  })
  text(a, 320, 225, 424, 61, ink)
  text(b, 320, 339, 400, 48, ink)
})
add('equalizer', 'Build a waveform between track labels', () => {
  for (let i = 0; i < 35; i++)
    box(
      61 + i * 20,
      289,
      13,
      23 + 266 * Math.abs(sin(i * 0.3 + 4 * q)) * cl(q * 3 - i / 18),
      i % 3 ? mint : gold,
      7,
    )
  text(a, 401, 71, 639)
  text(b, 400, 523, 654)
})
add('countdown', 'Sweep a film leader into the title', () => {
  line(400, 44, 400, 470, 4, sky)
  line(125, 260, 675, 260, 4, sky)
  arc(400, 260, 202, h, gold, 13)
  dot(400, 260, 134, ink)
  text(h < 0.98 ? Math.ceil(3 - 3 * h) : a, 400, 260, 244, 93)
  text(b, 400, 531, 641, 52, mint)
})
add('marquee', 'Chase lights around a show listing', () => {
  box(400, 287, 719, 366, ink)
  for (let i = 0; i < 15; i++)
    for (let y of [132, 442])
      dot(77 + i * 46, y, 13, i <= 14 * q ? gold : violet)
  text(a, 400, 245, 605, 72)
  fade(j, () => text(b, 400, 351, 605, 51, mint))
})
group = 'science'
add('pendulum-lab', 'Trace a swinging mass', () => {
  line(211, 52, 589, 52, 18, sky)
  local(400, 52, 0.81 * cos(h * PI * 2), () => {
    line(0, 0, 0, 358, 7, cream)
    dot(0, 358, 45, gold)
  })
  labels()
})
add('prism', 'Spread incoming light through a prism', () => {
  poly(
    [
      [384, 85],
      [238, 397],
      [523, 397],
    ],
    '#b5dfef55',
  )
  line(31, 265, 31 + 349 * q, 265, 10, cream)
  for (let i = 0; i < 5; i++)
    line(
      380,
      265,
      380 + 360 * h,
      265 + (i - 2) * 82 * h,
      9,
      [red, peach, gold, mint, sky][i],
    )
  labels()
})
add('wave-shift', 'Show wavelength changing along an axis', () => {
  line(27, 280, 776, 280, 4, sky)
  for (let k = 0; k < 2; k++)
    path(
      Array.from({ length: 161 }, (_, i) => [
        39 + 4.5 * i,
        280 + 116 * sin(i * 0.117 * (k + 1) + k * q * 3),
      ]),
      k ? h : q,
      k ? gold : mint,
      7,
    )
  labels()
})
add('eclipse', 'Slide a shadow across a lit disc', () => {
  dot(399, 257, 202, gold)
  arc(399, 257, 212, 1, '#ffcf5577', 7)
  dot(87 + 339 * h, 245, 191, midnight)
  labels()
})
add('magnet', 'Draw field lines around two poles', () => {
  for (let r of [107, 151, 199]) {
    c.save()
    c.translate(400, 263)
    c.scale(1.55, 1)
    arc(0, 0, r, q, sky, 3)
    c.restore()
  }
  box(272, 264, 256, 104, red)
  box(528, 264, 256, 104, sky)
  text('N', 272, 264)
  text('S', 528, 264, 144, 52, ink)
  labels()
})
add('layers', 'Separate a stack into a cutaway', () => {
  for (let i = 3; i >= 0; i--) {
    let y = 235 + (i - 1) * (32 + 68 * q)
    poly(
      [
        [115, y],
        [399, y - 87],
        [685, y],
        [399, y + 87],
      ],
      [mint, gold, peach, violet][i],
    )
  }
  labels()
})
add('bond', 'Join two atoms at a common bond', () => {
  for (let k of [-1, 1]) {
    let x = 400 + k * (243 - 152 * q)
    dot(x, 273, 79, k < 0 ? sky : gold)
    arc(x, 273, 151, 1, mint, 4)
    local(x, 273, k * h * 5, () => dot(151, 0, 17, cream))
  }
  labels()
})
add('lens-focus', 'Converge parallel rays at a focus', () => {
  box(365, 245, 78, 411, sky, 39)
  for (let k = -2; k <= 2; k++)
    path(
      [
        [55, 245 + k * 67],
        [365, 245 + k * 67],
        [677, 245],
      ],
      h,
      gold,
      6,
    )
  dot(677, 245, 17 * j, mint)
  labels()
})
add('diffusion', 'Let two groups of particles mix', () => {
  box(404, 254, 715, 413, ink)
  for (let i = 0; i < 42; i++) {
    let x = i % 2 ? 224 : 577
    dot(
      x + 124 * cos(i * 9) + h * (400 - x + 159 * sin(i * 7)),
      100 + ((i * 17) % 318),
      14,
      i % 2 ? peach : mint,
    )
  }
  labels()
})
add('cell-division', 'Split one cell into two', () => {
  for (let d of [-1, 1]) {
    let x = 400 + d * 191 * h
    dot(x, 265, 151, '#77ead666')
    arc(x, 265, 151, 1, mint, 6)
    dot(x, 265, 47, gold)
  }
  labels()
})
group = 'travel'
add('summit', 'Ascend a mountain profile', () => {
  poly(
    [
      [48, 462],
      [229, 131],
      [355, 289],
      [567, 54],
      [757, 462],
    ],
    violet,
  )
  path(
    [
      [56, 460],
      [229, 131],
      [355, 289],
      [567, 54],
    ],
    h,
    mint,
  )
  fade(j, () =>
    poly(
      [
        [567, 54],
        [664, 96],
        [567, 128],
      ],
      gold,
    ),
  )
  labels()
})
add('compass', 'Turn a compass toward the destination', () => {
  arc(402, 249, 196, 1, sky)
  local(402, 249, -1.62 + 2.31 * h, () => {
    poly(
      [
        [-35, 0],
        [0, -183],
        [35, 0],
      ],
      red,
    )
    poly(
      [
        [-35, 0],
        [0, 183],
        [35, 0],
      ],
      cream,
    )
    dot(0, 0, 15, ink)
  })
  labels()
})
add('island-hop', 'Hop between islands on a dotted route', () => {
  for (let i = 0; i < 4; i++) {
    let x = 109 + 192 * i,
      y = 253 + 88 * cos(i * PI)
    dot(x, y, 76, sky)
    dot(x, y, 63, mint)
  }
  for (let i = 0; i < 42 * q; i++)
    dot(109 + i * 14, 253 + 88 * cos((i * PI) / 14), 6, ink)
  labels()
})
add('metro', 'Locate an interchange between train lines', () => {
  path(
    [
      [57, 379],
      [283, 379],
      [528, 134],
      [748, 134],
    ],
    q,
    mint,
    21,
  )
  path(
    [
      [164, 74],
      [350, 74],
      [350, 438],
      [638, 438],
    ],
    h,
    gold,
    19,
  )
  dot(350, 312, 31 * j, cream)
  labels()
})
add('road', 'Drive a road into the horizon', () => {
  poly(
    [
      [54, 470],
      [334, 85],
      [465, 85],
      [753, 470],
    ],
    violet,
  )
  for (let i = 0; i < 6; i++) {
    const k = (i + h * 0.9) / 6
    box(400, 100 + 345 * k * k, 7 + k * 11, 9 + 49 * k, cream)
  }
  line(37, 84, 761, 84, 8, sky)
  labels()
})
add('city-rise', 'Reveal a skyline behind location names', () => {
  for (let i = 0; i < 10; i++) {
    const height = (170 + 233 * Math.abs(sin(i * 4))) * cl(q * 2 - i / 10)
    rect(42 + i * 72, 473 - height, 68, height, i % 2 ? violet : sky, 4)
    for (let n = 0; n < height / 64 - 1; n++)
      box(75 + i * 72, 440 - 64 * n, 23, 23, gold, 2)
  }
  labels()
})
add('departure-board', 'Flip a departure row into place', () => {
  for (let n = 0; n < 3; n++) {
    const z = [q, h, j][n]
    box(392, 122 + 165 * n, 685, 139 * z, ink)
    fade(z, () => {
      dot(113, 122 + 165 * n, 17, n === 2 ? mint : gold)
      text([a, '↓', b][n], 435, 122 + 165 * n, 489, 58)
    })
  }
})
add('sail', 'Move a sailboat between shore labels', () => {
  for (let i = 0; i < 3; i++)
    path(
      Array.from({ length: 60 }, (_, n) => [
        30 + n * 12,
        358 + i * 43 + sin(n * 0.5 + h * 4) * 13,
      ]),
      1,
      sky,
      6,
    )
  local(159 + 466 * h, 329 + 13 * sin(5 * h), 0.1 * sin(10 * h), () => {
    poly(
      [
        [-111, -43],
        [114, -43],
        [81, 15],
        [-71, 15],
      ],
      gold,
    )
    poly(
      [
        [0, -60],
        [0, -258],
        [103, -60],
      ],
      cream,
    )
  })
  labels()
})
add('switchback', 'Reveal a winding ascent with trail markers', () => {
  let p = [
    [122, 445],
    [643, 355],
    [188, 233],
    [690, 97],
  ]
  path(p, h, sky, 15)
  for (let i = 0; i < 4; i++) dot(...p[i], 23 * cl(h * 4 - i), gold)
  labels()
})
add('flight-path', 'Follow a flight between two cities', () => {
  const curve = (t) => [84 + t * 627, 384 - 268 * sin(PI * t)]
  path(
    Array.from({ length: 41 }, (_, n) => curve(n / 40)),
    q,
    sky,
    4,
  )
  local(...curve(q), Math.atan(-1.34 * cos(PI * q)), () =>
    poly(
      [
        [-57, -55],
        [64, 0],
        [-57, 55],
        [-28, 0],
      ],
      gold,
    ),
  )
  labels()
})
// Additional stage drawings. All measurements in stage pixels.
// q establishes the setting, h drives the main action, j resolves it.
function repeat(n, fn) {
  for (let i = 0; i < n; i++) fn(i, i / (n - 1))
}
function trace(k, ...xy) {
  path(
    Array.from({ length: xy.length / 2 }, (_, i) => xy.slice(i * 2, i * 2 + 2)),
    k,
  )
}
function spin(x, y, t, fn) {
  c.save()
  c.translate(x, y)
  c.rotate(t)
  fn()
  c.restore()
}
function pin(x, y, k = h) {
  line(x, y, x, y - 72 * k, 8, gold)
  dot(x, y - 72 * k, 27 * k, gold)
  dot(x, y - 72 * k, 10 * k, ink)
}
function scene(id, use, fn) {
  add(id, use, () => {
    fn()
    fade(q, labels)
  })
}
function band(x, y, w, l, f = violet) {
  box(x, y, w, l, f, 6)
}
function ring(x, y, r, k = h) {
  arc(x, y, r, k, mint, 9)
}
function ticks(n, x, y, w) {
  repeat(n, (i, u) => band(x + w * u, y, 5, i % 5 ? 22 : 46, cream))
}
function flag(x, y, k = j) {
  line(x, y, x, y - 145 * k, 9, cream)
  poly(
    [
      [x, y - 145 * k],
      [x + 90 * k, y - 116 * k],
      [x, y - 85 * k],
    ],
    gold,
  )
}
group = 'maps'
scene('delta', 'Trace a river splitting into distributaries', () => {
  trace(q, 90, 35, 290, 160, 330, 268)
  repeat(5, (i, u) =>
    trace(
      h,
      330,
      268,
      380 + u * 280,
      315 - u * 190,
      420 + u * 320,
      458 - u * 300,
    ),
  )
  pin(580, 308, j)
})
scene('city-block', 'Turn corners on a schematic street grid', () => {
  repeat(5, (i) =>
    repeat(3, (k) => box(105 + 148 * i, 85 + 142 * k, 122, 112, violet)),
  )
  trace(h, 32, 14, 32, 156, 476, 156, 476, 440, 760, 440)
  pin(758, 440, j)
})
scene('range-rings', 'Measure reach from a central base', () => {
  repeat(4, (i) => arc(320, 255, 52 + i * 54, q, violet, 7))
  dot(320, 255, 18, gold)
  trace(h, 320, 255, 510, 154, 708, 154)
  pin(510, 154, j)
})
scene('coast', 'Track a ferry crossing between shores', () => {
  poly(
    [
      [0, 20],
      [210, 25],
      [130, 260],
      [260, 466],
      [0, 466],
    ],
    violet,
  )
  poly(
    [
      [800, 20],
      [615, 20],
      [680, 180],
      [550, 325],
      [635, 460],
      [800, 460],
    ],
    violet,
  )
  repeat(7, (i) => line(250, 85 + i * 60, 550, 85 + i * 60, 3, sky))
  spin(140 + 498 * h, 260, 0, () => {
    poly(
      [
        [-60, 0],
        [60, 0],
        [35, 32],
        [-35, 32],
      ],
      gold,
    )
    band(0, -20, 55, 35, cream)
  })
})
scene('rail-transfer', 'Follow a change between two train lines', () => {
  trace(q, 40, 85, 240, 85, 400, 250, 770, 250)
  path(
    [
      [400, 30],
      [400, 350],
      [520, 460],
      [750, 460],
    ],
    h,
    gold,
    18,
  )
  for (const [x, y] of [
    [100, 85],
    [400, 250],
    [610, 460],
  ])
    dot(x, y, 21, cream)
  ring(400, 250, 53, j)
})
scene('border', 'Show a crossing through a single checkpoint', () => {
  repeat(10, (i) => band(400, 40 + i * 46, 10, 31, sky))
  band(400, 248, 102, 126, ink)
  band(400, 204, 100, 15, gold)
  band(400, 292, 100, 15, gold)
  dot(80 + 640 * h, 248, 30, mint)
})
scene('terrain', 'Locate the pass between contour peaks', () => {
  repeat(5, (i) => {
    arc(200, 248, 25 + 37 * i, q, sky, 6)
    arc(610, 215, 18 + i * 39, h, gold, 6)
  })
  trace(j, 350, 460, 407, 230, 364, 35)
})
scene('runway', 'Show the final approach and landing strip', () => {
  band(400, 260, 214, 460)
  repeat(7, (i) => band(400, 60 + i * 65, 12, 32, cream))
  spin(400, 480 - 343 * h, 0, () => {
    poly(
      [
        [0, -92],
        [18, -22],
        [125, 26],
        [15, 18],
        [10, 66],
        [-10, 66],
        [-15, 18],
        [-125, 26],
        [-18, -22],
      ],
      gold,
    )
  })
})
scene('inset-map', 'Pull a local detail out of a region', () => {
  poly(
    [
      [22, 200],
      [210, 48],
      [356, 168],
      [260, 438],
      [53, 390],
    ],
    violet,
  )
  ring(195, 206, 46, q)
  trace(h, 236, 172, 468, 68, 750, 68)
  trace(h, 236, 240, 468, 420, 750, 420)
  fade(j, () => {
    band(614, 244, 293, 350, sky)
    line(490, 293, 700, 140, 21, ink)
    pin(614, 210)
  })
})
scene('globe-turn', 'Connect two longitudes on a globe', () => {
  ring(400, 246, 230, q)
  repeat(4, (i) => {
    c.beginPath()
    c.ellipse(400, 246, 25 + i * 53, 228, 0, 0, PI * 2)
    c.strokeStyle = violet
    c.lineWidth = 6
    c.stroke()
  })
  line(172, 246, 628, 246, 6, cream)
  arc(400, 277, 166, 0.5 * h, gold, 14, PI)
  dot(566, 277, 20 * j, gold)
})

group = 'timeline'
add('interval', 'Bracket a precise time span', () => {
  ticks(31, 55, 286, 690)
  trace(h, 155, 220, 155, 146, 619, 146, 619, 220)
  tag(a, 175, 385)
  fade(j, () => tag(b, 610, 385, 340, gold))
})
add('page-turn', 'Turn the page between two dates', () => {
  band(400, 300, 754, 415, cream)
  text(a, 211, 300, 314, 64, ink)
  line(400, 96, 400, 506, 6, ink)
  band(582, 300, 355, 395, gold)
  text(b, 582, 300, 313, 64, ink)
  band(403 + 178 * (1 - h), 300, 355 * (1 - h), 395, sky)
})
scene('hourglass', 'Show a countdown as sand runs out', () => {
  band(400, 38, 388, 25, cream)
  band(400, 466, 388, 25, cream)
  trace(1, 239, 58, 560, 443)
  trace(1, 560, 58, 239, 443)
  poly(
    [
      [400, 250],
      [400 - 145 * (1 - h), 75 + h * 175],
      [400 + 145 * (1 - h), 75 + h * 175],
    ],
    gold,
  )
  poly(
    [
      [255, 437],
      [400, 437 - h * 158],
      [545, 437],
    ],
    gold,
  )
  band(400, 330, 6, 171 * (1 - j), gold)
})
scene('sun-path', 'Mark the daylight window', () => {
  line(54, 403, 746, 403, 12, sky)
  arc(400, 403, 290, h / 2, mint, 8, PI)
  dot(400 - 290 * cos(PI * h), 403 - 290 * sin(PI * h), 51, gold)
  repeat(3, (i) => band(400, 428 + i * 23, 400 - 74 * i, 7, sky))
})
add('milestone-tree', 'Separate an earlier event from its consequence', () => {
  trace(q, 400, 557, 400, 42)
  trace(h, 400, 386, 299, 294, 60, 294)
  trace(j, 400, 245, 505, 142, 749, 142)
  tag(a, 191, 388)
  fade(j, () => tag(b, 605, 238, 340, gold))
})
scene('rewind', 'Step back from the current point', () => {
  repeat(6, (i) => band(80 + i * 126, 410, 12, 78, sky))
  path(
    [
      [712, 410],
      [83, 410],
    ],
    h,
    gold,
  )
  repeat(2, (i) =>
    spin(470 + i * 147 - 270 * h, 214, 0, () =>
      poly(
        [
          [-73, 0],
          [55, -98],
          [55, 98],
        ],
        mint,
      ),
    ),
  )
})
scene('overlap-window', 'Find a common window across schedules', () => {
  ticks(16, 58, 103, 680)
  rect(58, 182, 447 * q, 81, mint)
  rect(307, 298, 434 * h, 81, gold)
  fade(j, () => rect(307, 123, 198, 330, '#ffffff45'))
})
add('time-gap', 'Mark omitted time with a broken axis', () => {
  trace(q, 28, 310, 331, 310, 366, 245)
  trace(h, 432, 370, 469, 310, 760, 310)
  line(370, 370, 430, 245, 14, gold)
  tag(a, 186, 166)
  fade(j, () => tag(b, 611, 445, 345, gold))
})
scene('seasons', 'Pass between phases in an annual cycle', () => {
  repeat(4, (i) =>
    arc(
      400,
      245,
      184,
      0.222 * q,
      [sky, mint, gold, peach][i],
      68,
      (i * PI) / 2,
    ),
  )
  spin(400, 245, PI * 1.5 * h, () => line(0, 0, 138, 0, 16, cream))
  dot(400, 245, 39, cream)
})
scene('deadline', 'Count down the remaining days on a planner', () => {
  repeat(21, (i) => {
    const x = 104 + (i % 7) * 99,
      y = 112 + 134 * Math.floor(i / 7)
    box(x, y, 80, 104, i === 20 ? gold : cream)
    if (i < 20 && i < 20 * h) line(x - 22, y + 32, x + 22, y - 32, 9, red)
  })
  ring(698, 380, 65, j)
})

group = 'evidence'
add('redaction', 'Uncover the key wording in a file', () => {
  page(400, 300, 680, 540)
  band(400, 277, 633, 238, cream)
  text(a, 400, 226, 542, 60, ink)
  text(b, 400, 331, 542, 60, ink)
  rect(96, 185, 608 * (1 - h), 84, ink)
  rect(96, 290, 608 * (1 - j), 84, ink)
})
add('transcript', 'Tie a recorded phrase to a speaker', () => {
  repeat(45, (i, u) =>
    band(
      45 + u * 710,
      210,
      9,
      20 + Math.abs(sin(i * 1.7)) * 154,
      u < h ? gold : violet,
    ),
  )
  text(a, 400, 58, 600)
  line(45 + 710 * h, 96, 45 + 710 * h, 337, 6, cream)
  fade(j, () => tag(b, 400, 449, 686))
})
add('correction', 'Cross out an earlier claim and insert a correction', () => {
  text(a, 400, 159, 665, 80)
  path(
    [
      [88, 180],
      [712, 138],
    ],
    h,
    red,
    18,
  )
  fade(j, () => tag(b, 400, 385, 680, mint, 72))
})
add('paper-clip', 'Attach a supporting memo to a source', () => {
  page(290, 285, 458, 493)
  tag(a, 286, 170)
  spin(517, 372, 0.22 * (1 - h), () => {
    band(0, 0, 414, 272, gold)
    text(b, 0, 0, 369, 60, ink)
  })
  arc(379, 242, 31, h, ink, 11)
  line(348, 242, 348, 242 + 125 * j, 10, ink)
})
add('dialogue', 'Separate a prompt from its reply', () => {
  box(313, 143, 568, 168, cream, 68)
  poly(
    [
      [88, 181],
      [44, 284],
      [201, 200],
    ],
    cream,
  )
  text(a, 313, 143, 475, 64, ink)
  fade(h, () => {
    box(490, 398, 565, 172, gold, 69)
    poly(
      [
        [643, 451],
        [758, 544],
        [706, 430],
      ],
      gold,
    )
    text(b, 490, 398, 480, 62, ink)
  })
})
add('dossier', 'Pull a record from a file folder', () => {
  band(400, 361, 700, 350, violet)
  band(202, 189, 283, 113, violet)
  band(400, 323 - 138 * h, 577, 308, cream)
  text(a, 400, 271 - 138 * h, 514, 61, ink)
  poly(
    [
      [24, 281],
      [776, 281],
      [713, 549],
      [87, 549],
    ],
    gold,
  )
  text(b, 400, 407, 533, 76, ink)
})
add('signature', 'Distinguish a document and its signatory', () => {
  band(400, 289, 708, 521, cream)
  text(a, 400, 131, 600, 65, ink)
  path(
    [
      [99, 381],
      [157, 252],
      [167, 406],
      [309, 304],
      [181, 314],
      [265, 388],
      [397, 325],
      [463, 368],
      [696, 320],
    ],
    h,
    violet,
    11,
  )
  line(98, 418, 698, 418, 5, ink)
  fade(j, () => text(b, 400, 481, 541, 47, ink))
})
scene('citation-web', 'Cross-check independent references', () => {
  page(177, 243, 245, 321)
  page(622, 243, 245, 321)
  trace(h, 172, 227, 397, 54, 625, 227)
  trace(j, 175, 227, 400, 447, 625, 227)
  dot(400, 447, 32 * j, gold)
})
add('pinned-note', 'Pin the takeaway below a heading', () => {
  text(a, 400, 75, 690, 64)
  spin(400, 338, 0.15 * (1 - h), () => {
    band(0, 0, 534, 331, gold)
    poly(
      [
        [184, 165],
        [267, 83],
        [184, 83],
      ],
      cream,
    )
    text(b, 0, 0, 455, 60, ink)
  })
  dot(400, 202, 31 * j, red)
})
add('index-tabs', 'Switch the active section of a binder', () => {
  band(400, 316, 729, 420, cream)
  band(209, 100, 346, 119, sky)
  band(588, 100, 346, 119, gold)
  text(a, 209, 100, 307, 54, ink)
  text(b, 588, 100, 307, 54, ink)
  band(209 + 379 * h, 170, 342, 13, red)
  repeat(4, (i) => rect(96, 235 + i * 65, (568 - i * 55) * j, 16, violet))
})
group = 'photo'
function masked(fn) {
  c.save()
  c.beginPath()
  fn()
  c.clip()
  imageBox(400, 250, 770, 484, 1.17 - 0.17 * j)
  c.restore()
  fade(j, labels)
}
add('fan-open', 'Sweep a sector around the lower corner', () =>
  masked(() => {
    c.moveTo(15, 492)
    c.arc(15, 492, 945, -PI / 2, -PI / 2 + (h * PI) / 2)
  }),
)
add('jigsaw', 'Build the full image in diagonal waves', () =>
  masked(() =>
    repeat(20, (i) => {
      let x = i % 5,
        y = i >> 2,
        k = cl(h * 4 - (x + y) * 0.42)
      c.rect(15 + x * 154, 8 + y * 121, 154 * k, 121 * k)
    }),
  ),
)
add('torn-edge', 'Uncover a photo along a ragged paper edge', () =>
  masked(() => {
    c.moveTo(0, 0)
    repeat(27, (i, u) => c.lineTo(850 * h - 30 + 24 * sin(i * 7.91), 500 * u))
    c.lineTo(0, 500)
  }),
)
add('bow-tie', 'Join two triangular image windows', () =>
  masked(() => {
    repeat(2, (i) => {
      c.moveTo(800 * i, 500*(1-i))
      c.lineTo(800 * i, 500*i)
      c.lineTo(800 * i + (1 - 2 * i) * 400 * h, 250)
      c.closePath()
    })
    if (j > 0) c.rect(400-400*j, 0, 800*j, 500)
  }),
)
add('expanding-cross', 'Expand the center axes of a still', () =>
  masked(() => {
    c.rect(400 - 400 * j, 0, 800 * j, 500)
    c.rect(0, 250 - 160 * h, 800, 320 * h)
  }),
)
add('wave-reveal', 'Raise a rolling horizon to reveal scenery', () =>
  masked(() => {
    c.moveTo(0, 500)
    repeat(51, (i, u) =>
      c.lineTo(u * 800, 544 - 596 * h + 44 * sin(14 * u + 5 * h)),
    )
    c.lineTo(800, 500)
  }),
)
add('proof-sheet', 'Develop from a thumbnail into a mounted print', () => {
  spin(400, 249, (h - 1) * 0.45, () => {
    band(0, 0, 288 + 490 * h, 210 + 275 * h, cream)
    imageBox(0, 0, 253 + 490 * h, 174 + 275 * h)
  })
  fade(j, labels)
})
add('viewfinder', 'Lock a camera focus on the center', () => {
  imageBox(400, 248, 745, 477, 1.56 - 0.56 * h)
  repeat(4, (i) =>
    spin(400, 248, (i * PI) / 2, () =>
      trace(
        q,
        85 + 90 * (1 - h),
        29,
        85 + 90 * (1 - h),
        85 + 90 * (1 - h),
        29,
        85 + 90 * (1 - h),
      ),
    ),
  )
  dot(400, 248, 9 * j, gold)
  labels()
})
add('museum', 'Place a caption card beside an exhibit', () => {
  band(228, 298, 420, 538, cream)
  imageBox(228, 298, 390, 506, 1.3 - 0.3 * q)
  trace(h, 354, 272, 494, 134, 731, 134)
  fade(h, () => text(a, 631, 219, 301))
  fade(j, () => tag(b, 624, 353, 304, gold))
})
add('echo-print', 'Move a contextual crop behind the original', () => {
  fade(0.32, () => imageBox(400, 298, 785, 583, 1.8))
  imageBox(400, 285, 435 + 289 * h, 338, 1.1)
  tag(a, 226, 86)
  fade(j, () => tag(b, 579, 512, 350, gold))
})

group = 'data'
add('odometer', 'Roll a numeric percentage into place', () => {
  let n = Math.round(100 * v * h)
  repeat(3, (i) => {
    let x = 165 + i * 168
    band(x, 282, 151, 229, cream)
    text(
      String(n).padStart(3, '0')[i],
      x,
      282 + 38 * sin(h * PI * (i + 1)),
      125,
      150,
      ink,
    )
    line(x - 74, 282, x + 74, 282, 3, violet)
  })
  text('%', 680, 282, 147, 112, gold)
})
add('speed-gauge', 'Read a semicircular indicator', () => {
  arc(400, 380, 275, 0.5, violet, 54, PI)
  arc(400, 380, 275, 0.5 * h * v, mint, 54, PI)
  spin(400, 380, PI * h * v, () =>
    poly(
      [
        [0, -17],
        [-235, 0],
        [0, 17],
      ],
      cream,
    ),
  )
  dot(400, 380, 30, gold)
  pct(400, 498)
})
add('seat-plan', 'Show occupancy on a raked seating plan', () => {
  repeat(100, (i) => {
    let r = 119 + Math.floor(i / 20) * 58,
      t = 0.25 + (2.64 * (i % 20)) / 19
    box(
      400 - r * cos(t),
      48 + r * sin(t),
      14,
      35,
      i < Math.round(100 * v * h) ? mint : violet,
      4,
    )
  })
  pct(400, 499)
})
add('share-ribbon', 'Fold a percentage ribbon onto a rail', () => {
  let x = 82 + 636 * v * h
  band(400, 313, 636, 34)
  rect(82, 296, x - 82, 34, mint)
  poly(
    [
      [x - 47, 243],
      [x, 301],
      [x + 47, 243],
    ],
    gold,
  )
  ticks(21, 82, 375, 636)
  pct(140 + 520 * v * h, 153, 75)
})
add('reservoir', 'Fill a tapered vessel to a level mark', () => {
  poly(
    [
      [77, 55],
      [429, 55],
      [356, 515],
      [151, 515],
    ],
    sky,
  )
  let d = v * h
  poly(
    [
      [151 - 74 * d, 515 - 460 * d],
      [356 + 73 * d, 515 - 460 * d],
      [356, 515],
      [151, 515],
    ],
    violet,
  )
  line(73, 515 - 460 * d, 465, 515 - 460 * d, 9, gold)
  pct(620, 282)
})
add('keypad', 'Count complete tens then individual units', () => {
  repeat(10, (i) => {
    let x = 116 + (i % 5) * 141,
      y = i < 5 ? 116 : 273
    dot(x, y, 57, violet)
    arc(x, y, 51, cl(v * h * 10 - i), mint, 13)
    text(String(10 * (i + 1)), x, y, 81, 38)
  })
  pct(400, 463)
})
add('split-area', 'Partition an area and call out its share', () => {
  band(400, 280, 682, 290)
  rect(59, 135, 682 * v * h, 290, mint)
  trace(j, 59 + 341 * v, 273, 59 + 341 * v, 494, 279, 494)
  pct(458, 494, 85)
})
add('target-ring', 'Plot distance from a full target', () => {
  repeat(4, (i) => arc(287, 284, 60 + i * 52, q, violet, 28))
  dot(287, 284, 26, cream)
  spin(287 + 215 * (1 - v * h), 284, -0.87, () => {
    line(0, 0, 183, 0, 12, gold)
    poly(
      [
        [0, 0],
        [46, -20],
        [46, 20],
      ],
      gold,
    )
  })
  pct(637, 483, 81)
})
add('abacus', 'Slide one bead per percentage point', () => {
  repeat(10, (i) => {
    let y = 54 + i * 54
    line(32, y, 478, y, 5, sky)
    repeat(10, (k) => {
      let d = cl(100 * v * h - i * 10 - k)
      dot(210 + k * 28 - 160 * d, y, 13, d ? mint : violet)
    })
  })
  pct(638, 313, 76)
})
add('hundred-path', 'Follow progress along a winding trail', () => {
  let points = [
    [73, 98],
    [713, 98],
    [713, 292],
    [73, 292],
    [73, 486],
    [713, 486],
  ]
  path(points, 1, violet, 37)
  let left = 2308 * v * h
  for (let i = 1; i < points.length; i++) {
    const len = i % 2 ? 640 : 194
    path(points.slice(i - 1, i + 1), cl(left / len), mint, 27)
    left -= len
  }
  pct(400, 198, 74)
})

group = 'sports'
scene('goal-mouth', 'Land a shot in the far corner', () => {
  repeat(9, (i) => band(121 + i * 70, 203, 4, 288, sky))
  repeat(5, (i) => band(401, 63 + i * 71, 562, 4, sky))
  path(
    [
      [121, 355],
      [121, 58],
      [681, 58],
      [681, 355],
    ],
    q,
    cream,
    21,
  )
  dot(244 + h * 366, 441 - 301 * h - 98 * sin(PI * h), 45 - 13 * h, gold)
})
scene('basket', 'Trace a ball through the hoop', () => {
  band(726, 153, 22, 242, cream)
  trace(1, 532, 205, 565, 337, 655, 337, 690, 205)
  band(614, 204, 184, 14, red)
  dot(86 + 526 * q, 345 - 213 * q - 173 * sin(PI * q) + 291 * j, 45, gold)
})
scene('base-steal', 'Advance one base on a diamond', () => {
  path(
    [
      [400, 448],
      [610, 242],
      [400, 33],
      [190, 242],
      [400, 448],
    ],
    q,
    cream,
  )
  for (let [x, y] of [
    [400, 448],
    [610, 242],
    [400, 33],
    [190, 242],
  ])
    band(x, y, 55, 55, cream)
  dot(610 - 210 * h, 242 - 209 * h, 35, gold)
})
scene('pool-turn', 'Reverse direction at the wall', () => {
  repeat(4, (i) =>
    repeat(17, (k) => dot(57 + k * 42, 57 + i * 135, 10, k % 2 ? red : sky)),
  )
  band(762, 256, 15, 432, cream)
  spin(83 + 596 * q - 421 * j, 256, PI * h, () => {
    band(0, 0, 118, 40, mint)
    dot(72, 0, 26, cream)
  })
})
scene('long-jump', 'Mark the landing in a sand pit', () => {
  band(513, 401, 501, 112, gold)
  ticks(26, 266, 405, 492)
  band(214, 401, 24, 127, cream)
  dot(73 + 139 * q + 416 * h, 316 - 227 * sin(PI * h), 30, mint)
  band(628, 398, 8, 134 * j, ink)
})
scene('baton', 'Pass the baton between two runners', () => {
  line(45, 347, 755, 347, 6, sky)
  repeat(2, (i) => {
    let x = 94 + 255 * q + i * 160 + j * 180
    dot(x, 143, 32, cream)
    line(x, 194, x, 326, 52, i ? mint : gold)
    line(x, 203, x + (i ? -68 : 68), 233, 24, cream)
  })
  spin(161 + 255 * q + 26 * h + j * 180, 228, h - 0.5, () =>
    band(0, 0, 26, 153, red),
  )
})
scene('bell-lap', 'Ring the bell for a final lap', () => {
  spin(400, 90, 0.5 * sin(h * PI * 3) * (1 - j), () => {
    dot(0, 0, 38, cream)
    poly(
      [
        [-102, 32],
        [102, 32],
        [178, 288],
        [-178, 288],
      ],
      gold,
    )
    dot(0, 307, 43, gold)
  })
  repeat(3, (i) => arc(400, 218, 226 + i * 48, j * 0.13, sky, 9, -0.4))
})
scene('penalty-card', 'Raise an official warning', () => {
  spin(400, 420 - 175 * h, 0.38 * (1 - h), () => {
    box(0, 0, 269, 398, gold)
    dot(0, -49, 40, ink)
    band(0, -1, 75, 125, ink)
    dot(0, 113, 32, ink)
  })
})
scene('curling', 'Slide a stone onto the house', () => {
  repeat(3, (i) => dot(556, 245, 206 - i * 62, [red, cream, violet][i]))
  dot(71 + 470 * h, 266, 58, ink)
  band(71 + 470 * h, 266, 72, 27, gold)
})
scene('medal', 'Award a medal after the result', () => {
  poly(
    [
      [174, 28],
      [292, 28],
      [450, 294],
      [340, 294],
    ],
    red,
  )
  poly(
    [
      [516, 28],
      [628, 28],
      [468, 294],
      [355, 294],
    ],
    sky,
  )
  dot(400, 318, 145 * h, gold)
  fade(j, () => {
    arc(400, 318, 119, 1, ink, 6)
    text('1', 400, 318, 135, 120, ink)
  })
})
group = 'process'
scene('gear-train', 'Show coupled rotation', () => {
  repeat(2, (i) =>
    spin(238 + 324 * i, 257, (i ? -1 : 1) * h * 2 + i * 0.314, () => {
      repeat(10, (k) =>
        spin(0, 0, (k * PI) / 5, () => band(147, 0, 64, 48, i ? mint : gold)),
      )
      dot(0, 0, 146, i ? mint : gold)
      dot(0, 0, 68, ink)
      dot(99, 0, 19, ink)
    }),
  )
})
scene('filter-bed', 'Separate coarse and fine material', () => {
  repeat(12, (i) => band(92 + i * 56, 246, 36, 16, cream))
  repeat(10, (i) =>
    dot(
      120 + i * 56,
      66 + (i % 2 ? 144 * q : 367 * h),
      i % 2 ? 29 : 8,
      i % 2 ? gold : mint,
    ),
  )
})
scene('zipper', 'Interlock two streams of parts', () => {
  repeat(16, (i, u) => {
    let side = i % 2 ? 1 : -1
    band(
      400 + side * (50 + 170 * cl(u - h)),
      44 + i * 28,
      170,
      22,
      i % 2 ? sky : gold,
    )
  })
  box(400, 44 + 420 * h, 102, 117, cream)
  band(400, 44 + 420 * h, 32, 72, ink)
})
scene('pipeline-valve', 'Open a gate to release flow', () => {
  band(400, 276, 725, 144)
  rect(41, 241, 342 * q + 373 * j, 68, mint)
  band(400, 245 - 130 * h, 37, 259, cream)
  band(400, 124 - 94 * h, 192, 26, gold)
})
scene('conveyor', 'Move a parcel along rollers', () => {
  band(400, 361, 744, 112)
  repeat(8, (i) =>
    spin(88 + i * 89, 361, h * PI * 2, () => {
      dot(0, 0, 39, sky)
      band(0, 0, 13, 56, ink)
    }),
  )
  band(127 + 540 * h, 222, 155, 157, gold)
  band(127 + 540 * h, 174, 36, 62, cream)
})
scene('decision-gate', 'Route a decision toward one exit', () => {
  poly(
    [
      [399, 94],
      [545, 247],
      [399, 399],
      [253, 247],
    ],
    violet,
  )
  text('?', 400, 246, 130, 125)
  trace(q, 41, 247, 251, 247)
  path(
    [
      [545, 247],
      [729, 434],
    ],
    1,
    violet,
  )
  trace(h, 545, 247, 729, 61)
  tick(726, 62, j)
})
scene('feedback', 'Feed results back into the input stage', () => {
  box(148, 171, 180, 165, sky)
  box(651, 171, 180, 165, gold)
  trace(q, 239, 171, 557, 171)
  trace(h, 651, 260, 651, 417, 149, 417, 149, 260)
  poly(
    [
      [149, 252],
      [119, 305],
      [179, 305],
    ],
    mint,
  )
  dot(400, 171, 31 * q, mint)
})
scene('queue', 'Release the first item from a waiting line', () => {
  repeat(5, (i) => dot(87 + i * 90 + h * 85, 258, 37, sky))
  band(613, 260, 18, 338 * (1 - h), cream)
  dot(537 + 190 * h, 258, 39, gold)
})
scene('branch-prune', 'Remove an inactive branch', () => {
  trace(q, 401, 452, 401, 233, 201, 66)
  fade(1 - 0.76 * j, () => trace(q, 401, 233, 624, 66))
  path(
    [
      [510, 81],
      [634, 198],
    ],
    h,
    red,
    20,
  )
  path(
    [
      [510, 198],
      [634, 81],
    ],
    h,
    red,
    20,
  )
  dot(201, 66, 35 * j, mint)
})
scene('domino', 'Show a cascade from a single trigger', () => {
  repeat(7, (i) =>
    spin(65 + i * 95, 429, 1.07 * cl(h * 8 - i), () =>
      band(0, -157, 55, 314, i ? cream : gold),
    ),
  )
})

group = 'comparison'
add('mirror', 'Compare reflected positions', () => {
  line(400, 43, 400, 552, 8, sky)
  repeat(2, (i) =>
    spin(400, 299, 0, () => {
      c.scale(i ? -1 : 1, 1)
      poly(
        [
          [29, 151],
          [289, 151],
          [91, 151 - 299 * (i ? h : q)],
        ],
        i ? mint : gold,
      )
    }),
  )
  labels()
})
add('tradeoff', 'Highlight a tradeoff with opposing sliders', () => {
  repeat(2, (i) => {
    let y = 181 + i * 233
    text(i ? b : a, 172, y, 295)
    band(552, y, 384, 20)
    dot(390 + 324 * (i ? 1 - h : h), y, 38, i ? gold : mint)
  })
})
scene('link-test', 'Show whether two halves connect', () => {
  repeat(2, (i) =>
    spin(231 + i * 338 + (i ? 1 : -1) * 105 * (1 - h), 243, i * PI, () => {
      band(0, 0, 260, 209, i ? mint : cream)
      if (i === 0) dot(141, 0, 68, gold)
      else dot(130, 0, 69, ink)
    }),
  )
  dot(400, 243, 48 * j, gold)
})
scene('common-core', 'Isolate the common center of unlike shapes', () => {
  dot(202, 250, 175 * q, sky)
  band(593, 250, 330 * h, 330 * h, gold)
  repeat(2, (i) => dot(202 + i * 391, 250, 81 * j, ink))
  trace(j, 202, 250, 593, 250)
})
scene('same-area', 'Rearrange equal tiles into different shapes', () => {
  repeat(12, (i) => {
    band(82 + (i % 4) * 71, 173 + Math.floor(i / 4) * 71, 64, 64, sky)
    band(
      523 + (i % 2) * 71 + 115 * (1 - h),
      66 + Math.floor(i / 2) * 71,
      64,
      64,
      gold,
    )
  })
  fade(j, () => text('=', 400, 237, 96, 92))
})
add('pros-cons', 'Stage a benefit against a drawback', () => {
  repeat(2, (i) =>
    fade(i ? h : q, () => {
      dot(142, 157 + 264 * i, 75, i ? peach : mint)
      text(i ? '−' : '+', 142, 157 + 264 * i, 115, 108, ink)
      text(i ? b : a, 480, 157 + 264 * i, 454, 70)
    }),
  )
})
scene('crossover', 'Show leadership changing hands', () => {
  trace(q, 58, 86, 290, 145, 486, 330, 749, 420)
  path(
    [
      [58, 413],
      [290, 356],
      [486, 174],
      [749, 65],
    ],
    h,
    gold,
    16,
  )
  arc(390, 241, 56, j, cream)
})
scene('nested-scope', 'Show a subset within a wider scope', () => {
  box(403, 242, 684, 402, violet)
  box(403, 242, 464 * h, 273 * h, mint)
  box(403, 242, 204 * j, 146 * j, ink)
  dot(403, 242, 33 * j, gold)
})
scene('parallel-clock', 'Contrast two time zones schematically', () => {
  repeat(2, (i) =>
    spin(204 + i * 389, 237, 0, () => {
      dot(0, 0, 169, cream)
      repeat(12, (k) =>
        dot(143 * cos((k * PI) / 6), 143 * sin((k * PI) / 6), 8, ink),
      )
      spin(0, 0, (i ? 4 : 1) * h, () => line(0, 0, 0, -93, 19, ink))
      line(0, 0, 0, -123, 9, red)
    }),
  )
})
scene('split-path', 'Compare a direct trip and a detour', () => {
  trace(q, 62, 248, 196, 75, 582, 75, 742, 248)
  path(
    [
      [62, 248],
      [742, 248],
    ],
    h,
    gold,
    17,
  )
  repeat(2, (i) => dot(62 + i * 680, 248, 26, cream))
})

group = 'entertainment'
scene('box-office', 'Open a ticket booth window', () => {
  band(400, 263, 486, 407, red)
  band(400, 242, 377, 254, ink)
  rect(211, 116, 378, 252 * (1 - h), gold)
  repeat(7, (i) => band(181 + i * 73, 73, 73, 84, i % 2 ? cream : red))
  band(400, 386, 557, 34, cream)
  band(400, 343, 169 * j, 51, gold)
})
scene('playhead', 'Scrub to a moment in a clip', () => {
  band(400, 202, 584, 316, ink)
  poly(
    [
      [355, 103],
      [355, 298],
      [513, 201],
    ],
    cream,
  )
  band(400, 430, 701, 16)
  rect(50, 422, 700 * h, 16, mint)
  dot(50 + 700 * h, 430, 24, gold)
})
scene('popcorn', 'Burst out of a striped cinema tub', () => {
  repeat(17, (i) =>
    dot(
      255 + ((i * 71) % 290),
      269 - h * (73 + ((i * 51) % 161)),
      30 + (i % 4) * 6,
      gold,
    ),
  )
  poly(
    [
      [201, 231],
      [597, 231],
      [546, 465],
      [251, 465],
    ],
    cream,
  )
  repeat(4, (i) =>
    poly(
      [
        [228 + 98 * i, 231],
        [273 + 98 * i, 231],
        [303 + i * 75, 465],
        [267 + i * 75, 465],
      ],
      red,
    ),
  )
})
scene('piano', 'Play a phrase across piano keys', () => {
  repeat(10, (i) =>
    band(82 + i * 70, 243, 65, 331, i === Math.round(9 * h) ? gold : cream),
  )
  for (let i of [0, 1, 3, 4, 5, 7, 8]) band(117 + i * 70, 182, 41, 207, ink)
})
scene('headphones', 'Trace an audio listening cue', () => {
  arc(400, 274, 210, 0.5 * q, sky, 43, PI)
  repeat(2, (i) => box(209 + i * 382, 359, 118, 191, gold, 47))
  repeat(7, (i) =>
    band(294 + i * 35, 326, 17, 20 + 125 * h * Math.abs(sin(i * 2)), mint),
  )
})
scene('focus-pull', 'Transfer attention from background to foreground', () => {
  repeat(2, (i) => {
    let k = i ? h : 1 - h
    fade(0.24 + 0.76 * k, () => {
      dot(227 + i * 323, 197 + 108 * i, 118 + i * 41, i ? gold : mint)
      arc(227 + i * 323, 197 + 108 * i, 139 + i * 41, k, cream, 7)
    })
  })
})
scene('subtitle', 'Place timed dialogue under a widescreen image', () => {
  band(400, 232, 761, 423, ink)
  dot(571, 138, 65 * q, gold)
  poly(
    [
      [40, 317],
      [234, 84],
      [539, 317],
    ],
    violet,
  )
  band(400, 368, 540 * h, 20, cream)
  band(400, 408, 352 * j, 17, cream)
})
scene('award', 'Lift a trophy into the light', () => {
  spin(400, 327 - 112 * h, 0, () => {
    repeat(2, (i) => arc(i ? 133 : -133, -31, 79, q, gold, 24))
    poly(
      [
        [-151, -132],
        [151, -132],
        [65, 84],
        [-65, 84],
      ],
      gold,
    )
    band(0, 116, 48, 113, gold)
    band(0, 183, 231, 41, cream)
    tick(0, -35, j)
  })
})
scene('projection', 'Cast light from a projector onto a screen', () => {
  band(649, 249, 80, 448, cream)
  poly(
    [
      [212, 250],
      [609, 251 - h * 210],
      [609, 251 + h * 210],
    ],
    '#ffd47791',
  )
  band(142, 250, 172, 124, sky)
  repeat(2, (i) => arc(91 + i * 101, 128, 46, q, gold, 16))
})
scene('mix-desk', 'Set levels across sound channels', () => {
  band(400, 245, 711, 426, ink)
  repeat(6, (i) => {
    let x = 114 + i * 114
    band(x, 249, 10, 313)
    band(
      x,
      396 - 284 * cl(h * 2 - i * 0.2) * (0.55 + 0.42 * cos(i)),
      76,
      47,
      i % 2 ? cream : mint,
    )
    dot(x, 68, 13 * j, gold)
  })
})
group = 'science'
scene('refraction', 'Bend a ray at a material boundary', () => {
  band(400, 359, 740, 210, violet)
  line(400, 25, 400, 455, 5, cream)
  path(
    [
      [61, 41],
      [400, 252],
    ],
    q,
    gold,
    14,
  )
  path(
    [
      [400, 252],
      [541, 458],
    ],
    h,
    gold,
    14,
  )
  arc(400, 252, 92, 0.096 * j, sky, 7, 0.97)
})
scene('circuit', 'Close a switch to complete a circuit', () => {
  path(
    [
      [292, 94],
      [103, 94],
      [103, 417],
      [688, 417],
      [688, 94],
      [487, 94],
    ],
    1,
    sky,
    11,
  )
  spin(292, 94, -0.45 * (1 - h), () => line(0, 0, 197, 0, 18, gold))
  dot(401, 417, 63, ink)
  dot(401, 417, 62 * j, gold)
  arc(401, 417, 61, 1, cream, 8)
})
scene('osmosis', 'Track particles crossing a membrane', () => {
  repeat(11, (i) => band(400, 48 + 42 * i, 19, 25, sky))
  repeat(15, (i) =>
    dot(
      84 + (i % 5) * 55 + (i % 2 ? 0 : 410 * h),
      88 + Math.floor(i / 5) * 136,
      18,
      i % 2 ? mint : gold,
    ),
  )
})
scene('echo', 'Reflect a pulse off a wall', () => {
  band(706, 253, 47, 424, cream)
  dot(90, 244, 45, gold)
  repeat(3, (i) => {
    arc(90, 244, 43 + i * 64 + 410 * q, 0.13, mint, 10, -0.41)
    fade(j, () =>
      arc(682, 244, 34 + i * 61 + 323 * j, 0.13, gold, 10, PI - 0.41),
    )
  })
})
scene('dna-ladder', 'Zip the rungs of a double helix', () => {
  repeat(18, (i, u) => {
    let x = 60 + 680 * u,
      y = 150 * sin(3 * PI * u + q)
    line(x, 245 - y, x, 245 - y + 2 * y * cl(2 * h - u), 9, violet)
    dot(x, 245 - y, 13, mint)
    dot(x, 245 + y, 13, gold)
  })
})
scene('titration', 'Drop a sample into a beaker', () => {
  band(400, 73, 61, 119, sky)
  dot(400, 143 + 200 * h, 19, gold)
  trace(1, 233, 189, 233, 447, 567, 447, 567, 189)
  band(400, 375, 310, 118, violet)
  fade(j, () => band(400, 375, 310, 118, mint))
})
scene('lever', 'Trade distance for force around a pivot', () => {
  poly(
    [
      [454, 427],
      [538, 248],
      [631, 427],
    ],
    sky,
  )
  spin(538, 248, 0.56 * h - 0.28, () => {
    band(-130, 0, 707, 21, cream)
    band(133, -93, 156, 165, gold)
    dot(-417, -56, 45, mint)
  })
})
scene('constellation', 'Reveal a pattern among stars', () => {
  let stars = [
    [55, 271],
    [163, 78],
    [296, 154],
    [320, 327],
    [528, 399],
    [727, 163],
    [503, 70],
  ]
  for (const [x, y] of stars) dot(x, y, 17, cream)
  path(stars, h, gold, 6)
  ring(503, 70, 42, j)
})
scene('crystal', 'Grow branches from a central seed', () => {
  repeat(6, (i) =>
    spin(400, 246, (i * PI) / 3, () => {
      trace(q, 0, 0, 211, 0)
      repeat(3, (k) => {
        let x = 72 + k * 47
        trace(h, x, 0, x + 47, 47)
        trace(j, x, 0, x + 47, -47)
      })
    }),
  )
  dot(400, 246, 30, cream)
})
scene('orbit-transfer', 'Raise a satellite into a wider orbit', () => {
  dot(400, 248, 63, gold)
  arc(400, 248, 114, 1, violet)
  arc(400, 248, 216, 1, sky, 6)
  spin(400, 248, PI * 1.6 * h, () => {
    band(114 + 102 * h, 0, 37, 109, mint)
    band(114 + 102 * h, 0, 61, 39, cream)
  })
})
