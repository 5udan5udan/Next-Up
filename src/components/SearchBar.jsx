//SearchBar: reports what the user typed up to <App /> through onSearch
//It doesn't call on any of the APIs itself

import { useState } from 'react';

export default function SearchBar({ onSearch }) {
    const [query, setQuery] = useState('');

    function handleSubmit(event) {
        event.preventDefault()              //Stop the form from reloading the page
        const trimmed = query.trim()
        if (!trimmed) return
        onSearch(trimmed)
    }

    return (
        <form className="search-bar" onSubmit={handleSubmit}>
            <input
                type="text"
                placeholder="Search a city or ZIP code"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search a city or ZIP code"
            />
            <button type="submit">Search</button>
        </form>
    )
}  