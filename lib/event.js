import { isGoogleMap } from '../public/maps.js'
import { event } from '../public/content.js'

// Only explicit guest-facing settings are read here.
export function eventDetails(env) {
  const venue = env.EVENT_VENUE?.trim() || ''
  const address = env.EVENT_ADDRESS?.trim()
  const contact = env.EVENT_HOST_CONTACT?.trim() || 'Reply in the chat that sent you this invite.'
  const startsAt = env.EVENT_STARTS_AT?.trim()
  if (!address) throw Error('Missing EVENT_ADDRESS')
  if (!startsAt || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(startsAt)
      || !Number.isFinite(Date.parse(startsAt))) {
    throw Error('Set EVENT_STARTS_AT to an ISO date and time with a time zone')
  }
  const format = opts => new Intl.DateTimeFormat('en-IN', {
    timeZone:event.timezone, ...opts,
  }).format(new Date(startsAt))
  const date = format({day:'numeric',month:'long',year:'numeric'})
  const time = format({hour:'numeric',minute:'2-digit',hour12:true}).toUpperCase() + ' IST'
  const location = [venue, address].filter(Boolean).join(', ')
  const maps = env.EVENT_MAPS_URL?.trim() ||
    'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(location)
  if (!isGoogleMap(maps)) throw Error('Set EVENT_MAPS_URL to an HTTPS Google Maps link')
  return {venue, address, contact, date, time, maps, startsAt, location}
}

const stamp = d => d.toISOString().slice(0,19).replace(/[-:]/g,'') + 'Z'
const icsText = text => text.replace(/[\\;,]/g, ch => '\\' + ch).replace(/\r\n?|\n/g,'\\n')

// RFC 5545 folds long content lines by octets, including the continuation space.
function fold(line) {
  let size = 0, result = ''
  for (const char of line) {
    const bytes = Buffer.byteLength(char)
    if (size + bytes > 75) {
      result += '\r\n '
      size = 1
    }
    result += char
    size += bytes
  }
  return result
}

export function calendar({startsAt, location}) {
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//1707.beer//Migration Authority//EN',
    'BEGIN:VEVENT','UID:nye-2027@1707.beer','DTSTAMP:' + stamp(new Date()),
    'DTSTART:' + stamp(new Date(startsAt)), 'SUMMARY:' + icsText(event.name),
    'LOCATION:' + icsText(location), 'DESCRIPTION:New Year’s Eve house party. End time open.',
    'URL:' + event.url, 'END:VEVENT','END:VCALENDAR','',
  ].map(fold).join('\r\n')
}

const html = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")

export function fallback({date, time, location, contact, maps}) {
  return `<!doctype html><html lang="en-IN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>1707.BEER // Invite</title><link rel="stylesheet" href="/style.css">
<main><section class="ticket body"><h2>${html(event.name)}</h2><p>${html(date)} • ${html(time)} onwards</p>
<p>${html(location)}</p><p>RSVP • ${html(contact)}</p>
<div class="actions"><a href="${html(maps)}" rel="noreferrer">Directions</a><a href="/party.ics">Add to calendar</a></div>
</section></main></html>`
}
