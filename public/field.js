import { createSky } from './sky.js'

// A shared instrument and flight view. All drawing is in CSS pixels.
const tau = 2 * Math.PI
const turn = a => [Math.cos(a), Math.sin(a)]
const clamp = n => Math.min(1, Math.max(0, n))
const ease = n => n * n * (3 - 2 * n)
const bearings = Array.from({length:120}, (_, i) => turn(tau * i / 120))

function createDust() {
  return Array.from({length:750}, () => ({
    a:Math.random() * tau, z:Math.random(), size:.3 + Math.random() ** 3 * 1.6,
  }))
}

function circle(ctx, r, color, line = 1, x = 0, y = 0) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.lineWidth = line
  ctx.strokeStyle = color
  ctx.stroke()
}

// The dial behind both the constellation and the guest pass.
function instrument(ctx, width, height, t) {
  const r = Math.min(width, height) * .425
  ctx.strokeStyle = '#71958b4a'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(-width/2, i*r); ctx.lineTo(width/2, i*r)
    ctx.moveTo(i*r, -height/2); ctx.lineTo(i*r, height/2)
  }
  ctx.stroke()
  circle(ctx, r, '#8ba99b7a')
  circle(ctx, r*.85, '#71958b55')
  ctx.beginPath()
  bearings.forEach(([x,y], i) => {
    const length = i%10 === 0 ? .915 : i%5 === 0 ? .94 : .973
    ctx.moveTo(x*r, y*r)
    ctx.lineTo(x*r*length, y*r*length)
  })
  ctx.strokeStyle = '#a0beb499'
  ctx.stroke()
  ctx.rotate(t * .14)
  for (let i = 0; i < 4; i++) {
    ctx.rotate(tau/4)
    ctx.fillStyle = i ? '#8caa9b' : '#ffbf67'
    ctx.fillRect(-2, r-2, 4, 4)
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.04, .06, .42)
    ctx.strokeStyle = '#89ae9e99'
    ctx.stroke()
  }
}

// Draw the still wormhole for the guest pass around the current origin.
export function drawField(ctx, width, height) {
  const dust = createDust()
  // Stacked, tilted cross sections form a pinched torus. Connect adjacent
  // sections along twisting meridians so its depth reads even on a still frame.
  function vortex(t) {
    const r = Math.min(width, height) * .425
    ctx.rotate(-.38 + .08 * Math.sin(t*.42))
    const glow = ctx.createRadialGradient(0,0,0,0,0,r)
    glow.addColorStop(0,'#060d0c')
    glow.addColorStop(.24,'#e6953c32')
    glow.addColorStop(.6,'#da813117')
    glow.addColorStop(1,'#cd942000')
    ctx.fillStyle = glow
    ctx.fillRect(-r,-r,2*r,2*r)
    ctx.globalCompositeOperation = 'lighter'
    const rows = 80
    const cols = 80
    let prev
    for (let i = 0; i <= rows; i++) {
      const u = tau * i/rows
      const ring = r * (.55 + .345 * Math.cos(u))
      const lift = r * .23 * Math.sin(u)
      const twist = t*.12 + u*.5 + .3*Math.sin(u)
      const row = []
      ctx.beginPath()
      for (let j = 0; j < cols; j++) {
        const a = tau*j/cols + twist
        const ripple = r * .042 * Math.cos(3*a + u*2 - t*.65)
        const x = Math.cos(a) * (ring + ripple)
        const y = Math.sin(a) * (ring * .78 + ripple) + lift
        row.push([x,y])
        ctx.lineTo(x,y)
      }
      ctx.closePath()
      ctx.strokeStyle = i%5 ? '#e795483e' : '#ffbe6d91'
      ctx.lineWidth = i%5 ? .78 : 1.12
      ctx.stroke()
      if (prev) {
        ctx.beginPath()
        for (let j = 0; j < cols; j++) {
          ctx.moveTo(...prev[j])
          ctx.lineTo(...row[j])
        }
        ctx.strokeStyle = '#ffb25460'
        ctx.lineWidth = .82
        ctx.stroke()
      }
      prev = row
    }
    for (const {a,z,size} of dust) {
      const d = (z + t * .045) % 1
      const angle = a + d * 3
      ctx.fillStyle = size > 1 ? '#ffcb7fca' : '#edac7399'
      ctx.fillRect(Math.cos(angle)*d*r, Math.sin(angle)*d*r*.79, size,size)
    }
  }

  ctx.save()
  instrument(ctx, width, height, 0)
  ctx.restore()
  ctx.save()
  vortex(0)
  ctx.restore()
}

export function createField(canvas, reduced) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const dust = createDust()
  const sky = createSky()
  let width, height, frame, flight, last = -100, start = performance.now()
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    const scale = Math.min(devicePixelRatio, 2, 1800 / Math.max(width,height))
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2)
    schedule()
  }

  // Travel along a curved centreline. Project the same points at two
  // distances for streaks that accelerate and fan out towards the camera.
  function tunnel(t) {
    const velocity = Math.sin(t * Math.PI)
    const travel = 3.8 * (t - Math.sin(t*tau)/tau)
    const exit = ease(clamp((t-.65)/.35))
    const focal = Math.hypot(width,height) * .35
    const offset = Math.min(width,height) * .29 * velocity
    function project(z) {
      const angle = z*3 + travel*2.4
      return {
        x:offset * Math.sin(angle) * z,
        y:offset * Math.cos(angle*.8) * z,
        r:focal * (.11 + exit*.75) / (.012 + z),
      }
    }
    ctx.rotate(travel * .6)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 60; i++) {
      const z = (i/60 + 1 - travel%1)%1
      const {x,y,r} = project(z)
      ctx.globalAlpha = (1-z) * .68
      circle(ctx, r, i%4 ? '#86c8bc77' : '#ffb355', i%4 ? 1 : 1.8, x,y)
    }
    for (const {a,z,size} of dust) {
      const depth = (z + 1 - travel%1)%1
      const from = project(depth)
      const to = project(depth + .003 + .09 * velocity * size)
      const [x,y] = turn(a + travel*.25)
      const spread = .48 + size
      ctx.globalAlpha = 1 - depth
      ctx.beginPath()
      ctx.moveTo(from.x + x*from.r*spread, from.y + y*from.r*spread)
      ctx.lineTo(to.x + x*to.r*spread, to.y + y*to.r*spread)
      ctx.strokeStyle = size > 1 ? '#ffc47a' : '#92d5c6'
      ctx.lineWidth = size * 1.8
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    const end = project(1)
    const glow = ctx.createRadialGradient(end.x,end.y,0,end.x,end.y,focal*(.55 + exit*3))
    glow.addColorStop(0, '#faefd1')
    glow.addColorStop(.11, '#ffbf74a0')
    glow.addColorStop(.42, '#54897d44')
    glow.addColorStop(1, '#00000000')
    ctx.fillStyle = glow
    ctx.fillRect(-focal*2,-focal*2,focal*4,focal*4)
  }

  function schedule() {
    cancelAnimationFrame(frame)
    if (width && height && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function draw(now) {
    if (flight && (reduced.matches || now - flight.start >= 3100)) {
      flight.done()
      return
    }
    if (!reduced.matches) schedule()
    if (!flight && !reduced.matches && now - last < 33) return
    last = now
    ctx.clearRect(-width/2,-height/2,width,height)
    const t = reduced.matches ? 0 : (now-start)/1000
    const elapsed = flight ? Math.max(0,(now-flight.start)/1000) : 0
    ctx.save()
    if (elapsed < .55) {
      ctx.save()
      instrument(ctx, width, height, t)
      ctx.restore()
      const zoom = 1 + 7*(elapsed/.55)**3
      ctx.globalAlpha = 1 - ease(elapsed/.55)
      ctx.scale(zoom, zoom)
      sky.draw(ctx, width, height, t, reduced.matches)
    } else {
      tunnel((elapsed-.55)/2.55)
    }
    ctx.restore()
  }
  new ResizeObserver(resize).observe(canvas)
  document.addEventListener('visibilitychange', schedule)
  reduced.addEventListener('change', schedule)
  document.fonts.load('12px DM').then(() => {
    sky.remeasure()
    schedule()
  }).catch(() => {})
  return {
    setGuests(names) {
      sky.set(names)
      schedule()
    },
    fly(done) {
      flight = {start:performance.now(), done}
      resize()
    },
    reset() {
      flight = null
      resize()
    },
  }
}
