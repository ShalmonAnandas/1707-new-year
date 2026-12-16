import { date, time } from './details.js'

// Decorative keepsake. No address, contact details, note or edit key on the image.
export async function downloadPass(guest) {
  const city = new Image()
  city.src = '/bay.webp'
  await Promise.all([city.decode(), document.fonts.ready])
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 760
  const ctx = canvas.getContext('2d')
  const mint = '#57ffcb'
  const pink = '#ff82b7'
  const white = '#f4f6ff'
  ctx.drawImage(city, 0, 0, 1200, 760)
  ctx.fillStyle = '#05051ace'
  ctx.fillRect(112, 46, 976, 554)
  ctx.lineWidth = 3
  ctx.strokeStyle = mint
  ctx.strokeRect(112, 46, 976, 554)
  ctx.textAlign = 'center'
  function line(text, y, size, color, family = 'DM') {
    ctx.fillStyle = color
    ctx.font = size + 'px ' + family + ', monospace'
    ctx.fillText(text, 600, y, 900)
  }
  line('1707.BEER   //   TEMPORAL MIGRATION AUTHORITY', 110, 25, mint)
  line('ACCESS CLEARED', 216, 76, white, 'Terminal')
  line('GUEST', 286, 24, pink)
  line(guest, 365, 61, white)
  line(date.toUpperCase() + '   /   ' + time + '   /   MUMBAI', 454, 30, '#ffdc83')
  line('MISSION 1707   >>>   DESTINATION 2027', 527, 32, mint)
  line('NYE-1707-27   //   SOUVENIR', 572, 20, white)
  const link = document.createElement('a')
  link.download = '1707-pass.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}
