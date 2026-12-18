const formatters = new Map()
const currencyPatterns = [
    [/\bRUB\b|₽|руб/i, 'RUB'],
    [/\bUSD\b|US\$|\$/i, 'USD'],
    [/\bEUR\b|€/i, 'EUR'],
    [/\bGBP\b|£/i, 'GBP'],
    [/\bJPY\b|¥|円/i, 'JPY'],
    [/\bCNY\b|元/i, 'CNY'],
    [/\bINR\b|₹/i, 'INR'],
    [/\bKRW\b|₩/i, 'KRW'],
    [/\bPLN\b|zł/i, 'PLN'],
]

function formatPrice(price, currency) {
    if (!formatters.has(currency)) {
        formatters.set(currency, new Intl.NumberFormat('ru-RU', { style: 'currency', currency }))
    }
    return formatters.get(currency).format(price)
}

function parsePrice(value) {
    const text = String(value ?? '')
    if (/^\s*free(?:\s+to\s+play)?\s*$/i.test(text))
        return { amount: 0, currency: null }

    const match = text.match(/\d[\d.,\s]*/)
    if (!match) return null

    let amount = match[0].replace(/\s/g, '')
    const commaIndex = amount.lastIndexOf(',')
    const dotIndex = amount.lastIndexOf('.')
    if (commaIndex !== -1 && dotIndex !== -1) {
        const decimalSeparator = commaIndex > dotIndex ? ',' : '.'
        const groupingSeparator = decimalSeparator === ',' ? '.' : ','
        amount = amount.replaceAll(groupingSeparator, '').replace(decimalSeparator, '.')
    } else if (commaIndex !== -1) {
        amount = amount.replace(',', '.')
    }

    const price = Number(amount)
    if (!Number.isFinite(price)) return null

    return {
        amount: Math.round(price * 100) / 100,
        currency: currencyPatterns.find(([pattern]) => pattern.test(text))?.[1] ?? null,
    }
}

export default function PriceList({ steamPrice, game, offers }) {
    const parsedSteamPrice = parsePrice(steamPrice)
    const offerCurrencies = [...new Set(offers?.map(offer => offer.currency) ?? [])]
    const comparisonCurrency = parsedSteamPrice?.currency
        ?? (offerCurrencies.length === 1 ? offerCurrencies[0] : null)
    const comparablePrices = offers
        ?.filter(offer => offer.currency === comparisonCurrency)
        .map(offer => ({ store: offer.store, price: offer.price }))
        ?? []

    if (parsedSteamPrice && comparisonCurrency) {
        comparablePrices.push({ store: null, price: parsedSteamPrice.amount })
    }

    const cheapest = comparablePrices.length
        ? Math.min(...comparablePrices.map(entry => entry.price))
        : null
    const cheapestPrices = comparablePrices.filter(entry => entry.price === cheapest)
    const bestOffer = cheapestPrices.length === 1 && cheapestPrices[0].store
        ? cheapestPrices[0].store
        : null
    const formattedSteamPrice = parsedSteamPrice && comparisonCurrency
        ? formatPrice(parsedSteamPrice.amount, comparisonCurrency)
        : steamPrice || '—'

    return (
        <div className="prices" aria-label="Сравнение цен">
            <div className="price-row price-row-header" aria-hidden="true">
                <span>Магазин</span>
                <span>Цена</span>
            </div>
            <div className="price-row">
                <a href={`https://store.steampowered.com/app/${game.appid}/`} target="_blank" rel="noreferrer" className="price-store">Steam</a>
                <strong>{formattedSteamPrice}</strong>
            </div>
            {offers === undefined ? (
                <div className="price-row price-row-muted" role="status">
                    <span>Другой магазин</span>
                    <span>Загрузка…</span>
                </div>
            ) : offers.length ? offers.map(offer => (
                <div className="price-row" key={offer.store}>
                    <a className="price-store" href={offer.url} target="_blank" rel="noreferrer">
                        {offer.store}
                    </a>
                    <strong>
                        {formatPrice(offer.price, offer.currency)}
                        {offer.store === bestOffer && <span className="price-best">Лучшая цена</span>}
                    </strong>
                </div>
            )) : (
                <div className="price-row price-row-muted">
                    <span>Другие магазины</span>
                    <span>Нет предложений</span>
                </div>
            )}
        </div>
    )
}
