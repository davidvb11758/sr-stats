import { useEffect, useState } from 'react'
import { Collect } from './Collect'
import {
  addAttempt, addPlayer, deleteAttempt, editDrill, endDrill, endSession, loadData, openSession,
  removePlayer, renamePlayer, startDrill, startSession, type Data,
} from './db'
import { History } from './History'
import { Home } from './Home'
import { Roster } from './Roster'
import type { Rating, Session } from './stats'

type Screen = 'home' | 'roster' | 'history' | 'collect'

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function App() {
  const [data, setData] = useState<Data>()
  const [screen, setScreen] = useState<Screen>('home')
  const [error, setError] = useState('')

  useEffect(() => {
    loadData().then(
      (d) => {
        setData(d)
        // Closing the app mid-session brings you straight back to it.
        if (openSession(d.sessions)) setScreen('collect')
      },
      (e) => setError(`Could not read saved data: ${message(e)}`),
    )
  }, [])

  /** Runs a change to storage, then re-reads it. False, with the reason shown, if it failed. */
  async function change(action: () => Promise<unknown>) {
    try {
      await action()
      setData(await loadData())
      setError('')
      return true
    } catch (e) {
      setError(`Not saved: ${message(e)}`)
      return false
    }
  }

  // Ratings update the screen directly instead of re-reading a season's worth of rows.
  async function record(sessionId: number, drillId: number, playerId: number, rating: Rating) {
    try {
      const attempt = await addAttempt(sessionId, drillId, playerId, rating)
      setData((d) => d && { ...d, attempts: [...d.attempts, attempt] })
      setError('')
    } catch (e) {
      setError(`Not saved: ${message(e)}`)
    }
  }

  async function undo(attemptId: number) {
    try {
      await deleteAttempt(attemptId)
      setData((d) => d && { ...d, attempts: d.attempts.filter((a) => a.id !== attemptId) })
      setError('')
    } catch (e) {
      setError(`Not saved: ${message(e)}`)
    }
  }

  async function end(session: Session) {
    if (!confirm('End this session? No more ratings can be added to it.')) return
    if (await change(() => endSession(session.id))) setScreen('home')
  }

  const open = data && openSession(data.sessions)
  const home = () => {
    setError('')
    setScreen('home')
  }

  return (
    <>
      {error && <div className="error" role="alert">{error}</div>}
      {!data ? null : screen === 'roster' ? (
        <Roster
          data={data}
          add={(name) => change(() => addPlayer(name))}
          rename={(id, name) => change(() => renamePlayer(id, name))}
          remove={(id) => change(() => removePlayer(id))}
          back={home}
        />
      ) : screen === 'history' ? (
        <History data={data} back={home} />
      ) : screen === 'collect' && open ? (
        <Collect
          key={open.id}
          data={data}
          session={open}
          record={(drillId, playerId, rating) => record(open.id, drillId, playerId, rating)}
          undo={undo}
          saveDrill={(drill, playerIds) =>
            change(() => (drill ? editDrill(drill.id, playerIds) : startDrill(open.id, playerIds)))
          }
          endDrill={(id) => change(() => endDrill(id))}
          end={() => end(open)}
          menu={home}
        />
      ) : (
        <Home
          data={data}
          start={async (type) => {
            if (await change(() => startSession(type))) setScreen('collect')
          }}
          resume={() => setScreen('collect')}
          end={end}
          roster={() => setScreen('roster')}
          history={() => setScreen('history')}
        />
      )}
    </>
  )
}
