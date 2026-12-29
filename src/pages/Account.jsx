import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { logOut, moveBrowserData, rename, useAccount } from '../lib/account.js';
import { hasBrowserData } from '../lib/browserData.js';
import { notify } from '../lib/toast.js';
import { useSubmit } from '../lib/useSubmit.js';

function MoveData() {
  const [found, setFound] = useState(hasBrowserData);
  const { submit, busy, error } = useSubmit(async () => {
    await moveBrowserData();
    setFound(false);
    notify('Moved into your account.');
  });
  if (!found) return null;

  return (
    <section className="empty">
      <h2>Saved in this browser</h2>
      <p>There are recipes, meals or groceries here from before you logged in. If they&rsquo;re yours, move them into your account. Days you already planned there stay as they are.</p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button type="button" className="button" disabled={busy} onClick={submit}>{busy ? 'Moving\u2026' : 'Move into my account'}</button>
    </section>
  );
}

function Account() {
  const account = useAccount();
  const [name, setName] = useState(account.name);
  const saving = useSubmit(async () => {
    await rename(name.trim());
    notify('Name saved.');
  });
  const leaving = useSubmit(logOut);

  if (account.status !== 'in') return <Navigate to="/login" replace />;

  return (
    <div className="page">
      <PageHeader title="Account" />
      <MoveData />
      <section className="narrow">
        <form className="form" onSubmit={saving.submit}>
          <label>
            Your name
            <input type="text" autoComplete="given-name" required maxLength="60" pattern=".*\S.*" title="Enter your name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {saving.error && <p className="field-error" role="alert">{saving.error}</p>}
          <div className="actions"><button type="submit" className="button" disabled={saving.busy || name.trim() === account.name}>Save name</button></div>
        </form>
      </section>
      <section className="narrow">
        <h2>Log in details</h2>
        <p>{account.email}</p>
        <p><Link to="/reset-password">Change password</Link></p>
      </section>
      <div className="actions">
        <Link className="button button-quiet" to="/family">Your families</Link>
        <button type="button" className="button button-quiet" disabled={leaving.busy} onClick={leaving.submit}>Log Out</button>
      </div>
      {leaving.error && <p className="field-error" role="alert">{leaving.error}</p>}
    </div>
  );
}

export default Account;
