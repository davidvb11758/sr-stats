import { useState } from 'react'
import type { Data } from './db'
import { StatsTable } from './StatsTable'
import {
  alphabetical, columnsNeeded, formatStart, ratingsByPlayer, typeLabel, upToSession, type Session,
} from './stats'

export function History({ data, back }: { data: Data; back: () => void }) {
  const [shown, setShown] = useState<number>()
  const past = data.sessions
    .filter((s) => s.endedAt !== null)
    .sort((a, b) => b.startedAt - a.startedAt || b.id - a.id)
  const session = past.find((s) => s.id === shown)

  if (session) return <PastSession data={data} session={session} back={() => setShown(undefined)} />

  return (
    <main className="page">
      <header className="row spread">
        <h1>Past sessions</h1>
        <button onClick={back}>Done</button>
      </header>
      {past.length === 0 && <p className="muted">No finished sessions yet.</p>}
      {past.map((s) => {
        const attempts = data.attempts.filter((a) => a.sessionId === s.id)
        const players = new Set(attempts.map((a) => a.playerId)).size
        return (
          <button key={s.id} className="past" onClick={() => setShown(s.id)}>
            <strong>{formatStart(s.startedAt)}</strong>
            <span>{typeLabel(s.type)}</span>
            <span className="muted">
              {attempts.length} {attempts.length === 1 ? 'rating' : 'ratings'} · {players}{' '}
              {players === 1 ? 'player' : 'players'}
            </span>
          </button>
        )
      })}
    </main>
  )
}

function PastSession({ data, session, back }: { data: Data; session: Session; back: () => void }) {
  const rated = ratingsByPlayer(data.attempts.filter((a) => a.sessionId === session.id))
  const players = alphabetical(data.players.filter((p) => rated.has(p.id)))

  return (
    <main className="collect">
      <header className="bar">
        <button onClick={back}>Back</button>
        <div className="title">
          <h1>{typeLabel(session.type)} · {formatStart(session.startedAt)}</h1>
          <p>Past session · cumulative is as of this session</p>
        </div>
      </header>
      {players.length === 0 ? (
        <p className="page muted">No ratings were recorded in this session.</p>
      ) : (
        <div className="sheet">
          <StatsTable
            players={players}
            rated={rated}
            cumulative={ratingsByPlayer(upToSession(data.attempts, session.id))}
            columns={columnsNeeded(rated)}
          />
        </div>
      )}
    </main>
  )
}
