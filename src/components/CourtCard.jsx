import WeatherBadge from './WeatherBadge'

//One for each court in the list. Clicking it reports the court up through onSelect.
export default function CourtCard({court, weather, isSelected, onSelect}) {
    return(
        <li>
            <button
                type="button"
                className={`court-card ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onSelect(court)}
            >
                <span className="court-name">{court.name}</span>
                <span className="court-meta">
                    {court.type === 'indoor' ? 'Indoor' : 'Outdoor'} - {court.distance.toFixed(1)} mi
                </span>
                <WeatherBadge court={court} weather={weather}/>
            </button>
        </li>
    )
}