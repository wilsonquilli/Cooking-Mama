import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy } from 'lucide-react';
import FamilyNews from '../components/FamilyNews.jsx';
import Mascot from '../components/Mascot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Sheet from '../components/Sheet.jsx';
import { createFamily, joinFamily, removeFromFamily, replaceFamilyCode, useAccount } from '../lib/account.js';
import { useStore } from '../lib/store.js';
import { notify } from '../lib/toast.js';
import { useSubmit } from '../lib/useSubmit.js';

const MAX_FAMILIES = 3;

function RemoveSheet({ family, member, isMe, onClose }) {
  const { submit, busy, error } = useSubmit(async () => {
    await removeFromFamily(family.id, member.id);
    notify(isMe ? `You left ${family.name}.` : `${member.name} was removed from ${family.name}.`);
    onClose();
  });
  const isLast = family.members.length === 1;
  const title = isMe ? `Leave ${family.name}?` : `Remove ${member.name}?`;
  const who = isMe ? 'You' : member.name;
  const whose = isMe ? 'your' : 'their';

  return (
    <Sheet title={title} onClose={onClose}>
      <p>
        {isLast
          ? 'You are the only member, so the family, its meal plan and its grocery list will be deleted for good. Your recipes stay with you.'
          : `${who} will lose access to this family's meals and groceries, and ${whose} recipes will stop being shared with it.`}
        {!isLast && isMe && member.isHeadOfHousehold && ' The longest-standing member becomes the Head of Household.'}
      </p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
        <button type="button" className="button" disabled={busy} onClick={submit}>
          {isMe ? (isLast ? 'Leave and delete' : 'Leave family') : 'Remove'}
        </button>
      </div>
    </Sheet>
  );
}

function FamilyCard({ family, myId }) {
  const [removing, setRemoving] = useState(null);
  const isHead = family.headOfHouseholdId === myId;
  const code = `${family.code.slice(0, 4)}-${family.code.slice(4)}`;
  const newCode = useSubmit(async () => {
    await replaceFamilyCode(family.id);
    notify('New code ready. The old one no longer works.');
  });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      notify('Family Code copied.');
    } catch {
      notify(`Couldn't copy it. The code is ${code}.`);
    }
  };

  return (
    <section className="family">
      <h2>{family.name}</h2>
      <div className="family-code">
        <p>Family Code</p>
        <strong>{code}</strong>
        <button type="button" className="icon-button" aria-label={`Copy the code for ${family.name}`} onClick={copy}><Copy aria-hidden="true" /></button>
      </div>
      <p className="hint">Anyone with this code can join, so share it only with your family.</p>
      <ul className="members">
        {family.members.map((member) => (
          <li key={member.id}>
            <span>
              {member.name}{member.id === myId && ' (you)'}
              {member.isHeadOfHousehold && <small>Head of Household</small>}
            </span>
            {isHead && member.id !== myId && (
              <button type="button" className="text-button danger" aria-label={`Remove ${member.name}`} onClick={() => setRemoving(member)}>Remove</button>
            )}
          </li>
        ))}
      </ul>
      {newCode.error && <p className="field-error" role="alert">{newCode.error}</p>}
      <div className="actions">
        {isHead && <button type="button" className="button button-quiet" disabled={newCode.busy} onClick={newCode.submit}>Get a new code</button>}
        <button type="button" className="button button-quiet" onClick={() => setRemoving(family.members.find((m) => m.id === myId))}>Leave family</button>
      </div>
      {removing && <RemoveSheet family={family} member={removing} isMe={removing.id === myId} onClose={() => setRemoving(null)} />}
    </section>
  );
}

function AddFamily() {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const joining = useSubmit(async () => {
    const family = await joinFamily(code);
    setCode('');
    notify(`You joined ${family.name}.`);
  });
  const creating = useSubmit(async () => {
    const family = await createFamily(name.trim());
    setName('');
    notify(`${family.name} is ready. Share its code so people can join.`);
  });

  return (
    <div className="family-add">
      <section>
        <h2>Join a family</h2>
        <form className="form" onSubmit={joining.submit}>
          <label>
            Family Code
            <input
              type="text" required maxLength="12" autoComplete="off" autoCapitalize="characters" spellCheck="false"
              placeholder="ABCD-2345" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </label>
          {joining.error && <p className="field-error" role="alert">{joining.error}</p>}
          <button type="submit" className="button" disabled={joining.busy}>Join family</button>
        </form>
      </section>
      <section>
        <h2>Start a family</h2>
        <form className="form" onSubmit={creating.submit}>
          <label>
            Family name
            <input type="text" required maxLength="60" pattern=".*\S.*" title="Enter a name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {creating.error && <p className="field-error" role="alert">{creating.error}</p>}
          <button type="submit" className="button" disabled={creating.busy}>Create family</button>
        </form>
      </section>
    </div>
  );
}

function Family() {
  const { status, id } = useAccount();
  const { families } = useStore();

  return (
    <div className="page">
      <PageHeader title="Family" />
      {status !== 'in' ? (
        <section className="empty">
          <Mascot />
          <h2>Plan dinner together</h2>
          <p>Share a meal plan, recipes and a grocery list with your family. Everyone needs an account first.</p>
          <div className="actions">
            <Link className="button" to="/signup">Sign Up</Link>
            <Link className="button button-quiet" to="/login">Log In</Link>
          </div>
        </section>
      ) : (
        <>
          <FamilyNews area="family" />
          {families.map((family) => <FamilyCard key={family.id} family={family} myId={id} />)}
          {families.length < MAX_FAMILIES
            ? <AddFamily />
            : <p className="muted">You&rsquo;re in {MAX_FAMILIES} families, which is the most you can join.</p>}
        </>
      )}
    </div>
  );
}

export default Family;
