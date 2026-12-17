const number = new Intl.NumberFormat('ru-RU')
const percent = new Intl.NumberFormat('ru-RU', {style: 'percent', maximumFractionDigits: 0})
const fullDate = /^(?:[a-z]{3,9} \d{1,2},?|\d{1,2} [a-z]{3,9},?) \d{4}$/i

function isReleased(game) {
    if (!fullDate.test(game.releaseDate))
        return false
    const release = new Date(`${game.releaseDate} UTC`)
    return Number.isFinite(release.getTime()) && release.getTime() <= Date.now();
}

function summarize(games, reviewsByAppId) {
    const released = games.filter(isReleased)
    let positive = 0
    let negative = 0
    let count = 0

    for (const game of released) {
        const reviews = reviewsByAppId[game.appid]
        if (reviews) {
            positive += reviews.positive
            negative += reviews.total - reviews.positive
            count += 1
        }
    }
    const sum = positive + negative;

    return {
        positive,
        negative,
        count,
        total: released.length,
        positiveShare: sum ? positive / sum * 100 : 0,
        negativeShare: sum ? negative / sum * 100 : 0
    }
}

export default function ReleaseCharts({ columns }) {
    const items = columns.map(column => ({
        ...column, ...summarize(column.games, column.reviewsByAppId)
    }))

    return (
        <footer className="release-charts">
            <section aria-labelledby="reviews-by-genre">
                <h2 id="reviews-by-genre">Соотношение отзывов по жанрам</h2>
                {!items.length && <p>Выберите жанр, чтобы добавить столбец.</p>}
                {items.length > 0 && (
                    <>
                        <ul className="release-review-legend">
                            <li><span className="release-review-swatch" aria-hidden="true" />Положительные (+)</li>
                            <li><span className="release-review-swatch release-review-negative" aria-hidden="true" />Отрицательные (−)</li>
                        </ul>
                        <div className="release-chart-scroll" role="region" aria-labelledby="reviews-by-genre" tabIndex={0}>
                            <ol className="release-histogram">
                                {items.map(item => (
                                    <li key = {item.tag}>
                                        <div className="release-bar-track" aria-hidden="true">
                                            {item.count > 0 && (
                                                <>
                                                    <div className="release-bar" style={{ '--bar-height': `${item.positiveShare}%` }} />
                                                    <div className="release-bar release-review-negative" style={{ '--bar-height': `${item.negativeShare}%` }} />
                                                </>
                                        )}
                                        </div>
                                        <span>{item.label}</span>
                                        <strong>{item.count > 0 ? `+${number.format(item.positive)} / −${number.format(item.negative)}` : '—'}</strong>
                                        <small>{percent.format(item.positiveShare / 100)} положительных из {item.total} игр</small>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </>
                )}
            </section>
        </footer>
    )
}
