# Next Up

Find outdoor and indoor pickup basketball courts near you, check the hoop weather, and see who's running. Built with React and Vite for the 72-hour API hackathon.

## APIs used

| API | What it does in the app |
| --- | --- |
| [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) | Turns a searched city or ZIP into coordinates |
| [OpenStreetMap Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) | Finds outdoor basketball courts and indoor gyms and rec centers nearby |
| [Open-Meteo Forecast](https://open-meteo.com/en/docs) | Hourly weather and sunset time for outdoor courts |
| [Leaflet](https://leafletjs.com/) + OpenStreetMap tiles | Interactive court map |

None of these need an API key.

## Wireframe

![Next Up component wireframe](docs/wireframe.png)

### Component tree

```
<App />                    state: location, courts, weather, filter, selectedCourt, player
├── <Header />
│   └── <SearchBar />      event: onSearch(city)
├── <FilterChips />        props: filter          event: onFilterChange(filter)
│   └── <Chip /> × 3       All / Outdoor / Indoor
├── <CourtList />          props: courts, selected event: onSelect(court)
│   └── <CourtCard />      props: court
│       └── <WeatherBadge />  weather for outdoor courts, hours for indoor
├── <CourtMap />           props: courts, selected event: onSelect(court)
├── <Leaderboard />        props: players
├── <PlayerCard />         props: player          event: onCheckIn()
└── <CourtModal />         props: court, weather  events: onCheckIn(), onClose()
    ├── <WeatherForecast />
    ├── <CourtInfo />
    └── <CheckInList />
```

### Where state lives

All shared state lives in `<App />`: the searched location, the list of courts, weather, the active filter, the selected court and the player's data. `<App />` calls the APIs, and saves the player card, check-ins and leaderboard to `localStorage`.

### Props and events

- **Props flow down.** `<CourtList />` and `<CourtMap />` both get the filtered courts and the selected court, so clicking a card highlights its pin and clicking a pin highlights its card.
- **Events flow up.** Searching, changing the filter, selecting a court, checking in and closing the modal each call a callback prop that updates state in `<App />`.
- **Selecting a court** opens `<CourtModal />` with the forecast and sunset (outdoor) or hours and contact info (indoor), plus who's checked in.

### Reusable components

`<Card />`, `<Badge />`, `<Chip />`, `<Button />` and `<Modal />`.

## Run it locally

```bash
npm install
npm run dev
```
