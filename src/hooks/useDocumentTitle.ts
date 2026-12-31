import { useEffect } from 'react'
import { useLeague } from '../lib/league'

export function useDocumentTitle(title?: string | null) {
  const { isCfb } = useLeague()
  useEffect(() => {
    const base = 'SnapCast'
    const fallback = isCfb
      ? 'SnapCast — Live College Football Scores, Top 25 & Stats'
      : 'SnapCast — Live NFL Scores, Standings & Stats'
    document.title = title ? `${title} · ${base}` : fallback
  }, [title, isCfb])
}
