// Список популярных тегов (жанров)
export async function getTags() {
    const response = await fetch('/steam/tagdata/populartags/english')
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }
    return await response.json()
}

// Список игр по тегу (жанру), свежие сверху.
export async function getGamesByTag(tagId) {
    function isJSON() {
        return text.trimStart().startsWith('{');
    }

    const urlSearchParams = new URLSearchParams({
        start: 0,
        count: 50,
        sort_by: 'Released_DESC',
        tags: tagId,
        category1: 998,
        infinite: 1,
        ndl: 1
    })

    const url = `/steam/search/results/?query&${urlSearchParams.toString()}`
    console.log('[getGamesByTag]', url)

    const response = await fetch(url)
    if (!response.ok) {
        throw new Error(`Не удалось загрузить игры: HTTP ${response.status} на ${url}`)
    }

    const text = await response.text()

    const html = isJSON()
        ? (JSON.parse(text).results_html ?? '')
        : text

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const rows = doc.querySelectorAll('a.search_result_row');

    let games = []
    rows.forEach(row => {
        games.push({
            appid: Number(row.getAttribute('data-ds-appid')),
            name: row.querySelector('.title')?.textContent?.trim() ?? '',
            image: row.querySelector('img')?.src,
            releaseDate: row.querySelector('.search_released')?.textContent?.trim() ?? '',
            price: row.querySelector('.search_price')?.textContent?.trim() ?? ''
        })
    })
    return games;
}

// Соотношение отзывов для одной игры.
export async function getReviews(appid) {
    const response = await fetch(
        '/steam/appreviews/${<appid>}?json=1&num_per_page=0&language=all'
    )
    if (!response.ok) {
        throw new Error(`Не удалось загрузить отзывы: HTTP ${response.status}`);
    }
    const data = await response.json()
    return data.query_summary ?? null
}