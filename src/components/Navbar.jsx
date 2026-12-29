import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import Logo from '../assets/logo-face.png';
import Sheet from './Sheet.jsx';
import { useAccount } from '../lib/account.js';

const LINKS = [
  ['/', 'Home'],
  ['/recipes', 'Recipes'],
  ['/mealplanner', 'Planner'],
  ['/grocerylist', 'Groceries'],
  ['/nutritionhelper', 'Nutrition'],
  ['/forums', 'Forums'],
];

function Navbar() {
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const closeMenu = () => setMenuOpen(false);
  const loggedIn = useAccount().status === 'in';
  const accountLinks = loggedIn ? [['/family', 'Family'], ['/account', 'Account']] : [['/login', 'Log In'], ['/signup', 'Sign Up']];

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/recipes?q=${encodeURIComponent(query.trim())}` : '/recipes');
    setQuery('');
    closeMenu();
  };

  const search = (
    <form className="search" role="search" onSubmit={handleSearch}>
      <Search aria-hidden="true" />
      <input
        type="search"
        aria-label="Search recipes"
        placeholder="Search recipes"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
    </form>
  );

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        <img src={Logo} alt="" width="44" height="44" />
        <span>Cooking Mama</span>
      </Link>

      <nav className="nav-links" aria-label="Main">
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>
        ))}
      </nav>

      <div className="nav-extras">
        {search}
        <Link to={accountLinks[0][0]}>{accountLinks[0][1]}</Link>
        <Link to={accountLinks[1][0]} className={`button button-small ${loggedIn ? 'button-quiet' : ''}`}>{accountLinks[1][1]}</Link>
      </div>

      <button type="button" className="icon-button menu-button" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
        <Menu aria-hidden="true" />
      </button>

      {menuOpen && (
        <Sheet title="Menu" onClose={closeMenu}>
          {search}
          <nav className="menu-links" aria-label="More pages">
            {[...LINKS.slice(-1), ...(loggedIn ? accountLinks : [])].map(([to, label]) => (
              <NavLink key={to} to={to} onClick={closeMenu}>{label}</NavLink>
            ))}
          </nav>
          {!loggedIn && (
            <div className="actions">
              <Link to="/login" className="button button-quiet" onClick={closeMenu}>Log In</Link>
              <Link to="/signup" className="button" onClick={closeMenu}>Sign Up</Link>
            </div>
          )}
        </Sheet>
      )}
    </header>
  );
}

export default Navbar;
