import { openSession, type Data } from './db'
import { formatStart, isoDate, toCsv, typeLabel, type Session, type SessionType } from './stats'

declare const __BUILT__: string

function download(data: Data) {
  // The leading mark tells Excel the file is UTF-8.
  const csv = '\uFEFF' + toCsv(data.players, data.sessions, data.drills, data.attempts)
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `sr-stats-${isoDate(Date.now())}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function Home({ data, start, resume, end, roster, history }: {
  data: Data
  start: (type: SessionType) => void
  resume: () => void
  end: (session: Session) => void
  roster: () => void
  history: () => void
}) {
  const open = openSession(data.sessions)
  const count = data.players.filter((p) => !p.removed).length

  return (
    <main className="page">
      <header className="row spread">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="Hamilton High School" />
          <h1>HBVB Stats</h1>
        </div>
        <div className="row">
          <button onClick={history}>Past sessions</button>
          <button onClick={roster}>Roster ({count})</button>
        </div>
      </header>

      {open ? (
        <section className="card">
          <h2>{typeLabel(open.type)} in progress</h2>
          <p className="muted">Started {formatStart(open.startedAt)}</p>
          <div className="row">
            <button className="primary" onClick={resume}>Resume session</button>
            <button onClick={() => end(open)}>End session</button>
          </div>
        </section>
      ) : (
        <section className="card">
          <h2>Start a new session</h2>
          {count === 0 && <p className="muted">Add players to the roster first.</p>}
          <div className="row">
            <button className="primary big" disabled={!count} onClick={() => start('practice')}>Practice</button>
            <button className="primary big" disabled={!count} onClick={() => start('game')}>Game</button>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Backup</h2>
        <p className="muted">Stats are saved only on this device. Export a copy now and then.</p>
        <div className="row">
          <button disabled={!data.attempts.length} onClick={() => download(data)}>Export CSV</button>
        </div>
      </section>

      <p className="muted">Version: {new Date(__BUILT__).toLocaleString()}</p>
    </main>
  )
}
