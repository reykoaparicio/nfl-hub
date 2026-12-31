import { useEffect } from 'react'

export type LegalDocId = 'terms' | 'cookies' | 'privacy' | 'data'

const DOCS: Record<LegalDocId, { title: string; updated: string; paragraphs: string[] }> = {
  terms: {
    title: 'Terms of use',
    updated: 'Effective 2026',
    paragraphs: [
      'NFLHub / CFBHub is an independent, non-commercial football scores, standings, stats, and mini-games companion site. It is not affiliated with, endorsed by, or sponsored by the NFL, NCAA, CFP, ESPN, or any individual franchise or university.',
      'All team names, logos, schedules, and player statistics remain the property of their respective owners and are displayed strictly for informational and entertainment purposes.',
      'Automated scraping, crawling, indexing, or systematic bulk extraction of pages or feeds from this site is not permitted.',
    ],
  },
  cookies: {
    title: 'Cookie policy',
    updated: 'Effective 2026',
    paragraphs: [
      'NFLHub / CFBHub uses browser localStorage and sessionStorage solely for essential functionality: remembering your selected league (NFL or CFB), followed teams, Pick’em selections, Playoff Bracket picks, daily game streaks, and cached player portraits.',
      'If you sign in via Google, GitHub, Facebook, or email, Firebase Authentication sets strictly necessary session storage to keep you signed in and sync your saved profile data.',
      'We do not run third-party advertising trackers or sell browsing data.',
    ],
  },
  privacy: {
    title: 'Privacy policy',
    updated: 'Effective 2026',
    paragraphs: [
      'You can browse scores, rankings, stats, and play all mini-games without creating an account. When signed out, your temporary preferences remain only on your device.',
      'When you choose to sign in, we store only your display name, chosen favorite team, followed teams, unlocked achievements, Pick’em picks, and Playoff Bracket in Cloud Firestore tied strictly to your Firebase user ID.',
      'You can sign out at any time or clear your favorite team and preferences directly from your Profile & Settings page.',
    ],
  },
  data: {
    title: 'Data & transparency statement',
    updated: 'Effective 2026',
    paragraphs: [
      'Live scoreboards, play-by-play drives, box scores, rosters, standings, rankings, and stat leaders are retrieved in real time from publicly available sports data feeds, supplemented by verified official university athletics portraits where needed.',
      'Historical player comparisons, Hall of Fame game pools, and seasonal simulations are curated for educational and entertainment comparison and may differ from official league records.',
    ],
  },
}

export default function LegalModal({
  doc,
  onClose,
}: {
  doc: LegalDocId
  onClose: () => void
}) {
  const content = DOCS[doc]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="palette-backdrop" onMouseDown={onClose}>
      <div
        className="palette legal-modal"
        role="dialog"
        aria-modal="true"
        aria-label={content.title}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="auth-head">
          <div>
            <h2>{content.title}</h2>
            <small className="legal-updated">{content.updated}</small>
          </div>
          <button type="button" className="auth-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="legal-body">
          {content.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
      </div>
    </div>
  )
}
