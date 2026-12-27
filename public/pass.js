import { event } from './content.js'
import { drawField } from './field.js'

// Only the display name and event time belong on the shareable image.
export async function downloadPass(guest, date, time) {
  const logo = new Image()
  logo.src = '/relay.svg'
  await Promise.all([logo.decode(), document.fonts.load('48px DM')])

  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 760
  const ctx = canvas.getContext('2d')
  const style = getComputedStyle(document.documentElement)
  const color = key => style.getPropertyValue('--' + key).trim()
  const amber = color('amber')
  const mint = color('mint')
  const text = color('text')
  const muted = color('muted')
  const rule = color('rule')

  function block(x, y, width, height, fill) {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, width, height)
  }

  function label(value, x, y, size, fill, maxWidth = 1100) {
    ctx.font = size + 'px DM, monospace'
    ctx.fillStyle = fill
    ctx.fillText(value, x, y, maxWidth)
  }

  block(0, 0, 1200, 760, color('ink'))
  const halo = ctx.createRadialGradient(890, 375, 0, 890, 375, 540)
  halo.addColorStop(0, '#172923')
  halo.addColorStop(1, '#17292300')
  block(0, 90, 1200, 574, halo)
  for (let y = 96; y < 664; y += 6) {
    for (let x = 0; x < 1200; x += 6) block(x, y, 1, 1, '#85998030')
  }

  // The wormhole on the receiver's graticule. No other guests' names here.
  ctx.save()
  ctx.translate(896, 376)
  drawField(ctx, 506, 506)
  ctx.restore()
  label('FIG. 01', 644, 136, 17, muted)
  label('17.07 MHz', 644, 630, 17, muted)
  ctx.textAlign = 'right'
  label('TEMPORAL FIELD', 1148, 136, 17, muted)
  label('ΔT +01Y', 1148, 630, 17, muted)
  ctx.textAlign = 'left'

  block(0, 0, 1200, 88, '#0e1513')
  block(0, 88, 1200, 2, rule)
  ctx.drawImage(logo, 50, 25, 44, 39)
  label('1707.BEER', 111, 55, 32, text)
  block(310, 28, 2, 32, rule)
  label('TEMPORAL RELAY  /  OS 7.1', 338, 52, 21, muted)
  ctx.beginPath()
  ctx.arc(919, 44, 7, 0, Math.PI * 2)
  ctx.fillStyle = mint
  ctx.fill()
  label('RSVP CONFIRMED', 944, 52, 24, mint)

  ctx.save()
  ctx.transform(1, 0, -.52, 1, 62, 149)
  for (let i = 0; i < 5; i++) block(i * 10, 0, 5, 20, mint)
  ctx.restore()
  label('GUEST PASS', 124, 168, 24, mint)
  label('NYE 2027', 476, 168, 23, amber)
  block(52, 192, 536, 2, rule)

  ctx.letterSpacing = '-5px'
  for (const [word, y] of [['ACCESS', 300], ['CLEARED', 407]]) {
    label(word, 48, y, 111, text)
    ctx.strokeStyle = text
    ctx.lineWidth = 3
    ctx.strokeText(word, 48, y)
  }
  block(52 + ctx.measureText('CLEARED').width, 395, 48, 12, amber)
  ctx.letterSpacing = '0px'
  label(event.name.toUpperCase(), 52, 465, 30, amber, 536)

  label('GUEST', 52, 538, 21, muted)
  // Fit up to 60 characters without cutting off the guest's name.
  const chars = Array.from(guest)
  if (chars.length <= 24) {
    label(guest, 52, 601, 49, text, 536)
  } else {
    const middle = Math.ceil(chars.length / 2)
    const split = chars.findIndex((c, i) => c === ' ' && Math.abs(i - middle) <= 5)
    const cut = split === -1 ? middle : split
    label(chars.slice(0, cut).join(''), 52, 580, 32, text, 536)
    label(chars.slice(cut).join('').trimStart(), 52, 619, 32, text, 536)
  }

  block(0, 664, 1200, 96, '#0e1513')
  block(0, 664, 1200, 2, rule)
  label(date.toUpperCase(), 52, 723, 31, text, 373)
  block(455, 695, 2, 34, rule)
  label(time, 498, 723, 31, text, 270)
  block(796, 695, 2, 34, rule)
  label('BOM–01 // MUMBAI', 839, 722, 28, mint)
  for (let y = 0; y < 760; y += 4) block(0, y, 1200, 1, '#0001')

  const link = document.createElement('a')
  link.download = '1707-pass.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}
