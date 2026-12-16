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
    const {venue, address, maps} = await get('/api/invite')
    const query = new URL(maps).searchParams.get('query')
    if (!query || !maps.startsWith('https://www.google.com/maps/')) throw Error('Invalid map')
    $('#location').textContent = [venue, address].filter(Boolean).join(', ')
    $('#directions').href = maps
    $('#directions').hidden = false
    const frame = $('iframe')
    frame.src = 'https://www.google.com/maps?' + new URLSearchParams({q:query, z:'17', output:'embed'})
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
