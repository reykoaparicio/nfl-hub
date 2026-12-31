import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTeamDirectory, type TeamInfo } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { useLeague } from '../../lib/league'
import { getClinchInfo } from '../standings/clincher'

const parseSigned = (v: string) => Number(String(v).replace(/^\+/, '')) || 0

interface TeamMetric {
  label: string
  dispA: string
  dispB: string
  va: number
  vb: number
  leadA: boolean
  leadB: boolean
  barA: number
  barB: number
}

function TeamPicker({
  label,
  teams,
  otherId,
  isCfb,
  onPick,
}: {
  label: string
  teams: TeamInfo[]
  otherId: string
  isCfb: boolean
  onPick: (id: string) => void
}) {
  const [q, setQ] = useState('')
  const term = q.trim().toLowerCase()
  const filtered = teams.filter(
    (t) => t.team.id !== otherId && (!term || `${t.team.name} ${t.team.abbr} ${t.division}`.toLowerCase().includes(term)),
  )

  return (
    <div className="card cmp-slot picker">
      <label className="cmp-pick-lbl">
        <span>{label}</span>
        <input
          type="search"
          className="prof-search cmp-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={isCfb ? 'Filter CFB schools…' : 'Filter NFL teams…'}
        />
      </label>
      <div className="team-picker tcmp-picker">
        {filtered.map((t) => (
          <button key={t.team.id} type="button" className="team-opt" onClick={() => onPick(t.team.id)}>
            <img src={t.team.logo} alt="" width={24} height={24} />
            <span className="team-opt-info">
              <b>{t.team.abbr}</b>
              <small>{t.row.wins}-{t.row.losses}{t.row.ties ? `-${t.row.ties}` : ''}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

function TeamPreview({ info, onClear }: { info: TeamInfo; onClear: () => void }) {
  const color = readableColor(info.team.color)
  return (
    <div className="card cmp-slot filled" style={{ background: `linear-gradient(130deg, ${color}30, var(--card) 68%)` }}>
      <div className="cmp-slot-top">
        <img src={info.team.logo} alt="" width={44} height={44} />
        <div className="cmp-slot-meta">
          <Link to={`/team/${info.team.id}`} className="cmp-pname">{info.team.name}</Link>
          <small>{info.division} · {info.row.wins}-{info.row.losses}{info.row.ties ? `-${info.row.ties}` : ''}</small>
        </div>
        <button type="button" className="prof-outline-btn cmp-chg" onClick={onClear}>Change</button>
      </div>
    </div>
  )
}

export default function TeamCompare({
  idA,
  idB,
  onSet,
}: {
  idA: string
  idB: string
  onSet: (slot: 'ta' | 'tb', id: string) => void
}) {
  const { isCfb } = useLeague()
  const { dir } = useTeamDirectory()
  const allTeams = useMemo(
    () => [...dir.values()].sort((a, b) => a.team.name.localeCompare(b.team.name)),
    [dir],
  )

  const a = idA ? dir.get(idA) : undefined
  const b = idB ? dir.get(idB) : undefined

  if (dir.size === 0) return <p className="msg">Loading {isCfb ? 'CFB schools' : 'NFL teams'}…</p>

  if (!a || !b) {
    return (
      <>
        <div className="cmp-slots">
          {a ? <TeamPreview info={a} onClear={() => onSet('ta', '')} /> : (
            <TeamPicker label={isCfb ? 'School 1' : 'Team 1'} teams={allTeams} otherId={idB} isCfb={isCfb} onPick={(id) => onSet('ta', id)} />
          )}
          {b ? <TeamPreview info={b} onClear={() => onSet('tb', '')} /> : (
            <TeamPicker label={isCfb ? 'School 2' : 'Team 2'} teams={allTeams} otherId={idA} isCfb={isCfb} onPick={(id) => onSet('tb', id)} />
          )}
        </div>
        <p className="msg">Pick two {isCfb ? 'CFB schools' : 'NFL teams'} above to compare them head to head.</p>
      </>
    )
  }

  const colorA = readableColor(a.team.color)
  const colorB = readableColor(b.team.color)
  const gamesA = Math.max(1, a.row.wins + a.row.losses + a.row.ties)
  const gamesB = Math.max(1, b.row.wins + b.row.losses + b.row.ties)
  const ppgA = a.row.pf / gamesA
  const ppgB = b.row.pf / gamesB
  const paPgA = a.row.pa / gamesA
  const paPgB = b.row.pa / gamesB
  const diffA = parseSigned(a.row.diff)
  const diffB = parseSigned(b.row.diff)
  const diffShift = Math.min(diffA, diffB) < 0 ? Math.abs(Math.min(diffA, diffB)) + 15 : 0

  const metrics: TeamMetric[] = [
    {
      label: 'Wins',
      dispA: `${a.row.wins}`,
      dispB: `${b.row.wins}`,
      va: a.row.wins,
      vb: b.row.wins,
      leadA: a.row.wins > b.row.wins,
      leadB: b.row.wins > a.row.wins,
      barA: Math.max(a.row.wins, 0.2),
      barB: Math.max(b.row.wins, 0.2),
    },
    {
      label: 'Points / Game',
      dispA: ppgA.toFixed(1),
      dispB: ppgB.toFixed(1),
      va: ppgA,
      vb: ppgB,
      leadA: ppgA > ppgB,
      leadB: ppgB > ppgA,
      barA: ppgA,
      barB: ppgB,
    },
    {
      label: 'Pts Allowed / Game',
      dispA: paPgA.toFixed(1),
      dispB: paPgB.toFixed(1),
      va: paPgA,
      vb: paPgB,
      leadA: paPgA < paPgB,
      leadB: paPgB < paPgA,
      // Lower points allowed = better, so push bar toward better defense
      barA: paPgB,
      barB: paPgA,
    },
    {
      label: 'Point Diff',
      dispA: a.row.diff,
      dispB: b.row.diff,
      va: diffA,
      vb: diffB,
      leadA: diffA > diffB,
      leadB: diffB > diffA,
      barA: Math.max(1, diffA + diffShift),
      barB: Math.max(1, diffB + diffShift),
    },
    {
      label: 'Total Points For',
      dispA: `${a.row.pf}`,
      dispB: `${b.row.pf}`,
      va: a.row.pf,
      vb: b.row.pf,
      leadA: a.row.pf > b.row.pf,
      leadB: b.row.pf > a.row.pf,
      barA: a.row.pf,
      barB: b.row.pf,
    },
  ]

  const winsA = metrics.filter((m) => m.leadA).length
  const winsB = metrics.filter((m) => m.leadB).length
  const winner = winsA > winsB ? 'a' : winsB > winsA ? 'b' : 'tie'
  const winColor = winner === 'a' ? colorA : winner === 'b' ? colorB : '#8b919b'
  const totalWins = winsA + winsB
  const pctA = totalWins > 0 ? (winsA / totalWins) * 100 : 50
  const pctB = totalWins > 0 ? (winsB / totalWins) * 100 : 50

  const clinchA = getClinchInfo(a.row.clincher)
  const clinchB = getClinchInfo(b.row.clincher)

  const splits: [string, string, string][] = isCfb
    ? [
        ['Conference', a.division || a.conf, b.division || b.conf],
        ['Record', `${a.row.wins}-${a.row.losses}${a.row.ties ? `-${a.row.ties}` : ''} (${a.row.pct})`, `${b.row.wins}-${b.row.losses}${b.row.ties ? `-${b.row.ties}` : ''} (${b.row.pct})`],
        ['vs Conference', a.row.conf || '–', b.row.conf || '–'],
        ['Home', a.row.home || '–', b.row.home || '–'],
        ['Away', a.row.road || '–', b.row.road || '–'],
        ['Streak', a.row.streak || '–', b.row.streak || '–'],
      ]
    : [
        ['Division', a.division, b.division],
        ['Record', `${a.row.wins}-${a.row.losses}${a.row.ties ? `-${a.row.ties}` : ''} (${a.row.pct})`, `${b.row.wins}-${b.row.losses}${b.row.ties ? `-${b.row.ties}` : ''} (${b.row.pct})`],
        ['Playoff Seed', a.row.seed ? `#${a.row.seed} ${a.conf}` : '–', b.row.seed ? `#${b.row.seed} ${b.conf}` : '–'],
        ['Status', clinchA?.short ?? (a.row.seed && a.row.seed <= 7 ? 'In playoffs' : 'In the hunt'), clinchB?.short ?? (b.row.seed && b.row.seed <= 7 ? 'In playoffs' : 'In the hunt')],
        ['Home', a.row.home || '–', b.row.home || '–'],
        ['Away', a.row.road || '–', b.row.road || '–'],
        ['vs Division', a.row.div || '–', b.row.div || '–'],
        ['Streak', a.row.streak || '–', b.row.streak || '–'],
      ]

  return (
    <>
      <section
        className="card showdown-hero"
        style={{
          borderColor: `${winColor}66`,
          background: `radial-gradient(circle at 12% 30%, ${colorA}38, transparent 42%), radial-gradient(circle at 88% 30%, ${colorB}38, transparent 42%), linear-gradient(180deg, #161a23 0%, #11141a 100%)`,
        }}
      >
        <div className="sd-stage">
          <div className={`sd-side ${winner === 'a' ? 'win' : winner === 'b' ? 'lose' : 'even'}`}>
            <button type="button" className="sd-change-btn" onClick={() => onSet('ta', '')}>Change</button>
            <img src={a.team.logo} alt={a.team.name} width={84} height={84} className="tcmp-logo" />
            <div className="sd-player">
              <Link to={`/team/${a.team.id}`} className="sd-name">{a.team.name}</Link>
              <small>{a.row.wins}-{a.row.losses}{a.row.ties ? `-${a.row.ties}` : ''} · {a.division}</small>
            </div>
            <div className="sd-tally-row">
              <div className="sd-tally" style={{ borderColor: winner === 'a' ? `${colorA}88` : undefined }}>
                <span className="num" style={{ color: winner === 'a' ? colorA : undefined }}>{winsA}</span>
                <small>WON</small>
              </div>
              {winner === 'a' && <span className="sd-win-pill" style={{ background: colorA, color: '#07140e' }}>EDGE</span>}
            </div>
          </div>

          <div className="sd-center">
            <span className="verdict-eyebrow" style={{ color: winner === 'tie' ? undefined : winColor }}>
              Team Matchup · Tale of the Tape
            </span>
            <h2>
              {winner === 'tie'
                ? 'Dead Even Matchup'
                : `${winner === 'a' ? a.team.name : b.team.name} holds the edge`}
            </h2>
            <div className="sd-cats">
              {metrics.map((m) => {
                const bg = m.leadA ? colorA : m.leadB ? colorB : '#3a414f'
                return (
                  <span key={m.label} className="sd-cat-chip" style={{ borderColor: `${bg}88`, background: `${bg}24` }}>
                    <i style={{ background: bg }} />
                    {m.label}
                  </span>
                )
              })}
            </div>
          </div>

          <div className={`sd-side ${winner === 'b' ? 'win' : winner === 'a' ? 'lose' : 'even'}`}>
            <button type="button" className="sd-change-btn" onClick={() => onSet('tb', '')}>Change</button>
            <img src={b.team.logo} alt={b.team.name} width={84} height={84} className="tcmp-logo" />
            <div className="sd-player">
              <Link to={`/team/${b.team.id}`} className="sd-name">{b.team.name}</Link>
              <small>{b.row.wins}-{b.row.losses}{b.row.ties ? `-${b.row.ties}` : ''} · {b.division}</small>
            </div>
            <div className="sd-tally-row">
              <div className="sd-tally" style={{ borderColor: winner === 'b' ? `${colorB}88` : undefined }}>
                <span className="num" style={{ color: winner === 'b' ? colorB : undefined }}>{winsB}</span>
                <small>WON</small>
              </div>
              {winner === 'b' && <span className="sd-win-pill" style={{ background: colorB, color: '#07140e' }}>EDGE</span>}
            </div>
          </div>
        </div>

        <div className="sd-meter" aria-hidden="true">
          <span style={{ width: `${pctA}%`, background: colorA, opacity: winner === 'b' ? 0.35 : 1 }} />
          <span style={{ width: `${pctB}%`, background: colorB, opacity: winner === 'a' ? 0.35 : 1 }} />
        </div>
      </section>

      <section className="card statpanel cmp-panel">
        <div className="stat-teams">
          <span style={{ color: colorA }}>{a.team.name}</span>
          <span className="cmp-season-lbl">Team Stats</span>
          <span style={{ color: colorB }}>{b.team.name}</span>
        </div>
        <div className="cmp-rows">
          {metrics.map((m) => {
            const sum = Math.max(0.01, m.barA + m.barB)
            const grow = (x: number) => `${Math.max(1, Math.round((x / sum) * 1000))} 1 0`
            return (
              <div key={m.label} className="cmp-stat-card">
                <div className="cmp cmp-row-lg">
                  <span className={`num ${m.leadA ? 'lead cmp-win' : ''}`}>{m.dispA}</span>
                  <span className="lbl">{m.label}</span>
                  <span className={`num ${m.leadB ? 'lead cmp-win' : ''}`}>{m.dispB}</span>
                </div>
                <div className="cmp-bar tug-bar" aria-hidden="true">
                  <span className="seg" style={{ flex: grow(m.barA), background: colorA, opacity: m.leadB ? 0.28 : 1, boxShadow: m.leadA ? `0 0 12px ${colorA}77` : undefined }} />
                  <span className="seg" style={{ flex: grow(m.barB), background: colorB, opacity: m.leadA ? 0.28 : 1, boxShadow: m.leadB ? `0 0 12px ${colorB}77` : undefined }} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card list">
        <div className="statrow head">
          <span style={{ color: colorA }}>{a.team.abbr}</span>
          <span>Season Splits</span>
          <span style={{ color: colorB }}>{b.team.abbr}</span>
        </div>
        {splits.map(([lbl, va, vb]) => (
          <div className="statrow" key={lbl}>
            <span>{va}</span>
            <span className="lbl">{lbl}</span>
            <span>{vb}</span>
          </div>
        ))}
      </section>
    </>
  )
}
