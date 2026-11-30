import { useEffect, useMemo, useState } from "react";

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Request failed (${response.status})`);
  return result;
}

function Icon({ name, size = 18 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const paths = {
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></>,
    users: <><path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="7.5" r="3.5"/><path d="M16 4.3a3.5 3.5 0 0 1 0 6.8M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5a7 7 0 0 0 11.7-2"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/></>,
    eye: <><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    spark: <><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

function Avatar({ user, size = "normal" }) {
  const colors = ["mint", "peach", "lavender", "blue", "yellow"];
  const seed = (user.id || user.username || "u").split("").reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const initials = (user.username || user.email || "U").trim().split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <span className={`avatar avatar--${size} avatar--${colors[seed % colors.length]}`} aria-hidden="true">{initials}</span>;
}

function UserForm({ mode, setMode, onSubmit, busy, notice, clearNotice }) {
  const [values, setValues] = useState({ username: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const isSignup = mode === "signup";

  useEffect(() => {
    setValues({ username: "", email: "", password: "" });
  }, [mode]);

  function change(event) {
    clearNotice();
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function submit(event) {
    event.preventDefault();
    onSubmit(values, () => setValues({ username: "", email: "", password: "" }));
  }

  return (
    <section className="form-card" id="account-form">
      <div className="form-card__topline"><span className="form-card__icon"><Icon name={isSignup ? "plus" : "spark"} size={17}/></span><span>{isSignup ? "NEW ACCOUNT" : "WELCOME BACK"}</span><span className="form-card__step">{isSignup ? "01 / 01" : "SIGN IN"}</span></div>
      <h2>{isSignup ? "Add a person" : "Good to see you"}</h2>
      <p className="form-card__description">{isSignup ? "Create a new account in a few seconds." : "Sign in with an account already in your directory."}</p>

      <form className="account-form" onSubmit={submit}>
        {isSignup && <label className="field"><span>Full name</span><input autoComplete="name" name="username" value={values.username} onChange={change} placeholder="e.g. Alex Morgan" maxLength={50} required /></label>}
        <label className="field"><span>Email address</span><span className="field__control"><Icon name="mail" size={17}/><input type="email" autoComplete="email" name="email" value={values.email} onChange={change} placeholder="alex@example.com" required /></span></label>
        <label className="field"><span>Password</span><span className="field__control"><Icon name="lock" size={17}/><input type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} name="password" value={values.password} onChange={change} placeholder={isSignup ? "At least 8 characters" : "Your password"} minLength={isSignup ? 8 : undefined} required /><button className="show-password" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((shown) => !shown)}><Icon name="eye" size={17}/></button></span></label>
        {notice && <div className={`form-notice form-notice--${notice.type}`} role="status">{notice.message}</div>}
        <button className="button button--primary form-submit" type="submit" disabled={busy}>{busy ? <span className="spinner"/> : <>{isSignup ? "Create account" : "Sign in"}<Icon name="arrow" size={17}/></>}</button>
      </form>

      <p className="form-switch">{isSignup ? "Already have an account?" : "New around here?"}<button type="button" onClick={() => { clearNotice(); setMode(isSignup ? "login" : "signup"); }}>{isSignup ? "Sign in" : "Create an account"}</button></p>
      <div className="form-footnote"><span className="secure-dot"/>Your password is encrypted before it’s stored.</div>
    </section>
  );
}

function UserDialog({ user, busy, onClose, onDelete, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [values, setValues] = useState({ username: user?.username || "", email: user?.email || "" });

  useEffect(() => {
    setValues({ username: user?.username || "", email: user?.email || "" });
    setEditing(false);
    setError("");
  }, [user?.id]);

  if (!user) return null;

  async function submitEdit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const updatedUser = await onUpdate(user.id, values);
      setValues({ username: updatedUser.username, email: updatedUser.email });
      setEditing(false);
    } catch (updateError) {
      setError(updateError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="user-dialog-title">
        <button className="icon-button dialog__close" onClick={onClose} aria-label="Close user details"><Icon name="close"/></button>
        <div className="dialog__avatar"><Avatar user={user} size="large"/></div>
        <p className="eyebrow">USER PROFILE</p>
        {editing ? <>
          <h2 id="user-dialog-title">Edit profile</h2>
          <form className="edit-form" onSubmit={submitEdit}>
            <label className="field"><span>Full name</span><input autoFocus name="username" value={values.username} onChange={(event) => setValues((current) => ({ ...current, username: event.target.value }))} maxLength={50} required /></label>
            <label className="field"><span>Email address</span><input type="email" name="email" value={values.email} onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))} required /></label>
            {error && <div className="form-notice form-notice--error" role="alert">{error}</div>}
            <div className="dialog__actions"><button type="button" className="button button--quiet" onClick={() => { setEditing(false); setError(""); }} disabled={saving}>Cancel</button><button type="submit" className="button button--primary edit-save" disabled={saving}>{saving ? <span className="spinner"/> : <><Icon name="check" size={16}/>Save changes</>}</button></div>
          </form>
        </> : <>
          <h2 id="user-dialog-title">{user.username}</h2>
          <p className="dialog__email">{user.email}</p>
          <div className="profile-meta"><span>Account ID</span><code>{user.id}</code></div>
          <div className="dialog__actions"><button className="button button--quiet" onClick={onClose}>Close</button><button className="button button--quiet edit-button" onClick={() => setEditing(true)}>Edit profile</button><button className="button button--danger" disabled={busy} onClick={() => onDelete(user)}><Icon name="trash" size={16}/>{busy ? "Deleting…" : "Delete user"}</button></div>
        </>}
      </section>
    </div>
  );
}

function DeleteDialog({ user, busy, onCancel, onConfirm }) {
  if (!user) return null;
  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="dialog dialog--delete" role="dialog" aria-modal="true" aria-labelledby="delete-title">
        <span className="delete-icon"><Icon name="trash" size={20}/></span>
        <p className="eyebrow">REMOVE ACCOUNT</p>
        <h2 id="delete-title">Delete {user.username}?</h2>
        <p className="delete-copy">This will permanently remove <strong>{user.email}</strong> from your directory.</p>
        <div className="dialog__actions"><button className="button button--quiet" onClick={onCancel} disabled={busy}>Keep user</button><button className="button button--danger" onClick={onConfirm} disabled={busy}>{busy ? "Deleting…" : "Delete account"}</button></div>
      </section>
    </div>
  );
}

export default function App() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("signup");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [signedInUser, setSignedInUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(false);

  async function loadUsers(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError("");
    try {
      const result = await api("/users");
      setUsers(Array.isArray(result.data) ? result.data : []);
    } catch (error) {
      setLoadError(error.message === "Failed to fetch" ? "Can’t reach the backend. Start the API on port 4000 and try again." : error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { loadUsers(); }, []);

  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return users;
    return users.filter((user) => `${user.username} ${user.email}`.toLowerCase().includes(normalizedQuery));
  }, [query, users]);

  async function submitAccount(values, reset) {
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signup") {
        await api("/users/signup", { method: "POST", body: JSON.stringify(values) });
        setNotice({ type: "success", message: "Account created. It’s now in your directory." });
        reset();
        await loadUsers(true);
      } else {
        const result = await api("/users/login", { method: "POST", body: JSON.stringify(values) });
        setSignedInUser(result.data);
        setNotice({ type: "success", message: `Signed in as ${result.data.username}.` });
        reset();
      }
    } catch (error) {
      setNotice({ type: "error", message: error.message === "Failed to fetch" ? "Can’t reach the backend. Make sure it’s running on port 4000." : error.message });
    } finally {
      setBusy(false);
    }
  }

  async function openUser(user) {
    setSelectedUser(user);
    try {
      const result = await api(`/users/${encodeURIComponent(user.id)}`);
      setSelectedUser(result.data);
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`/users/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE" });
      setUsers((current) => current.filter((user) => user.id !== deleteTarget.id));
      setSelectedUser(null);
      setDeleteTarget(null);
      setNotice({ type: "success", message: `${deleteTarget.username} was removed from the directory.` });
    } catch (error) {
      setNotice({ type: "error", message: error.message });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  async function updateUser(id, values) {
    setUpdating(true);
    try {
      const result = await api(`/users/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify({ username: values.username.trim(), email: values.email.trim() }),
      });
      const updatedUser = result.data;
      setUsers((current) => current.map((user) => user.id === id ? updatedUser : user));
      setSelectedUser(updatedUser);
      return updatedUser;
    } finally {
      setUpdating(false);
    }
  }

  function startDelete(user) {
    setSelectedUser(null);
    setDeleteTarget(user);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="Peopleboard home"><span className="brand-mark"><Icon name="grid" size={20}/></span><span>people<span className="brand-light">board</span><i>.</i></span></a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation"><a className="side-nav__link side-nav__link--active" href="#directory"><Icon name="users" size={18}/><span>People</span><span className="nav-count">{users.length}</span></a></nav>
        <div className="sidebar-bottom"><div className="help-card"><span className="help-card__star"><Icon name="spark" size={18}/></span><strong>Small team,<br/>big things.</strong><p>Keep your people and accounts in one tidy place.</p><span className="help-card__dots">✳ &nbsp; ✳ &nbsp; ✳</span></div><div className="sidebar-status"><span className={`status-dot ${loadError ? "status-dot--offline" : ""}`}/><span>{loadError ? "API disconnected" : "API connected"}</span></div><span className="sidebar-version">PEOPLEBOARD · V1.0</span></div>
      </aside>

      <main className="main-content" id="top">
        <header className="topbar"><div className="breadcrumb"><span>Workspace</span><span className="breadcrumb__slash">/</span><strong>People</strong></div><div className="topbar__right"><span className="topbar-date">YOUR TEAM DIRECTORY</span>{signedInUser ? <button className="profile-chip" onClick={() => setSignedInUser(null)} title="Sign out"><Avatar user={signedInUser} size="small"/><span>{signedInUser.username}</span><span className="signout-label">Sign out</span></button> : <span className="guest-chip"><span className="guest-chip__dot"/>Guest workspace</span>}</div></header>

        <div className="page-wrap">
          <section className="welcome-row"><div><div className="welcome-kicker"><span className="welcome-spark"><Icon name="spark" size={15}/></span> A LITTLE MORE ORGANIZED</div><h1>Your people,<br/><span>in one place.</span></h1><p className="welcome-copy">A clear view of everyone in your workspace.<br className="desktop-break"/> Add someone new or find the person you need.</p></div><div className="welcome-art" aria-hidden="true"><div className="art-sun"/><div className="art-card art-card--back"><span/><span/><span/></div><div className="art-card art-card--front"><div className="art-person"><i/><b/></div><div className="art-lines"><i/><i/></div><span className="art-check"><Icon name="check" size={15}/></span></div><div className="art-star">✳</div><div className="art-dot"/></div></section>

          <section className="stats-grid" aria-label="Directory summary"><article className="stat-card stat-card--total"><div className="stat-card__label">TOTAL PEOPLE <span className="stat-icon"><Icon name="users" size={16}/></span></div><div className="stat-card__value">{loading ? "—" : users.length.toString().padStart(2, "0")}</div><div className="stat-card__foot"><span className="tiny-indicator"/>In your directory</div></article><article className="stat-card stat-card--shown"><div className="stat-card__label">SHOWING NOW <span className="stat-icon"><Icon name="grid" size={16}/></span></div><div className="stat-card__value">{loading ? "—" : filteredUsers.length.toString().padStart(2, "0")}</div><div className="stat-card__foot">{query ? "Matching your search" : "All accounts"}</div></article><article className="stat-card stat-card--status"><div className="stat-card__label">WORKSPACE STATUS <span className="stat-icon"><Icon name="spark" size={16}/></span></div><div className="status-value"><span className={`status-dot ${loadError ? "status-dot--offline" : ""}`}/>{loadError ? "Needs attention" : "Looking good"}</div><div className="stat-card__foot">{loadError ? "Check your API connection" : "Everything in its place"}</div></article></section>

          <div className="content-grid" id="directory">
            <section className="directory-card" aria-labelledby="directory-title"><div className="directory-heading"><div><p className="eyebrow">THE DIRECTORY</p><h2 id="directory-title">All people <span className="heading-count">{users.length}</span></h2><p className="directory-subtitle">A friendly little list of your accounts.</p></div><button className="icon-button refresh-button" onClick={() => loadUsers(true)} disabled={refreshing} aria-label="Refresh users"><Icon name="refresh" size={18}/></button></div>
              <div className="table-toolbar"><label className="search-box"><Icon name="search" size={17}/><input type="search" aria-label="Search people" placeholder="Search by name or email…" value={query} onChange={(event) => setQuery(event.target.value)}/>{query && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setQuery("")}><Icon name="close" size={15}/></button>}</label><span className="result-label">{query ? `${filteredUsers.length} FOUND` : "RECENTLY ADDED"}</span></div>
              {loadError ? <div className="empty-state empty-state--error"><span className="empty-illustration empty-illustration--error"><Icon name="refresh" size={24}/></span><h3>Can’t load your people yet</h3><p>{loadError}</p><button className="button button--quiet" onClick={() => loadUsers()}>Try again <Icon name="arrow" size={15}/></button></div> : loading ? <div className="loading-state"><span className="spinner spinner--dark"/><span>Gathering your directory…</span></div> : filteredUsers.length === 0 ? <div className="empty-state"><span className="empty-illustration"><Icon name={query ? "search" : "users"} size={24}/></span><h3>{query ? "No matches found" : "A fresh start"}</h3><p>{query ? "Try another name or email address." : "Your directory is ready for its first person."}</p>{query ? <button className="text-button" onClick={() => setQuery("")}>Clear search</button> : <button className="button button--quiet" onClick={() => document.getElementById("account-form")?.scrollIntoView({ behavior: "smooth", block: "center" })}>Add the first person <Icon name="arrow" size={15}/></button>}</div> : <div className="people-list">{filteredUsers.map((user) => <article className="person-row" key={user.id}><button className="person-main" onClick={() => openUser(user)} aria-label={`View ${user.username}`}><Avatar user={user}/><span className="person-info"><strong>{user.username}</strong><span>{user.email}</span></span><span className="person-arrow"><Icon name="arrow" size={16}/></span></button><button className="row-delete" onClick={() => startDelete(user)} aria-label={`Delete ${user.username}`} title="Delete user"><Icon name="trash" size={16}/></button></article>)}</div>}
              <footer className="directory-footer"><span><span className="footer-dot"/>Your directory is up to date</span><span>POWERED BY PEOPLEBOARD</span></footer>
            </section>

            <div className="form-column"><UserForm mode={mode} setMode={setMode} onSubmit={submitAccount} busy={busy} notice={notice} clearNotice={() => setNotice(null)}/><div className="tip-card"><span className="tip-icon"><Icon name="spark" size={16}/></span><p><strong>A little tip</strong><br/>Use the search bar to find anyone by name or email.</p></div></div>
          </div>
          <footer className="page-footer"><span>Made for the people who make it happen.</span><span>PEOPLEBOARD <i>✳</i> SIMPLE BY DESIGN</span></footer>
        </div>
      </main>
      <UserDialog user={selectedUser} busy={updating} onClose={() => setSelectedUser(null)} onDelete={startDelete} onUpdate={updateUser}/>
      <DeleteDialog user={deleteTarget} busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete}/>
    </div>
  );
}
