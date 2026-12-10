import CourtCard from './CourtCard'

export default function CourtList({courts, weather, hereNow, selectedId, onSelect}) {
    if (courts.length === 0) {
        return <p className="court-list-empty">No courts found nearby. Try another location.</p>
    }

    return (
        <section className="court-list">
            <h2>{courts.length} courts nearby</h2>
            <ul>
                {courts.map((court) => (
                    <CourtCard
                    key={court.id}
                    court={court}
                    weather={weather}
                    hereNow={hereNow[court.id] ?? 0}
                    isSelected={court.id === selectedId}
                    onSelect={onSelect}
                />
                ))}
            </ul>
        </section>
    )
}