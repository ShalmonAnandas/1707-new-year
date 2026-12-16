import { handle } from '../lib/rsvp.js'
import { store } from '../lib/postgres.js'

export default { fetch: request => handle(request, store) }
