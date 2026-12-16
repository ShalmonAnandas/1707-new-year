import test from 'node:test'
import assert from 'node:assert/strict'
import { inviteResponse } from '../api/invite.js'
import { mapPin } from '../lib/maps.js'

const full = 'https://www.google.com/maps/place/Demo+Hall/@12,34,16z/data=!3d12.25!4d34.75'
const short = 'https://maps.app.goo.gl/DemoLink?g_st=example'

function get(path, link) {
  return inviteResponse(new Request('https://example.org' + path), {
    EVENT_ADDRESS:'123 Example Street', EVENT_VENUE:'Demo Hall',
    EVENT_STARTS_AT:'2026-12-31T19:30:00+05:30', EVENT_MAPS_URL:link,
  })
}

test('override changes Directions and uses the place pin rather than the viewport', async () => {
  const response = await get('/api/invite?format=map', '  ' + full + ' ')
  assert.match(response.headers.get('cache-control'), /no-store/)
  const {address, maps, pin} = await response.json()
  assert.equal(address, '123 Example Street')
  assert.equal(maps, full)
  assert.deepEqual(pin, {q:'12.25,34.75'})
  assert.ok((await get('/invite.html', short).text()).includes('href="' + short + '"'))
  assert.equal((await get('/api/invite', short).json()).maps, short)
  const calendar = await get('/party.ics', full).text()
  assert.match(calendar, /123 Example Street/)
  assert.ok(!calendar.includes(full))
})

test('blank settings use address search, unrecognized maps keep Directions', async () => {
  const fallback = await get('/api/invite?format=map', ' ')
  assert.deepEqual((await fallback.json()).pin, {q:'Demo Hall, 123 Example Street'})
  const unknown = 'https://www.google.com/maps/unknown'
  const {pin,maps} = await (await get('/api/invite?format=map', unknown)).json()
  assert.equal(pin, null)
  assert.equal(maps, unknown)
})

test('map links resolve search queries, destinations, place names and IDs', async () => {
  for (const [link, expected] of [
    ['https://maps.google.com/?q=1.25%2C2.75', {q:'1.25,2.75'}],
    ['https://www.google.co.in/maps/place/Example+%26+Co', {q:'Example & Co'}],
    ['https://google.com/maps/dir/?api=1&origin=A&destination=B', {q:'B'}],
    ['https://www.google.com/maps/dir/A/Demo+Hall/@10,20,15z', {q:'Demo Hall'}],
    ['https://maps.google.com/maps?cid=12345678901234567890', {cid:'12345678901234567890'}],
  ]) assert.deepEqual(await mapPin(link), expected)
})

test('short links only follow bounded Google Maps redirects', async () => {
  const calls = []
  const pin = await mapPin(short, async (url, options) => {
    assert.equal(options.redirect, 'manual')
    assert.ok(options.signal instanceof AbortSignal)
    calls.push(url.href)
    return Response.redirect(calls.length === 1 ? 'https://goo.gl/maps/demo' : full)
  })
  assert.deepEqual(calls, [short, 'https://goo.gl/maps/demo'])
  assert.deepEqual(pin, {q:'12.25,34.75'})
  assert.equal(await mapPin(short, async () => { throw Error('offline') }), null)
  let count = 0
  assert.equal(await mapPin(short, async () => { count++; return Response.redirect(short) }), null)
  assert.equal(count, 3)
})

test('non-map links cannot be configured or requested via redirects', async () => {
  for (const bad of ['javascript:alert(1)', 'https://www.google.com/maps-malformed',
    'https://maps.app.goo.gl.example.org/123', 'https://evil@maps.app.goo.gl/123',
    'https://www.google.com/url?q=demo', 'http://maps.google.com/?q=1', 'https://localhost/']) {
    assert.equal(get('/api/invite', bad).status, 503)
    let requests = 0
    assert.equal(await mapPin(short, async () => {
      requests++
      return new Response(null, {status:302, headers:{location:bad}})
    }), null)
    assert.equal(requests, 1)
  }
})
