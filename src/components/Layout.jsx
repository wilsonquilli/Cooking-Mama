import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import TabBar from './TabBar.jsx';
import Footer from './Footer.jsx';
import Toast from './Toast.jsx';
import Mascot from './Mascot.jsx';
import { refreshNow, retry, useAccount } from '../lib/account.js';

// These pages don't need the account's data, so they never wait for it.
const ALWAYS_READY = ['/privacy', '/reset-password', '/forums'];

function Waiting({ error }) {
  return (
    <div className="page">
      <title>Cooking Mama</title>
      <section className="empty" role="status">
        <Mascot />
        <h1>{error ? 'Your kitchen didn\u2019t load' : 'Getting your kitchen ready\u2026'}</h1>
        {error && <p>{error}</p>}
        {error && <button type="button" className="button" onClick={retry}>Try again</button>}
      </section>
    </div>
  );
}

function Layout() {
  const { pathname, hash } = useLocation();
  const { ready, error, recovering } = useAccount();
  const navigate = useNavigate();

  // Family members may have changed something since the last page.
  useEffect(refreshNow, [pathname]);

  useEffect(() => {
    if (recovering) navigate('/reset-password', { replace: true });
  }, [recovering, navigate]);

  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Navbar />
      <main id="main" tabIndex={-1}>
        {ready || ALWAYS_READY.includes(pathname) ? <Outlet /> : <Waiting error={error} />}
      </main>
      <Footer />
      <Toast />
      <TabBar />
    </>
  );
}

export default Layout;
