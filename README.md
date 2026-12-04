# Next Up

**Live site:** https://next-up-alpha.vercel.app
**Repo:** https://github.com/5udan5udan/Next-Up

Find outdoor and indoor pickup basketball courts near you, check whether the weather is good for hooping, and get directions. Search a city or ZIP code, and a spinning 3D globe flies down to a 5-mile search area with every court pinned on the map.

Built with React and Vite for the API hackathon.

## Features

- **Spinning globe home screen** that flies down to your city when you search
- **City or ZIP code search** (US only), including picking the right state for duplicate city names like Las Vegas, NM vs. Las Vegas, NV
- **Outdoor and indoor courts** within 5 miles, nearest first, with All / Outdoor / Indoor filters
- **Court status badges:** live weather for outdoor courts ("62° · Play", "Rain · go inside", "Dark · no lights"), and lit courts stay playable after dark
- **Map pins** (green outdoor, purple indoor) that stay in sync with the list: click either one to select a court
- **Court details pop-up** with a 4-hour forecast, sunset and daylight left, court info from OpenStreetMap, and a Get directions link
- **Works on phones:** map on top, list below

## APIs and services

Open-Meteo Geocoding (https://open-meteo.com/en/docs/geocoding-api) - Turns a city name or ZIP code into coordinates
OpenStreetMap Overpass API (https://wiki.openstreetmap.org/wiki/Overpass_API) - Finds basketball courts, gyms and rec centers near those coordinates
Open-Meteo Forecast (https://open-meteo.com/en/docs)  - Current weather, the next few hours, and sunset time
MapLibre GL JS (https://maplibre.org/) + OpenFreeMap tiles (https://openfreemap.org/) - The 3D globe, fly-in animation, search circle and court pins
Vercel Functions (https://vercel.com/docs/functions) | `api/overpass.js`  - a small server-side proxy for Overpass (see below)

None of these require an API key.

## Keeping it working when the data server doesn't

During the build, the free public Overpass servers were overloaded, the backup mirrors went down, and the main server started refusing requests from home networks and from cloud hosting like Vercel. So the app has several layers of protection:

1. Browser Cache: a city's courts are saved in `localStorage` for 24 hours, so repeat searches are instant and don't hit the server.
2. Multiple Servers: it tries four public Overpass servers in order.
3. Retry with Backoff: if all fail, it waits 30 seconds (as the server's rules ask) and tries once more. Each server gets a 15-second time limit.
4. Server-side proxy: on the live site, `api/overpass.js` asks Overpass from Vercel's server with a proper `User-Agent`, which browsers aren't allowed to set.
5. Saved snapshots: `public/snapshots/` holds real OpenStreetMap data for **Lexington, SC** and **Denver, CO**, captured with overpass-turbo. In demo mode (`USE_SNAPSHOTS_FIRST` in `src/api/courts.js`), those two cities load from the snapshot right away, and any search fails over to them if every server is down.

The weather is treated as nice-to-have: if it fails or takes over 10 seconds, the courts still load with plain "Outdoor" and "Indoor" badges.

### Component tree (as built)

```
<App />                      state: location, courts, weather, filter, selectedId,
│                                   isModalOpen, isLoading, error
├── <SearchBar />            event: onSearch(city)
├── <FilterChips />          props: filter, counts          event: onFilterChange
│   └── <Chip /> × 3
├── <CourtList />            props: courts, weather, selectedId   event: onSelect
│   └── <CourtCard />
│       └── <WeatherBadge />
│           └── <Badge />
├── <CourtMap />             props: center, isSpinning, courts, selectedId   event: onSelect
└── <CourtModal />           props: court, weather          event: onClose
    └── <Modal />
        ├── <WeatherForecast />
        └── <CourtInfo />
```

### Where state lives

All shared state lives in `<App />`, which calls the APIs and passes data down as props. Clicks and searches call callback props (`onSearch`, `onSelect`, `onFilterChange`, `onClose`) that update state in `<App />`.

Some values are **derived** on every render instead of being stored, so they can never get out of sync:

- `visibleCourts` and the filter `counts` come from `courts` and `filter`
- `selectedCourt` comes from `courts` and `selectedId`
- the home screen vs. results layout and the globe spin come from whether `location` is set

### Changes from the original plan

- The planned `hasSearched` state wasn't needed: "has a search succeeded?" is just `location !== null`.
- The map changed from flat Leaflet to a MapLibre 3D globe.
- Check-ins, the player card and the leaderboard moved to "What's next."

## Project structure

```
api/
  overpass.js            Vercel Function: server-side proxy for Overpass
public/snapshots/        Saved court data for demo cities
src/
  api/                   One file per API (geocode, courts, weather)
  components/            React components
  utils/                 Helpers: distance, search circle, court status, time, US states
  App.jsx                State, API calls, and layout
  index.css              All styles (CSS variables for the color theme)
docs/wireframe.png       Component wireframe
```

## What's next

- **Check-ins, player card and leaderboard** (the rep system from the original idea), which need a small database so players can see each other
- **Reliable live court data:** a paid or self-hosted Overpass instance, or a second places API as a backup
- **Better gym filtering:** hide yoga studios, CrossFit gyms and others that OpenStreetMap tags as sports centres but have no basketball court
- **"Add a court" button** so players can fill gaps in OpenStreetMap
- **Search suggestions** as you type, to pick between cities with the same name

## Run it locally

```bash
npm install
npm run dev
```

Locally, the app calls Overpass directly (Vercel Functions only run on the deployed site).

## Credits

- Court data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the ODbL
- Map tiles: [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://openmaptiles.org/), data from OpenStreetMap
- Weather and geocoding: [Open-Meteo](https://open-meteo.com/)
