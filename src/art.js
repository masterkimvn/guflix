const c = document.querySelector('canvas').getContext('2d'),
  clock = { t: 0 },
  ink = '#101928',
  cream = '#fff2d4',
  gold = '#ffc34d',
  mint = '#85f0d0',
  red = '#f95740',
  sky = '#b5dfef'
const { sin, cos, PI } = Math,
  cl = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => 1 - (1 - cl(x)) ** 3
function rect(x, y, w, h, f, r = 0) {
  c.fillStyle = f
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
function dot(x, y, r, f) {
  c.fillStyle = f
  c.beginPath()
  c.arc(x, y, r, 0, 2 * PI)
  c.fill()
}
function poly(p, f) {
  c.fillStyle = f
  c.beginPath()
  for (let [x, y] of p) c.lineTo(x, y)
  c.closePath()
  c.fill()
}
function line(x, y, X, Y, w, f) {
  c.strokeStyle = f
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.stroke()
}
function txt(s, x, y, z, f = cream, w = 860, font = 'Arial', weight = 'bold') {
  c.font = weight + ' ' + z + 'px ' + font
  c.textAlign = 'center'
  c.fillStyle = f
  c.fillText(s, x, y, w)
}
function local(x, y, a, fn) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  fn()
  c.restore()
}
function bg(f, g) {
  let a = c.createLinearGradient(0, 0, 0, 1920)
  a.addColorStop(0, f)
  a.addColorStop(1, g)
  rect(0, 0, 1080, 1920, a)
}
const B = window.brief,
  photos = new Map(),
  accent = document.querySelector('#accent')
const project = document.getElementById('project')
if (project) {
  project.textContent = B.title
  project.style.fontSize =
    Math.min(57, Math.floor(875 / Array.from(B.title).length)) + 'px'
}
const midnight = '#131935',
  peach = '#ff9264',
  violet = '#454a84'
const print = (s, y, size = 80, color = cream, x = 508, width = 842) =>
  txt(s, x, y, size, color, width)
function draw() {
  const frame = Math.round(clock.t * 30),
    s = B.scenes.findLast((x) => x.start <= frame)
  const t = (frame - s.start) / 30,
    p = cl((frame - s.start) / s.frames),
    r = ease(p * 2.4)
  const style = s.layout
  c.save()
  bg(
    midnight,
    s.quiet
      ? '#20344a'
      : ['orbit', 'map', 'grid'].includes(style)
        ? '#13515c'
        : '#442749',
  )
  accent.style.setProperty(
    '--shimmer-pos',
    (s.quiet ? -30 : -20 + 140 * r) + '%',
  )
  if (!s.quiet)
    for (let i = 0; i < 57; i++)
      dot(
        (i * 127) % 1079,
        559 + ((i * 413 + t * 15) % 740),
        1 + (i % 3),
        '#ffffff36',
      )
  const words = s.question.split(' ')
  let mid = words.reduce(
    (best, _, i) =>
      Math.abs(words.slice(0, i).join(' ').length - s.question.length / 2) <
      Math.abs(words.slice(0, best).join(' ').length - s.question.length / 2)
        ? i
        : best,
    1,
  )
  print(words.slice(0, mid).join(' '), 354, 83)
  print(words.slice(mid).join(' '), 461, 95, s.quiet ? sky : gold)
  if (s.motion?.preset === 'board') {
    boardKit.paint(s, frame - s.start, photos.get(s.image))
    if (s.image) {
      rect(78, 1236, 860, 77, ink)
      print(s.context + ' / ' + s.credit, 1288, 36, cream)
    }
  } else if (s.motion) paintMotion(s, frame - s.start, photos.get(s.image))
  else
    switch (style) {
      case 'photo': {
        const im = photos.get(s.image)
        if (im?.naturalWidth) {
          c.save()
          rect(53, 582, 916, 676, ink, 32)
          c.clip()
          if (!s.quiet) {
            c.beginPath()
            c.arc(510, 921, 625 * r, 0, 2 * PI)
            c.clip()
          }
          const z =
            Math.max(916 / im.width, 676 / im.height) *
            (1 + (s.quiet ? 0 : 0.06 * p))
          c.drawImage(
            im,
            511 - (im.width * z) / 2,
            920 - (im.height * z) / 2,
            im.width * z,
            im.height * z,
          )
          c.restore()
          rect(54, 1121, 915, 140, '#101928ef', 18)
          print(s.context, 1179, 48)
          print(s.credit, 1233, 37, sky)
        }
        break
      }
      case 'map':
        for (let a = 0; a < 12; a++) {
          line(77, 608 + 54 * a, 930, 608 + 54 * a, 2, '#ffffff19')
          line(90 + 76 * a, 600, 90 + 76 * a, 1220, 2, '#ffffff19')
        }
        for (let n = 0; n <= 65 * r; n++)
          dot(183 + 10 * n, 1080 - n * 5 + 62 * sin(n / 11), 8, gold)
        for (let k = 0; k < 2; k++) {
          let x = k ? 833 : 183,
            y = k ? 733 : 1080
          dot(x, y, 40, peach)
          dot(x, y, 17, ink)
          print(k ? s.right : s.left, y - 75, 51, cream, k ? 704 : 295, 421)
        }
        print('SCHEMATIC', 1243, 35, sky)
        break
      case 'timeline':
        line(149, 709, 149, 709 + 368 * r, 6, sky)
        for (let k = 0; k < 2; k++) {
          if (k && p < 0.25) continue
          dot(149, 709 + k * 368, 23, k ? mint : cream)
          print(k ? s.right : s.left, 736 + 368 * k, 78, cream, 575, 687)
        }
        break
      case 'underline':
        rect(93, 664, 833, 514, cream, 18)
        for (let k of [0, 1, 5, 6])
          rect(155, 718 + k * 62, k % 2 ? 482 : 677, 19, '#d4cbbb', 8)
        print(s.answer, 937, 78, ink, 510, 707)
        rect(156, 978, 704 * r, 18, '#fc610e', 6)
        break
      case 'counter':
        print(Math.round(s.value * r).toLocaleString('en-US'), 970, 293, gold)
        print(s.unit, 1110, 85)
        break
      case 'grid':
        for (let n = 0; n < 100; n++)
          dot(
            259 + (n % 10) * 55,
            636 + Math.floor(n / 10) * 55,
            20,
            n < Math.round(s.value * r) ? mint : '#69738b',
          )
        print(s.value + ' / 100', 1247, 71)
        break
      case 'split':
        rect(110, 855, 800, 149, violet, 18)
        rect(110, 855, 8 * s.value * r, 149, mint, 18)
        print(s.value + '%', 788, 141, mint, 308, 394)
        print(100 - s.value + '%', 1145, 125, cream, 704, 395)
        break
      case 'match':
      case 'compare':
      case 'verdict':
        if (style === 'verdict') {
          for (let k = 0; k < 2; k++) {
            const y = 665 + 306 * k
            const a = ease(p * 3 - k * 0.65)
            rect(82, y, 851 * a, 227, k ? violet : mint, 26)
            c.save()
            c.globalAlpha = a
            print(k ? 'THEORY' : 'CONFIRMED', y + 78, 45, k ? cream : ink)
            print(k ? s.right : s.left, y + 172, 76, k ? cream : ink)
            c.restore()
          }
          break
        }
        for (let i = 0; i < 2; i++) {
          const x = 80 + i * 438,
            y = 690 + 180 * (1 - ease(p * 3 - i * 0.41))
          rect(x, y, 414, 486, i ? sky : gold, 24)
          const title =
            style === 'match'
              ? ['HOME', 'AWAY']
              : style === 'compare'
                ? ['A', 'B']
                : ['CONFIRMED', 'THEORY']
          print(title[i], y + 121, 46, ink, x + 207, 359)
          line(x + 45, y + 173, x + 369, y + 173, 4, ink)
          if (style === 'match') {
            let [team, score] = (i ? s.right : s.left).split('•')
            print(team, y + 270, 60, ink, x + 207, 364)
            print(score || '', y + 427, 145, ink, x + 207, 364)
          } else print(i ? s.right : s.left, y + 340, 73, ink, x + 207, 366)
        }
        break
      case 'orbit':
        local(505, 916, -0.42, () => {
          c.strokeStyle = sky
          c.lineWidth = 5
          c.beginPath()
          c.ellipse(0, 0, 414, 199, 0, 0, 2 * PI)
          c.stroke()
          dot(0, 0, 148, sky)
          dot(-34, -23, 117, '#37899a')
          dot(-83, -53, 59, mint)
          const a = 2 * PI * p
          local(414 * cos(a), 199 * sin(a), a, () => {
            rect(-65, -21, 130, 42, gold)
            rect(-25, -36, 50, 72, cream)
          })
        })
        break
    }
  if (s.motion) c.globalAlpha = ease((frame - s.start - s.motion.enter) / 9)
  if (style !== 'underline') print(s.answer, 1374, 77, s.quiet ? cream : mint)
  c.globalAlpha = 1
  print(B.date + '   /   ' + s.source, 1459, 38, cream)
  if (s.caption) {
    rect(60, 1503, 897, 125, ink, 22)
    print(s.caption, 1586, 59)
  }
  c.restore()
}
window.draw = draw
for (const s of B.scenes)
  if (s.image) {
    const im = new Image()
    photos.set(s.image, im)
    im.onload = draw
    im.src = s.image
  }
draw()
// The renderer supplies absolute seconds. There is no background playback.
const edition = {
  duration: () => B.duration,
  totalDuration: () => B.duration,
  pause() { return this },
  seek(seconds) {
    clock.t = Math.min(B.duration, Math.max(0, seconds))
    draw()
    return this
  },
  time(seconds) { return seconds === undefined ? clock.t : this.seek(seconds) },
  totalTime(seconds) { return this.time(seconds) },
  progress(value) { return value === undefined ? clock.t / B.duration : this.seek(value * B.duration) },
}
