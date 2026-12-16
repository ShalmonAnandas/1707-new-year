import { mapPin } from '../lib/maps.js'
import { eventDetails, calendar, fallback } from '../lib/event.js'

export function inviteResponse(request, env) {
  const headers = {
    'Cache-Control':'private, no-store',
    'X-Robots-Tag':'noindex, nofollow',
    'Referrer-Policy':'no-referrer',
  }
  if (request.method !== 'GET') return new Response(null, {status:405, headers:{...headers, Allow:'GET'}})
  const url = new URL(request.url)
  let details
  try {
    details = eventDetails(env)
  } catch {
    return new Response('Party details unavailable. Please reply in the chat that sent you this invite.',
      {status:503, headers})
  }
  const format = url.searchParams.get('format')
  if (format === 'calendar' || url.pathname === '/party.ics') {
    return new Response(calendar(details), {headers:{
      ...headers, 'Content-Type':'text/calendar; charset=utf-8',
      'Content-Disposition':'attachment; filename="1707.ics"',
    }})
  }
  if (format === 'html' || url.pathname === '/invite.html') {
    return new Response(fallback(details), {headers:{...headers, 'Content-Type':'text/html; charset=utf-8'}})
  }
  const {venue, address, contact, date, time, maps} = details
  const data = {venue, address, contact, date, time, maps}
  if (format === 'map') {
    return mapPin(maps).then(pin => Response.json({...data, pin}, {headers}))
  }
  return Response.json(data, {headers})
}

export default { fetch: request => inviteResponse(request, process.env) }
