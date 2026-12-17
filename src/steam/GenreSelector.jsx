import { useEffect, useState } from 'react'
import { getTags } from './steam.js'

export default function GenreSelector({ onChange }) {
    const [tags, setTags] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [query, setQuery] = useState('')
    const [open, setOpen] = useState(false)
    const [active, setActive] = useState(-1)

    useEffect(() => {
        const controller = new AbortController()
        getTags(controller.signal)
            .then(data => setTags(data))
            .catch(err => { if (!controller.signal.aborted) setError(err.message) })
            .finally(() => { if (!controller.signal.aborted) setLoading(false) })
        return () => controller.abort()
    }, [])

    const matches = tags.filter(tag => tag.name.toLowerCase().includes(query.trim().toLowerCase()))
    const expanded = open && !loading && !error

    function choose(tag) {
        setQuery(tag.name)
        setOpen(false)
        setActive(-1)
        onChange(Number(tag.tagid), tag.name)
    }

    function handleKeyDown(event) {
        if (event.key === 'Escape') {
            setOpen(false)
            setActive(-1)
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            if (!matches.length) return
            event.preventDefault()
            setOpen(true)
            const step = event.key === 'ArrowDown' ? 1 : -1
            const index = active < 0 && step < 0 ? matches.length - 1
                : (active + step + matches.length) % matches.length
            setActive(index)
            requestAnimationFrame(() => document.getElementById(`genre-option-${matches[index].tagid}`)
                ?.scrollIntoView({ block: 'nearest' }))
        } else if (event.key === 'Enter' && expanded) {
            const tag = matches[active] ?? matches.find(tag => tag.name.toLowerCase() === query.trim().toLowerCase())
            if (tag) choose(tag)
        }
    }

    return (
        <div className="genre-search">
            <input
                aria-label="Поиск по жанрам Steam"
                aria-autocomplete="list"
                aria-controls="genre-options"
                aria-expanded={expanded}
                aria-activedescendant={expanded && matches[active] ? `genre-option-${matches[active].tagid}` : undefined}
                role="combobox"
                placeholder="— найди жанр —"
                autoComplete="off"
                value={query}
                onFocus={() => setOpen(true)}
                onClick={() => setOpen(true)}
                onBlur={() => { setOpen(false); setActive(-1) }}
                onKeyDown={handleKeyDown}
                onChange={event => {
                    setQuery(event.target.value)
                    setOpen(true)
                    setActive(-1)
                    if (!event.target.value.trim()) onChange(null)
                }}
            />
            {loading && <p role="status">Загрузка жанров…</p>}
            {error && <p role="status">Не удалось загрузить жанры: {error}</p>}
            <ul id="genre-options" role="listbox" aria-label="Жанры Steam" hidden={!expanded}>
                {matches.map((tag, index) => (
                    <li
                        key={tag.tagid}
                        id={`genre-option-${tag.tagid}`}
                        role="option"
                        aria-selected={index === active}
                        onMouseDown={event => event.preventDefault()}
                        onClick={() => choose(tag)}
                    >{tag.name}</li>
                ))}
            </ul>
            {expanded && matches.length === 0 && <p role="status">Жанры не найдены</p>}
        </div>
    )
}
