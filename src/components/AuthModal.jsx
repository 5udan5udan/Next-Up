import { useState } from 'react'
import Modal from './Modal'
import { signIn, signUp } from '../api/auth'

// Sign in / create account pop-up. Closes itself when the account step works.
export default function AuthModal({ onClose }) {
  const [mode, setMode] = useState('signin')        // 'signin' or 'signup'
  const [identifier, setIdentifier] = useState('')  // email or username, for signing in
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isWorking, setIsWorking] = useState(false)

  const isSignUp = mode === 'signup'
  const title = isSignUp ? 'Create your account' : 'Sign in'

  async function handleSubmit(event) {
    event.preventDefault()   // stop the form from reloading the page
    setError('')
    setIsWorking(true)
    try {
      if (isSignUp) {
        await signUp({ email: email.trim(), username: username.trim(), password })
      } else {
        await signIn({ identifier, password })
      }
      onClose()   // signed in: App's listener picks up the new session
    } catch (err) {
      setError(err.message)   // auth.js throws friendly messages
    } finally {
      setIsWorking(false)
    }
  }

  function switchMode() {
    setMode(isSignUp ? 'signin' : 'signup')
    setError('')
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>{title}</h2>

        {isSignUp ? (
          <>
            <label>
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                autoComplete="email" required />
            </label>
            <label>
              Username
              <input value={username} onChange={(e) => setUsername(e.target.value)}
                autoComplete="username" required minLength={3} maxLength={20} />
            </label>
            <p className="auth-hint">Your username is public. 3–20 letters, numbers or underscores.</p>
          </>
        ) : (
          <label>
            Email or username
            <input value={identifier} onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username" required />
          </label>
        )}

        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            required minLength={isSignUp ? 8 : undefined} />
        </label>

        {error && <p className="status error" role="alert">{error}</p>}

        <button type="submit" className="button button-primary" disabled={isWorking}>
          {isWorking ? 'One moment…' : isSignUp ? 'Create account' : 'Sign in'}
        </button>

        <p className="auth-switch">
          {isSignUp ? 'Already have an account?' : 'New to Next Up?'}{' '}
          <button type="button" className="link-button" onClick={switchMode}>
            {isSignUp ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </form>
    </Modal>
  )
}