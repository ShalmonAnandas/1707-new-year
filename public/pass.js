// Decorative keepsake. No address, contact details, note or edit key on the image.
export async function downloadPass(guest, date, time) {
  const city = new Image()
  city.src = '/bay.webp'
  const seal = new Image()
  seal.src = '/hourglass.svg'
  await Promise.all([city.decode(), seal.decode(), document.fonts.load('700 82px Dispatch'), document.fonts.ready])
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 760
  const ctx = canvas.getContext('2d')
  const brass = '#e2bf88'
  const paper = '#f3e9d6'
  const patina = '#9dc9bd'
  ctx.drawImage(city, 0, 0, 1200, 760)
  ctx.fillStyle = '#0b1919cf'
  ctx.fillRect(150, 48, 900, 536)
  ctx.strokeStyle = brass
  ctx.lineWidth = 2
  ctx.strokeRect(150, 48, 900, 536)
  ctx.lineWidth = 1
  ctx.strokeRect(158, 56, 884, 520)
  ctx.drawImage(seal, 563, 76, 74, 74)
  ctx.textAlign = 'center'
  function line(text, y, font, color) {
    ctx.fillStyle = color
    ctx.font = font
    ctx.fillText(text, 600, y, 820)
  }
  line('1707.BEER   /   TEMPORAL MIGRATION AUTHORITY', 191, '22px DM', patina)
  line('Access cleared', 279, 'italic 700 86px Dispatch', brass)
  line('G U E S T', 334, '20px DM', patina)
  line(guest, 406, '700 68px Dispatch, serif', paper)
  line(date.toUpperCase() + '   /   ' + time + '   /   MUMBAI', 472, '25px DM', paper)
  line('NYE-1707-27   •   SOUVENIR', 539, '21px DM', brass)
  const link = document.createElement('a')
  link.download = '1707-pass.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}
