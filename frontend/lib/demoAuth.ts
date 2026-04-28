export const demoCredentials = {
  email: 'omg@gmail.com',
  password: 'abcd1234',
}

export const demoUser = {
  id: 'demo-user',
  email: demoCredentials.email,
}

const demoAuthKey = 'digital-horses-demo-user'

export function isDemoCredentials(email: string, password: string) {
  return (
    email.trim().toLowerCase() === demoCredentials.email &&
    password === demoCredentials.password
  )
}

export function signInDemoUser() {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(demoAuthKey, JSON.stringify(demoUser))
}

export function getDemoUser() {
  if (typeof window === 'undefined') return null

  try {
    const stored = window.localStorage.getItem(demoAuthKey)
    return stored ? demoUser : null
  } catch {
    return null
  }
}

export function signOutDemoUser() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(demoAuthKey)
}
