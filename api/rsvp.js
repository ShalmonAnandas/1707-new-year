import { handle } from '../lib/rsvp.js'
import { store } from '../lib/redis.js'

export default { fetch: request => handle(request, store) }
