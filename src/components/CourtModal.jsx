import Modal from './Modal'
import WeatherForecast from './WeatherForecast'
import CourtInfo from './CourtInfo'

//everything about one court shown in one pop-up.
export default function CourtModal({ court, weather, onClose }) {
  const isOutdoor = court.type === 'outdoor'
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${court.lat},${court.lon}`

  return (
    <Modal title={court.name} onClose={onClose}>
      <div className="court-modal">
        <h2>{court.name}</h2>
        <p className="court-modal-meta">
          {isOutdoor ? 'Outdoor' : 'Indoor'} · {court.distance.toFixed(1)} mi away
        </p>

        {isOutdoor && weather && <WeatherForecast weather={weather} />}
        <CourtInfo court={court} />

        <div className="modal-actions">
          <a className="button button-primary" href={directionsUrl} target="_blank" rel="noreferrer">
            Get directions
          </a>
          <button type="button" className="button button-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  )
}