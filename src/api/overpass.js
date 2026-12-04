// Vercel Function: forwards a court query to Overpass from Vercel's server.
//Server code can send a proper User-Agent (public Overpass servers now require) browsers can't
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

// identifies the app to Overpass's admins, as their usage policy asks.
const USER_AGENT = 'NextUp/1.0 (student project; https://github.com/5udan5udan/next-up)'

export async function POST(request) {
  const body = await request.text() // the "data=..." query the app sends

  // only forward small queries, prevent outsiders using as a free proxy
  if (body.length > 4000) {
    return Response.json({ error: 'Query too large' }, { status: 400 })
  }

  for (const url of ENDPOINTS) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'User-Agent': USER_AGENT,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
        signal: AbortSignal.timeout(25000), // give up on this server after 25 seconds
      })
      if (!response.ok) continue

      const text = await response.text()
      if (!text.trim().startsWith('{')) continue // an HTML error page, not JSON: try the next one

      return new Response(text, { headers: { 'Content-Type': 'application/json' } })
    } catch {
      // Network error or timeout: try the next server.
    }
  }

  return Response.json({ error: 'All Overpass servers failed' }, { status: 502 })
}