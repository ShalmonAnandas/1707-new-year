import { store } from '../lib/postgres.js'

try {
  const guests = await store.list()
  const yes = guests.filter(guest => guest.attending).length
  console.log(JSON.stringify({yes, no:guests.length-yes, guests}, null, 2))
} catch {
  console.error('Cannot read guest list. Check the Neon connection and permissions.')
  process.exitCode = 1
} finally { await store.close() }
