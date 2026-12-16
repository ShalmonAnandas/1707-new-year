import { cpSync, writeFileSync, rmSync } from 'node:fs'
import { event } from '../public/content.js'
import { date, time, location, maps } from '../public/details.js'

for (const key of ['venue','address','name','startsAt','timezone','url','contact']) {
  if (!event[key]?.trim()) throw Error('Missing event.' + key)
}

const stamp = d => d.toISOString().slice(0,19).replace(/[-:]/g,'') + 'Z'
const escape = text => text.replace(/[\\;,]/g, ch => '\\' + ch).replace(/\r?\n/g,'\\n')
const calendar = [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//1707.beer//Migration Authority//EN',
  'BEGIN:VEVENT','UID:nye-2027@1707.beer','DTSTAMP:' + stamp(new Date()),
  'DTSTART:' + stamp(new Date(event.startsAt)), 'SUMMARY:' + escape(event.name),
  'LOCATION:' + escape(location), 'DESCRIPTION:New Year’s Eve house party. End time open.',
  'URL:' + event.url, 'END:VEVENT','END:VCALENDAR','',
].join('\r\n')
const fallback = `<!doctype html><html lang="en-IN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>1707.BEER // Invite</title><link rel="stylesheet" href="/style.css">
<main><section class="ticket body"><h2>${event.name}</h2><p>${date} • ${time} onwards</p>
<p>${location}</p><p>RSVP • ${event.contact}</p>
<div class="actions"><a href="${maps}">Directions</a><a href="/party.ics">Add to calendar</a></div>
</section></main></html>`

rmSync('dist', {recursive:true, force:true})
cpSync('public', 'dist', {recursive:true})
writeFileSync('dist/party.ics', calendar)
writeFileSync('dist/invite.html', fallback)
console.log('Built 1707.beer for', date, time)
