import { isGoogleMap, isShortMap } from '../public/maps.js'

// Only the guest map needs to expand shared links. Follow shorteners manually
// so no request can leave the allowlist, even through nested redirects.
async function expand(url, request) {
  const signal = AbortSignal.timeout(3500)
  for (let i = 0; i < 3 && isShortMap(url); i++) {
    const response = await request(url, {redirect:'manual', signal})
    const target = response.headers.get('location')
    await response.body?.cancel()
    if (response.status < 300 || response.status >= 400 || !target) return null
    url = new URL(target, url)
    if (!isGoogleMap(url)) return null
  }
  return isShortMap(url) ? null : url
}

export async function mapPin(link, request = fetch) {
  try {
    if (!isGoogleMap(link)) return null
    const url = await expand(new URL(link), request)
    if (!url) return null
    const params = url.searchParams
    const path = decodeURIComponent(url.pathname.replaceAll('+', ' '))
    // A place's pin often differs from the viewport at /@lat,lng.
    const point = path.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)
    if (point) return {q:point[1] + ',' + point[2]}
    const cid = params.get('cid')
    if (cid && /^\d+$/.test(cid)) return {cid}
    const target = params.get('destination') || params.get('daddr') ||
      params.get('query') || params.get('q')
    if (target) return {q:target}
    const place = path.match(/^\/maps\/(?:place|search)\/([^/]+)/)?.[1]
    if (place && !place.startsWith('@')) return {q:place}
    const destination = path.match(/^\/maps\/dir\/[^/]*\/([^/]+)/)?.[1]
    if (destination && !destination.startsWith('@')) return {q:destination}
    const center = path.match(/\/@(-?[\d.]+,-?[\d.]+)/)?.[1] || params.get('center')
    return center ? {q:center} : null
  } catch {
    // Keep Directions functional even if Google can't expand the short URL.
    return null
  }
}
