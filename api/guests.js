import { store } from '../lib/postgres.js'

export async function guestResponse(request, db) {
  const headers = {'Cache-Control':'private, no-store', 'X-Robots-Tag':'noindex, nofollow'}
  if (request.method !== 'GET') return new Response(null, {status:405, headers:{...headers, Allow:'GET'}})
  try {
    const names = await db.confirmedNames()
    return Response.json({names}, {headers})
  } catch {
    return Response.json({}, {status:503, headers})
  }
}

export default { fetch: request => guestResponse(request, store) }
