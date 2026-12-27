import { figures } from './constellations.js'

const tau = 2 * Math.PI
const morphTime = 2.4
const clamp = n => Math.min(1, Math.max(0, n))
const ease = n => n * n * (3 - 2 * n)
const mix = (a, b, n) => a + (b - a) * n

export function caption(count) {
  if (!count) return 'Awaiting first star'
  const {name} = figures[Math.min(count, figures.length) - 1]
  return count > figures.length ? `${name} / ${count} guests` : `${name} / ${count} star${count > 1 ? 's' : ''}`
}

function shorten(name, limit) {
  const whole = Array.from(name)
  if (whole.length <= limit) return name
  const first = Array.from(name.split(/\s+/)[0])
  return first.length <= limit ? first.join('') : first.slice(0, limit - 1).join('') + '…'
}

// Turn and scale a figure to fill the box. North stays up unless turning the
// figure makes it noticeably larger, as on a wide phone header.
function fit(stars, halfWidth, halfHeight) {
  let best
  for (let step = -11; step <= 12; step++) {
    const angle = step * tau / 24
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const points = stars.map(([x, y]) => [x*cos - y*sin, x*sin + y*cos])
    const xs = points.map(p => p[0])
    const ys = points.map(p => p[1])
    const [left, right] = [Math.min(...xs), Math.max(...xs)]
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
    const scale = Math.min(2*halfWidth / (right-left || .01), 2*halfHeight / (bottom-top || .01),
      Math.min(halfWidth, halfHeight) * 1.2)
    const score = scale * (1 - .7 * Math.abs(step) / 12)
    if (!best || score > best.score) {
      best = {score, points:points.map(([x, y]) => [(x-(left+right)/2)*scale, (y-(top+bottom)/2)*scale])}
    }
  }
  return best.points
}

const overlap = (a, b) =>
  Math.max(0, Math.min(a.x+a.w, b.x+b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y+a.h, b.y+b.h) - Math.max(a.y, b.y))

// Try eight places around each star and keep the least cluttered one.
function placeLabels(ctx, texts, points, sizes, lines, width, height, font) {
  const stars = points.map(([x, y], i) => ({x:x-sizes[i]-2, y:y-sizes[i]-2, w:2*sizes[i]+4, h:2*sizes[i]+4}))
  const strokes = lines.flatMap(([a, b]) => Array.from({length:25}, (_, i) =>
    [mix(points[a][0], points[b][0], i/24), mix(points[a][1], points[b][1], i/24)]))
  const placed = []
  return texts.map((text, i) => {
    const w = ctx.measureText(text).width
    const h = font * 1.25
    const gap = sizes[i] + 6
    const [px, py] = points[i]
    let best
    ;[[1,0], [-1,0], [0,1], [0,-1], [1,1], [-1,1], [1,-1], [-1,-1]].forEach(([sx, sy], order) => {
      const reach = sx && sy ? .7 : 1
      const x = px + sx*gap*reach + (sx - 1)*w/2
      const y = py + sy*gap*reach + (sy - 1)*h/2
      const edge = width/2 - 5
      const box = {x:Math.max(-edge, Math.min(edge - w, x)), y, w, h}
      const outside = Math.max(0, Math.abs(y + h/2) + h/2 - height/2 + 18)
      let cost = order*2 + outside*60 + Math.abs(box.x - x)*4
      for (const other of placed) cost += overlap(box, other) * 8
      for (const star of stars) cost += overlap(box, star) * 3
      for (const [lx, ly] of strokes) {
        if (lx > box.x && lx < box.x+w && ly > box.y && ly < box.y+h) cost += 6
      }
      if (!best || cost < best.cost) best = {cost, box}
    })
    placed.push(best.box)
    return {dx:best.box.x - px, dy:best.box.y + h/2 - py}
  })
}

// One star per guest. A guest keeps their star while the figure rearranges.
export function createSky() {
  const dust = Array.from({length:170}, () => ({
    x:Math.random() - .5, y:Math.random() - .5, size:.5 + Math.random() ** 3 * 1.3, phase:Math.random() * tau,
  }))
  let names = []
  let nodes = new Map()
  let lines = []
  let oldLines = []
  let loose = 0
  let began = -morphTime
  let changed = false
  let size = ''
  let font = 12

  function arrange(ctx, width, height, t, still) {
    const seen = new Map()
    const keys = names.map(name => {
      const nth = seen.get(name) || 0
      seen.set(name, nth + 1)
      return JSON.stringify([name, nth])
    })
    // Guests already on the chart keep their place when there are over 20.
    const isKept = key => nodes.has(key) && !nodes.get(key).leaving
    const order = keys.map((key, i) => ({key, name:names[i]}))
    const guests = [...order.filter(g => isKept(g.key)), ...order.filter(g => !isKept(g.key))]
      .slice(0, figures.length)
    loose = names.length - guests.length
    const figure = figures[guests.length - 1] || {stars:[], lines:[]}
    const compact = width < 480
    font = compact ? 10 : 12
    ctx.font = font + 'px DM, monospace'
    const points = figure.stars.length
      ? fit(figure.stars, width/2 - (compact ? 38 : 52), height/2 - (compact ? 30 : 48)) : []
    const sizes = figure.stars.map(([, , mag]) => Math.max(1.7, 5 - mag*.75) * (compact ? .75 : 1))

    // Match each remaining guest with the nearest free star in the new figure.
    const free = new Set(points.keys())
    const seats = []
    for (const guest of guests) {
      const node = nodes.get(guest.key)
      let seat = free.values().next().value
      if (node) {
        const distance = i => Math.hypot(points[i][0] - node.x, points[i][1] - node.y)
        for (const i of free) if (distance(i) < distance(seat)) seat = i
      }
      free.delete(seat)
      seats[seat] = guest
    }
    const limit = guests.length > 12 ? 11 : 16
    const texts = seats.map(guest => shorten(guest.name, limit))
    const labels = placeLabels(ctx, texts, points, sizes, figure.lines, width, height, font)

    const present = seats.map((guest, i) => {
      const node = nodes.get(guest.key) || {
        x:points[i][0]*1.35, y:points[i][1]*1.35, size:0, alpha:0, ...labels[i],
        depth:Math.random()*2 - 1, phase:Math.random()*tau,
      }
      node.text = texts[i]
      node.leaving = false
      node.to = {x:points[i][0], y:points[i][1], size:sizes[i], alpha:1, ...labels[i]}
      nodes.set(guest.key, node)
      return node
    })
    for (const node of nodes.values()) {
      if (!present.includes(node)) {
        node.leaving = true
        node.to = {x:node.x, y:node.y, size:0, alpha:0, dx:node.dx, dy:node.dy}
      }
      const {x, y, size, alpha, dx, dy} = node
      node.from = {x, y, size, alpha, dx, dy}
    }
    oldLines = lines
    lines = figure.lines.map(([a, b]) => [present[a], present[b]])
    began = still ? t - morphTime : t
  }

  function draw(ctx, width, height, t, still) {
    const nextSize = width + 'x' + height
    if (changed || size !== nextSize) {
      // Only a change of guests animates. A resize settles at once.
      arrange(ctx, width, height, t, still || !changed)
      changed = false
      size = nextSize
    }
    const base = ctx.globalAlpha
    const progress = still ? 1 : clamp((t - began) / morphTime)
    const move = ease(progress)
    for (const [key, node] of nodes) {
      for (const field in node.to) node[field] = mix(node.from[field], node.to[field], move)
      if (node.leaving && progress === 1) nodes.delete(key)
      // Stars at different depths drift apart slightly, as if the view swayed.
      const sway = Math.min(width, height) * .014 * node.depth
      node.sx = node.x + (still ? 0 : sway * Math.sin(t*.45))
      node.sy = node.y + (still ? 0 : sway * Math.cos(t*.34))
      node.shine = still ? 1 : .86 + .14*Math.sin(t*1.7 + node.phase)
    }

    for (const {x, y, size, phase} of dust) {
      ctx.globalAlpha = base * (.32 + .22*Math.sin(t*.8 + phase))
      ctx.fillStyle = size > 1 ? '#ffdfae' : '#b5d3c8'
      ctx.fillRect(x*width, y*height, size, size)
    }
    // Guests beyond the largest figure appear as unnamed stars around it.
    ctx.fillStyle = '#ffcb7f'
    for (let i = 0; i < Math.min(loose, 80); i++) {
      const angle = i * 2.39996
      const reach = .3 + .17*((i*.618)%1)
      ctx.globalAlpha = base * (.7 + (still ? 0 : .2*Math.sin(t + i)))
      ctx.beginPath()
      ctx.arc(Math.cos(angle)*width*reach, Math.sin(angle)*height*reach, 1.5, 0, tau)
      ctx.fill()
    }

    function connect(pairs, alpha, reach) {
      if (!alpha) return
      ctx.globalAlpha = base * alpha
      ctx.beginPath()
      for (const [a, b] of pairs) {
        const length = Math.hypot(b.sx-a.sx, b.sy-a.sy) || 1
        const start = Math.min(.4, (a.size+4)/length)
        const end = mix(start, 1 - Math.min(.4, (b.size+4)/length), reach)
        ctx.moveTo(mix(a.sx, b.sx, start), mix(a.sy, b.sy, start))
        ctx.lineTo(mix(a.sx, b.sx, end), mix(a.sy, b.sy, end))
      }
      ctx.strokeStyle = '#9ed1bb'
      ctx.lineWidth = 1
      ctx.stroke()
    }
    connect(oldLines, .6 * (1 - clamp(progress/.35)), 1)
    const drawn = ease(clamp((progress-.55)/.45))
    connect(lines, .6 * drawn, drawn)

    // A signal travels from star to star along the finished figure.
    if (!still && progress === 1 && lines.length) {
      const step = t / 1.8
      const [a, b] = lines[Math.floor(step) % lines.length]
      const along = ease(step % 1)
      ctx.globalAlpha = base * Math.sin((step % 1) * Math.PI)
      ctx.fillStyle = '#e2fff2'
      ctx.beginPath()
      ctx.arc(mix(a.sx, b.sx, along), mix(a.sy, b.sy, along), 1.6, 0, tau)
      ctx.fill()
    }

    ctx.font = font + 'px DM, monospace'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    for (const {sx, sy, size, alpha, shine} of nodes.values()) {
      if (size < .05) continue
      const halo = size * 5 * shine
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, halo)
      glow.addColorStop(0, '#ffc474aa')
      glow.addColorStop(.35, '#ffb25433')
      glow.addColorStop(1, '#ffb25400')
      ctx.globalAlpha = base * alpha * shine
      ctx.fillStyle = glow
      ctx.fillRect(sx-halo, sy-halo, 2*halo, 2*halo)
      ctx.beginPath()
      ctx.moveTo(sx-size*2.6*shine, sy); ctx.lineTo(sx+size*2.6*shine, sy)
      ctx.moveTo(sx, sy-size*2.6*shine); ctx.lineTo(sx, sy+size*2.6*shine)
      ctx.strokeStyle = '#ffd59a99'
      ctx.lineWidth = .8
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(sx, sy, size*.8, 0, tau)
      ctx.fillStyle = '#fff0d3'
      ctx.fill()
    }
    for (const {sx, sy, dx, dy, alpha, text} of nodes.values()) {
      ctx.globalAlpha = base * alpha
      ctx.strokeStyle = '#0b100fd9'
      ctx.lineWidth = 4
      ctx.strokeText(text, sx+dx, sy+dy)
      ctx.fillStyle = '#e2e7d9'
      ctx.fillText(text, sx+dx, sy+dy)
    }
    ctx.globalAlpha = base
  }

  return {
    draw,
    set(next) {
      if (JSON.stringify(next) === JSON.stringify(names)) return
      names = next
      changed = true
    },
    // Measure the labels again, for example once the font has loaded.
    remeasure() { size = '' },
  }
}
