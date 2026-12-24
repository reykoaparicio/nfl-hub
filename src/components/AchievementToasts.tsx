import { useAuth } from '../features/auth/authContext'
import { dismissAchievementToast, useAchievementToasts } from '../lib/achievements'

export default function AchievementToasts() {
  const toasts = useAchievementToasts()
  const { openAuth } = useAuth()

  if (toasts.length === 0) return null

  return (
    <div className="ach-toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.key} className={`ach-toast ${t.saved ? `saved rar-${t.def.rarity}` : 'unsaved'}`}>
          <span className="ach-t-ico" aria-hidden="true">
            {t.saved ? t.def.icon : '🔒'}
          </span>
          <div className="ach-t-body">
            <span className="ach-t-eyebrow">
              {t.claimedCount && t.claimedCount > 1
                ? `${t.claimedCount} ACHIEVEMENTS SAVED TO PROFILE`
                : t.saved
                  ? `ACHIEVEMENT UNLOCKED · +${t.def.points} PTS`
                  : 'ACHIEVEMENT EARNED (NOT SAVED)'}
            </span>
            <b>{t.def.title}</b>
            <small>
              {t.saved
                ? (t.detail ?? t.def.desc)
                : 'Sign in to save this achievement to your account.'}
            </small>
            {!t.saved && (
              <button
                type="button"
                className="ach-t-signin"
                onClick={() => {
                  dismissAchievementToast(t.key)
                  openAuth('signin')
                }}
              >
                Sign in to save →
              </button>
            )}
          </div>
          <button
            type="button"
            className="toast-x"
            aria-label="Dismiss achievement notification"
            onClick={() => dismissAchievementToast(t.key)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
