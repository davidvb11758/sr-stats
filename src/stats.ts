// The data model and every rule about it. No screen or storage code here.

export type Rating = 0 | 1 | 2 | 3
export type SessionType = 'game' | 'practice'

export interface Player { id: number; name: string; removed: boolean }
export interface Session { id: number; type: SessionType; startedAt: number; endedAt: number | null }
/** The players being worked with for part of a session, in the order chosen for the screen. */
export interface Drill {
  id: number
  sessionId: number
  startedAt: number
  endedAt: number | null
  playerIds: number[]
}
/** `drillId` is missing only on ratings recorded before drills existed. */
export interface Attempt {
  id: number
  sessionId: number
  drillId?: number
  playerId: number
  rating: Rating
  at: number
}

export const RATINGS: Rating[] = [3, 2, 1, 0]
export const COLUMNS = 20

export const typeLabel = (type: SessionType) => (type === 'game' ? 'Game' : 'Practice')

export const formatStart = (ms: number) =>
  new Date(ms).toLocaleString('en-US', {
    month: 'numeric', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  })

/** Each player's ratings, in the order they were recorded. */
export function ratingsByPlayer(attempts: Attempt[]): Map<number, Rating[]> {
  const map = new Map<number, Rating[]>()
  for (const a of attempts) {
    const list = map.get(a.playerId)
    if (list) list.push(a.rating)
    else map.set(a.playerId, [a.rating])
  }
  return map
}

/** Average in whole hundredths (267 = 2.67), rounding half up. Null with no attempts. */
export function hundredths(ratings: Rating[] = []): number | null {
  if (!ratings.length) return null
  const points = ratings.reduce<number>((sum, r) => sum + r, 0)
  return Math.round((points * 100) / ratings.length)
}

export function formatAverage(ratings?: Rating[]): string {
  const value = hundredths(ratings)
  return value === null ? '—' : (value / 100).toFixed(2)
}

/** The ratings that fit in the table, and how many older ones are scrolled off. */
export function latest(ratings: Rating[] = [], columns = COLUMNS) {
  const earlier = Math.max(0, ratings.length - columns)
  return { earlier, shown: ratings.slice(earlier) }
}

/** Columns a past session needs so that none of its ratings are left out. */
export const columnsNeeded = (rated: Map<number, Rating[]>) =>
  Math.max(COLUMNS, ...[...rated.values()].map((r) => r.length))

export const alphabetical = (players: Player[]) =>
  [...players].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }))

/** A drill's rows, in the chosen order. Anyone since removed from the roster drops out. */
export function drillPlayers(drill: Drill, players: Player[]): Player[] {
  const byId = new Map(players.map((p) => [p.id, p]))
  return drill.playerIds.flatMap((id) => {
    const p = byId.get(id)
    return p && !p.removed ? [p] : []
  })
}

/** Everyone on the roster A–Z, plus anyone since removed who has ratings to show. */
export const fullRoster = (players: Player[], rated: Map<number, Rating[]>) =>
  alphabetical(players.filter((p) => !p.removed || rated.has(p.id)))

/** `ids` with `id` moved so that it sits at position `index`. */
export function moveTo(ids: number[], id: number, index: number): number[] {
  const rest = ids.filter((other) => other !== id)
  rest.splice(Math.max(0, index), 0, id)
  return rest
}

/** The ratings that existed by the end of a session: what "cumulative" meant at the time. */
export const upToSession = (attempts: Attempt[], sessionId: number) =>
  attempts.filter((a) => a.sessionId <= sessionId)

export const cleanName = (name: string) => name.trim().replace(/\s+/g, ' ')
export const sameName = (a: string, b: string) => cleanName(a).toLowerCase() === cleanName(b).toLowerCase()

/** Why `name` cannot be used, given the players it must not clash with. Null if it can. */
export function nameProblem(name: string, others: Player[]): string | null {
  if (!cleanName(name)) return 'Enter a name.'
  const clash = others.find((p) => sameName(p.name, name))
  if (!clash) return null
  return clash.removed
    ? `${clash.name} belongs to a removed player. Add that name to bring them back.`
    : `${clash.name} is already on the roster.`
}

const pad = (n: number) => String(n).padStart(2, '0')

export const isoDate = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function cell(value: string | number) {
  let s = String(value)
  // A spreadsheet would run text starting with these as a formula.
  if (/^[=+\-@]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
}

/** One row per serve-receive attempt: everything needed to recompute the stats. */
export function toCsv(players: Player[], sessions: Session[], drills: Drill[], attempts: Attempt[]): string {
  const names = new Map(players.map((p) => [p.id, p.name]))
  const byId = new Map(sessions.map((s) => [s.id, s]))

  // Drills are numbered from 1 within each session.
  const drillNumbers = new Map<number, number>()
  const drillCounts = new Map<number, number>()
  for (const d of [...drills].sort((a, b) => a.id - b.id)) {
    const n = (drillCounts.get(d.sessionId) ?? 0) + 1
    drillCounts.set(d.sessionId, n)
    drillNumbers.set(d.id, n)
  }

  const counts = new Map<string, number>()
  const rows: (string | number)[][] = [['Session', 'Date', 'Time', 'Type', 'Drill', 'Player', 'Attempt', 'Rating']]
  for (const a of attempts) {
    const s = byId.get(a.sessionId)
    if (!s) continue
    const key = `${a.sessionId}/${a.playerId}`
    const n = (counts.get(key) ?? 0) + 1
    counts.set(key, n)
    const start = new Date(s.startedAt)
    rows.push([
      s.id,
      isoDate(s.startedAt),
      `${pad(start.getHours())}:${pad(start.getMinutes())}`,
      typeLabel(s.type),
      drillNumbers.get(a.drillId ?? 0) ?? '',
      names.get(a.playerId) ?? '',
      n,
      a.rating,
    ])
  }
  return rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}
