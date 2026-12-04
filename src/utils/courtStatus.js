const RAIN_CODES = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]
const SNOW_CODES = [71, 73, 75, 77, 85, 86]

export function getCourtStatus(weather, court) {
    //weather isn't a factor for indoor courts
    if (court.type === 'indoor') return {label: 'Indoor', tone: 'indoor'}
    if (!weather) return {label: 'Outdoor', tone: 'neutral'}

    if (SNOW_CODES.includes(weather.code)) return { label: 'Snow - Go Inside', tone: 'warning' }
    if (RAIN_CODES.includes(weather.code) || weather.precipitation > 0) {
        return { label: 'Rain · Go Inside', tone: 'warning' }
    }
    if (weather.temp < 50) return { label: `${weather.temp}° - Cold`, tone: 'warning' }
    if (weather.temp > 90) return { label: `${weather.temp}° - Hot`, tone: 'warning' }
    if (weather.wind > 20) return { label: `${weather.wind}mph Wind`, tone: 'warning' }
    if (!weather.isDay && court.lit !== 'yes') return { label: 'Dark - No Lights', tone: 'warning' }

  return { label: `${weather.temp}° · Play`, tone: 'good' }
}