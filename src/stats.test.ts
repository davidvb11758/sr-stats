import { describe, expect, it } from 'vitest'
import {
  alphabetical, columnsNeeded, drillPlayers, formatAverage, fullRoster, latest, moveTo, nameProblem,
  ratingsByPlayer, toCsv, upToSession,
  type Attempt, type Drill, type Player, type Rating, type Session,
} from './stats'

const player = (id: number, name: string, removed = false): Player => ({ id, name, removed })
const attempts = (...list: [sessionId: number, playerId: number, rating: Rating, drillId?: number][]): Attempt[] =>
  list.map(([sessionId, playerId, rating, drillId], i) => ({ id: i + 1, sessionId, playerId, rating, drillId, at: 0 }))
const drill = (id: number, sessionId: number, playerIds: number[]): Drill =>
  ({ id, sessionId, playerIds, startedAt: 0, endedAt: null })

describe('averages', () => {
  it('shows a dash, not zero, before the first attempt', () => {
    expect(formatAverage([])).toBe('—')
    expect(formatAverage(undefined)).toBe('—')
    expect(formatAverage([0])).toBe('0.00')
  })

  it('rounds to two decimals, half up', () => {
    expect(formatAverage([3, 3, 2])).toBe('2.67')
    // 107 points over 40 attempts is exactly 2.675
    const ratings: Rating[] = [...Array<Rating>(27).fill(3), ...Array<Rating>(13).fill(2)]
    expect(formatAverage(ratings)).toBe('2.68')
  })

  it('is total points over total attempts, not an average of session averages', () => {
    const all = attempts([1, 7, 3], ...Array(9).fill([2, 7, 1]))
    expect(formatAverage(ratingsByPlayer(all).get(7))).toBe('1.20')
  })

  it('can be taken as of an earlier session', () => {
    const all = attempts([1, 7, 3], [2, 7, 1], [3, 7, 0])
    expect(formatAverage(ratingsByPlayer(upToSession(all, 2)).get(7))).toBe('2.00')
  })
})

describe('who is on screen', () => {
  const players = [player(1, 'Zoe'), player(2, 'david J'), player(3, 'David R'), player(4, 'Ann', true)]

  it('lists a drill in the chosen order, without removed or unknown players', () => {
    expect(drillPlayers(drill(1, 1, [3, 4, 99, 1]), players).map((p) => p.name)).toEqual(['David R', 'Zoe'])
  })

  it('lists the full roster A-Z, ignoring case', () => {
    expect(alphabetical(players).map((p) => p.name)).toEqual(['Ann', 'david J', 'David R', 'Zoe'])
  })

  it('keeps a removed player in the full roster only if they have ratings', () => {
    expect(fullRoster(players, new Map()).map((p) => p.id)).toEqual([2, 3, 1])
    expect(fullRoster(players, new Map([[4, [1] as Rating[]]])).map((p) => p.id)).toEqual([4, 2, 3, 1])
  })

  it('moves a name to a new position', () => {
    expect(moveTo([1, 2, 3, 4], 1, 2)).toEqual([2, 3, 1, 4])
    expect(moveTo([1, 2, 3, 4], 4, 0)).toEqual([4, 1, 2, 3])
    expect(moveTo([1, 2, 3, 4], 2, 9)).toEqual([1, 3, 4, 2])
    expect(moveTo([1, 2, 3, 4], 3, -1)).toEqual([3, 1, 2, 4])
  })
})

describe('the rating columns', () => {
  it('shows all of up to 20 ratings', () => {
    expect(latest(Array<Rating>(20).fill(1))).toMatchObject({ earlier: 0, shown: Array(20).fill(1) })
  })

  it('shows the latest 20 and counts the rest', () => {
    const ratings: Rating[] = [0, 0, ...Array<Rating>(19).fill(2), 3]
    const { earlier, shown } = latest(ratings)
    expect(earlier).toBe(2)
    expect(shown).toHaveLength(20)
    expect(shown[0]).toBe(2)
    expect(shown[19]).toBe(3)
  })

  it('widens for a past session so nothing is hidden', () => {
    expect(columnsNeeded(new Map())).toBe(20)
    expect(columnsNeeded(new Map([[1, Array<Rating>(27).fill(2)]]))).toBe(27)
  })
})

describe('names', () => {
  const others = [player(1, 'David R'), player(2, 'Sam', true)]

  it('rejects blanks and repeats, ignoring case and spacing', () => {
    expect(nameProblem('   ', others)).toBe('Enter a name.')
    expect(nameProblem('  david   r ', others)).toBe('David R is already on the roster.')
    expect(nameProblem('sam', others)).toContain('removed player')
    expect(nameProblem('David J', others)).toBeNull()
  })
})

describe('CSV export', () => {
  it('has one row per attempt, numbered per player and session, with the drill number', () => {
    const startedAt = new Date(2026, 11, 25, 14, 0).getTime()
    const sessions: Session[] = [{ id: 2, type: 'practice', startedAt, endedAt: null }]
    const csv = toCsv(
      [player(1, 'Smith, Jo'), player(2, '=cmd')],
      sessions,
      [drill(8, 2, [1]), drill(5, 2, [1])],
      attempts([2, 1, 3, 5], [2, 2, 0], [2, 1, 2, 8]),
    )
    expect(csv).toBe(
      'Session,Date,Time,Type,Drill,Player,Attempt,Rating\r\n' +
      '2,2026-12-25,14:00,Practice,1,"Smith, Jo",1,3\r\n' +
      "2,2026-12-25,14:00,Practice,,'=cmd,1,0\r\n" +
      '2,2026-12-25,14:00,Practice,2,"Smith, Jo",2,2\r\n',
    )
  })
})
