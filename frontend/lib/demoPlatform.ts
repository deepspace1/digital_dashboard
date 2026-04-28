export type Plan = 'monthly' | 'yearly'
export type PaymentStatus = 'pending' | 'paid'
export type WinnerStatus = 'pending' | 'paid'

export type Charity = {
  id: string
  name: string
  cause: string
  description: string
  imageUrl: string
  featured: boolean
  events: string[]
  raised: number
}

export type Score = {
  id: string
  score_date: string
  score_value: number
}

export type Winner = {
  id: string
  matchType: 3 | 4 | 5
  amount: number
  status: WinnerStatus
  proofName?: string
}

export type Draw = {
  id: string
  drawDate: string
  published: boolean
  numbers: number[]
  jackpot: number
  entries: number
}

export type AppState = {
  profile: {
    fullName: string
    email: string
    role: 'subscriber' | 'admin'
  }
  subscription: {
    plan: Plan
    status: 'active' | 'past_due' | 'canceled' | 'expired'
    renewalDate: string
    paymentStatus: PaymentStatus
  }
  selectedCharityId: string
  charityPercentage: number
  scores: Score[]
  charities: Charity[]
  draws: Draw[]
  winnings: Winner[]
  users: Array<{
    id: string
    name: string
    email: string
    plan: Plan
    status: string
    scores: number
  }>
}

const storageKey = 'digital-horses-platform-state'

export const initialState: AppState = {
  profile: {
    fullName: 'Demo Subscriber',
    email: 'omg@gmail.com',
    role: 'subscriber',
  },
  subscription: {
    plan: 'monthly',
    status: 'active',
    renewalDate: '2026-05-27',
    paymentStatus: 'paid',
  },
  selectedCharityId: 'fairway-futures',
  charityPercentage: 10,
  scores: [
    { id: 'score-1', score_date: '2026-04-24', score_value: 34 },
    { id: 'score-2', score_date: '2026-04-18', score_value: 31 },
    { id: 'score-3', score_date: '2026-04-12', score_value: 35 },
    { id: 'score-4', score_date: '2026-04-06', score_value: 29 },
    { id: 'score-5', score_date: '2026-04-01', score_value: 32 },
  ],
  charities: [
    {
      id: 'fairway-futures',
      name: 'Fairway Futures',
      cause: 'Youth sport access',
      description: 'Coaching, transport, and starter equipment for young players who would otherwise be priced out.',
      imageUrl: 'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?auto=format&fit=crop&w=1200&q=80',
      featured: true,
      events: ['Junior clinic weekend', 'Community putting challenge'],
      raised: 12840,
    },
    {
      id: 'green-hope',
      name: 'Green Hope Foundation',
      cause: 'Mental health',
      description: 'Community mental health support funded through sport, coaching circles, and local outreach.',
      imageUrl: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80',
      featured: false,
      events: ['Sunrise support walk', 'Peer coaching night'],
      raised: 9650,
    },
    {
      id: 'open-hands',
      name: 'Open Hands Relief',
      cause: 'Emergency aid',
      description: 'Practical relief grants for families hit by sudden hardship, delivered through verified local partners.',
      imageUrl: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=80',
      featured: false,
      events: ['Volunteer packing day', 'Monthly relief drive'],
      raised: 7420,
    },
  ],
  draws: [
    {
      id: 'draw-apr',
      drawDate: '2026-04-30',
      published: true,
      numbers: [4, 11, 18, 23, 41],
      jackpot: 4200,
      entries: 184,
    },
    {
      id: 'draw-may',
      drawDate: '2026-05-31',
      published: false,
      numbers: [7, 14, 22, 33, 39],
      jackpot: 5800,
      entries: 231,
    },
  ],
  winnings: [
    {
      id: 'win-1',
      matchType: 3,
      amount: 120,
      status: 'pending',
    },
  ],
  users: [
    { id: 'u1', name: 'Demo Subscriber', email: 'omg@gmail.com', plan: 'monthly', status: 'active', scores: 5 },
    { id: 'u2', name: 'Asha Martin', email: 'asha@example.com', plan: 'yearly', status: 'active', scores: 5 },
    { id: 'u3', name: 'Neil Carter', email: 'neil@example.com', plan: 'monthly', status: 'past_due', scores: 3 },
  ],
}

export function getPlatformState(): AppState {
  if (typeof window === 'undefined') return initialState

  const stored = window.localStorage.getItem(storageKey)
  if (!stored) {
    savePlatformState(initialState)
    return initialState
  }

  try {
    return JSON.parse(stored) as AppState
  } catch {
    savePlatformState(initialState)
    return initialState
  }
}

export function savePlatformState(state: AppState) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(storageKey, JSON.stringify(state))
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function getSelectedCharity(state: AppState) {
  return state.charities.find(charity => charity.id === state.selectedCharityId) ?? state.charities[0]
}

export function getPrizePool(state: AppState) {
  const monthlyValue = state.subscription.plan === 'yearly' ? 149 / 12 : 19
  return Math.round((state.users.length * monthlyValue * 0.58) + state.draws[0].jackpot)
}

export function getDonationTotal(state: AppState) {
  const monthlyValue = state.subscription.plan === 'yearly' ? 149 / 12 : 19
  return Math.round(state.users.length * monthlyValue * (state.charityPercentage / 100))
}

export function upsertScore(state: AppState, score: Omit<Score, 'id'> & { id?: string }) {
  if (score.score_value < 1 || score.score_value > 45) {
    throw new Error('Score must be between 1 and 45')
  }

  const duplicate = state.scores.find(item => item.score_date === score.score_date && item.id !== score.id)
  if (duplicate) {
    throw new Error('Only one score per date is allowed.')
  }

  const scores = score.id
    ? state.scores.map(item => item.id === score.id ? { ...item, ...score } as Score : item)
    : [{ id: `score-${Date.now()}`, ...score }, ...state.scores]

  return {
    ...state,
    scores: scores.sort((a, b) => b.score_date.localeCompare(a.score_date)).slice(0, 5),
  }
}

export function deletePlatformScore(state: AppState, id: string) {
  return {
    ...state,
    scores: state.scores.filter(score => score.id !== id),
  }
}

export function runDrawSimulation(state: AppState) {
  const numbers = Array.from({ length: 45 }, (_, index) => index + 1)
    .sort(() => Math.random() - 0.5)
    .slice(0, 5)
    .sort((a, b) => a - b)

  const draw: Draw = {
    id: `draw-${Date.now()}`,
    drawDate: new Date().toISOString().slice(0, 10),
    published: false,
    numbers,
    jackpot: getPrizePool(state),
    entries: state.users.length * 58,
  }

  const matched = Math.max(3, Math.min(5, Math.round(state.scores.reduce((total, score) => total + score.score_value, 0) / 34)))
  const amount = matched === 5 ? draw.jackpot * 0.4 : matched === 4 ? draw.jackpot * 0.35 : draw.jackpot * 0.25

  return {
    ...state,
    draws: [draw, ...state.draws],
    winnings: [
      {
        id: `win-${Date.now()}`,
        matchType: matched as 3 | 4 | 5,
        amount: Math.round(amount),
        status: 'pending' as const,
      },
      ...state.winnings,
    ],
  }
}
