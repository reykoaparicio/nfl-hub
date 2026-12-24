import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { useAchievements } from '../../lib/achievements'
import { useUserPrefs } from '../../lib/userPrefs'
import { useAuth, userDisplayLabel, userInitials } from './authContext'

export default function AccountMenu() {
  const { user, loading, openAuth, signOut } = useAuth()
  const { prefs } = useUserPrefs(user?.uid)
  const { unlockedCount, totalCount } = useAchievements(user?.uid)
  const { dir } = useTeamDirectory()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (loading) {
    return <span className="acct-skeleton" aria-hidden="true" />
  }

  if (!user) {
    return (
      <button type="button" className="signin-btn" onClick={() => openAuth('signin')}>
        Sign in
      </button>
    )
  }

  const label = userDisplayLabel(user)
  const initials = userInitials(user)
  const favTeam = prefs.favoriteTeamId ? dir.get(prefs.favoriteTeamId)?.team : undefined

  const handleSignOut = async () => {
    setOpen(false)
    await signOut()
    navigate('/')
  }

  return (
    <div className="acct-menu" ref={wrapRef}>
      <button
        type="button"
        className={`acct-trigger ${open ? 'open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="acct-avatar">
          {user.photoURL && failedPhotoUrl !== user.photoURL ? (
            <img src={user.photoURL} alt="" referrerPolicy="no-referrer" onError={() => setFailedPhotoUrl(user.photoURL)} />
          ) : (
            <span>{initials}</span>
          )}
        </span>
        {favTeam && <img className="acct-fav-mini" src={favTeam.logo} alt="" width={16} height={16} />}
        <span className="acct-name">{label}</span>
        <span className="acct-caret" aria-hidden="true">▾</span>
      </button>

      {open && (
        <div className="acct-pop" role="menu">
          <div className="acct-pop-head">
            <b>{label}</b>
            {(user.email || user.phoneNumber) && <small>{user.email ?? user.phoneNumber}</small>}
            {favTeam && (
              <div className="acct-pop-fav">
                <img src={favTeam.logo} alt="" width={16} height={16} />
                <span>{favTeam.name}</span>
              </div>
            )}
          </div>
          <Link to="/settings" className="acct-item" role="menuitem" onClick={() => setOpen(false)}>
            Profile &amp; Settings
          </Link>
          <Link to="/settings#achievements" className="acct-item" role="menuitem" onClick={() => setOpen(false)}>
            🏆 Achievements ({unlockedCount}/{totalCount})
          </Link>
          <button type="button" className="acct-item danger" role="menuitem" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
