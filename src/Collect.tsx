import { useEffect, useRef, useState } from 'react'
import type { Data } from './db'
import { DrillPicker } from './DrillPicker'
import { RatingPopup } from './RatingPopup'
import { StatsTable } from './StatsTable'
import {
  drillPlayers, formatStart, fullRoster, ratingsByPlayer, typeLabel,
  type Drill, type Player, type Rating, type Session,
} from './stats'

export function Collect({ data, session, record, undo, saveDrill, endDrill, end, menu }: {
  data: Data
  session: Session
  record: (drillId: number, playerId: number, rating: Rating) => void
  undo: (attemptId: number) => void
  /** Changes the running drill, or starts one when `drill` is missing. */
  saveDrill: (drill: Drill | undefined, playerIds: number[]) => void
  endDrill: (drillId: number) => void
  end: () => void
  menu: () => void
}) {
  const drills = data.drills.filter((d) => d.sessionId === session.id)
  const drill = drills.find((d) => d.endedAt === null)
  // A session that has had no drill yet opens straight into choosing one.
  const [choosing, setChoosing] = useState(drills.length === 0)
  const [picking, setPicking] = useState<{ player: Player; anchor: HTMLElement }>()
  const sheet = useRef<HTMLDivElement>(null)

  const inSession = data.attempts.filter((a) => a.sessionId === session.id)
  const today = ratingsByPlayer(inSession)
  // With a drill running: its players, in the chosen order. Otherwise: everyone, read-only.
  const players = drill ? drillPlayers(drill, data.players) : fullRoster(data.players, today)
  const last = inSession.at(-1)
  const lastName = last && data.players.find((p) => p.id === last.playerId)?.name

  // On a narrow screen, bring the rating just entered into view.
  useEffect(() => {
    sheet.current?.querySelector('td.newest')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [last?.id])

  return (
    <main className="collect">
      <header className="bar">
        <button onClick={menu}>Menu</button>
        <div className="title">
          <h1>{typeLabel(session.type)} · {formatStart(session.startedAt)}</h1>
          <p>{drill ? `Drill ${drills.length} · ${players.length} players` : 'Full roster · read-only'}</p>
        </div>
        <div className="actions">
          {drill ? (
            <>
              <button className="undo" disabled={!last} onClick={() => last && undo(last.id)}>
                {last ? `Undo ${lastName} ${last.rating}` : 'Undo'}
              </button>
              <button onClick={() => setChoosing(true)}>Edit Drill</button>
              <button onClick={() => endDrill(drill.id)}>End Drill</button>
            </>
          ) : (
            <button className="primary" onClick={() => setChoosing(true)}>New Drill</button>
          )}
          <button className="danger" onClick={end}>End session</button>
        </div>
      </header>

      <div className="sheet" ref={sheet}>
        <StatsTable
          players={players}
          rated={today}
          cumulative={ratingsByPlayer(data.attempts)}
          newest={last?.playerId}
          picking={picking?.player.id}
          pick={drill ? (player, anchor) => setPicking({ player, anchor }) : undefined}
        />
      </div>

      {picking && drill && (
        <RatingPopup
          name={picking.player.name}
          anchor={picking.anchor}
          cancel={() => setPicking(undefined)}
          pick={(rating) => {
            // Close first, so a double tap cannot record twice.
            setPicking(undefined)
            record(drill.id, picking.player.id, rating)
          }}
        />
      )}

      {choosing && (
        <DrillPicker
          players={data.players.filter((p) => !p.removed)}
          // A new drill starts from the last one used.
          initial={drill?.playerIds ?? data.drills.at(-1)?.playerIds ?? []}
          editing={!!drill}
          cancel={() => setChoosing(false)}
          begin={(playerIds) => {
            setChoosing(false)
            saveDrill(drill, playerIds)
          }}
        />
      )}
    </main>
  )
}
