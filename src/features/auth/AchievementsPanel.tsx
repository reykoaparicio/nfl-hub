import { useState } from 'react'
import {
  ACHIEVEMENTS,
  type AchievementCategory,
  useAchievements,
} from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import { useAuth } from './authContext'

type Filter = 'all' | AchievementCategory
type StatusFilter = 'all' | 'unlocked' | 'locked'

const CATS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'games', label: 'NFL 11 & Arcade' },
  { id: 'build', label: 'Build a Player' },
  { id: 'pickem', label: 'Pick’em & Bracket' },
  { id: 'explorer', label: 'Explorer & Account' },
]

const RARITY_LABEL = {
  common: 'COMMON',
  rare: 'RARE',
  gold: 'GOLD',
  mythic: 'MYTHIC',
} as const

export default function AchievementsPanel({ compact = false }: { compact?: boolean }) {
  const { isCfb } = useLeague()
  const { user, openAuth } = useAuth()
  const { saved, pending, unlockedCount, pendingCount, totalCount, points, totalPoints } = useAchievements(user?.uid)
  const [cat, setCat] = useState<Filter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const catList = cat === 'all' ? ACHIEVEMENTS : ACHIEVEMENTS.filter((a) => a.category === cat)
  const list = catList.filter((a) => {
    const earned = Boolean(saved[a.id] || (!user && pending[a.id]))
    if (statusFilter === 'unlocked') return earned
    if (statusFilter === 'locked') return !earned
    return true
  })
  const pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0

  return (
    <div className={`ach-panel ${compact ? 'compact' : ''}`}>
      {/* Sign-in persistence notice */}
      {!user ? (
        <div className="ach-gate-banner">
          <div className="ach-gate-txt">
            <span className="ach-gate-eyebrow">🔒 ACCOUNT REQUIRED TO SAVE</span>
            <b>Sign in to save your achievements</b>
            <small>
              {pendingCount > 0
                ? `You earned ${pendingCount} unsaved achievement${pendingCount > 1 ? 's' : ''} this session! Sign in now to lock ${pendingCount > 1 ? 'them' : 'it'} onto your profile before leaving.`
                : `Achievements only save when you are signed in. Sign in or create a free account to track your ${isCfb ? 'Trophy Case' : 'Canton Trophy Case'}.`}
            </small>
          </div>
          <div className="ach-gate-btns">
            <button type="button" className="signin-btn" onClick={() => openAuth('signin')}>
              Sign in{pendingCount > 0 ? ` & Save (${pendingCount})` : ''}
            </button>
            <button type="button" className="prof-outline-btn" onClick={() => openAuth('signup')}>
              Create account
            </button>
          </div>
        </div>
      ) : (
        <div className="ach-summary-bar">
          <div className="ach-sum-left">
            <span className="ach-sum-eyebrow">✓ SAVED TO YOUR ACCOUNT</span>
            <div className="ach-sum-nums">
              <b className="num">{unlockedCount} / {totalCount}</b>
              <span>Unlocked</span>
              <em className="num">· {points} / {totalPoints} PTS</em>
            </div>
          </div>
          <div className="ach-prog-wrap">
            <div className="ach-prog-track" aria-label={`${pct}% achievements unlocked`}>
              <span style={{ width: `${pct}%` }} />
            </div>
            <small className="num">{pct}%</small>
          </div>
        </div>
      )}

      {/* Category & Status filter pills */}
      <div className="ach-filter-row">
        <div className="ach-tabs" role="tablist" aria-label="Achievement categories">
          {CATS.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={cat === c.id}
              className={`ach-tab ${cat === c.id ? 'on' : ''}`}
              onClick={() => setCat(c.id)}
            >
              {c.id === 'games' && isCfb ? 'CFB 11 & Arcade' : c.label}
            </button>
          ))}
        </div>
        <div className="seg ach-status-seg" role="group" aria-label="Filter by unlock status">
          <button type="button" className={statusFilter === 'all' ? 'on' : ''} onClick={() => setStatusFilter('all')}>All</button>
          <button type="button" className={statusFilter === 'unlocked' ? 'on' : ''} onClick={() => setStatusFilter('unlocked')}>Earned</button>
          <button type="button" className={statusFilter === 'locked' ? 'on' : ''} onClick={() => setStatusFilter('locked')}>Locked</button>
        </div>
      </div>

      {/* Achievement Trophy Grid */}
      {list.length === 0 && (
        <p className="hint" style={{ textAlign: 'center', padding: '16px 0' }}>
          No achievements match this filter yet — keep playing to unlock more!
        </p>
      )}
      <div className="ach-grid">
        {list.map((def) => {
          const hit = saved[def.id]
          const unsavedHit = !user ? pending[def.id] : undefined
          const isUnlocked = Boolean(hit)
          const isUnsaved = Boolean(unsavedHit)
          const dateStr = hit
            ? new Date(hit.unlockedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
            : null

          return (
            <div
              key={def.id}
              className={`ach-card rar-${def.rarity} ${isUnlocked ? 'unlocked' : isUnsaved ? 'unsaved' : 'locked'}`}
            >
              <div className="ach-ico-wrap" aria-hidden="true">
                <span>{isUnlocked || isUnsaved ? def.icon : '🔒'}</span>
              </div>
              <div className="ach-info">
                <div className="ach-top-row">
                  <b>{def.title}</b>
                  <span className={`ach-rar rar-${def.rarity}`}>{RARITY_LABEL[def.rarity]}</span>
                </div>
                <p>{def.desc}</p>
                <div className="ach-foot">
                  <span className="ach-pts num">+{def.points} PTS</span>
                  {isUnlocked && dateStr && (
                    <span className="ach-date">✓ Saved · {dateStr}</span>
                  )}
                  {isUnsaved && (
                    <span className="ach-unsaved-tag">⚠ Unsaved · Sign in</span>
                  )}
                  {!isUnlocked && !isUnsaved && (
                    <span className="ach-locked-tag">Locked</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
