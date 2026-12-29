import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Mascot from '../components/Mascot.jsx';
import {
  changePassword, logIn, resendConfirmation, sendPasswordReset, signUp, useAccount,
} from '../lib/account.js';
import { hasBrowserData } from '../lib/browserData.js';
import { notify } from '../lib/toast.js';
import { useSubmit } from '../lib/useSubmit.js';

function AuthPage({ title, children }) {
  return (
    <div className="page auth-page">
      <title>{`${title} | Cooking Mama`}</title>
      <Mascot />
      <h1>{title}</h1>
      {children}
    </div>
  );
}

function EmailField({ value, onChange }) {
  return (
    <label>
      Email
      <input type="email" name="email" autoComplete="email" required value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function PasswordField({ isNew, label = 'Password', value, onChange }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <label>
        {label}
        <input
          type={visible ? 'text' : 'password'}
          name="password"
          autoComplete={isNew ? 'new-password' : 'current-password'}
          minLength={isNew ? 8 : undefined}
          aria-describedby={isNew ? 'password-hint' : undefined}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      <button type="button" className="text-button" aria-pressed={visible} onClick={() => setVisible(!visible)}>
        {visible ? 'Hide password' : 'Show password'}
      </button>
      {isNew && <p className="hint" id="password-hint">At least 8 characters.</p>}
    </div>
  );
}

function SubmitButton({ busy, error, children }) {
  return (
    <>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button type="submit" className="button" disabled={busy}>{busy ? 'One moment\u2026' : children}</button>
    </>
  );
}

function CheckEmail({ email }) {
  const { submit, busy, error } = useSubmit(async () => {
    await resendConfirmation(email);
    notify(`Sent another link to ${email}.`);
  });

  return (
    <AuthPage title="Check your email">
      <p>We sent a link to <strong>{email}</strong>. Open it to finish creating your account.</p>
      <p className="muted">Nothing after a few minutes? Look in your spam folder. If you already have an account with this email, <Link to="/login">log in</Link> instead.</p>
      <form className="form" onSubmit={submit}>
        <SubmitButton busy={busy} error={error}>Send it again</SubmitButton>
      </form>
    </AuthPage>
  );
}

export function SignUp() {
  const { status } = useAccount();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [sentTo, setSentTo] = useState('');
  const [bringing] = useState(hasBrowserData);
  const change = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));
  const { submit, busy, error } = useSubmit(async () => {
    const email = form.email.trim();
    if (await signUp({ ...form, name: form.name.trim(), email })) setSentTo(email);
  });

  if (status === 'in') return <Navigate to="/" replace />;
  if (sentTo) return <CheckEmail email={sentTo} />;

  return (
    <AuthPage title="Create your account">
      {bringing && <p>The recipes, meals and groceries saved in this browser will move into your new account.</p>}
      <form className="form" onSubmit={submit}>
        <label>
          Your name
          <input
            type="text"
            name="name"
            autoComplete="given-name"
            required
            maxLength="60"
            pattern=".*\S.*"
            title="Enter your name"
            aria-describedby="name-hint"
            value={form.name}
            onChange={(e) => change('name')(e.target.value)}
          />
          <span className="hint" id="name-hint">Your family sees this next to your changes.</span>
        </label>
        <EmailField value={form.email} onChange={change('email')} />
        <PasswordField isNew value={form.password} onChange={change('password')} />
        <SubmitButton busy={busy} error={error}>Sign Up</SubmitButton>
      </form>
      <p>Already have an account? <Link to="/login">Log In</Link></p>
    </AuthPage>
  );
}

export function LogIn() {
  const { status } = useAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { submit, busy, error } = useSubmit(() => logIn(email.trim(), password));

  if (status === 'in') return <Navigate to="/" replace />;

  return (
    <AuthPage title="Welcome back">
      <form className="form" onSubmit={submit}>
        <EmailField value={email} onChange={setEmail} />
        <PasswordField value={password} onChange={setPassword} />
        <SubmitButton busy={busy} error={error}>Log In</SubmitButton>
      </form>
      <p><Link to="/forgot-password">Forgot your password?</Link></p>
      <p>New here? <Link to="/signup">Sign Up</Link></p>
    </AuthPage>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { submit, busy, error } = useSubmit(async () => {
    await sendPasswordReset(email.trim());
    setSent(true);
  });

  if (sent) {
    return (
      <AuthPage title="Check your email">
        <p>If <strong>{email.trim()}</strong> has an account, a link to choose a new password is on its way.</p>
        <p><Link to="/login">Back to Log In</Link></p>
      </AuthPage>
    );
  }
  return (
    <AuthPage title="Forgot your password?">
      <p>Enter your email and we&rsquo;ll send you a link to choose a new one.</p>
      <form className="form" onSubmit={submit}>
        <EmailField value={email} onChange={setEmail} />
        <SubmitButton busy={busy} error={error}>Send link</SubmitButton>
      </form>
      <p><Link to="/login">Back to Log In</Link></p>
    </AuthPage>
  );
}

export function ResetPassword() {
  const { status } = useAccount();
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const { submit, busy, error } = useSubmit(async () => {
    await changePassword(password);
    notify('Your new password is saved.');
    setDone(true);
  });

  if (done) return <Navigate to="/" replace />;
  if (status === 'loading') return null;
  if (status === 'out') {
    return (
      <AuthPage title="Ask for a new link">
        <p>This link has expired or was already used.</p>
        <Link className="button" to="/forgot-password">Send a new link</Link>
      </AuthPage>
    );
  }
  return (
    <AuthPage title="Choose a new password">
      <form className="form" onSubmit={submit}>
        <PasswordField isNew label="New password" value={password} onChange={setPassword} />
        <SubmitButton busy={busy} error={error}>Save password</SubmitButton>
      </form>
    </AuthPage>
  );
}
