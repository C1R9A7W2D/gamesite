const currencyBySymbol = new Map([
    ['usd', 'USD'],
    ['руб', 'RUB'],
])

function parsePrice(value) {
    const text = String(value ?? '')
    if (/^\s*free(?:\s+to\s+play)?\s*$/i.test(text))
        return { price: 0, currency: null }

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

    const symbol = [...currencyBySymbol.keys()].find(candidate => text.includes(candidate))
    console.log(`Parsed price: ${price} ${symbol ?? 'unknown currency'} from "${text}"`)
    return { price, currency: currencyBySymbol.get(symbol) ?? 'USD' }
}

export class MockStore {
    constructor(name, items, delay = 100) {
        this.name = name
        this.items = items
        this.delay = delay
    }

    static fromSteamGames(name, games, delay = 100) {
        const parsedGames = games.map(game => parsePrice(game.price))
        const defaultCurrency = parsedGames.find(parsed => parsed?.currency)?.currency ?? 'USD'
        const items = games.flatMap((game, index) => {
            const parsed = parsedGames[index]
            if (!parsed) return []

            let price = parsed.price
            if (price > 0 && Math.random() < 0.1) {
                const upcharge = 0.1 + Math.random() * 0.2
                price = Math.round(price * (1 + upcharge) * 100) / 100
            }
            
            if (price > 0 && Math.random() < 0.1) {
                const discount = 0.1 + Math.random() * 0.2
                price = Math.max(0.01, Math.round(price * (1 - discount) * 100) / 100)
            }

            return [{
                title: game.name,
                releaseDate: game.releaseDate,
                price,
                currency: parsed.currency ?? defaultCurrency,
                url: `https://store.steampowered.com/app/${game.appid}/`,
            }]
        })

        return new MockStore(name, items, delay)
    }

    listGames(signal) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => resolve(this.items), this.delay)
            signal?.addEventListener('abort', () => {
                clearTimeout(timer)
                reject(new DOMException('Aborted', 'AbortError'))
            }, { once: true })
        })
    }
}
