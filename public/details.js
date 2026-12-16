import { event } from './content.js'

const start = new Date(event.startsAt)
const format = opts => new Intl.DateTimeFormat('en-IN', {timeZone:event.timezone,...opts}).format(start)
export const date = format({day:'numeric',month:'long',year:'numeric'})
export const time = format({hour:'numeric',minute:'2-digit',hour12:true}).toUpperCase() + ' IST'
export const location = event.venue + ', ' + event.address
export const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(location)
