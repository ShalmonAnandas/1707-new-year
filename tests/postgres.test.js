import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createStore } from '../lib/postgres.js'
import { handle } from '../lib/rsvp.js'

const url = process.env.TEST_DATABASE_URL

test('no connection means no RSVP success', async () => {
  const db = createStore('', 'test')
  const request = new Request('https://example.org/api/rsvp', {
    method:'POST', headers:{'content-type':'application/json'},
    body:JSON.stringify({guestId:randomUUID(), action:'save', name:'Test', attending:true}),
  })
  assert.equal((await handle(request, db)).status, 503)
})

test('Postgres edits, guest isolation, safe imports and rate limits', {skip: !url}, async t => {
  const id = randomUUID()
  const primary = createStore(url, id)
  const preview = createStore(url, id + '-preview')
  t.after(async () => { await Promise.all([primary.close(), preview.close()]) })
  const guest = 'a'.repeat(64)
  const record = {name:"Test O'Connor", attending:true, note:'With a friend', updatedAt:'2026-01-01T10:00:00Z'}
  await Promise.all([primary.save(guest, record), preview.list()])
  assert.deepEqual(await primary.confirmedNames(), [record.name])
  assert.deepEqual(await preview.confirmedNames(), [])
  assert.equal(await preview.read(guest), null)
  assert.equal((await primary.read(guest)).name, record.name)
  await primary.save(guest, {...record, attending:false, updatedAt:'2026-01-02T10:00:00Z'})
  assert.equal(await primary.importMissing(guest, record), 0)
  assert.equal((await primary.read(guest)).attending, false)
  assert.equal((await primary.list()).length, 1)
  assert.deepEqual(await primary.confirmedNames(), [])
  assert.equal(await primary.importMissing('b'.repeat(64), record), 1)
  assert.equal((await primary.list()).length, 2)
  assert.deepEqual(await primary.confirmedNames(), [record.name])
  await primary.save(guest, {...record, updatedAt:'2026-01-03T10:00:00Z'})
  assert.deepEqual(await primary.confirmedNames(), [record.name, record.name])
  const hits = await Promise.all(Array.from({length:31}, () => primary.allow('same-device')))
  assert.equal(hits.filter(Boolean).length, 30)
  assert.equal(await preview.allow('same-device'), true)
})
