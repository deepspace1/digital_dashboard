import {
  AppState,
  Charity,
  Draw,
  Plan,
  Score,
  Winner,
  deletePlatformScore,
  formatCurrency,
  getDonationTotal,
  getPrizePool,
  getSelectedCharity as getSelectedCharityFromState,
  runDrawSimulation as demoRunDrawSimulation,
  upsertScore,
} from './demoPlatform'
import { demoCredentials, demoUser, isDemoCredentials, signOutDemoUser } from './demoAuth'

type Session = {
  token: string
  user: typeof demoUser
}

type Payment = {
  id: string
  amount: number
  status: 'pending' | 'paid' | 'failed' | 'refunded'
}

type Notification = {
  id: string
  type: 'signup' | 'subscription' | 'draw' | 'winner' | 'password'
  message: string
}

function nextDate(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function id(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 10000)}`
}

function demoSession(): Session {
  return {
    token: `demo-jwt-${Date.now()}`,
    user: demoUser,
  }
}

export function registerUser(
  state: AppState,
  input: { email: string; password: string; fullName: string; charityId: string; plan: Plan },
) {
  const user = {
    id: id('user'),
    name: input.fullName,
    email: input.email,
    plan: input.plan,
    status: 'active',
    scores: 0,
  }

  return {
    state: {
      ...createSubscription(state, input.plan).state,
      profile: { ...state.profile, fullName: input.fullName, email: input.email },
      selectedCharityId: input.charityId,
      users: [user, ...state.users],
    },
    session: demoSession(),
    notification: sendSignupConfirmationEmail(input.email),
  }
}

export function loginUser(email: string, password: string) {
  if (!isDemoCredentials(email, password)) {
    throw new Error('Invalid login credentials')
  }

  return demoSession()
}

export function logoutUser() {
  signOutDemoUser()
  return { ok: true }
}

export function resetPassword(email: string) {
  return sendNotification('password', `Password reset link prepared for ${email}.`)
}

export function verifyEmail(email: string) {
  return sendNotification('signup', `${email} marked as verified in demo mode.`)
}

export function checkSubscriptionStatus(state: AppState) {
  const expired = new Date(state.subscription.renewalDate) < new Date()
  return expired ? 'expired' : state.subscription.status
}

export function authorizeUserRole(state: AppState, role: 'subscriber' | 'admin') {
  if (state.profile.role !== role && state.profile.role !== 'admin') {
    throw new Error('You are not allowed to access this area.')
  }

  return true
}

export function createSubscription(state: AppState, plan: Plan) {
  const amount = plan === 'yearly' ? 149 : 19
  const payment = processPayment(amount)

  return {
    state: {
      ...state,
      subscription: {
        plan,
        status: 'active' as const,
        renewalDate: nextDate(plan === 'yearly' ? 365 : 30),
        paymentStatus: payment.status === 'paid' ? 'paid' as const : 'pending' as const,
      },
    },
    payment,
    notification: sendSubscriptionUpdateEmail(`Subscription created: ${plan}`),
  }
}

export function cancelSubscription(state: AppState) {
  return {
    ...state,
    subscription: {
      ...state.subscription,
      status: 'canceled' as const,
    },
  }
}

export function renewSubscription(state: AppState) {
  return {
    ...state,
    subscription: {
      ...state.subscription,
      status: 'active' as const,
      renewalDate: nextDate(state.subscription.plan === 'yearly' ? 365 : 30),
      paymentStatus: 'paid' as const,
    },
  }
}

export function updateSubscriptionPlan(state: AppState, plan: Plan) {
  return createSubscription(state, plan).state
}

export function processPayment(amount: number): Payment {
  return {
    id: id('pay'),
    amount,
    status: amount > 0 ? 'paid' : 'failed',
  }
}

export function handlePaymentWebhook(state: AppState, payment: Payment) {
  return {
    ...state,
    subscription: {
      ...state.subscription,
      paymentStatus: payment.status === 'paid' ? 'paid' as const : 'pending' as const,
    },
  }
}

export function refundPayment(payment: Payment): Payment {
  return {
    ...payment,
    status: 'refunded',
  }
}

export function isSubscriptionActive(state: AppState) {
  return checkSubscriptionStatus(state) === 'active'
}

export function getSubscriptionExpiryDate(state: AppState) {
  return state.subscription.renewalDate
}

export function lockUserAccessIfExpired(state: AppState) {
  if (!isSubscriptionActive(state)) {
    throw new Error('Subscription expired. Please renew access.')
  }

  return true
}

export function getUserProfile(state: AppState) {
  return state.profile
}

export function updateUserProfile(state: AppState, profile: Partial<AppState['profile']>) {
  return {
    ...state,
    profile: {
      ...state.profile,
      ...profile,
    },
  }
}

export function changePassword(currentPassword: string, nextPassword: string) {
  if (currentPassword !== demoCredentials.password) throw new Error('Current password is incorrect.')
  if (nextPassword.length < 6) throw new Error('New password must be at least 6 characters.')
  return sendNotification('password', 'Password changed in demo mode.')
}

export function uploadProfileImage(fileName: string) {
  return {
    url: `demo-profile://${fileName}`,
  }
}

export function selectCharity(state: AppState, charityId: string) {
  return assignCharityToUser(state, charityId)
}

export function updateCharityContributionPercentage(state: AppState, percentage: number) {
  if (percentage < 10 || percentage > 100) throw new Error('Charity percentage must be between 10 and 100.')
  return {
    ...state,
    charityPercentage: percentage,
  }
}

export function getSelectedCharity(state: AppState) {
  return getSelectedCharityFromState(state)
}

export function addScore(state: AppState, score: Omit<Score, 'id'>) {
  validateScoreRange(score.score_value)
  checkDuplicateDateScore(state, score.score_date)
  return replaceOldestScoreIfLimitReached(upsertScore(state, score))
}

export function validateScoreRange(score: number) {
  if (score < 1 || score > 45) throw new Error('Score must be between 1 and 45.')
  return true
}

export function checkDuplicateDateScore(state: AppState, date: string) {
  if (state.scores.some(score => score.score_date === date)) {
    throw new Error('Only one score per date is allowed.')
  }

  return true
}

export function validateMaxFiveScores(state: AppState) {
  return state.scores.length <= 5
}

export function replaceOldestScoreIfLimitReached(state: AppState) {
  return {
    ...state,
    scores: getScoresSortedByDateDesc(state).slice(0, 5),
  }
}

export function getLatestFiveScores(state: AppState) {
  return getScoresSortedByDateDesc(state).slice(0, 5)
}

export function editScore(state: AppState, scoreId: string, value: number, date?: string) {
  const score = state.scores.find(item => item.id === scoreId)
  if (!score) throw new Error('Score not found.')
  return upsertScore(state, {
    id: scoreId,
    score_date: date ?? score.score_date,
    score_value: value,
  })
}

export function deleteScore(state: AppState, scoreId: string) {
  return deletePlatformScore(state, scoreId)
}

export function getScoresSortedByDateDesc(state: AppState) {
  return [...state.scores].sort((a, b) => b.score_date.localeCompare(a.score_date))
}

export function generateRandomDrawNumbers() {
  return Array.from({ length: 45 }, (_, index) => index + 1)
    .sort(() => Math.random() - 0.5)
    .slice(0, 5)
    .sort((a, b) => a - b)
}

export function generateAlgorithmicDrawNumbers(scores: Score[]) {
  const source = scores.length ? scores : [{ score_value: 7 }, { score_value: 14 }, { score_value: 21 }] as Score[]
  const numbers = source.map(score => ((score.score_value * 7) % 45) + 1)

  while (numbers.length < 5) {
    numbers.push(((numbers.length + 1) * 8) % 45 + 1)
  }

  return Array.from(new Set(numbers)).slice(0, 5).sort((a, b) => a - b)
}

export function matchUserNumbers(userNumbers: number[], drawNumbers: number[]) {
  return userNumbers.filter(number => drawNumbers.includes(number)).length
}

export function runMonthlyDraw(state: AppState) {
  return demoRunDrawSimulation(state)
}

export function simulateDraw(state: AppState) {
  return demoRunDrawSimulation(state)
}

export function publishDrawResults(state: AppState, drawId: string) {
  return {
    ...state,
    draws: state.draws.map(draw => draw.id === drawId ? { ...draw, published: true } : draw),
  }
}

export function checkJackpotWinner(winners: Winner[]) {
  return winners.some(winner => winner.matchType === 5)
}

export function rolloverJackpotIfNoWinner(state: AppState, drawId: string) {
  const hasJackpotWinner = checkJackpotWinner(state.winnings)
  if (hasJackpotWinner) return state

  return {
    ...state,
    draws: state.draws.map(draw => draw.id === drawId ? { ...draw, jackpot: draw.jackpot + getPrizePool(state) } : draw),
  }
}

export function calculateTotalPrizePool(state: AppState) {
  return getPrizePool(state)
}

export function calculateFiveMatchPrize(pool: number) {
  return Math.round(pool * 0.4)
}

export function calculateFourMatchPrize(pool: number) {
  return Math.round(pool * 0.35)
}

export function calculateThreeMatchPrize(pool: number) {
  return Math.round(pool * 0.25)
}

export function splitPrizeAmongWinners(prize: number, winnersCount: number) {
  return winnersCount > 0 ? Math.round(prize / winnersCount) : 0
}

export function createCharity(state: AppState, charity: Omit<Charity, 'id' | 'raised'>) {
  return {
    ...state,
    charities: [{ id: id('charity'), raised: 0, ...charity }, ...state.charities],
  }
}

export function updateCharity(state: AppState, charityId: string, updates: Partial<Charity>) {
  return {
    ...state,
    charities: state.charities.map(charity => charity.id === charityId ? { ...charity, ...updates } : charity),
  }
}

export function deleteCharity(state: AppState, charityId: string) {
  return {
    ...state,
    charities: state.charities.filter(charity => charity.id !== charityId),
    selectedCharityId: state.selectedCharityId === charityId ? state.charities[0]?.id ?? '' : state.selectedCharityId,
  }
}

export function getAllCharities(state: AppState) {
  return state.charities
}

export function searchCharities(state: AppState, query: string) {
  return state.charities.filter(charity => `${charity.name} ${charity.cause} ${charity.description}`.toLowerCase().includes(query.toLowerCase()))
}

export function calculateCharityContribution(state: AppState) {
  return getDonationTotal(state)
}

export function assignCharityToUser(state: AppState, charityId: string) {
  if (!state.charities.some(charity => charity.id === charityId)) throw new Error('Charity not found.')
  return {
    ...state,
    selectedCharityId: charityId,
  }
}

export function makeIndependentDonation(state: AppState, charityId: string, amount: number) {
  if (amount <= 0) throw new Error('Donation amount must be positive.')
  return {
    ...state,
    charities: state.charities.map(charity => charity.id === charityId ? { ...charity, raised: charity.raised + amount } : charity),
  }
}

export function uploadWinnerProof(state: AppState, winnerId: string, proofName: string) {
  return {
    ...state,
    winnings: state.winnings.map(winner => winner.id === winnerId ? { ...winner, proofName } : winner),
  }
}

export function reviewWinnerProof(state: AppState, winnerId: string) {
  const winner = state.winnings.find(item => item.id === winnerId)
  if (!winner?.proofName) throw new Error('Winner proof is missing.')
  return winner
}

export function approveWinner(state: AppState, winnerId: string) {
  reviewWinnerProof(state, winnerId)
  return markPrizeAsPending(state, winnerId)
}

export function rejectWinner(state: AppState, winnerId: string) {
  return {
    ...state,
    winnings: state.winnings.map(winner => winner.id === winnerId ? { ...winner, proofName: undefined } : winner),
  }
}

export function markPrizeAsPending(state: AppState, winnerId: string) {
  return {
    ...state,
    winnings: state.winnings.map(winner => winner.id === winnerId ? { ...winner, status: 'pending' as const } : winner),
  }
}

export function markPrizeAsPaid(state: AppState, winnerId: string) {
  return {
    ...state,
    winnings: state.winnings.map(winner => winner.id === winnerId ? { ...winner, status: 'paid' as const } : winner),
  }
}

export function getSubscriptionStatus(state: AppState) {
  return state.subscription.status
}

export function getUserScores(state: AppState) {
  return getLatestFiveScores(state)
}

export function getDrawParticipationSummary(state: AppState) {
  return {
    drawsEntered: state.draws.length,
    latestMatch: state.winnings[0]?.matchType ?? 0,
    totalWon: state.winnings.reduce((total, winner) => total + winner.amount, 0),
  }
}

export function getUpcomingDraws(state: AppState) {
  return state.draws.filter(draw => !draw.published)
}

export function getWinningsHistory(state: AppState) {
  return state.winnings
}

export function enterScoreFromDashboard(state: AppState, score: Omit<Score, 'id'>) {
  return addScore(state, score)
}

export function editScoreFromDashboard(state: AppState, scoreId: string, value: number) {
  return editScore(state, scoreId, value)
}

export function getAllUsers(state: AppState) {
  return state.users
}

export function updateUser(state: AppState, userId: string, updates: Partial<AppState['users'][number]>) {
  return {
    ...state,
    users: state.users.map(user => user.id === userId ? { ...user, ...updates } : user),
  }
}

export function deleteUser(state: AppState, userId: string) {
  return {
    ...state,
    users: state.users.filter(user => user.id !== userId),
  }
}

export function editUserScores(state: AppState, userId: string, scoresCount: number) {
  return updateUser(state, userId, { scores: scoresCount })
}

export function configureDrawLogic(state: AppState, mode: 'random' | 'algorithmic') {
  const numbers = mode === 'random' ? generateRandomDrawNumbers() : generateAlgorithmicDrawNumbers(state.scores)
  return {
    ...state,
    draws: state.draws.map((draw, index) => index === 0 ? { ...draw, numbers } : draw),
  }
}

export function runDrawSimulation(state: AppState) {
  return simulateDraw(state)
}

export function getWinnerList(state: AppState) {
  return state.winnings
}

export function verifyWinner(state: AppState, winnerId: string) {
  return approveWinner(state, winnerId)
}

export function markPayoutCompleted(state: AppState, winnerId: string) {
  return markPrizeAsPaid(state, winnerId)
}

export function getTotalUsersCount(state: AppState) {
  return state.users.length
}

export function getTotalPrizePoolAmount(state: AppState) {
  return calculateTotalPrizePool(state)
}

export function getCharityContributionTotals(state: AppState) {
  return calculateCharityContribution(state)
}

export function getDrawStatistics(state: AppState) {
  return {
    totalDraws: state.draws.length,
    publishedDraws: state.draws.filter(draw => draw.published).length,
    totalWinners: state.winnings.length,
  }
}

export function sendSignupConfirmationEmail(email: string) {
  return sendNotification('signup', `Signup confirmation prepared for ${email}.`)
}

export function sendSubscriptionUpdateEmail(message: string) {
  return sendNotification('subscription', message)
}

export function sendDrawResultEmail(draw: Draw) {
  return sendNotification('draw', `Draw result prepared for ${draw.drawDate}: ${draw.numbers.join(', ')}.`)
}

export function sendWinnerNotificationEmail(winner: Winner) {
  return sendNotification('winner', `Winner alert prepared: ${winner.matchType}-match, ${formatCurrency(winner.amount)}.`)
}

function sendNotification(type: Notification['type'], message: string): Notification {
  return {
    id: id('note'),
    type,
    message,
  }
}

export function showHomepage() {
  return '/'
}

export function showSubscriptionPage() {
  return '/dashboard'
}

export function showDashboard() {
  return '/dashboard'
}

export function showScoreEntryForm() {
  return '/scores'
}

export function showCharityList() {
  return '/charities'
}

export function showDrawResults() {
  return '/dashboard'
}

export function triggerPageTransitionAnimation() {
  return 'page-transition'
}

export function triggerSuccessAnimation() {
  return 'success-pulse'
}

export function createUserRecord(state: AppState, user: AppState['users'][number]) {
  return {
    ...state,
    users: [user, ...state.users],
  }
}

export function storeScore(state: AppState, score: Omit<Score, 'id'>) {
  return addScore(state, score)
}

export function storeDrawResults(state: AppState, draw: Draw) {
  return {
    ...state,
    draws: [draw, ...state.draws],
  }
}

export function storeWinnerData(state: AppState, winner: Winner) {
  return {
    ...state,
    winnings: [winner, ...state.winnings],
  }
}

export function storeCharityData(state: AppState, charity: Charity) {
  return {
    ...state,
    charities: [charity, ...state.charities],
  }
}

export function hashPassword(password: string) {
  return password
    .split('')
    .map(character => character.charCodeAt(0).toString(16).padStart(2, '0'))
    .join('')
}

export function verifyPasswordHash(password: string, hash: string) {
  return hashPassword(password) === hash
}

export function validateJWT(token: string) {
  return token.startsWith('demo-jwt-')
}

export function enforceHTTPS(url: string) {
  return url.startsWith('https://') || url.startsWith('http://localhost')
}

export function handleInvalidScoreInput() {
  return 'Score must be a number between 1 and 45.'
}

export function handleDuplicateScoreDate() {
  return 'A score already exists for this date.'
}

export function handleSubscriptionFailure() {
  return 'Subscription payment could not be completed.'
}

export function handlePaymentFailure() {
  return 'Payment failed. Please try another method.'
}

export { formatCurrency }
