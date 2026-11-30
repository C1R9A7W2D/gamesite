const number = new Intl.NumberFormat('ru-RU')
const dayLabel = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const fullDate = /^(?:[a-z]{3,9} \d{1,2},?|\d{1,2} [a-z]{3,9},?) \d{4}$/i

function groupByReleaseDay(games) {
    const groups = new Map()
    for (const game of games) {
        if (!fullDate.test(game.releaseDate)) continue
        const release = new Date(`${game.releaseDate} UTC`)
        if (!Number.isFinite(release.getTime()) || release.getTime() > Date.now()) continue
        const day = release.toISOString().slice(0, 10)
        if (!groups.has(day)) groups.set(day, [])
        groups.get(day).push(game)
    }
    return [...groups].sort(([first], [second]) => first.localeCompare(second))
}

export default function ReleaseCharts({ games, reviewsByAppId, selectedTag, loading, error }) {
    const groups = groupByReleaseDay(games)
    const bars = groups.map(([day, games]) => {
        let positive = 0
        let negative = 0
        let count = 0
        let pending = 0
        for (const game of games) {
            const reviews = reviewsByAppId[game.appid]
            if (reviews === undefined) pending += 1
            if (reviews) {
                positive += reviews.positive
                negative += reviews.total - reviews.positive
                count += 1
            }
        }
        return { day, positive, negative, count, pending, total: games.length }
    })
    const max = Math.max(1, ...bars.map(bar => bar.positive + bar.negative))
    const hasValues = bars.some(bar => bar.count > 0)
    const pending = bars.some(bar => bar.pending > 0)

    let empty = groups.length ? 'Данные об отзывах недоступны.' : 'Нет игр с прошедшей датой релиза.'
    if (!selectedTag) empty = 'Выберите жанр для отображения данных.'
    if (loading) empty = 'Загрузка игр…'
    if (error) empty = 'Не удалось загрузить игры для гистограммы.'
    if (pending) empty = 'Загрузка данных…'

    return (
        <footer className="release-charts">
            <section aria-labelledby="reviews-by-release">
                <h2 id="reviews-by-release">Отзывы Steam по дням релиза</h2>
                <p>Каждый столбец суммирует накопленные отзывы об играх, вышедших в этот день.</p>
                {!hasValues && <p>{empty}</p>}
                {hasValues && (
                    <>
                        <ul className="release-review-legend">
                            <li><span className="release-review-swatch" aria-hidden="true" />Положительные (+)</li>
                            <li><span className="release-review-swatch release-review-negative" aria-hidden="true" />Отрицательные (−)</li>
                        </ul>
                        <div className="release-chart-scroll" role="region" aria-labelledby="reviews-by-release" tabIndex={0}>
                            <ol className="release-histogram">
                                {bars.map(({ day, positive, negative, count, pending, total }) => (
                                    <li key={day}>
                                        <div className="release-bar-track" aria-hidden="true">
                                            {count > 0 && (
                                                <>
                                                    <div className="release-bar" style={{ '--bar-height': `${positive / max * 100}%` }} />
                                                    <div className="release-bar release-review-negative" style={{ '--bar-height': `${negative / max * 100}%` }} />
                                                </>
                                            )}
                                        </div>
                                        <time dateTime={day}>{dayLabel.format(new Date(day))}</time>
                                        <strong>{count > 0 ? `+${number.format(positive)} / −${number.format(negative)}` : '—'}</strong>
                                        <small>{count} из {total} игр{pending > 0 && ' · загрузка'}</small>
                                    </li>
                                ))}
                            </ol>
                        </div>
                        <p className="release-chart-note">Под столбцом указано, для скольких игр получены данные.</p>
                    </>
                )}
            </section>
        </footer>
    )
}
