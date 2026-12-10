// Accounts: sign up, sign in (email or username), sign out.
// Supabase stores passwords securely (hashed); we never see or keep them.
import { supabase } from '../lib/supabase'

const USERNAME_RULE = /^[A-Za-z0-9_]{3,20}$/
const SIGN_IN_ERROR = 'Wrong email/username or password.'

export async function signUp({ email, username, password }) {
  if (!USERNAME_RULE.test(username)) {
    throw new Error('Usernames are 3–20 letters, numbers or underscores.')
  }
  if(password.length < 8) {
    throw new Error('Passwords need at least 8 characters.')
  }

  // Check the username first, so the error is friendly.
  const { data: available, error: checkError } = await supabase.rpc('username_available', {
    p_username: username,
  })
  if (checkError) throw new Error("Couldn't check that username. Try again.")
  if (!available) throw new Error('That username is taken. Try another.')

  // The username rides along as "metadata"; our database trigger copies it into profiles.
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username } },
  })
  if (error) {
    // Two people grabbing the same name at the same moment hits the database's unique rule.
    if (error.message.includes('Database error')) throw new Error('That username is taken. Try another.')
    throw new Error(error.message)
  }
}

export async function signIn({ identifier, password }) {
  const id = identifier.trim()

  // Email: sign in directly with Supabase.
  if (id.includes('@')) {
    const { error } = await supabase.auth.signInWithPassword({ email: id, password })
    if (error) throw new Error(SIGN_IN_ERROR)
    return
  }

  // Username: our server looks up the email, so it never reaches the browser (built in 2d).
  const response = await fetch('/api/sign-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: id, password }),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.access_token) throw new Error(SIGN_IN_ERROR)

  // The server sends back a signed-in session; hand it to Supabase in the browser.
  const { error } = await supabase.auth.setSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
  })
  if (error) throw new Error(SIGN_IN_ERROR)
}

export async function signOut() {
  await supabase.auth.signOut()
}