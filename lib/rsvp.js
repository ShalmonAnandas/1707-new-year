import { createHash } from 'node:crypto'

const digest = value => createHash('sha256').update(value).digest('hex')
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
const reply = (status, data = {}) => Response.json(data, {status, headers: {'cache-control':'private, no-store'}})

export async function handle(request, store) {
  if (request.method !== 'POST') return reply(405)
  if (request.headers.get('sec-fetch-site') === 'cross-site') return reply(403)
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(415)
  let body
  try {
    if (Number(request.headers.get('content-length')) > 4096) return reply(413)
    const text = await request.text()
    if (Buffer.byteLength(text) > 4096) return reply(413)
    body = JSON.parse(text)
  } catch { return reply(400) }

  if (typeof body?.guestId !== 'string' || !uuid.test(body.guestId)) return reply(400)
  const {action, guestId, name, attending, note = ''} = body
  if (!['read','save'].includes(action)) return reply(400)
  if (action === 'save' && (
    typeof name !== 'string' || !name.trim() || name.length > 60 ||
    typeof attending !== 'boolean' || typeof note !== 'string' || note.length > 240
  )) return reply(422)

  const key = digest(guestId)
  try {
    const ip = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for')
    if (ip && !await store.allow(digest(ip.split(',')[0].trim()))) return reply(429)
    if (action === 'read') return reply(200, {record:await store.read(key)})
    const record = {name:name.trim(), attending, note:note.trim(), updatedAt:new Date().toISOString()}
    await store.save(key, record)
    return reply(200, {record})
  } catch {
    return reply(503)
  }
}
