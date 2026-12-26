import type { CSSProperties } from 'react'
import { COLUMNS, formatAverage, latest, type Player, type Rating } from './stats'

/**
 * Session average, name, one column per rating, cumulative average.
 * Without `pick` the table is read-only.
 */
export function StatsTable({ players, rated, cumulative, columns = COLUMNS, newest, picking, pick }: {
  players: Player[]
  /** This session's ratings, by player. */
  rated: Map<number, Rating[]>
  cumulative: Map<number, Rating[]>
  columns?: number
  /** Whose last rating to highlight. */
  newest?: number
  /** Whose rating popup is open. */
  picking?: number
  pick?: (player: Player, anchor: HTMLElement) => void
}) {
  const slots = Array.from({ length: columns }, (_, i) => i)

  return (
    <table style={{ '--columns': columns } as CSSProperties}>
      <colgroup>
        <col className="c-stat" />
        <col className="c-name" />
        {slots.map((i) => <col key={i} />)}
        <col className="c-stat" />
      </colgroup>
      <thead>
        <tr>
          <th className="session">Session</th>
          <th className="who">Player</th>
          {slots.map((i) => <th key={i}>{i + 1}</th>)}
          <th className="total">
            <span className="long">Cumulative</span>
            <span className="short">Cum.</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {players.map((p) => {
          const { earlier, shown } = latest(rated.get(p.id), columns)
          const label = (
            <>
              <span>{p.name}</span>
              {earlier > 0 && <small>+{earlier} earlier</small>}
            </>
          )
          return (
            <tr key={p.id} className={picking === p.id ? 'picking' : undefined}>
              <td className="session">{formatAverage(rated.get(p.id))}</td>
              <th className="who" scope="row">
                {pick ? (
                  <button className="name" onClick={(e) => pick(p, e.currentTarget)}>{label}</button>
                ) : (
                  <div className="name">{label}</div>
                )}
              </th>
              {slots.map((i) => (
                <td key={i} className={newest === p.id && i === shown.length - 1 ? 'newest' : undefined}>
                  {shown[i]}
                </td>
              ))}
              <td className="total">{formatAverage(cumulative.get(p.id))}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
