import { useEffect, useState } from 'react'
import './App.css'
import GenreSelector from './steam/GenreSelector.jsx'
import ReleaseCharts from './steam/ReleaseCharts.jsx'
import { getGamesByTag, getReviews } from './steam/steam.js'
import { PriceService } from './stores/PriceService.js'
import { MockStore } from './stores/MockStore.js'
import PriceList from "./steam/PriceList.jsx";

const emptyCatalog = { games: [], reviewsByAppId: {} }
const number = new Intl.NumberFormat('ru-RU')

function App() {
    const [selectedLabel, setSelectedLabel] = useState('')
    const [selectedTag, setSelectedTag] = useState(null)
    const [prices, setPrices] = useState(new Map())
    const [columns, setColumns] = useState([])
    const [catalog, setCatalog] = useState(emptyCatalog)
    const { games, reviewsByAppId, loading, error } = catalog

    useEffect(() => {
        if (!selectedTag) return
        const controller = new AbortController()
        const { signal } = controller

        getGamesByTag(selectedTag, signal).then(list => {
            if (!signal.aborted) setCatalog({ ...emptyCatalog, games: list })
        }).catch(error => {
            if (!signal.aborted) setCatalog({ ...emptyCatalog, error: error.message })
        })
        return () => controller.abort()
    }, [selectedTag])

    useEffect(() => {
        if (!selectedTag || !games.length)
            return
        const controller = new AbortController()
        const { signal } = controller

        //TODO: Тестовый магазин: указать здесь свою игру, а потом заменить на нормальные магазины
        const shop = new MockStore('Shop A', [
            { title: 'Most Games Flop', releaseDate: '2026-12-16', price: 3.5, currency: 'USD', url: 'a' },
        ], 0)

        const service = new PriceService([shop])
        service.findAllOffers(games).then(response => setPrices(response))
        console.log(prices);
    }, [games])

    useEffect(() => {
        if (!games.length) return
        const controller = new AbortController()
        const { signal } = controller

        async function loadReviews() {
            for (let offset = 0; offset < games.length && !signal.aborted; offset += 4) {
                const batch = games.slice(offset, offset + 4)
                const results = await Promise.allSettled(batch.map(game => getReviews(game.appid, signal)))
                if (signal.aborted) return
                setCatalog(current => {
                    if (current.games !== games) return current
                    const next = { ...current.reviewsByAppId }
                    batch.forEach((game, index) => {
                        const result = results[index]
                        next[game.appid] = result.status === 'fulfilled' ? result.value : null
                    })
                    return { ...current, reviewsByAppId: next }
                })
            }
        }

        loadReviews()
        return () => controller.abort()
    }, [games])

    useEffect(() => {
        if (!selectedTag || !games.length)
            return
        const allLoaded = games.every(game =>
            reviewsByAppId[game.appid] !== undefined)
        if (!allLoaded)
            return

        setColumns(prev =>
            prev.some(column => column.tag === selectedTag)
                ? prev
                : [...prev, { tag: selectedTag, label: selectedLabel, games, reviewsByAppId}])
    }, [games, reviewsByAppId, selectedTag, selectedLabel])

    function handleTagChange(tagId, tagLabel) {
        if (tagId === selectedTag) return
        setCatalog({ ...emptyCatalog, loading: Boolean(tagId) })
        setSelectedLabel(tagLabel)
        setSelectedTag(tagId)
    }

    return (
        <>
            <main>
                <h1>Steam Explorer</h1>
                <GenreSelector onChange={handleTagChange} />
                {loading && <p role="status">Загрузка игр...</p>}
                {error && <p style={{ color: 'red' }} role="alert">{error}</p>}
                {!loading && !error && selectedTag && !games.length && <p>Игры не найдены</p>}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 200px)', gap: 16 }}>
                    {games.map(game => {
                        const reviews = reviewsByAppId[game.appid]
                        return (
                            <div key={game.appid} style={{ border: '1px solid #ccc', padding: 8 }}>
                                <img src={game.image} alt={game.name} width={180} />
                                <div>{game.name}</div>
                                <div style={{ fontSize: 12, color: '#888' }}>{game.releaseDate}</div>
                                <div>{game.price || '—'}</div>
                                <PriceList
                                    steamPrice={game.price}
                                    offers={prices.get(game.appid)
                                } />
                                <div className="game-review-summary">
                                    {reviews === undefined && 'Загрузка отзывов…'}
                                    {reviews === null && 'Отзывы недоступны'}
                                    {reviews?.total === 0 && 'Пока нет отзывов'}
                                    {reviews?.total > 0 && (
                                        <>{Math.round(reviews.positive / reviews.total * 100)}% положительных
                                            ({number.format(reviews.total)})</>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </main>
            <ReleaseCharts
                columns={columns}
            />
        </>
    )
}

export default App
