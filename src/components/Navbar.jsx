import {useState} from 'react';
import Logo from '../assets/Placeholder_Cooking_Mama_Logo.png';
import './Navbar.css';

function Navbar() {

        const [query, setQuery] = useState('');
        const handleSearch = (e) => {
            e.preventDefault();
            console.log('Searching for:', query);
        
    }
    
    return(
        <nav>
            <div className = 'navbar'>
                <div className = 'logo'>
                    <h1> Cooking Mama </h1>
                    <img src = {Logo} />
                </div>
                <div className = 'searchBar'>
                    <form onSubmit = {handleSearch}>
                        <input type = "text" placeholder = 'Search Recipes' value = {query} onChange = {(e) => setQuery(e.target.value)} />
                        <button type = "submit"> Search </button>
                    </form>
                </div>
                <div className = 'loginSignup'>
                    <button>
                        Log In
                    </button>
                    <button>
                        Sign Up
                    </button>
                </div>
            </div>
        </nav>
    );
}

export default Navbar