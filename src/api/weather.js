//API 3: Open-Meteo Forecast.........current weather over next few hours with sunset time
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

export async function getWeather({lat, lon}) {
    const params = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        current: 'temperature_2m,precipitation,weather_code,wind_speed_10m,is_day',
        hourly: 'temperature_2m,precipitation_probability',
        daily: 'sunrise,sunset',
        temperature_unit: 'fahrenheit',
        wind_speed_unit: 'mph',
        timezone: 'auto',
        forecast_days: '2',
    })

    const response = await fetch(`${FORECAST_URL}?${params}`, {
        signal: AbortSignal.timeout(10000),     //stop pulling weather after 10 seconds, courts will still load
    })
    if (!response.ok) {
        throw new Error('Weather is unavailable right now.')
    }

    const data = await response.json()
    const now = data.current.time
    
    const currentHour = now.slice(0, 13)
    const start = Math.max (
        0,
        data.hourly.time.findIndex((time) => time.slice(0, 13) >= currentHour),
    )
    const hourly = data.hourly.time.slice(start, start + 4).map((time, i) => ({
        time,
        temp: Math.round(data.hourly.temperature_2m[start + i]),
        rainChance: data.hourly.precipitation_probability[start +i] ?? 0,
    }))
    return {
        now,
        temp: Math.round(data.current.temperature_2m),
        wind: Math.round(data.current.wind_speed_10m),
        precipitation: data.current.precipitation,
        code: data.current.weather_code,
        isDay: data.current.is_day === 1,
        sunset: data.daily.sunset[0],
        hourly,
    }
}