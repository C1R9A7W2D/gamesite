const formatters = new Map()

function formatPrice(price, currency) {
    if (!formatters.has(currency)) {
        formatters.set(currency, new Intl.NumberFormat('ru-RU', { style: 'currency', currency }))
    }
    return formatters.get(currency).format(price)
}

export default function PriceList({ steamPrice, offers }) {
    if (offers === undefined) return <div className="prices">Загрузка цен…</div>
    if (!offers.length) return <div className="prices">Нет других предложений</div>

    let cheapest = Math.min(...offers.map(offer => offer.price))
    cheapest = Math.min(cheapest, steamPrice)

    return (
        <ul className="prices">
            {offers.map(offer => (
                <li key={offer.store}>
                    <a href={offer.url} target="_blank" rel="noreferrer">{offer.store}</a>
                    {' '}
                    <strong>{formatPrice(offer.price, offer.currency)}</strong>
                    {offer.price === cheapest && ' · лучшая цена'}
                </li>
            ))}
        </ul>
    )
}