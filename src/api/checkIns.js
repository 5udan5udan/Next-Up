import { supabase } from '../lib/supabase'
import { distanceMiles} from '../utils/distance'

const CHECK_IN_RANGE_METERS = 100
const METERS_PER_MILE = 1609.34

//on localhost (npm run dev) skip the distance rule so I can test from anywhere, live site will always enforce distance rule
const SKIP_DISTANCE_CHECK = import.meta.env.DEV


// Ask the database how many players are checked in at each court.
// Returns an object like { 'way/123': 2, 'node/456': 1 }.
// Courts with nobody there are left out, so they count as 0.
export async function getHereNow(courtIds) {
  if (courtIds.length === 0) return {}

  const { data, error } = await supabase.rpc('court_counts', { p_court_ids: courtIds })
  if (error) throw new Error('Could not load check-in counts.')

  const hereNow = {}
  for (const row of data) {
    hereNow[row.court_id] = row.here_now
  }
  return hereNow
}

// Ask the device for its location. It stays on the device........only compare it to the court here and never send it to the server.
function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This device can't share its location."))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      }),
      () => reject(new Error('Allow location access to check in.')),
      { enableHighAccuracy: true, timeout: 15000 }
    )
  })
}

// The signed-in player's current check-in, or null.
// RLS only returns the player's own rows, don't filter by user here.
export async function getMyCheckIn() {
  const { data, error } = await supabase
    .from('check_ins')
    .select('court_id, court_name, expires_at')
    .is('ended_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()
  if (error) return null
  return data
}

export async function checkIn(court) {
  if (!SKIP_DISTANCE_CHECK) {
    const here = await getPosition()
    const meters = distanceMiles(here, court) * METERS_PER_MILE
    // allow a little extra for GPS error (indoors it can be off by 20-50 m)
    const allowed = CHECK_IN_RANGE_METERS + Math.min(here.accuracy, 50)
    if (meters > allowed) {
      throw new Error("You're too far away. Get to the court to check in.")
    }
  }
  const { error } = await supabase.rpc('check_in', {
    p_court_id: court.id,
    p_court_name: court.name,
  })
  if (error) throw new Error('Could not check in. Try again.')
}

export async function checkOut() {
  const { error } = await supabase.rpc('check_out')
  if (error) throw new Error('Could not check out. Try again.')
}