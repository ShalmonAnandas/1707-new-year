export const bucket = process.env.VERCEL_ENV === 'preview' ? 'nye:2027:preview' : 'nye:2027:guests'

export async function command(...args) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  if (!url?.startsWith('https://') || !token) throw Error('Configure Upstash Redis REST credentials')
  const response = await fetch(url, {
    method: 'POST',
    headers: {authorization:'Bearer ' + token, 'content-type':'application/json'},
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(3500),
  })
  if (!response.ok) throw Error('Redis request failed')
  const data = await response.json()
  if (data.error || !Object.hasOwn(data, 'result')) throw Error('Redis command failed')
  return data.result
}

export const store = {
  async allow(key) {
    const result = await command('EVAL',
      "local n=redis.call('INCR',KEYS[1]) if n==1 then redis.call('EXPIRE',KEYS[1],60) end return n",
      1, bucket + ':rate:' + key)
    return result <= 30
  },
  async read(key) {
    return JSON.parse(await command('HGET', bucket, key))
  },
  async save(key, record) {
    const result = await command('HSET', bucket, key, JSON.stringify(record))
    if (result !== 0 && result !== 1) throw Error('No write acknowledgement')
  },
}
