import { useRef, useState, type FormEvent } from 'react'
import type { Data } from './db'
import { alphabetical, formatAverage, ratingsByPlayer, type Player } from './stats'

export function Roster({ data, add, rename, remove, back }: {
  data: Data
  add: (name: string) => Promise<boolean>
  rename: (id: number, name: string) => Promise<boolean>
  remove: (id: number) => Promise<boolean>
  back: () => void
}) {
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: number; name: string }>()
  const input = useRef<HTMLInputElement>(null)
  const history = ratingsByPlayer(data.attempts)
  const players = alphabetical(data.players.filter((p) => !p.removed))

  async function submit(e: FormEvent) {
    e.preventDefault()
    // Stay in the box so a whole team can be typed in one after another.
    input.current?.focus()
    if (await add(name)) setName('')
  }

  async function saveName(e: FormEvent) {
    e.preventDefault()
    if (editing && (await rename(editing.id, editing.name))) setEditing(undefined)
  }

  function confirmRemove(p: Player) {
    if (confirm(`Remove ${p.name} from the roster? Any recorded ratings are kept.`)) remove(p.id)
  }

  return (
    <main className="page">
      <header className="row spread">
        <h1>Roster</h1>
        <button onClick={back}>Done</button>
      </header>

      <form onSubmit={submit} className="row">
        <input
          ref={input}
          className="grow"
          aria-label="Player name"
          placeholder="Player name, e.g. David R"
          maxLength={30}
          autoComplete="off"
          autoCapitalize="words"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="primary" disabled={!name.trim()}>Add player</button>
      </form>

      {players.length === 0 ? (
        <p className="muted">No players yet.</p>
      ) : (
        <table className="roster">
          <thead>
            <tr><th>Player</th><th>Attempts</th><th>Average</th><th aria-label="Actions" /></tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <tr key={p.id}>
                {editing?.id === p.id ? (
                  <td colSpan={4}>
                    <form onSubmit={saveName} className="row">
                      <input
                        className="grow"
                        aria-label={`New name for ${p.name}`}
                        maxLength={30}
                        autoFocus
                        value={editing.name}
                        onChange={(e) => setEditing({ id: p.id, name: e.target.value })}
                      />
                      <button className="primary">Save</button>
                      <button type="button" onClick={() => setEditing(undefined)}>Cancel</button>
                    </form>
                  </td>
                ) : (
                  <>
                    <td>{p.name}</td>
                    <td>{history.get(p.id)?.length ?? 0}</td>
                    <td>{formatAverage(history.get(p.id))}</td>
                    <td>
                      <div className="row end">
                        <button onClick={() => setEditing({ id: p.id, name: p.name })}>Rename</button>
                        <button className="danger" onClick={() => confirmRemove(p)}>Remove</button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}
