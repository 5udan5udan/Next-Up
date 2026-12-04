import { formatHour, formatClock, minutesBetween, formatDaylight } from '../utils/time'

//next 4 hours of weather, plus sunset and daylight left
export default function WeatherForecast({ weather }) {
  const daylight = minutesBetween(weather.now, weather.sunset)

  return (
    <section className="modal-section">
      <h3>Next few hours</h3>
      <div className="forecast">
        {weather.hourly.map((hour) => (
          <div key={hour.time} className="forecast-hour">
            <span className="forecast-time">{formatHour(hour.time)}</span>
            <span className="forecast-temp">{hour.temp}°</span>
            <span className="forecast-rain">{hour.rainChance}% rain</span>
          </div>
        ))}
      </div>
      <p className="sunset-note">
        Sunset {formatClock(weather.sunset)} · {formatDaylight(daylight)}
      </p>
    </section>
  )
}