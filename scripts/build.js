import { cpSync, rmSync } from 'node:fs'
import { event } from '../public/content.js'
import { eventDetails } from '../lib/event.js'

for (const key of ['name','timezone','url']) {
  if (!event[key]?.trim()) throw Error('Missing event.' + key)
}
if (process.env.VERCEL_ENV === 'production') eventDetails(process.env)

// Invitation data, fallback HTML and calendar are served at request time.
rmSync('dist', {recursive:true, force:true})
cpSync('public', 'dist', {recursive:true})
console.log('Built 1707.beer static assets')
