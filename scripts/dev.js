import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { createStore } from '../lib/postgres.js'
import { handle } from '../lib/rsvp.js'
import { guestResponse } from '../api/guests.js'
import invite from '../api/invite.js'
import './build.js'

// Explicit opt-in for local writes, isolated from the deployed guest list.
const local = createStore(process.env.DEV_DATABASE_URL, 'development')
const types = {js:'text/javascript', css:'text/css', html:'text/html', svg:'image/svg+xml', webp:'image/webp', woff:'font/woff', ics:'text/calendar'}
const origin = 'http://127.0.0.1:1707'
createServer(async (req, res) => {
  const path = new URL(req.url, origin).pathname
  if (['/api/rsvp','/api/guests','/api/invite','/invite.html','/party.ics'].includes(path)) {
    const request = new Request(origin + req.url, {
      headers:req.headers, method:req.method, duplex:'half',
      body:['GET','HEAD'].includes(req.method) ? null : req,
    })
    const response = path === '/api/rsvp' ? await handle(request, local)
      : path === '/api/guests' ? await guestResponse(request, local)
      : await invite.fetch(request)
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
    return
  }
  const file = path === '/' ? 'index.html' : path === '/whos-coming' ? 'guests.html' : path.slice(1)
  if (/^[\w-]+\.\w+$/.test(file)) {
    try {
      const data = readFileSync('dist/' + file)
      res.setHeader('content-type', types[file.split('.').pop()] || 'text/plain')
      return res.end(data)
    } catch {}
  }
  res.writeHead(404).end()
}).listen(1707, '127.0.0.1', () => console.log(origin))
