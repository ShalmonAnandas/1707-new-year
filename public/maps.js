// Shared by the server and both links in the browser.
export function isShortMap(url) {
  return (url.hostname === 'maps.app.goo.gl' && url.pathname.length > 1) ||
    (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps/'))
}

export function isGoogleMap(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return false
    if (isShortMap(url)) return true
    if (!/^(?:(?:www|maps)\.)?google\.(?:com|co\.in)$/.test(url.hostname)) return false
    return /^\/maps(?:\/|$)/.test(url.pathname) ||
      (url.hostname.startsWith('maps.') && url.pathname === '/')
  } catch { return false }
}
