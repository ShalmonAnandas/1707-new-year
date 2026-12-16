import { isGoogleMap } from './maps.js'
const $ = selector => document.querySelector(selector)
const refresh = $('#refresh')
const retry = $('#retry')
const message = $('#message')

async function get(path) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)
  try {
    const response = await fetch(path, {cache:'no-store', signal:controller.signal})
    if (!response.ok) throw Error('Unavailable')
    return await response.json()
  } finally { clearTimeout(timeout) }
}

async function update() {
  if (refresh.disabled || document.hidden) return
  refresh.disabled = true
  try {
    const {names} = await get('/api/guests')
    const guests = names.map(name => {
      const row = document.createElement('li')
      row.textContent = name
      return row
    })
    $('#guests').replaceChildren(...guests)
    $('#count').textContent = guests.length + ' confirmed'
    message.textContent = guests.length ? 'Updates every 30s' : 'Be the first to say yes.'
  } catch {
    message.textContent = 'Couldn’t refresh RSVPs. Try again.'
  } finally {
    refresh.disabled = false
  }
}

async function locate() {
  retry.hidden = true
  try {
    const {venue, address, maps, pin} = await get('/api/invite?format=map')
    if (!isGoogleMap(maps)) throw Error('Invalid map')
    const location = [venue, address].filter(Boolean).join(', ')
    $('#location').textContent = location
    $('#map-note').hidden = Boolean(pin)
    $('#directions').href = maps
    $('#directions').hidden = false
    const frame = $('iframe')
    frame.src = 'https://www.google.com/maps?' + new URLSearchParams({...(pin || {q:location}), z:'17', output:'embed'})
    frame.hidden = false
  } catch {
    $('#location').textContent = 'Location unavailable. Check the invite chat.'
    retry.hidden = false
  }
}

refresh.onclick = update
retry.onclick = locate
window.addEventListener('pageshow', update)
document.addEventListener('visibilitychange', update)
setInterval(update, 30000)
locate()
