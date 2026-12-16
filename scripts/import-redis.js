// Run manually only for installations that already accepted RSVPs on Upstash.
import { store, scope } from '../lib/postgres.js'

async function importReplies() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  if (!url?.startsWith('https://') || !token) throw Error('Missing Redis credentials')
  const key = scope === 'preview' ? 'nye:2027:preview' : 'nye:2027:guests'
  const response = await fetch(url, {
    method:'POST', headers:{authorization:'Bearer ' + token, 'content-type':'application/json'},
    body:JSON.stringify(['HGETALL', key]), signal:AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error('Cannot read Redis')
  const { result } = await response.json()
  if (!Array.isArray(result) || result.length % 2) throw Error('Invalid response')
  let imported = 0
  for (let i = 0; i < result.length; i += 2) {
    const hash = result[i]
    const record = JSON.parse(result[i+1])
    if (!/^[a-f0-9]{64}$/.test(hash) || typeof record.name !== 'string' ||
        typeof record.attending !== 'boolean' || typeof record.note !== 'string' ||
        !Number.isFinite(Date.parse(record.updatedAt))) throw Error('Invalid record')
    imported += await store.importMissing(hash, record)
  }
  console.log({scope, imported, alreadyPresent:result.length / 2 - imported})
}

try { await importReplies() }
catch {
  console.error('Import stopped. Check both connections and the source data. Safe to retry.')
  process.exitCode = 1
} finally { await store.close() }
