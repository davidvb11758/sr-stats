import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { alphabetical, moveTo, type Player } from './stats'

/** How close to the top or bottom of the list a drag has to be to scroll it. */
const EDGE = 36

/** The Drill popup: choose who is in the drill and drag them into screen order. */
export function DrillPicker({ players, initial, editing, begin, cancel }: {
  /** The current roster. */
  players: Player[]
  /** Who to start with, in order. */
  initial: number[]
  editing: boolean
  begin: (playerIds: number[]) => void
  cancel: () => void
}) {
  const byId = new Map(players.map((p) => [p.id, p]))
  const [lineup, setLineup] = useState(() => initial.filter((id) => byId.has(id)))
  const [dragged, setDragged] = useState<number>()
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const pointerY = useRef(0)
  const bench = alphabetical(players.filter((p) => !lineup.includes(p.id)))

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  /** Moves the dragged name to the slot under the finger. */
  function follow(id: number) {
    const slot = [...list.current!.querySelectorAll('li')].filter((li) => {
      if (Number(li.dataset.id) === id) return false
      const box = li.getBoundingClientRect()
      return box.top + box.height / 2 < pointerY.current
    }).length
    setLineup((current) => moveTo(current, id, slot))
  }

  // Holding a name at the edge of a long list scrolls it.
  useEffect(() => {
    if (dragged === undefined) return
    const scroller = list.current!.parentElement!
    const timer = setInterval(() => {
      const box = scroller.getBoundingClientRect()
      const step = pointerY.current < box.top + EDGE ? -10 : pointerY.current > box.bottom - EDGE ? 10 : 0
      if (!step) return
      scroller.scrollTop += step
      follow(dragged)
    }, 30)
    return () => clearInterval(timer)
  }, [dragged])

  function grab(e: PointerEvent, id: number) {
    e.preventDefault()
    // The list captures the pointer, not the handle: the handle's row moves during the drag.
    list.current!.setPointerCapture(e.pointerId)
    pointerY.current = e.clientY
    setDragged(id)
  }

  function nudge(e: KeyboardEvent, id: number, index: number) {
    const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (!by) return
    e.preventDefault()
    setLineup(moveTo(lineup, id, index + by))
  }

  const drop = () => setDragged(undefined)

  return (
    <dialog
      ref={dialog}
      className="picker"
      aria-labelledby="drill-title"
      onCancel={(e) => {
        e.preventDefault()
        cancel()
      }}
    >
      <header>
        <h2 id="drill-title">{editing ? 'Edit Drill' : 'New Drill'}</h2>
        <p className="muted">Tap names to add them. Drag ≡ to set the screen order.</p>
      </header>

      <div className="columns">
        <section aria-label="In drill">
          <div className="column-head">
            <h3>In drill ({lineup.length})</h3>
            <button disabled={!lineup.length} onClick={() => setLineup([])}>Clear</button>
          </div>
          <div className="column">
            <ol
              ref={list}
              onPointerMove={(e) => {
                if (dragged === undefined) return
                pointerY.current = e.clientY
                follow(dragged)
              }}
              onPointerUp={drop}
              onPointerCancel={drop}
              onLostPointerCapture={(e) => e.target === e.currentTarget && drop()}
            >
              {lineup.map((id, i) => {
                const { name } = byId.get(id)!
                return (
                  <li key={id} data-id={id} className={dragged === id ? 'dragged' : undefined}>
                    <button
                      className="handle"
                      aria-label={`Move ${name}`}
                      onPointerDown={(e) => grab(e, id)}
                      onKeyDown={(e) => nudge(e, id, i)}
                    >
                      ≡
                    </button>
                    <span>{name}</span>
                    <button
                      className="remove"
                      aria-label={`Take ${name} out`}
                      onClick={() => setLineup(lineup.filter((other) => other !== id))}
                    >
                      ✕
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>

        <section aria-label="Not in drill">
          <div className="column-head">
            <h3>Not in drill ({bench.length})</h3>
            <button disabled={!bench.length} onClick={() => setLineup([...lineup, ...bench.map((p) => p.id)])}>
              Add all
            </button>
          </div>
          <div className="column">
            <ul>
              {bench.map((p) => (
                <li key={p.id}>
                  <button onClick={() => setLineup([...lineup, p.id])}>+ {p.name}</button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <footer>
        <button onClick={cancel}>Cancel</button>
        <button className="primary" disabled={!lineup.length} onClick={() => begin(lineup)}>Begin</button>
      </footer>
    </dialog>
  )
}
