//roughly 111, 320 meters per degree of latitude anywhere on Earth
const METERS_PER_DEGREE = 111320

//how many degrees north/south and east/west a distance covers at current latitude
function degreeOffsets(lat, radiusMeters) {
    const dLat = radiusMeters / METERS_PER_DEGREE
    const dLon = radiusMeters / (METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180))
    return {dLat, dLon} 
}

//circle shape (GeoJSON) around a point that's made of a bunch of short straight edges
export function makeCircle({lat, lon}, radiusMeters, points = 64) {
    const{dLat, dLon} = degreeOffsets(lat, radiusMeters)
    const coordinates = []
    for (let i = 0; i <= points; i++) {
        const angle = (i / points) * 2 * Math.PI
        coordinates.push([lon + dLon * Math.cos(angle), lat + dLat * Math.sin(angle)])
    }
    return {
        type: 'Feature',
        geometry: {type: 'Polygon', coordinates: [coordinates]},
        properties: {},
    }
}

export function boundsAround({lat, lon}, radiusMeters) {
    const {dLat, dLon} = degreeOffsets(lat, radiusMeters)
    return [
        [lon - dLon, lat - dLat],
        [lon + dLon, lat + dLat],
    ]
}