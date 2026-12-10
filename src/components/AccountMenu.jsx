// Header corner: "Sign in" when signed out, the username and "Sign out" when signed in.
export default function AccountMenu({ isSignedIn, username, onSignIn, onSignOut }) {
  if (!isSignedIn) {
    return (
      <div className="account">
        <button type="button" className="account-button" onClick={onSignIn}>Sign in</button>
      </div>
    )
  }

  return (
    <div className="account">
      <span className="account-name">@{username ?? '…'}</span>
      <button type="button" className="account-button" onClick={onSignOut}>Sign out</button>
    </div>
  )
}