import Modal from './Modal'
import WeatherForecast from './WeatherForecast'
import CourtInfo from './CourtInfo'

//everything about one court shown in one pop-up.
export default function CourtModal({ 
  court, weather, hereNow, isSignedIn, myCheckIn, isCheckingIn, checkInError, onCheckIn, onCheckOut, onClose,
}) {
  const isOutdoor = court.type === 'outdoor'
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${court.lat},${court.lon}`
  const isHere = myCheckIn?.court_id === court.id   //am I checked in at this court?

  return (
    <Modal title={court.name} onClose={onClose}>
      <div className="court-modal">
        <h2>{court.name}</h2>
        <p className="court-modal-meta">
          {isOutdoor ? 'Outdoor' : 'Indoor'} · {court.distance.toFixed(1)} mi away
        </p>
        <p className="here-now">
          {hereNow === 0 ? 'Nobody checked in right now' : `${hereNow} here now`}
        </p>

        {isOutdoor && weather && <WeatherForecast weather={weather} />}
        <CourtInfo court={court} />

        {myCheckIn && !isHere && (
          <p className="check-in-note">
            You're checked in at {myCheckIn.court_name}. Checking in here moves you.
          </p>
        )}
        {checkInError && <p className="status error" role="alert">{checkInError}</p>}

        <div className="modal-actions">
          {isHere ? (
            <button type="button" className="button button-primary" onClick={onCheckOut} disabled={isCheckingIn}>
              {isCheckingIn ? 'Checking out...' : 'Check out'}
            </button>
          ) : (
            <button type="button" className="button button-primary" onClick={onCheckIn} disabled={isCheckingIn}>
              {isCheckingIn ? 'Checking in...' : isSignedIn ? 'Check in here' : 'Sign in to check in'}
            </button>
          )}
          <a className="button button-secondary" href={directionsUrl} target="_blank" rel="noreferrer">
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