export default function AppHeader({ isAuthenticated, user, onLogin, onLogout }) {
  return (
    <header className="app__header fancy">
      <div className="brand">
        <div className="brand__logo">
          <span className="brand__dot" />
        </div>

        <div className="brand__text">
          <div className="brand__title">ImageCropper</div>
          <div className="brand__tagline">Secure image tools</div>
        </div>
      </div>

      <div className="header__right">
        {isAuthenticated ? (
          <>
            <div className="avatar">
              {user?.picture ? (
                <img className="avatar__img" src={user.picture} alt={user?.name || user?.email || "User"} />
              ) : (
                <span className="avatar__fallback">
                  {(user?.name || user?.email || "U")
                    .split(" ")
                    .map(s => s[0])
                    .join("")
                    .slice(0,2)
                    .toUpperCase()}
                </span>
              )}
            </div>

            <div className="user-meta">
              <div className="user-meta__name">{user?.name || user?.email}</div>
            </div>

            <button className="btn btn--outline btn--slim" onClick={onLogout}>
              Log out
            </button>
          </>
        ) : (
          <button className="btn btn--primary" onClick={onLogin}>
            Sign in
          </button>
        )}
      </div>

      <div className="header__accent" aria-hidden="true"></div>
    </header>
  );
}
