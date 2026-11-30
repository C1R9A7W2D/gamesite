import { useEffect, useState } from 'react'
import { getTags } from './steam.js'

export default function GenreSelector({ value, onChange }) {
    const [tags, setTags] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        getTags()
            .then(data => setTags(data))
            .catch(err => setError(err.message))
            .finally(() => setLoading(false))
    }, [])

    if (loading)
        return '<p>Загрузка жанров...</p>'
    if (error)
        return <p style={{color:'red'}}>{error}</p>

    return (
        <select
            value={value ?? ''}
            onChange={e => onChange(e.target.value ? Number(e.target.value) : null)}>
            <option value="">— выбери жанр —</option>
            {tags.map(t => (
                <option key={t.tagid} value={t.tagid}>{t.name}</option>
            ))}
        </select>
    )
}