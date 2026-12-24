/**
 * Resolves real portrait thumbnails for historic/retired NFL players in a single
 * batched Wikipedia MediaWiki API request (CORS-enabled via origin=*) and caches
 * results in memory + sessionStorage for instant reuse.
 */

const CACHE_KEY = 'nflhub:legend-photos:v4'
const memCache = new Map<string, string | null>()
let loadedStorage = false

const normBaseName = (s: string) =>
  s.toLowerCase().replace(/\b(jr|sr|ii|iii|iv|v)\b\.?/g, '').replace(/[^a-z0-9]/g, '')

/** Searches ESPN's unified football player index (both NFL & College Football) for an official headshot. */
async function fetchEspnFootballPhoto(name: string): Promise<string | null> {
  try {
    const url =
      `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(name)}&limit=6&type=player&sport=football`
    const res = await fetch(url)
    if (!res.ok) return null
    const j = (await res.json()) as {
      items?: { displayName?: string; headshot?: { href?: string } }[]
    }
    const want = normBaseName(name)
    const withPhoto = (j.items ?? []).filter((p) => Boolean(p.headshot?.href))
    const hit =
      withPhoto.find((p) => normBaseName(p.displayName ?? '') === want) ??
      withPhoto.find((p) => normBaseName(p.displayName ?? '').startsWith(want))
    return hit?.headshot?.href ?? null
  } catch {
    return null
  }
}

/** Direct verified portrait URLs for legends whose Wikipedia article lacks a lead photo. */
const DIRECT_PHOTOS: Record<string, string> = {
  'Priest Holmes': 'https://r2.thesportsdb.com/images/media/player/thumb/2ckmgm1756682621.jpg',
}

function ensureLoaded() {
  if (loadedStorage) return
  loadedStorage = true
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (raw) {
      const obj = JSON.parse(raw) as Record<string, string | null>
      if (obj && typeof obj === 'object') {
        for (const [k, v] of Object.entries(obj)) {
          memCache.set(k, typeof v === 'string' ? v : null)
        }
      }
    }
  } catch {
    // ignore storage errors
  }
}

function saveStorage() {
  try {
    const obj: Record<string, string | null> = {}
    for (const [k, v] of memCache.entries()) obj[k] = v
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(obj))
  } catch {
    // ignore storage quota errors
  }
}

/** Exact Wikipedia article titles for common/ambiguous NFL names. */
const TITLE_OVERRIDES: Record<string, string> = {
  'Mike Williams': 'Mike Williams (wide receiver, born 1994)',
  'Robert Woods': 'Robert Woods (wide receiver, born 1992)',
  'Daniel Jones': 'Daniel Jones (American football)',
  'Marvin Jones Jr.': 'Marvin Jones (wide receiver)',
  'Tyler Boyd': 'Tyler Boyd (American football)',
  'Randall Cobb': 'Randall Cobb (American football)',
  'Aaron Jones': 'Aaron Jones (running back)',
  'David Montgomery': 'David Montgomery (American football)',
  'James Conner': 'James Conner (American football)',
  'Brian Burns': 'Brian Burns (American football)',
  'Frank Clark': 'Frank Clark (American football)',
  'Justin Simmons': 'Justin Simmons (American football)',
  'Matt Ryan': 'Matt Ryan (American football)',
  'Jamal Lewis': 'Jamal Lewis (American football)',
  'Greg Olsen': 'Greg Olsen (American football)',
  'Owen Daniels': 'Owen Daniels (American football)',
  'Jack Lambert': 'Jack Lambert (American football)',
  'James Harrison': 'James Harrison (American football)',
  'Richard Sherman': 'Richard Sherman (American football)',
  'Josh Norman': 'Josh Norman',
  'Earl Thomas': 'Earl Thomas',
  'Micah Hyde': 'Micah Hyde (American football)',
  'Antoine Winfield': 'Antoine Winfield Sr.',
  'David Harris': 'David Harris (American football)',
  'John Henderson': 'John Henderson (defensive tackle)',
  'Larry Johnson': 'Larry Johnson (running back)',
  'Derrick Morgan': 'Derrick Morgan (American football)',
  'Mike Brown': 'Mike Brown (safety)',
  'Chris Johnson': 'Chris Johnson (running back)',
  'Fred Taylor': 'Fred Taylor (running back)',
  'Michael Thomas': 'Michael Thomas (wide receiver, born 1993)',
  'Jimmy Smith': 'Jimmy Smith (wide receiver)',
  'Rod Smith': 'Rod Smith (wide receiver)',
  'John Lynch': 'John Lynch (American football)',
  'Jason Taylor': 'Jason Taylor (American football)',
  'William Moore': 'William Moore (American football)',
  'Darius Leonard': 'Shaquille Leonard',
  'Adrian Wilson': 'Adrian Wilson (American football)',
  'Charles Clay': 'Charles Clay (American football)',
  'Tim Brown': 'Tim Brown (American football)',
  'Brad Johnson': 'Brad Johnson (American football)',
  'Randy White': 'Randy White (American football)',
  'Mike Haynes': 'Mike Haynes (cornerback)',
  'A.J. Green': 'A. J. Green',
  'J.J. Watt': 'J. J. Watt',
  'O.J. Simpson': 'O. J. Simpson',
  'D.J. Moore': 'D. J. Moore',
  'A.J. Brown': 'A. J. Brown',
  'C.J. Gardner-Johnson': 'C. J. Gardner-Johnson',
  'J.C. Jackson': 'J. C. Jackson',
  'Mean Joe Greene': 'Joe Greene',
  'Patrick Surtain Sr.': 'Patrick Surtain',
  'Robert Quinn': 'Robert Quinn (American football)',
  'Otis Taylor': 'Otis Taylor (American football)',
  'John Abraham': 'John Abraham (American football)',
  'John Mackey': 'John Mackey (American football)',
  'Doug Williams': 'Doug Williams (quarterback)',
  'Josh Allen': 'Josh Allen (quarterback)',
  'Mike Evans': 'Mike Evans (wide receiver)',
  'Jonathan Taylor': 'Jonathan Taylor (American football)',
  'Chris Jones': 'Chris Jones (defensive tackle)',
}

const POS_SUFFIX: Record<string, string> = {
  QB: 'quarterback',
  RB: 'running back',
  WR: 'wide receiver',
  TE: 'tight end',
  DL: 'American football',
  DE: 'American football',
  DT: 'American football',
  LB: 'linebacker',
  CB: 'cornerback',
  S: 'safety',
  DB: 'American football',
}

const FOOTBALL_RE = /football|nfl|quarterback|running back|wide receiver|tight end|linebacker|cornerback|safety|defensive|offensive|super bowl|pro bowl|hall of fame/i

interface WikiPage {
  title: string
  missing?: string
  description?: string
  thumbnail?: { source?: string }
}

interface WikiResponse {
  query?: {
    normalized?: { from: string; to: string }[]
    redirects?: { from: string; to: string }[]
    pages?: Record<string, WikiPage>
  }
}

function candidateTitles(name: string, pos?: string): string[] {
  const out: string[] = []
  const override = TITLE_OVERRIDES[name]
  if (override) out.push(override)
  if (!out.includes(name)) out.push(name)
  const af = `${name} (American football)`
  if (!out.includes(af)) out.push(af)
  const suffix = pos ? POS_SUFFIX[pos.toUpperCase()] : undefined
  if (suffix && suffix !== 'American football') {
    const posTitle = `${name} (${suffix})`
    if (!out.includes(posTitle)) out.push(posTitle)
  }
  return out
}

/**
 * Fetches portrait URLs for one or more historic players in a single batched Wikipedia API call.
 * Returns a Map<playerName, imageUrl>.
 */
export async function fetchLegendPhotos(
  players: { name: string; pos?: string }[],
): Promise<Map<string, string>> {
  ensureLoaded()
  const result = new Map<string, string>()
  const missing: { name: string; pos?: string; candidates: string[] }[] = []

  for (const p of players) {
    const direct = DIRECT_PHOTOS[p.name]
    if (direct) {
      result.set(p.name, direct)
      continue
    }
    if (memCache.has(p.name)) {
      const cached = memCache.get(p.name)
      if (cached) result.set(p.name, cached)
    } else {
      missing.push({ ...p, candidates: candidateTitles(p.name, p.pos) })
    }
  }

  if (missing.length === 0) return result

  // 1. Try ESPN's unified football headshot index (covers both NFL & CFB active/recent players like Jabbar Muhammad)
  const afterEspn: typeof missing = []
  if (missing.length <= 16) {
    const espnHits = await Promise.all(
      missing.map(async (m) => ({ m, url: await fetchEspnFootballPhoto(m.name) })),
    )
    for (const { m, url } of espnHits) {
      if (url) {
        memCache.set(m.name, url)
        result.set(m.name, url)
      } else {
        afterEspn.push(m)
      }
    }
  } else {
    afterEspn.push(...missing)
  }

  if (afterEspn.length === 0) {
    saveStorage()
    return result
  }

  // 2. Batch up to 40 titles per MediaWiki API call for retired legends & players without ESPN headshots
  const allTitles = [...new Set(afterEspn.flatMap((m) => m.candidates))]
  const chunks: string[][] = []
  for (let i = 0; i < allTitles.length; i += 40) {
    chunks.push(allTitles.slice(i, i + 40))
  }

  const resolvedByTitle = new Map<string, { url?: string; desc: string }>()
  let wikiSucceeded = false

  for (const chunk of chunks) {
    try {
      const url =
        `https://en.wikipedia.org/w/api.php?action=query&origin=*&format=json&redirects=1` +
        `&prop=pageimages|description&pithumbsize=320&titles=${encodeURIComponent(chunk.join('|'))}`
      const res = await fetch(url)
      if (!res.ok) continue
      const data = (await res.json()) as WikiResponse
      const q = data.query
      if (!q?.pages) continue
      wikiSucceeded = true

      // Map normalized + redirected source titles -> final page title
      const normMap = new Map<string, string>()
      for (const n of q.normalized ?? []) normMap.set(n.from, n.to)
      const redirMap = new Map<string, string>()
      for (const r of q.redirects ?? []) redirMap.set(r.from, r.to)

      const pageByTitle = new Map<string, WikiPage>()
      for (const page of Object.values(q.pages)) {
        if (!page.missing && page.title) pageByTitle.set(page.title, page)
      }

      for (const orig of chunk) {
        const step1 = normMap.get(orig) ?? orig
        const finalTitle = redirMap.get(step1) ?? step1
        const page = pageByTitle.get(finalTitle)
        if (page) {
          resolvedByTitle.set(orig, {
            url: page.thumbnail?.source,
            desc: `${page.title} ${page.description ?? ''}`,
          })
        }
      }
    } catch {
      // ignore transient network errors; don't cache null so next try can succeed
    }
  }

  const stillMissing: { name: string }[] = []

  for (const m of afterEspn) {
    let foundUrl: string | null = null
    // Prefer a candidate whose title/description explicitly confirms American football
    for (const cand of m.candidates) {
      const info = resolvedByTitle.get(cand)
      if (info?.url && FOOTBALL_RE.test(info.desc)) {
        foundUrl = info.url
        break
      }
    }
    // Secondary fallback: exact override or base name if it had a thumbnail and isn't a disambiguation page
    if (!foundUrl) {
      for (const cand of m.candidates) {
        const info = resolvedByTitle.get(cand)
        if (info?.url && !/topics referred to by the same term|disambiguation/i.test(info.desc)) {
          foundUrl = info.url
          break
        }
      }
    }
    if (foundUrl) {
      memCache.set(m.name, foundUrl)
      result.set(m.name, foundUrl)
    } else {
      stillMissing.push({ name: m.name })
    }
  }

  // Secondary fallback via TheSportsDB for any legend whose Wikipedia page has no lead photo
  if (stillMissing.length > 0 && stillMissing.length <= 6) {
    await Promise.all(
      stillMissing.map(async ({ name }) => {
        try {
          const r = await fetch(
            `https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p=${encodeURIComponent(name)}`,
          )
          if (!r.ok) return
          const j = (await r.json()) as {
            player?: { strSport?: string; strCutout?: string | null; strThumb?: string | null }[] | null
          }
          const hit = (j.player ?? []).find(
            (x) => /football/i.test(x.strSport ?? '') && (x.strCutout || x.strThumb),
          )
          const img = hit?.strCutout || hit?.strThumb || null
          if (img) {
            memCache.set(name, img)
            result.set(name, img)
          } else if (wikiSucceeded) {
            memCache.set(name, null)
          }
        } catch {
          // ignore fallback error
        }
      }),
    )
  } else if (wikiSucceeded) {
    for (const { name } of stillMissing) memCache.set(name, null)
  }

  saveStorage()
  return result
}
