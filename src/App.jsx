import {useEffect, useState} from 'react';
import SearchBar from './components/SearchBar';
import { geocodeCity } from './api/geocode';
import {findCourts} from './api/courts';
import CourtList from './components/CourtList';
import FilterChips from './components/FilterChips';
import {getWeather} from './api/weather';
import CourtMap from './components/CourtMap';
import CourtModal from './components/CourtModal';
import {supabase} from './lib/supabase';
import AuthModal from './components/AuthModal';
import AccountMenu from './components/AccountMenu';
import {signOut} from './api/auth';
import {getHereNow, getMyCheckIn, checkIn, checkOut} from './api/checkIns';

export default function App() {
  //App owns the shared state.....child components get it through props
  const [location, setLocation] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [courts, setCourts] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [weather, setWeather] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [session, setSession] = useState(null);   //the signed-in player's session, or null
  const [profile, setProfile] = useState(null);   //their profile row (username)
  const [isAuthOpen, setIsAuthOpen] = useState(false);    //sign-in pop-up open?
  const [hereNow, setHereNow] = useState({});   //players checked in per court id (counts only)
  const [myCheckIn, setMyCheckIn] = useState(null);   //where I'm checked in or null
  const [isCheckingIn, setIsCheckingIn] = useState(false);    //waiting on check in/out
  const [checkInError, setCheckInError] = useState('');

  //keep track of sign-in: check once on load, then listen for sign-in/sign-out
  useEffect(() => {
    supabase.auth.getSession().then(({data}) => setSession(data.session))
    const {data: {subscription}} = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => subscription.unsubscribe()    //cleanup: stop listening
  }, [])

  //when someone signs in, load their profile (RLS only lets them read their own)
  useEffect(() => {
    if(!session) return
    supabase
      .from('profiles')
      .select('username')
      .eq('id', session.user.id)
      .single()
      .then(({data}) => setProfile(data))
  }, [session])

  //whenever the court list changes, load how many players are at each court
  useEffect(() => {
    if (courts.length === 0) {
      setHereNow({})
      return
    }
    getHereNow(courts.map((court) => court.id))
      .then(setHereNow)
      .catch(() => setHereNow({}))    //counts are a bonus: if they fail, the app still works
  }, [courts])

  //when someone signs in, find out if they're already checked in somewhere
  useEffect(() => {
    if (!session) {
      setMyCheckIn(null)
      return
    }
    getMyCheckIn().then(setMyCheckIn)
  }, [session])
  

  //runs when <SearchBar /> submits: city -> coordinates -> nearby courts
  async function handleSearch(city) {
    setIsLoading(true)
    setError('')    //clear errors from previous search(es)
    setSelectedId(null)   //new search clears the old selection
    setIsModalOpen(false) //new search closes any open court
    try {
      const place = await geocodeCity(city)
      setLocation(place)
      const [results, forecast] = await Promise.all([
        findCourts(place),
        getWeather(place).catch(() => null), 
      ])
      setCourts(results)
      setWeather(forecast)
    } catch (err) {
      setError(err.message)    //geocodeCity throws a readable message
      setLocation(null)        //don't leave last search's results showing
      setCourts([])
      setWeather(null)
    } finally {
      setIsLoading(false)     //runs whether search worked or failed
    }
  }

  function handleSelect(court) {
    setSelectedId(court.id)
    setIsModalOpen(true)
    setCheckInError('')   //don't carry an old error to the next court
  }

  //after checking in or out, reload my check-in and the counts together
  async function refreshCheckIns() {
    const [mine, counts] = await Promise.all([
      getMyCheckIn(),
      getHereNow(courts.map((court) => court.id)),
    ])
    setMyCheckIn(mine)
    setHereNow(counts)
  }

  async function handleCheckIn(court) {
    if (!session) {
      setIsAuthOpen(true)   //signed out: open sign-in instead
      return
    }
    setIsCheckingIn(true)
    setCheckInError('')
    try {
      await checkIn(court)
      await refreshCheckIns()
    } catch (err) {
      setCheckInError(err.message)
    } finally {
      setIsCheckingIn(false)
    }
  }

  async function handleCheckOut() {
    setIsCheckingIn(true)
    setCheckInError('')
    try {
      await checkOut()
      await refreshCheckIns()
    } catch (err) {
      setCheckInError(err.message)
    } finally {
      setIsCheckingIn(false)
    }
  }

//signed-in player's username, or null when signed out (derived, not stored)
const username = session ? profile?.username : null

const visibleCourts =
  filter === 'all' ? courts : courts.filter((court) => court.type === filter)

const selectedCourt = courts.find((court) => court.id === selectedId)

const counts = {
  all: courts.length,
  outdoor: courts.filter((court) => court.type === 'outdoor').length,
  indoor: courts.filter((court) => court.type === 'indoor').length,
}

return (
  // "is-home" = spinning globe screen, "is-results" = list beside the map
  <div className={`app ${location ? 'is-results' : 'is-home'}`}>
    <header className="app-header">
      <h1 className="logo">NEXT <span>UP</span></h1>
      <SearchBar onSearch={handleSearch} />
      <AccountMenu
        isSignedIn={Boolean(session)}
        username={username}
        onSignIn={() => setIsAuthOpen(true)}
        onSignOut={signOut}
      />
    </header>

    {isLoading && !location && <p className="status">Searching...</p>}
    {error && <p className="status error">{error}</p>}

    <main className="app-main">
      {location && (
        <div className="list-panel">
          {isLoading ? (
            <p className="status">Finding courts...</p>
          ) : (
            <>
              <FilterChips filter={filter} counts={counts} onFilterChange={setFilter} />
              <CourtList
                courts={visibleCourts}
                weather={weather}
                hereNow={hereNow}
                selectedId={selectedId}
                onSelect={handleSelect}
              />
            </>
          )}
        </div>
      )}

      <div className="map-panel">
        <CourtMap
          center={location}
          isSpinning={!location}
          courts={visibleCourts}
          selectedId={selectedId}
          onSelect={handleSelect}
        />
      {isModalOpen && selectedCourt && (
        <CourtModal
          court={selectedCourt}
          weather={weather}
          hereNow={hereNow[selectedCourt.id] ?? 0}
          isSignedIn={Boolean(session)}
          myCheckIn={myCheckIn}
          isCheckingIn={isCheckingIn}
          checkInError={checkInError}
          onCheckIn={() => handleCheckIn(selectedCourt)}
          onCheckOut={handleCheckOut}
          onClose={() => setIsModalOpen(false)}
        />
      )}
      </div>
    </main>
    {isAuthOpen && <AuthModal onClose={() => setIsAuthOpen(false)} />}
  </div>
)
}