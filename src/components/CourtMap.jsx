import {useEffect, useRef} from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {makeCircle, boundsAround} from '../utils/circle'
import {SEARCH_RADIUS_METERS} from '../api/courts'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

//Vite moves files around, direct maplibre to where it's worker file is
maplibregl.setWorkerUrl(workerUrl)

//free map style (API key not needed)
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty'

const SPIN_SPEED = 0.05 //degrees of longitude per frame (2 mins for a full rotation)
const ACCENT = '#FF6B2C'        //Next Up orange like a basketball
const OUTDOOR_COLOR = '#1DB980'
const INDOOR_COLOR = '#8B7FF0' 
const EMPTY = {type: 'FeatureCollection', features: []}     //"no shapes", used to clear the map

//turn court objects into GeoJSON points the map can draw
function toFeatures(courts, selectedId) {
    return {
        type: 'FeatureCollection',
        features: courts.map((court) => ({
            type: 'Feature',
            geometry: {type: 'Point', coordinates: [court.lon, court.lat]},
            properties: {id: court.id, type: court.type, selected: court.id === selectedId},
        })),
    }
}

export default function CourtMap({center, isSpinning, courts = [], selectedId, onSelect}) {
    const containerRef = useRef(null)   //the <div> MapLibre draws into
    const mapRef = useRef(null)         //MapLibre map object
    const isReadyRef = useRef(false)
    const courtsRef = useRef(courts)        //latest courts, for the click handler
    const onSelectRef = useRef(onSelect)    //latest onSelect, for the click handler

    //refs point to newest props after every render
    useEffect(() => {
        courtsRef.current = courts
        onSelectRef.current = onSelect
    })

    //Create map only once, when the component first appears
    useEffect(() => {
        const map = new maplibregl.Map({
            container: containerRef.current,
            style: MAP_STYLE,
            center: [-98, 39], //exact middle of US longitude and latitude
            zoom: 1.5,
            attributionControl:{
                customAttribution: '<a href="https://www.geoapify.com/" target="_blank">Powered by Geoapify</a>',
            },
        })
        //globe view turns on after map style finishes loading
        map.on('style.load', () => {
            map.setProjection({type: 'globe'})
        })
        map.on('load', () => {
            map.addSource('radius', {type: 'geojson', data: EMPTY})
            map.addLayer({
                id: 'radius-fill',
                type: 'fill',
                source: 'radius',
                paint: {'fill-color': ACCENT, 'fill-opacity': 0.08}
            })
            map.addLayer({
                id: 'radius-line',
                type: 'line',
                source: 'radius',
                paint: {'line-color':ACCENT, 'line-width': 2, 'line-dasharray': [2, 2]},
            })
            //court pins: green for outdoor, purple for indoor
            map.addSource('courts', {type: 'geojson', data: EMPTY})
            map.addLayer({
                id: 'court-pins',
                type: 'circle',
                source: 'courts',
                paint: {
                    'circle-radius': ['case', ['get', 'selected'], 9, 6],
                    'circle-color': ['match', ['get', 'type'], 'indoor', INDOOR_COLOR, OUTDOOR_COLOR],
                    'circle-stroke-color': ['case', ['get', 'selected'], ACCENT, '#ffffff'],
                    'circle-stroke-width': ['case', ['get', 'selected'], 3, 1.5],
                },
            })

            //clicking pin selects the court, same as clicking its card
            map.on('click', 'court-pins', (event) => {
                const id = event.features[0].properties.id
                const court = courtsRef.current.find((c) => c.id === id)
                if (court) onSelectRef.current(court)
            })
            map.on('mouseenter', 'court-pins', () => (map.getCanvas().style.cursor = 'pointer'))
            map.on('mouseleave', 'court-pins', () => (map.getCanvas().style.cursor = ''))
            isReadyRef.current = true
        })
        mapRef.current = map

        //map redraw when it's container change's size (home screen to/from results layout)
        const observer = new ResizeObserver(() => map.resize())
        observer.observe(containerRef.current)

        //clean up: remove map if the component goes away
        return () => {
            observer.disconnect() 
            map.remove()
        }
    }, [])
    //globe will spin slowly while isSpinning is true
    useEffect(() => {
        const map = mapRef.current
        if (!map || !isSpinning) return

        let frameId
        function spin() {
            if (!map.isMoving()) {
                const center = map.getCenter()
                map.setCenter([center.lng - SPIN_SPEED, center.lat])
            }
            frameId = requestAnimationFrame(spin)
        }
        frameId = requestAnimationFrame(spin)

        //clean up: stop the spin when isSpinning is false or map goes away
        return () => cancelAnimationFrame(frameId)

    }, [isSpinning])

    //once search finds a place, automatic zoom in with search circle
    //when search is cleared/fails, circled removed and zoom out
    useEffect(() => {
        const map = mapRef.current
        if(!map) return

        function update() {
            if(center) {
                map.getSource('radius').setData(makeCircle(center, SEARCH_RADIUS_METERS))
                const camera = map.cameraForBounds(boundsAround(center, SEARCH_RADIUS_METERS), {
                    padding: 40,
                })
                map.flyTo({...camera, duration: 4000, essential: true})
            } else {
                map.getSource('radius').setData(EMPTY)
                map.easeTo({zoom:1.5, duration:2000})
            }
        }

        if(isReadyRef.current) update()
        else map.once('load', update) //if map is still loading, wait and then update
    }, [center])

    //redraw pins when courts or selection changes
    useEffect(() => {
        const map = mapRef.current
        if (!map) return
        
        function update() {
            map.getSource('courts').setData(toFeatures(courts, selectedId))
        }

        if (isReadyRef.current) update()
        else map.once('load', update)
    }, [courts, selectedId])

    return <div ref={containerRef} className="court-map"/>
}

