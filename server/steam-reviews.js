const steamReviews = 'https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/'
const cacheDuration = 10 * 60 * 1000

export function steamReviewsMiddleware() {
  const cache = new Map()

  async function fetchSummary(appid) {
    const url = new URL(steamReviews)
    url.searchParams.set('input_json', JSON.stringify({
      appid,
      filter: 1,
      review_type: 0,
      purchase_type: 1,
      num_per_page: 1,
    }))
    const response = await fetch(url, { signal: AbortSignal.timeout(7000) })
    if (!response.ok) throw new Error('Steam HTTP ' + response.status)

    const data = await response.json()
    const summary = data.response?.query_summary
    const total = summary?.total_reviews
    const positive = summary?.total_positive
    if (!Number.isSafeInteger(total) || !Number.isSafeInteger(positive) || total < 0 || positive < 0 || positive > total) {
      throw new Error('Invalid Steam review summary')
    }
    return { total, positive }
  }

  return async function handleReviews(req, res, next) {
    const path = req.url?.split('?')[0]
    if (!path?.startsWith('/api/steam/reviews/')) return next()

    function send(status, data, maxAge = 0) {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': maxAge ? 'public, max-age=' + maxAge : 'no-store',
      })
      res.end(JSON.stringify(data))
    }

    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET')
      return send(405, { error: 'Method not allowed' })
    }

    const match = /^\/api\/steam\/reviews\/([1-9]\d{0,9})$/.exec(path)
    const appid = Number(match?.[1])
    if (!match || appid > 0xffffffff) return send(400, { error: 'Invalid Steam AppID' })

    let entry = cache.get(appid)
    if (!entry || entry.expires <= Date.now()) {
      if (cache.size >= 256) cache.delete(cache.keys().next().value)
      entry = { expires: Date.now() + cacheDuration, summary: fetchSummary(appid) }
      cache.set(appid, entry)
    }

    try {
      const summary = await entry.summary
      send(200, summary, Math.max(0, Math.floor((entry.expires - Date.now()) / 1000)))
    } catch {
      if (cache.get(appid) === entry) cache.delete(appid)
      send(502, { error: 'Steam reviews unavailable' })
    }
  }
}
