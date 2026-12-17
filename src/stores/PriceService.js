import { normalizeTitle, toDay } from './normalize.js'

export class PriceService {
    constructor(adapters) {
        this.adapters = adapters
        this.indexPromise = null
    }

    buildIndexes(signal) {
        if (!this.indexPromise) {
            this.indexPromise = Promise.all(this.adapters.map(adapter => adapter.listGames(signal)))
                .then(lists => this.adapters.map((adapter, i) => {
                    const byTitle = new Map()
                    for (const item of lists[i]) {
                        const key = normalizeTitle(item.title)
                        if (!byTitle.has(key)) byTitle.set(key, [])
                        byTitle.get(key).push(item)
                    }
                    return { store: adapter.name, byTitle }
                }))
                .catch(error => {
                    this.indexPromise = null
                    throw error
                })
        }
        return this.indexPromise
    }

    async findOffers(steamGame, signal) {
        const indexes = await this.buildIndexes(signal)

        for (let i = 0; i < indexes.length; i++)
            console.log(indexes[i])

        const key = normalizeTitle(steamGame.name)
        const steamDay = toDay(steamGame.releaseDate)

        return indexes.flatMap(({ store, byTitle }) => {
            const candidates = byTitle.get(key) ?? []
            const match = candidates.find(c => toDay(c.releaseDate) === steamDay) ?? candidates[0] ?? null

            if (match)
                console.log("match!" + match.name)

            return match ? [{ store, price: match.price, currency: match.currency, url: match.url }] : []
        })
    }

    async findAllOffers(games, signal) {
        const entries = await Promise.all(games.map(async game => [game.appid, await this.findOffers(game, signal)]))
        return new Map(entries)
    }
}