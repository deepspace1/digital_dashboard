type DemoScore = {
  id: string
  score_date: string
  score_value: number
}

const demoScoresKey = 'digital-horses-demo-scores'

const initialScores: DemoScore[] = [
  { id: 'demo-score-1', score_date: '2026-04-24', score_value: 34 },
  { id: 'demo-score-2', score_date: '2026-04-18', score_value: 31 },
  { id: 'demo-score-3', score_date: '2026-04-12', score_value: 35 },
]

function readScores() {
  if (typeof window === 'undefined') return initialScores

  const stored = window.localStorage.getItem(demoScoresKey)
  if (!stored) {
    window.localStorage.setItem(demoScoresKey, JSON.stringify(initialScores))
    return initialScores
  }

  try {
    return JSON.parse(stored) as DemoScore[]
  } catch {
    return initialScores
  }
}

function writeScores(scores: DemoScore[]) {
  window.localStorage.setItem(demoScoresKey, JSON.stringify(scores))
}

export async function getDemoScores() {
  return readScores().sort((a, b) => b.score_date.localeCompare(a.score_date))
}

export async function addDemoScore(score_date: string, score_value: number) {
  if (score_value < 1 || score_value > 45) throw new Error('Score must be between 1 and 45')

  const scores = readScores()
  if (scores.some(score => score.score_date === score_date)) {
    throw new Error('A score for this date already exists. Edit or delete it instead.')
  }

  const nextScores = [
    { id: `demo-score-${Date.now()}`, score_date, score_value },
    ...scores,
  ]
    .sort((a, b) => b.score_date.localeCompare(a.score_date))
    .slice(0, 5)

  writeScores(nextScores)
  return nextScores
}

export async function updateDemoScore(id: string, score_value: number) {
  if (score_value < 1 || score_value > 45) throw new Error('Score must be between 1 and 45')
  const nextScores = readScores().map(score => (
    score.id === id ? { ...score, score_value } : score
  ))
  writeScores(nextScores)
  return nextScores
}

export async function deleteDemoScore(id: string) {
  const nextScores = readScores().filter(score => score.id !== id)
  writeScores(nextScores)
  return nextScores
}
