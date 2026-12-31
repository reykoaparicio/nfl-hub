import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { unlockAchievement } from '../../lib/achievements'
import { syncUserFromCloud, useCloudSyncStatus } from '../../lib/cloudSync'
import { useLeague } from '../../lib/league'
import { useUserPrefs } from '../../lib/userPrefs'
import AchievementsPanel from './AchievementsPanel'
import { friendlyAuthError, useAuth, userDisplayLabel, userInitials, type AuthUser } from './authContext'

function providerLabel(ids: string[]): string {
  if (ids.includes('google.com')) return 'Google'
  if (ids.includes('github.com')) return 'GitHub'
  if (ids.includes('facebook.com')) return 'Facebook'
  if (ids.includes('apple.com')) return 'Apple'
  if (ids.includes('phone')) return 'Phone'
  if (ids.includes('password')) return 'Email & password'
  return 'Firebase Account'
}

function ProfileEditor({ user }: { user: AuthUser }) {
  const { isCfb } = useLeague()
  const { updateDisplayName, signOut } = useAuth()
  const { prefs, setFavoriteTeam, setShowCityStickers, setMatchTeamAccent } = useUserPrefs(user.uid)
  const { state: syncState } = useCloudSyncStatus()
  const { dir } = useTeamDirectory()
  const navigate = useNavigate()

  const [nameDraft, setNameDraft] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)
  const [saveErr, setSaveErr] = useState<string | null>(null)
  const [teamQuery, setTeamQuery] = useState('')
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null)

  const name = nameDraft ?? user.displayName ?? ''

  const teams = useMemo(() => {
    const q = teamQuery.trim().toLowerCase()
    return [...dir.values()]
      .sort((a, b) => a.team.name.localeCompare(b.team.name))
      .filter((t) => !q || `${t.team.name} ${t.team.abbr} ${t.division}`.toLowerCase().includes(q))
  }, [dir, teamQuery])

  const label = userDisplayLabel(user)
  const initials = userInitials(user)
  const fav = prefs.favoriteTeamId ? dir.get(prefs.favoriteTeamId) : undefined
  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : null

  const onSaveName = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveMsg(null)
    setSaveErr(null)
    setSaving(true)
    try {
      await updateDisplayName(name)
      setNameDraft(null)
      setSaveMsg('Display name saved.')
    } catch (err) {
      setSaveErr(friendlyAuthError(err))
    } finally {
      setSaving(false)
    }
  }

  const onSignOut = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <div className="page-narrow prof-page">
      <Link to="/" className="back">‹ Scores</Link>

      <div className="card prof-head">
        <span className="acct-avatar lg">
          {user.photoURL && failedPhotoUrl !== user.photoURL ? (
            <img src={user.photoURL} alt="" referrerPolicy="no-referrer" onError={() => setFailedPhotoUrl(user.photoURL)} />
          ) : (
            <span>{initials}</span>
          )}
        </span>
        <div className="prof-meta">
          <h1>{label}</h1>
          {(user.email || user.phoneNumber) && <div className="prof-email">{user.email ?? user.phoneNumber}</div>}
          <div className="prof-badges">
            <span className="chip">{providerLabel(user.providerIds)}</span>
            {memberSince && <span className="chip">Joined {memberSince}</span>}
            <button
              type="button"
              className={`chip prof-sync-chip sync-${syncState}`}
              title="Cloud Firestore sync for achievements, favorite team, Pick'em, and Playoff Bracket. Click to sync now."
              onClick={() => { void syncUserFromCloud(user.uid) }}
            >
              {syncState === 'synced' && '☁️ Cloud synced'}
              {syncState === 'syncing' && '☁️ Syncing…'}
              {syncState === 'offline' && '☁️ Local cache · Retry sync'}
              {syncState === 'idle' && '☁️ Cloud sync ready'}
              {syncState === 'unconfigured' && 'Local only'}
            </button>
            {fav && (
              <Link to={`/team/${fav.team.id}`} className="chip prof-fav-chip">
                <img src={fav.team.logo} alt="" width={16} height={16} />
                {fav.team.name}
              </Link>
            )}
          </div>
        </div>
        <button type="button" className="prof-outline-btn danger" onClick={onSignOut}>
          Sign out
        </button>
      </div>

      <section className="card prof-sec" id="achievements">
        <h2>🏆 Achievements &amp; Trophy Case</h2>
        <p className="prof-desc">Unlock achievements across {isCfb ? 'CFB' : 'NFL'} Games, Build a {isCfb ? 'CFB Star' : 'Player'}, Pick’em, and Bracket — saved directly to your account.</p>
        <AchievementsPanel />
      </section>

      <section className="card prof-sec">
        <h2>Display Name</h2>
        <p className="prof-desc">Shown in your top-bar account menu.</p>
        <form className="prof-name-form" onSubmit={onSaveName}>
          <input
            type="text"
            value={name}
            onChange={(e) => { setNameDraft(e.target.value); setSaveMsg(null); setSaveErr(null) }}
            placeholder="Enter a display name"
            maxLength={40}
          />
          <button type="submit" className="auth-submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </form>
        {saveMsg && <div className="auth-alert ok" role="status">{saveMsg}</div>}
        {saveErr && <div className="auth-alert err" role="alert">{saveErr}</div>}
      </section>

      <section className="card prof-sec">
        <h2>Appearance</h2>
        <div className="pref-toggle-list">
          <div className="pref-toggle-row">
            <div>
              <b>City &amp; campus sticker backgrounds</b>
              <p className="prof-desc pref-inline-desc">Show custom city &amp; college-town stickers around Player &amp; Team profile pages.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.showCityStickers}
              className={`toggle-switch ${prefs.showCityStickers ? 'on' : ''}`}
              onClick={() => setShowCityStickers(!prefs.showCityStickers)}
            >
              <span className="toggle-knob" />
            </button>
          </div>
          <div className="pref-toggle-row">
            <div>
              <b>Match favorite team accent</b>
              <p className="prof-desc pref-inline-desc">
                {fav ? `Tint highlights to ${fav.team.name}'s team color.` : 'Pick a favorite team below to enable team color accents.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.matchTeamAccent}
              disabled={!fav}
              className={`toggle-switch ${prefs.matchTeamAccent && fav ? 'on' : ''}`}
              onClick={() => setMatchTeamAccent(!prefs.matchTeamAccent)}
            >
              <span className="toggle-knob" />
            </button>
          </div>
        </div>
      </section>

      <section className="card prof-sec">
        <div className="prof-sec-head">
          <div>
            <h2>Favorite Team</h2>
            <p className="prof-desc">Select your squad to feature on your profile and account menu.</p>
          </div>
          {fav && (
            <button type="button" className="linklike" onClick={() => setFavoriteTeam(null)}>
              Clear
            </button>
          )}
        </div>

        {fav && (
          <div className="prof-fav-banner">
            <img src={fav.team.logo} alt="" width={36} height={36} />
            <div>
              <b>{fav.team.name}</b>
              <small>{fav.division} · {fav.row.wins}-{fav.row.losses}{fav.row.ties ? `-${fav.row.ties}` : ''}</small>
            </div>
            <Link to={`/team/${fav.team.id}`} className="prof-outline-btn">View team ›</Link>
          </div>
        )}

        <input
          type="search"
          className="prof-search"
          value={teamQuery}
          onChange={(e) => setTeamQuery(e.target.value)}
          placeholder={isCfb ? 'Filter CFB schools…' : 'Filter NFL teams…'}
          aria-label={isCfb ? 'Filter CFB schools' : 'Filter NFL teams'}
        />

        {dir.size === 0 ? (
          <p className="hint">Loading {isCfb ? 'CFB schools' : 'NFL teams'}…</p>
        ) : (
          <div className="team-picker">
            {teams.map((t) => {
              const selected = prefs.favoriteTeamId === t.team.id
              return (
                <button
                  key={t.team.id}
                  type="button"
                  className={`team-opt ${selected ? 'on' : ''}`}
                  aria-pressed={selected}
                  onClick={() => {
                    if (!selected) unlockAchievement(user.uid, 'squad_rep', t.team.name)
                    setFavoriteTeam(selected ? null : t.team.id)
                  }}
                >
                  <img src={t.team.logo} alt="" width={24} height={24} />
                  <span className="team-opt-info">
                    <b>{t.team.abbr}</b>
                    <small>{t.team.name}</small>
                  </span>
                </button>
              )
            })}
            {teams.length === 0 && <p className="hint">No teams match "{teamQuery}".</p>}
          </div>
        )}
      </section>
    </div>
  )
}

export default function ProfilePage() {
  const { isCfb } = useLeague()
  const { user, loading, openAuth } = useAuth()

  if (loading) {
    return (
      <div className="page-narrow">
        <Link to="/" className="back">‹ Scores</Link>
        <p className="msg">Loading account…</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="page-narrow">
        <Link to="/" className="back">‹ Scores</Link>
        <div className="card prof-empty">
          <h1>Profile &amp; Settings</h1>
          <p>Sign in to customize your display name, pick your favorite {isCfb ? 'CFB school' : 'NFL team'}, and save your achievements.</p>
          <div className="prof-empty-actions">
            <button type="button" className="auth-submit" onClick={() => openAuth('signin')}>
              Sign in
            </button>
            <button type="button" className="prof-outline-btn" onClick={() => openAuth('signup')}>
              Create account
            </button>
          </div>
        </div>
        <section className="card prof-sec" style={{ marginTop: 14 }}>
          <h2>🏆 Achievements &amp; Trophy Case</h2>
          <AchievementsPanel />
        </section>
      </div>
    )
  }

  return <ProfileEditor key={user.uid} user={user} />
}
