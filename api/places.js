// Vercel Function: finds basketball courts and gyms near a point with the Geoapify Places API.
// Geoapify serves OpenStreetMap data, so we reshape its results into the same "elements"
// format Overpass used, and the rest of the app works unchanged.
const PLACES_URL = 'https://api.geoapify.com/v2/places'
const MAX_RADIUS = 8000 // about 5 miles, the size of the search circle

// Pitches and indoor places are separate requests, so a city with hundreds of
// tennis and soccer pitches can't crowd the gyms out of the results.
const PITCHES = 'sport.pitch'
const INDOOR = 'sport.sports_centre,sport.sports_hall,sport.fitness.fitness_centre,activity.community_center'

const GYM_NAME = /rec|leisure|ymca|community/i
const OSM_TYPES = { n: 'node', w: 'way', r: 'relation' }

// Ask Geoapify for one group of categories inside the circle, nearest first.
async function searchPlaces(categories, lat, lon, radius, limit) {
  const params = new URLSearchParams({
    categories,
    filter: `circle:${lon},${lat},${radius}`, // Geoapify wants longitude first
    bias: `proximity:${lon},${lat}`,
    limit: String(limit),
    apiKey: process.env.GEOAPIFY_KEY, // secret, stored in Vercel's settings
  })

  const response = await fetch(`${PLACES_URL}?${params}`, { signal: AbortSignal.timeout(15000) })
  if (!response.ok) {
    console.log(`[places] ${categories} -> ${response.status}: ${(await response.text()).slice(0, 200)}`)
    throw new Error(`Geoapify ${response.status}`)
  }
  const data = await response.json()
  return data.features ?? []
}

// Reshape one Geoapify result into an Overpass-style element, using the original OSM tags.
function toElement(feature) {
  const { lat, lon, osm_id, osm_type, ...tags } = feature.properties.datasource?.raw ?? {}
  return {
    type: OSM_TYPES[osm_type] ?? 'node',
    id: osm_id ?? feature.properties.place_id,
    lat: lat ?? feature.properties.lat,
    lon: lon ?? feature.properties.lon,
    tags: { ...tags, name: tags.name ?? feature.properties.name },
  }
}

// Keep basketball courts, plus gyms and rec centers that could have a court.
function isCourtOrGym(tags) {
  const sport = tags.sport ?? ''
  if (tags.leisure === 'pitch') return sport.includes('basketball')
  if (sport && !sport.includes('basketball')) return false // lists sports, but not basketball
  if (tags.leisure === 'fitness_centre') return GYM_NAME.test(tags.name ?? '')
  return Boolean(tags.name) // named sports centres, halls and community centres
}

export async function GET(request) {
  const params = new URL(request.url).searchParams
  const lat = parseFloat(params.get('lat'))
  const lon = parseFloat(params.get('lon'))
  const radius = Math.min(parseFloat(params.get('radius')) || MAX_RADIUS, MAX_RADIUS)

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return Response.json({ error: 'lat and lon are required' }, { status: 400 })
  }
  if (!process.env.GEOAPIFY_KEY) {
    console.log('[places] GEOAPIFY_KEY is not set in Vercel')
    return Response.json({ error: 'Server is missing its API key' }, { status: 500 })
  }

  try {
    const [pitches, indoor] = await Promise.all([
      searchPlaces(PITCHES, lat, lon, radius, 500),
      searchPlaces(INDOOR, lat, lon, radius, 100),
    ])
    const elements = [...pitches, ...indoor].map(toElement).filter((el) => isCourtOrGym(el.tags))
    console.log(`[places] ${pitches.length} pitches + ${indoor.length} indoor -> ${elements.length} kept`)
    return Response.json({ elements })
  } catch (err) {
    console.log(`[places] failed: ${err.message}`)
    return Response.json({ error: 'Court search failed' }, { status: 502 })
  }
}