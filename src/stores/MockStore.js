export class MockStore {
    constructor(name, items, delay = 100) {
        this.name = name
        this.items = items
        this.delay = delay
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
