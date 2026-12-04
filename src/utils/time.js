// Open-Meteo returns local times like "2026-12-03T16:41" with no time zone,
// Read the hours and minutes straight from the API text, instead of allowing Date() to shift time based of where device is located.

export function formatHour(isoTime) {
  const hour = Number(isoTime.slice(11, 13))
  const suffix = hour >= 12 ? 'PM' : 'AM'
  return `${hour % 12 || 12} ${suffix}`
}

export function formatClock(isoTime) {
  const hour = Number(isoTime.slice(11, 13))
  const minutes = isoTime.slice(14, 16)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  return `${hour % 12 || 12}:${minutes} ${suffix}`
}

export function minutesBetween(fromIso, toIso) {
  return Math.round((new Date(toIso) - new Date(fromIso)) / 60000)
}

export function formatDaylight(minutes) {
  if (minutes <= 0) return 'no daylight left'
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours === 0) return `${mins} min of daylight left`
  return `${hours} hr ${mins} min of daylight left`
}