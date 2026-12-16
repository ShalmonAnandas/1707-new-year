import { createServer } from 'node:http'
import { readFileSync, mkdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { handle } from '../lib/rsvp.js'
import invite from '../api/invite.js'
import './build.js'

// Local development never touches the production guest list.
mkdirSync('.local', {recursive:true})
const db = new DatabaseSync('.local/replies.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS guests (id TEXT PRIMARY KEY, data TEXT)')
const local = {
  allow: () => true,
  read: id => JSON.parse(db.prepare('SELECT data FROM guests WHERE id=?').get(id)?.data ?? 'null'),
  save: (id, record) => db.prepare('INSERT OR REPLACE INTO guests VALUES (?, ?)').run(id, JSON.stringify(record)),
}
const types = {js:'text/javascript', css:'text/css', html:'text/html', svg:'image/svg+xml', webp:'image/webp', woff:'font/woff', ics:'text/calendar'}
const origin = 'http://127.0.0.1:1707'
createServer(async (req, res) => {
  const path = new URL(req.url, origin).pathname
  if (['/api/rsvp','/api/invite','/invite.html','/party.ics'].includes(path)) {
    const request = new Request(origin + req.url, {
      headers:req.headers, method:req.method, duplex:'half',
      body:['GET','HEAD'].includes(req.method) ? null : req,
    })
    const response = path === '/api/rsvp' ? await handle(request, local) : await invite.fetch(request)
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
    return
  }
  const file = path === '/' ? 'index.html' : path.slice(1)
  if (/^[\w-]+\.\w+$/.test(file)) {
    try {
      const data = readFileSync('dist/' + file)
      res.setHeader('content-type', types[file.split('.').pop()] || 'text/plain')
      return res.end(data)
    } catch {}
  }
  res.writeHead(404).end()
}).listen(1707, '127.0.0.1', () => console.log(origin))
