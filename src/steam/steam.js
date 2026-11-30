// Список популярных тегов (жанров)
export async function getTags(signal) {
    const response = await fetch('/steam/tagdata/populartags/english', { signal })
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }
    return await response.json()
}

// Список игр по тегу (жанру), свежие сверху.
export async function getGamesByTag(tagId, signal) {
    const urlSearchParams = new URLSearchParams({
        start: 0,
        count: 100,
        sort_by: 'Released_DESC',
        tags: tagId,
        category1: 998,
        infinite: 1,
        ndl: 1,
        l: 'english'
    })

    const url = `/steam/search/results/?query&${urlSearchParams.toString()}`
    const response = await fetch(url, { signal })
    if (!response.ok) {
        throw new Error(`Не удалось загрузить игры: HTTP ${response.status} на ${url}`)
    }

    const text = await response.text()

    const html = text.trimStart().startsWith('{')
        ? (JSON.parse(text).results_html ?? '')
        : text

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const rows = doc.querySelectorAll('a.search_result_row');

    const games = []
    const seen = new Set()
    rows.forEach(row => {
        const id = row.getAttribute('data-ds-appid')
        if (!/^[1-9]\d*$/.test(id ?? '') || seen.has(id)) return
        seen.add(id)
        const price = row.querySelector('.discount_final_price')
            ?? row.querySelector('.search_price')
        games.push({
            appid: Number(id),
            name: row.querySelector('.title')?.textContent?.trim() ?? '',
            image: row.querySelector('img')?.src,
            releaseDate: row.querySelector('.search_released')?.textContent?.trim() ?? '',
            price: price?.textContent.trim() ?? ''
        })
    })
    return games;
}

// Соотношение отзывов для одной игры.
export async function getReviews(appid, signal) {
    const response = await fetch(`/api/steam/reviews/${appid}`, { signal })
    if (!response.ok) {
        throw new Error(`Не удалось загрузить отзывы: HTTP ${response.status}`);
    }
    const data = await response.json()
    const { total, positive } = data
    if (!Number.isSafeInteger(total) || !Number.isSafeInteger(positive)
        || total < 0 || positive < 0 || positive > total) {
        throw new Error('Steam вернул неполную сводку отзывов')
    }
    return { total, positive }
}
