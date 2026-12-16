import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { inviteResponse } from '../api/invite.js'

const env = {
  EVENT_ADDRESS:'12 Demo Road, Sample City',
  EVENT_VENUE:'Example & Co',
  EVENT_HOST_CONTACT:'Ask <demo> in the chat',
  EVENT_STARTS_AT:'2026-12-31T19:30:00+05:30',
  UPSTASH_REDIS_REST_TOKEN:'never-serve-this',
}
function get(path, config = env) {
  return inviteResponse(new Request('https://example.org' + path), config)
}

test('only guest fields are returned, with consistent directions and local time', async () => {
  const response = get('/api/invite')
  assert.match(response.headers.get('cache-control'), /no-store/)
  const data = await response.json()
  assert.deepEqual(Object.keys(data).sort(), ['address','contact','date','maps','time','venue'])
  assert.equal(data.date, '31 December 2026')
  assert.equal(data.time, '7:30 PM IST')
  assert.equal(new URL(data.maps).searchParams.get('query'), env.EVENT_VENUE + ', ' + env.EVENT_ADDRESS)
  const minimal = await get('/api/invite', {EVENT_ADDRESS:'Demo', EVENT_STARTS_AT:env.EVENT_STARTS_AT}).json()
  assert.equal(new URL(minimal.maps).searchParams.get('query'), 'Demo')
  assert.match(minimal.contact, /chat/)
})

test('calendar and fallback are dynamic, uncached and escape supplied content', async () => {
  const config = {...env, EVENT_ADDRESS:'Sample <street> ' + '屋'.repeat(50) + '\r\nBEGIN:VEVENT'}
  for (const path of ['/party.ics', '/api/invite?format=calendar']) {
    const response = get(path, config)
    assert.match(response.headers.get('cache-control'), /no-store/)
    assert.match(response.headers.get('content-type'), /text\/calendar/)
    const body = await response.text()
    assert.ok(body.split('\r\n').every(line => Buffer.byteLength(line) <= 75))
    assert.match(body, /DTSTART:20261231T140000Z\r\n/)
    assert.doesNotMatch(body, /DTEND|never-serve-this/)
    assert.equal(body.match(/\r\nBEGIN:VEVENT/g).length, 1)
    assert.ok(body.replaceAll('\r\n ', '').includes('LOCATION:Example & Co\\, Sample <street>'))
  }
  for (const path of ['/invite.html', '/api/invite?format=html']) {
    const response = get(path, config)
    assert.match(response.headers.get('cache-control'), /no-store/)
    const body = await response.text()
    assert.match(body, /Ask &lt;demo&gt;/)
    assert.match(body, /Sample &lt;street&gt;/)
    assert.doesNotMatch(body, /never-serve-this/)
  }
})

test('invalid or missing configuration does not leak partial details', async () => {
  for (const patch of [{EVENT_ADDRESS:' '},{EVENT_STARTS_AT:''},{EVENT_STARTS_AT:'2026-12-31T19:30'}]) {
    for (const path of ['/api/invite','/party.ics','/invite.html']) {
      const response = get(path, {...env,...patch})
      assert.equal(response.status, 503)
      assert.doesNotMatch(await response.text(), /Example & Co|Demo Road|never-serve-this/)
    }
  }
})

test('production validates configuration without embedding details in dist or logs', () => {
  const build = overrides => spawnSync(process.execPath, ['scripts/build.js'], {
    env:{...process.env, VERCEL_ENV:'production', ...env, ...overrides}, encoding:'utf8',
  })
  assert.notEqual(build({EVENT_ADDRESS:''}).status, 0)
  assert.notEqual(build({EVENT_MAPS_URL:'https://example.org/not-maps'}).status, 0)
  const maps = 'https://maps.app.goo.gl/PrivateExample'
  const result = build({EVENT_MAPS_URL:maps})
  assert.equal(result.status, 0, result.stderr)
  const files = readdirSync('dist')
  assert.ok(!files.includes('party.ics') && !files.includes('invite.html'))
  for (const value of [...Object.values(env), maps]) {
    assert.ok(!(result.stdout + result.stderr).includes(value))
    for (const file of files) assert.ok(!readFileSync('dist/' + file).includes(value), file)
  }
})
