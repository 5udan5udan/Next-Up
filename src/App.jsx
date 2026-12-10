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
          onClose={() => setIsModalOpen(false)}
        />
      )}
      </div>
    </main>
    {isAuthOpen && <AuthModal onClose={() => setIsAuthOpen(false)} />}
  </div>
)
}