import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { handle } from '../lib/rsvp.js'
import { store, bucket } from '../lib/redis.js'
import { maps, location } from '../public/details.js'
import '../scripts/build.js'

const guestId = randomUUID()
const valid = {guestId, action:'save', name:' A ', attending:true, note:'  Testing '}
function post(body, db, headers = {}) {
  return handle(new Request('https://1707.beer/api/rsvp', {
    method:'POST', headers:{'content-type':'application/json', ...headers},
    body:JSON.stringify(body),
  }), db)
}

test('identical submissions and edits use one opaque field', async () => {
  const entries = new Map()
  const db = {save:(key, record) => entries.set(key, record), read:key => entries.get(key) ?? null}
  for (const attending of [true,true,false]) {
    const saved = await post({...valid, attending}, db)
    assert.equal(saved.status, 200)
    assert.equal((await saved.json()).record.attending, attending)
  }
  assert.equal(entries.size, 1)
  assert.equal(entries.has(guestId), false)
  const own = await post({action:'read', guestId}, db)
  assert.match(own.headers.get('cache-control'), /no-store/)
  const {record} = await own.json()
  assert.equal(record.name, 'A')
  assert.equal(record.note, 'Testing')
  assert.equal(record.attending, false)
  const other = await post({action:'read', guestId:randomUUID()}, db)
  assert.equal((await other.json()).record, null)
})

test('no public list, invalid inputs rejected, rate limits and storage errors fail closed', async () => {
  assert.equal((await handle(new Request('https://1707.beer/api/rsvp'), {})).status, 405)
  for (const patch of [{name:' '},{attending:'yes'},{name:'a'.repeat(61)},{note:'x'.repeat(241)}]) {
    assert.equal((await post({...valid,...patch}, {})).status, 422)
  }
  assert.equal((await post({...valid, guestId:'fake'}, {})).status, 400)
  assert.equal((await post(valid, {}, {'sec-fetch-site':'cross-site'})).status, 403)
  assert.equal((await post(valid, {allow:()=>false}, {'x-vercel-forwarded-for':'127.0.0.1'})).status, 429)
  const failure = await post(valid, { save:async () => { throw Error('secret') } })
  assert.equal(failure.status, 503)
  assert.deepEqual(await failure.json(), {})
})

test('Upstash accepts both new and updated hash fields, rejects missing acknowledgements', async t => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example'
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test'
  const results = [{result:1},{result:0},{error:'unavailable'},{result:null}]
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://redis.example')
    assert.equal(options.headers.authorization, 'Bearer test')
    const [operation, collection, key, json] = JSON.parse(options.body)
    assert.equal(operation, 'HSET')
    assert.equal(collection, bucket)
    assert.equal(key.length, 64)
    assert.ok(!json.includes(guestId))
    return Response.json(results.shift())
  })
  for (const status of [200,200,503,503]) assert.equal((await post(valid,store)).status, status)
})

test('directions, open-ended calendar and public metadata', () => {
  const calendar = readFileSync('dist/party.ics','utf8')
  assert.ok(calendar.includes('DTSTART:20261231T143000Z\r\n'))
  assert.ok(!calendar.includes('DTEND'))
  assert.ok(calendar.replaceAll('\\,', ',').includes(location))
  assert.equal(new URL(maps).searchParams.get('query'),location)
  assert.doesNotMatch(readFileSync('dist/index.html','utf8'), /Raghav|400024/)
})
