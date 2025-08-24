import { useState } from 'react';
import Logo from '../assets/Placeholder_Cooking_Mama_Logo.png';
import { Link } from 'react-router-dom';
import './Components.css';

function Navbar() {
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    console.log('Searching for:', query);
  };

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };

  return (
    <nav className="navbar-container">
      <div className="logo">
        <h1>Cooking Mama</h1>
        <img src={Logo} alt="Cooking Mama Logo" />
      </div>

      <div className={`hamburger ${menuOpen ? 'open' : ''}`} onClick={toggleMenu}>
        <span></span>
        <span></span>
        <span></span>
      </div>

      <div className={`nav-links ${menuOpen ? 'active' : ''}`}>
        <Link to = "/" onClick = {() => setMenuOpen(false)}> Home </Link>
        <Link to="/about" onClick={() => setMenuOpen(false)}>About</Link>
        <Link to="/recipes" onClick={() => setMenuOpen(false)}>Recipes</Link>
        <Link to = "/mealplanner" onClick = {() => setMenuOpen(false)}> Meal Planner </Link>
        <Link to = "/grocerylist" onClick = {() => setMenuOpen(false)}> Grocery List </Link>
        <Link to = "/nutritionhelper" onClick = {() => setMenuOpen(false)}> Nutrition Helper </Link>
        <Link to = "/forums" onClick = {() => setMenuOpen(false)}> Forums </Link>
        <div className="searchBar">
          <form onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Search Recipes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>
        </div>
        <div className="loginSignup">
          <button>Log In</button>
          <button>Sign Up</button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
