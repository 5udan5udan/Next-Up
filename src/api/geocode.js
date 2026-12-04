//API 1: Open-Meteo Geocoding - turns city name into coordinates
import { US_STATES } from '../utils/usStates';
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';

export async function geocodeCity(query) {
    //region(state initials) is optional but needed when searching for a shared name city.
    const [name, region = ''] = query.split(',').map((part) => part.trim());

    const params = new URLSearchParams({
        name, 
        count: '10',
        language: 'en',
        format: 'json',
        countryCode: 'US',
    });

    const response = await fetch(`${GEOCODE_URL}?${params}`)
    if (!response.ok) {
        throw new Error('Location search failed. Try again.')
    }

    const data = await response.json();
    const place = pickBestMatch(data.results ?? [], region);
    if (!place) {
        throw new Error(`Couldn't find "${query}". Try another city.`)
    }

    return {
        name: place.name,
        region: place.admin1 ?? '',
        lat: place.latitude,
        lon: place.longitude,
    }
}

//No state listed in region, take the top result (this particular API sorts by population)
//If state defined, find the result in that state
function pickBestMatch(results, region) {
    if (!region) return results[0];

    const wanted = region.toLowerCase();
    const fullStateName = US_STATES[region.toUpperCase()]?.toLowerCase();

    return results.find((place) => {
        const state = place.admin1?.toLowerCase();
        return state === wanted || state === fullStateName
    })
}