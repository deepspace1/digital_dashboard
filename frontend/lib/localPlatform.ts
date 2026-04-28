import {
  initialState,
  type AppState,
  type Charity,
  type Draw,
  type Plan,
} from './demoPlatform'

type Role = AppState['profile']['role']
type SessionProvider = 'local' | 'supabase' | 'demo'

type LocalAccount = {
  id: string
  email: string
  passwordHash: string
  fullName: string
  role: Role
  provider: SessionProvider
  createdAt: string
}

type LocalUserData = Pick<
  AppState,
  'profile' | 'subscription' | 'selectedCharityId' | 'charityPercentage' | 'scores' | 'winnings'
>

type LocalDatabase = {
  version: 1
  accounts: LocalAccount[]
  shared: {
    charities: Charity[]
    draws: Draw[]
  }
  userData: Record<string, LocalUserData>
}

export type LocalSession = {
  userId: string
  email: string
  fullName: string
  role: Role
  provider: SessionProvider
}

type RegisterInput = {
  email: string
  password: string
  fullName: string
  charityId: string
  charityPercentage: number
  plan: Plan
}

type SupabaseSyncInput = {
  id: string
  email: string
  fullName?: string
  role?: Role
  charityId?: string
  charityPercentage?: number
  plan?: Plan
}

const databaseKey = 'digital-horses-platform-db'
const sessionKey = 'digital-horses-platform-session'
const legacyStateKey = 'digital-horses-platform-state'
const legacyDemoAuthKey = 'digital-horses-demo-user'

export const seededAccounts = {
  subscriber: {
    email: 'omg@gmail.com',
    password: 'abcd1234',
  },
  admin: {
    email: 'admin@digitalhorses.app',
    password: 'admin1234',
  },
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

function hashPassword(password: string) {
  return password
    .split('')
    .map(character => character.charCodeAt(0).toString(16).padStart(2, '0'))
    .join('')
}

function createSession(account: LocalAccount): LocalSession {
  return {
    userId: account.id,
    email: account.email,
    fullName: account.fullName,
    role: account.role,
    provider: account.provider,
  }
}

function createUserData({
  email,
  fullName,
  role,
  charityId = initialState.selectedCharityId,
  charityPercentage = 10,
  plan = 'monthly',
  status = 'active',
  scores = [],
  winnings = [],
}: {
  email: string
  fullName: string
  role: Role
  charityId?: string
  charityPercentage?: number
  plan?: Plan
  status?: AppState['subscription']['status']
  scores?: AppState['scores']
  winnings?: AppState['winnings']
}): LocalUserData {
  const renewalDate = plan === 'yearly' ? '2027-04-28' : '2026-05-28'

  return {
    profile: {
      fullName,
      email,
      role,
    },
    subscription: {
      plan,
      status,
      renewalDate,
      paymentStatus: status === 'active' ? 'paid' : 'pending',
    },
    selectedCharityId: charityId,
    charityPercentage,
    scores,
    winnings,
  }
}

function createSeedDatabase(): LocalDatabase {
  const subscriberId = 'local-demo-subscriber'
  const adminId = 'local-admin-user'
  const ashaId = 'seed-user-asha'
  const neilId = 'seed-user-neil'

  return {
    version: 1,
    accounts: [
      {
        id: subscriberId,
        email: seededAccounts.subscriber.email,
        passwordHash: hashPassword(seededAccounts.subscriber.password),
        fullName: initialState.profile.fullName,
        role: 'subscriber',
        provider: 'demo',
        createdAt: '2026-04-01T00:00:00.000Z',
      },
      {
        id: adminId,
        email: seededAccounts.admin.email,
        passwordHash: hashPassword(seededAccounts.admin.password),
        fullName: 'Operations Admin',
        role: 'admin',
        provider: 'local',
        createdAt: '2026-04-01T00:00:00.000Z',
      },
      {
        id: ashaId,
        email: 'asha@example.com',
        passwordHash: '',
        fullName: 'Asha Martin',
        role: 'subscriber',
        provider: 'demo',
        createdAt: '2026-04-02T00:00:00.000Z',
      },
      {
        id: neilId,
        email: 'neil@example.com',
        passwordHash: '',
        fullName: 'Neil Carter',
        role: 'subscriber',
        provider: 'demo',
        createdAt: '2026-04-03T00:00:00.000Z',
      },
    ],
    shared: {
      charities: initialState.charities,
      draws: initialState.draws,
    },
    userData: {
      [subscriberId]: {
        profile: initialState.profile,
        subscription: initialState.subscription,
        selectedCharityId: initialState.selectedCharityId,
        charityPercentage: initialState.charityPercentage,
        scores: initialState.scores,
        winnings: initialState.winnings,
      },
      [adminId]: createUserData({
        email: seededAccounts.admin.email,
        fullName: 'Operations Admin',
        role: 'admin',
        charityId: 'green-hope',
        charityPercentage: 20,
        plan: 'yearly',
        scores: [
          { id: 'admin-score-1', score_date: '2026-04-21', score_value: 37 },
          { id: 'admin-score-2', score_date: '2026-04-11', score_value: 33 },
        ],
      }),
      [ashaId]: createUserData({
        email: 'asha@example.com',
        fullName: 'Asha Martin',
        role: 'subscriber',
        charityId: 'green-hope',
        charityPercentage: 15,
        plan: 'yearly',
        scores: initialState.scores.map(score => ({
          ...score,
          id: `asha-${score.id}`,
        })),
      }),
      [neilId]: createUserData({
        email: 'neil@example.com',
        fullName: 'Neil Carter',
        role: 'subscriber',
        charityId: 'open-hands',
        charityPercentage: 10,
        plan: 'monthly',
        status: 'past_due',
        scores: initialState.scores.slice(0, 3).map(score => ({
          ...score,
          id: `neil-${score.id}`,
        })),
      }),
    },
  }
}

function isBrowser() {
  return typeof window !== 'undefined'
}

function saveDatabase(database: LocalDatabase) {
  if (!isBrowser()) return
  window.localStorage.setItem(databaseKey, JSON.stringify(database))
}

function migrateLegacyState(database: LocalDatabase) {
  if (!isBrowser()) return database

  const legacyState = window.localStorage.getItem(legacyStateKey)
  if (!legacyState) return database

  try {
    const parsed = JSON.parse(legacyState) as AppState
    database.shared.charities = parsed.charities
    database.shared.draws = parsed.draws
    database.userData['local-demo-subscriber'] = {
      profile: parsed.profile,
      subscription: parsed.subscription,
      selectedCharityId: parsed.selectedCharityId,
      charityPercentage: parsed.charityPercentage,
      scores: parsed.scores,
      winnings: parsed.winnings,
    }
  } catch {
    return database
  }

  return database
}

function ensureDatabase() {
  if (!isBrowser()) return createSeedDatabase()

  const stored = window.localStorage.getItem(databaseKey)
  if (!stored) {
    const seeded = migrateLegacyState(createSeedDatabase())
    saveDatabase(seeded)

    if (!window.localStorage.getItem(sessionKey) && window.localStorage.getItem(legacyDemoAuthKey)) {
      window.localStorage.setItem(
        sessionKey,
        JSON.stringify(createSession(seeded.accounts[0])),
      )
    }

    return seeded
  }

  try {
    return JSON.parse(stored) as LocalDatabase
  } catch {
    const reset = createSeedDatabase()
    saveDatabase(reset)
    return reset
  }
}

function buildUserSummaries(database: LocalDatabase): AppState['users'] {
  return database.accounts
    .map(account => {
      const data = database.userData[account.id]
      return {
        id: account.id,
        name: data?.profile.fullName ?? account.fullName,
        email: account.email,
        plan: data?.subscription.plan ?? 'monthly',
        status: data?.subscription.status ?? 'active',
        scores: data?.scores.length ?? 0,
      }
    })
    .sort((left, right) => left.name.localeCompare(right.name))
}

function ensureUserData(database: LocalDatabase, account: LocalAccount) {
  if (!database.userData[account.id]) {
    database.userData[account.id] = createUserData({
      email: account.email,
      fullName: account.fullName,
      role: account.role,
    })
  }

  return database.userData[account.id]
}

export function getAvailableCharities() {
  return ensureDatabase().shared.charities
}

export function getLocalSession() {
  if (!isBrowser()) return null

  try {
    const stored = window.localStorage.getItem(sessionKey)
    if (!stored) return null
    return JSON.parse(stored) as LocalSession
  } catch {
    return null
  }
}

export function setLocalSession(session: LocalSession) {
  if (!isBrowser()) return
  window.localStorage.setItem(sessionKey, JSON.stringify(session))
}

export function clearLocalSession() {
  if (!isBrowser()) return
  window.localStorage.removeItem(sessionKey)
}

export function authenticateLocalUser(email: string, password: string) {
  const database = ensureDatabase()
  const normalizedEmail = normalizeEmail(email)
  const account = database.accounts.find(item => item.email === normalizedEmail)

  if (!account || !account.passwordHash || account.passwordHash !== hashPassword(password)) {
    throw new Error('Invalid email or password.')
  }

  const session = createSession(account)
  setLocalSession(session)
  return session
}

export function registerLocalUser(input: RegisterInput) {
  const database = ensureDatabase()
  const normalizedEmail = normalizeEmail(input.email)

  if (database.accounts.some(account => account.email === normalizedEmail)) {
    throw new Error('An account with this email already exists.')
  }

  const account: LocalAccount = {
    id: `local-user-${Date.now()}`,
    email: normalizedEmail,
    passwordHash: hashPassword(input.password),
    fullName: input.fullName.trim(),
    role: 'subscriber',
    provider: 'local',
    createdAt: new Date().toISOString(),
  }

  database.accounts.push(account)
  database.userData[account.id] = createUserData({
    email: account.email,
    fullName: account.fullName,
    role: account.role,
    charityId: input.charityId || initialState.selectedCharityId,
    charityPercentage: Math.max(10, input.charityPercentage),
    plan: input.plan,
  })

  saveDatabase(database)

  const session = createSession(account)
  setLocalSession(session)
  return session
}

export function syncSupabaseUser(input: SupabaseSyncInput) {
  const database = ensureDatabase()
  const normalizedEmail = normalizeEmail(input.email)
  const matchedAccount =
    database.accounts.find(account => account.id === input.id) ??
    database.accounts.find(account => account.email === normalizedEmail)
  const previousAccountId = matchedAccount?.id

  const account: LocalAccount = matchedAccount ?? {
    id: input.id,
    email: normalizedEmail,
    passwordHash: '',
    fullName: input.fullName?.trim() || normalizedEmail,
    role: input.role ?? 'subscriber',
    provider: 'supabase',
    createdAt: new Date().toISOString(),
  }

  account.id = input.id
  account.email = normalizedEmail
  account.fullName = input.fullName?.trim() || account.fullName
  account.role = input.role ?? account.role
  account.provider = 'supabase'

  if (!matchedAccount) {
    database.accounts.push(account)
  } else if (previousAccountId && previousAccountId !== input.id) {
    database.userData[input.id] = database.userData[previousAccountId] ?? createUserData({
      email: account.email,
      fullName: account.fullName,
      role: account.role,
    })
    delete database.userData[previousAccountId]
  }

  const userData = ensureUserData(database, account)
  database.userData[account.id] = {
    ...userData,
    profile: {
      ...userData.profile,
      fullName: account.fullName,
      email: account.email,
      role: account.role,
    },
    subscription: {
      ...userData.subscription,
      plan: input.plan ?? userData.subscription.plan,
    },
    selectedCharityId: input.charityId ?? userData.selectedCharityId,
    charityPercentage: input.charityPercentage ?? userData.charityPercentage,
  }

  saveDatabase(database)

  const session = createSession(account)
  setLocalSession(session)
  return session
}

export function getPlatformStateForUser(userId: string) {
  const database = ensureDatabase()
  const account = database.accounts.find(item => item.id === userId)
  if (!account) return null

  const userData = ensureUserData(database, account)

  return {
    profile: userData.profile,
    subscription: userData.subscription,
    selectedCharityId: userData.selectedCharityId,
    charityPercentage: userData.charityPercentage,
    scores: [...userData.scores].sort((left, right) => right.score_date.localeCompare(left.score_date)),
    charities: database.shared.charities,
    draws: [...database.shared.draws].sort((left, right) => right.drawDate.localeCompare(left.drawDate)),
    winnings: userData.winnings,
    users: buildUserSummaries(database),
  } satisfies AppState
}

function syncUserDirectory(database: LocalDatabase, currentState: AppState, nextState: AppState) {
  const previousUsers = new Map(currentState.users.map(user => [user.id, user]))

  nextState.users.forEach(user => {
    const previous = previousUsers.get(user.id)
    if (!previous) return

    const account = database.accounts.find(item => item.id === user.id)
    const data = account ? ensureUserData(database, account) : null

    if (!account || !data) return

    if (user.name !== previous.name) {
      account.fullName = user.name
      data.profile.fullName = user.name
    }

    if (user.email !== previous.email) {
      account.email = normalizeEmail(user.email)
      data.profile.email = account.email
    }

    if (user.plan !== previous.plan) {
      data.subscription.plan = user.plan
    }

    if (user.status !== previous.status) {
      data.subscription.status = user.status as AppState['subscription']['status']
      data.subscription.paymentStatus = user.status === 'active' ? 'paid' : 'pending'
    }
  })

  const nextIds = new Set(nextState.users.map(user => user.id))
  database.accounts = database.accounts.filter(account => nextIds.has(account.id))
  Object.keys(database.userData).forEach(userId => {
    if (!nextIds.has(userId)) {
      delete database.userData[userId]
    }
  })
}

export function savePlatformStateForUser(userId: string, currentState: AppState, nextState: AppState) {
  const database = ensureDatabase()
  const account = database.accounts.find(item => item.id === userId)
  if (!account) return

  syncUserDirectory(database, currentState, nextState)

  account.fullName = nextState.profile.fullName
  account.email = normalizeEmail(nextState.profile.email)
  account.role = nextState.profile.role

  database.shared.charities = nextState.charities
  database.shared.draws = nextState.draws
  database.userData[userId] = {
    profile: {
      ...nextState.profile,
      email: account.email,
    },
    subscription: nextState.subscription,
    selectedCharityId: nextState.selectedCharityId,
    charityPercentage: nextState.charityPercentage,
    scores: nextState.scores,
    winnings: nextState.winnings,
  }

  saveDatabase(database)
}

export function resetLocalPlatformData() {
  const database = createSeedDatabase()
  saveDatabase(database)

  const currentSession = getLocalSession()
  if (!currentSession) return

  const account = database.accounts.find(item => item.id === currentSession.userId)
  if (account) {
    setLocalSession(createSession(account))
    return
  }

  setLocalSession(createSession(database.accounts[0]))
}
