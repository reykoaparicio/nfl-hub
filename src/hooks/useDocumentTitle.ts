import { useEffect } from 'react'
import { useLeague } from '../lib/league'

export function useDocumentTitle(title?: string | null) {
  const { isCfb } = useLeague()
  useEffect(() => {
    const base = isCfb ? 'CFBHub' : 'NFLHub'
    const fallback = isCfb
      ? 'CFBHub — Live College Football Scores, Top 25 & Stats'
      : 'NFLHub — Live NFL Scores, Standings & Stats'
    document.title = title ? `${title} · ${base}` : fallback
  }, [title, isCfb])
}
