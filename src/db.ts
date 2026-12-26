import Dexie, { type EntityTable } from 'dexie'
import {
  cleanName, nameProblem, sameName,
  type Attempt, type Drill, type Player, type Rating, type Session, type SessionType,
} from './stats'

const db = new Dexie('sr-stats') as Dexie & {
  players: EntityTable<Player, 'id'>
  sessions: EntityTable<Session, 'id'>
  drills: EntityTable<Drill, 'id'>
  attempts: EntityTable<Attempt, 'id'>
}
db.version(1).stores({ players: '++id', sessions: '++id', attempts: '++id, sessionId, playerId' })
// Version 2 adds drills. Players, sessions and ratings saved by version 1 carry over as they are.
db.version(2).stores({ drills: '++id, sessionId' })

export interface Data { players: Player[]; sessions: Session[]; drills: Drill[]; attempts: Attempt[] }

export const openSession = (sessions: Session[]) => sessions.find((s) => s.endedAt === null)

export async function loadData(): Promise<Data> {
  const [players, sessions, drills, attempts] = await Promise.all([
    db.players.toArray(), db.sessions.toArray(), db.drills.toArray(), db.attempts.toArray(),
  ])
  return { players, sessions, drills, attempts }
}

/** Adds a player, or brings back a removed one of the same name along with their history. */
export function addPlayer(input: string) {
  return db.transaction('rw', db.players, async () => {
    const name = cleanName(input)
    const players = await db.players.toArray()
    const problem = nameProblem(name, players.filter((p) => !p.removed))
    if (problem) throw new Error(problem)

    const gone = players.find((p) => p.removed && sameName(p.name, name))
    if (gone) await db.players.update(gone.id, { name, removed: false })
    else await db.players.add({ name, removed: false })
  })
}

export function renamePlayer(id: number, input: string) {
  return db.transaction('rw', db.players, async () => {
    const others = (await db.players.toArray()).filter((p) => p.id !== id)
    const problem = nameProblem(input, others)
    if (problem) throw new Error(problem)
    await db.players.update(id, { name: cleanName(input) })
  })
}

/** Takes a player off the roster. Anyone with ratings is kept, hidden, so history survives. */
export function removePlayer(id: number) {
  return db.transaction('rw', db.players, db.attempts, async () => {
    if (await db.attempts.where('playerId').equals(id).count()) {
      await db.players.update(id, { removed: true })
    } else {
      await db.players.delete(id)
    }
  })
}

/** Starts a session stamped with the device clock. Does nothing if one is already open. */
export function startSession(type: SessionType) {
  return db.transaction('rw', db.sessions, async () => {
    if (openSession(await db.sessions.toArray())) return
    await db.sessions.add({ type, startedAt: Date.now(), endedAt: null })
  })
}

const endOpenDrills = (sessionId: number) =>
  db.drills
    .where('sessionId')
    .equals(sessionId)
    .filter((d) => d.endedAt === null)
    .modify({ endedAt: Date.now() })

export function endSession(id: number) {
  return db.transaction('rw', db.sessions, db.drills, async () => {
    await endOpenDrills(id)
    await db.sessions.update(id, { endedAt: Date.now() })
  })
}

export function startDrill(sessionId: number, playerIds: number[]) {
  return db.transaction('rw', db.drills, async () => {
    await endOpenDrills(sessionId)
    await db.drills.add({ sessionId, playerIds, startedAt: Date.now(), endedAt: null })
  })
}

export async function editDrill(id: number, playerIds: number[]) {
  await db.drills.update(id, { playerIds })
}

export async function endDrill(id: number) {
  await db.drills.update(id, { endedAt: Date.now() })
}

export async function addAttempt(
  sessionId: number, drillId: number, playerId: number, rating: Rating,
): Promise<Attempt> {
  const attempt = { sessionId, drillId, playerId, rating, at: Date.now() }
  const id = await db.attempts.add(attempt)
  return { ...attempt, id }
}

export async function deleteAttempt(id: number) {
  await db.attempts.delete(id)
}

/** Ask the browser not to evict our data when the device runs low on space. */
export function requestPersistence() {
  navigator.storage?.persist?.().catch(() => {})
}
