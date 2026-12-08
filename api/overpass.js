// Vercel Function: forwards a court query to Overpass from Vercel's server.
//Server code can send a proper User-Agent (public Overpass servers now require) browsers can't
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

// identifies the app to Overpass's admins, as their usage policy asks.
const HEADERS = {
  'User-Agent': 'NextUp/1.0 (student project; +https://github.com/5udan5udan/Next-Up)',
  'Referer': 'https://github.com/5udan5udan/Next-Up',
  'Accept': '*/*',
  'Content-Type': 'application/x-www-form-urlencoded',
}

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
        headers: HEADERS,
        body,
        signal: AbortSignal.timeout(url.includes('overpass-api.de') ? 55000 : 10000), //main server can be slow during busy periods; mirrors answer fast or not at all
      })

      const text = await response.text()

      //log why each server failed, so Vercel's logs tab shows the underlying reason
      if (!response.ok) {
        console.log(`[overpass] ${url} -> ${response.status}: ${text.slice(0, 200)}`)
        continue
      }

      if (!text.trim().startsWith('{')) {
        console.log(`[overpass] ${url} -> not JSON: ${text.slice(0, 200)}`)
        continue
      }

      console.log(`[overpass] ${url} -> OK`)
      return new Response(text, { headers: { 'Content-Type': 'application/json' } })
    } catch (err) {
      console.log(`[overpass] ${url} -> network error: ${err.name} ${err.message}`)
    }
  }

  return Response.json({ error: 'All Overpass servers failed' }, { status: 502 })
}