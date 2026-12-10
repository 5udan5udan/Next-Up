// Vercel Function: sign in with a username.
// Looks up the player's email on the server, so emails are never sent to the browser.
import { createClient } from '@supabase/supabase-js'

const SIGN_IN_ERROR = { error: 'Wrong email/username or password.' }
const USERNAME_RULE = /^[A-Za-z0-9_]{3,20}$/
const NO_SAVED_LOGIN = { auth: { persistSession: false } } // server: don't store sessions

export async function POST(request) {
  const { username, password } = await request.json().catch(() => ({}))

  // Reject anything that can't be a real username before touching the database.
  if (typeof username !== 'string' || typeof password !== 'string' || !USERNAME_RULE.test(username)) {
    return Response.json(SIGN_IN_ERROR, { status: 401 })
  }

  const url = process.env.VITE_SUPABASE_URL

  // 1. Find the email. Only the secret key may call email_for_username.
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, NO_SAVED_LOGIN)
  const { data: email, error: lookupError } = await admin.rpc('email_for_username', {
    p_username: username,
  })
  if (lookupError) console.log('[sign-in] lookup failed:', lookupError.message)
  if (!email) return Response.json(SIGN_IN_ERROR, { status: 401 })

  // 2. Sign in as the player with the public key, exactly as the browser would.
  const client = createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, NO_SAVED_LOGIN)
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error || !data.session) {
    console.log('[sign-in] password check failed:', error?.message ?? 'no session returned')
    return Response.json(SIGN_IN_ERROR, { status: 401 })
  }

  // 3. Send back only the session tokens: never the email.
  return Response.json({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  })
}