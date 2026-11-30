import {useState} from 'react'
import './App.css'
import GenreSelector from "./steam/GenreSelector.jsx";
import {getGamesByTag} from "./steam/steam.js";

function App() {
  const [selectedTag, setSelectedTag] = useState(null)
  const [games, setGames] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function loadGames(tagId) {
        setLoading(true); setError(null); setGames([])
        try {
            const list = await getGamesByTag(tagId)
            setGames(list)
        } catch (e) {
            setError(e.message)
        } finally {
            setLoading(false)
        }
  }

  function handleTagChange(tagId) {
      setSelectedTag(tagId)
      if (tagId) {
          loadGames(tagId)
      } else {
          setGames([])
          setError(null)
      }
  }

  return (
      <main>
        <h1>Steam Explorer</h1>
        <GenreSelector value={selectedTag} onChange={handleTagChange} />
        {loading && <p>Загрузка игр...</p>}
        {error && <p style={{color:'red'}}>{error}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 200px)', gap: 16 }}>
            {games.map(g => (
                <div key={g.appid} style={{ border: '1px solid #ccc', padding: 8 }}>
                    <img src={g.image} alt={g.name} width={180} />
                    <div>{g.name}</div>
                    <div style={{ fontSize: 12, color: '#888' }}>{g.releaseDate}</div>
                    <div>{g.price || '—'}</div>
                </div>
            ))}
        </div>
      </main>
  )
    //{games.map(g => <GameCard key={g.appid} game={g} />)}
}

export default App
