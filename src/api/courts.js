//API 2: OpenStreetMap Overpass - finds basketball courts and gyms near a point
import {distanceMiles} from '../utils/distance'

const ENDPOINTS = [
    ...(import.meta.env.PROD ? ['/api/overpass'] : []),
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter', //backup servers
    'https://overpass.private.coffee/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]

const INDOOR_PLACES = ['sports_centre', 'sports_hall', 'fitness_centre']
const MAX_COURTS = 100
const RETRY_DELAYS = [0, 30000]     //main server asks for 30 seconds between retries
const CACHE_HOURS = 24
export const SEARCH_RADIUS_METERS = 8000        //roughly 5 miles
const SNAPSHOTS = [
    {file: '/snapshots/lexington-sc.json', lat: 33.98154, lon: -81.23621},
    {file: '/snapshots/denver-co.json', lat: 39.73915, lon: -104.9847},
]
const USE_SNAPSHOTS_FIRST = true        //demo mode using saved copy before requesting from servers

function buildQuery(lat, lon, radius) {
    const area = `(around:${radius},${lat},${lon})`
    return `[out:json][timeout:40];
(
    nw["leisure"="pitch"]["sport"~"basketball"]${area};
    nw["leisure"="fitness_centre"]["sport"~"basketball"]${area};
    nw["leisure"="sports_centre"]["name"]${area};
    nw["leisure"="sports_hall"]["name"]${area};
    nw["amenity"="community_centre"]["name"]${area};
    nw["leisure"="fitness_centre"]["name"~"rec|leisure|ymca|community",i]${area};
    nw["leisure"="yes"]["name"~"rec|leisure|ymca|community|gym",i]${area};
);
out center tags 200;`
}
function isIndoor(tags) {
    return (   //no specific tag for indoor, use several similiar tags 
        tags.indoor === 'yes' ||
        tags.covered === 'yes' ||
        INDOOR_PLACES.includes(tags.leisure) ||
        tags.amenity === 'community_centre' ||
        (tags.building !== undefined && tags.building !== 'no')
    )
}
//convert API data into uniform object so every court has the same fields even with missing data
function toCourt(element, origin) {
    const tags = element.tags ?? {}
    const lat = element.lat ?? element.center?.lat
    const lon = element.lon ?? element.center?.lon
    const indoor = isIndoor(tags)

    return {
        id: `${element.type}/${element.id}`,
        name: tags.name ?? (indoor ? 'Indoor Gym' : 'Basketball Court'),
        type: indoor ? 'indoor' : 'outdoor',
        lat,
        lon,
        distance: lat == null ? Infinity : distanceMiles(origin, {lat, lon}),
        hours: tags.opening_hours ?? null,
        lit: tags.lit ?? null,
        surface: tags.surface ?? null,
        hoops: tags.hoops ?? null,
        phone: tags.phone ?? tags['contact:phone'] ?? null,
        website: tags.website ?? tags['contact:website'] ?? null,
        address: [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ') || null,
    }
}
//pause and wait between retries
function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}
//after trying every server and they all fail, try them all again
async function fetchFromOverpass(query) {
    const body = new URLSearchParams({data: query})

    for (const delay of RETRY_DELAYS) {
        await wait(delay)
        for (const url of ENDPOINTS) {
            try{
                const response = await fetch(url, {
                    method: 'POST', 
                    body,
                    signal: AbortSignal.timeout(url === '/api/overpass' ? 90000 : 15000), //proxy may wait up to a minute and a half on busy server; others get 15 seconds
                })
                if (!response.ok) continue          //busy/error, try the next server
                const data = await response.json()
                if (!Array.isArray(data.elements)) {
                    console.warn('Overpass answered without elements:', data.remark ?? data)
                    continue
                }
                return data.elements
            } catch {
                //network error, will fall through and try the next server
            }
        }
    }
    throw new Error("Unable to load courts. Try again in a minute.")
}

function cacheKey(lat, lon) {
    return `courts:${lat.toFixed(3)},${lon.toFixed(3)}`
}

function readCache(key) {
    try {
        const saved = JSON.parse(localStorage.getItem(key))
        const maxAge = CACHE_HOURS * 60 * 60 * 1000
        if (saved && Date.now() - saved.time < maxAge) return saved.elements
    } catch {
        //missing/unreadable cache is same as empty
    }
    return null
}

function writeCache(key, elements) {
    try {
        localStorage.setItem(key, JSON.stringify({time: Date.now(), elements}))
    } catch {
        //storage full/blocked.......skip caching
    }
}

//loads a saved copy if the search is within 5 miles of a snapshot city
async function loadSnapshot(lat, lon) {
    const nearby = SNAPSHOTS.find((snapshot) => distanceMiles({lat, lon}, snapshot) < 5)
    if(!nearby) return null

    const response = await fetch(nearby.file)
    if (!response.ok) return null
    const data = await response.json()
    return data.elements
}

//find courts within a certain radius
export async function findCourts({lat, lon}, radiusMeters = SEARCH_RADIUS_METERS) {
    const key = cacheKey(lat, lon)
    let elements = readCache(key)

    //demo mode save copies come before live servers
    if (!elements && USE_SNAPSHOTS_FIRST) {
        elements = await loadSnapshot(lat, lon)
    }

    if (!elements) {
        try{
            elements = await fetchFromOverpass(buildQuery(lat, lon, radiusMeters))
            if (elements.length > 0) writeCache(key, elements)      //empty results won't be saved
        } catch (err) {
            elements = await loadSnapshot(lat, lon)     //every server failed.....try saved copy
            if (!elements) throw err        //no saved copy for area...show the error
        }
    }

    return elements
        .map((element) => toCourt(element, {lat, lon}))
        .filter((court) => court.lat != null)           //drop courts without a position
        .sort((a, b) => a.distance - b.distance)        //nearest courts listed first
        .slice(0, MAX_COURTS)
}