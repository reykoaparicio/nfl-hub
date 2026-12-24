import { useEffect } from 'react'

const BASE = 'NFLHub'

export function useDocumentTitle(title?: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : `${BASE} — Live NFL Scores, Standings & Stats`
  }, [title])
}
