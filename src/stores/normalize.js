export function normalizeTitle(title) {
    return title
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[™®©]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, '')
}

export function toDay(releaseDate) {
    const date = new Date(`${releaseDate} UTC`)
    return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : null
}
