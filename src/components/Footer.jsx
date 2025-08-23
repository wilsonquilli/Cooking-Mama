import './Components.css';
import { useNavigate } from 'react-router-dom';

function Footer() {
const navigate = useNavigate();

    return (
        <footer>

            <div className='footer'>
                &copy; 2025 Cooking Mama | 
                <span onClick={() => navigate('/privacy')} className = "footer-link"> Privacy </span> | 
                <span onClick={() => navigate('/contact')} className = "footer-link"> Contact </span> |  
                <a href="https://github.com/wilsonquilli" target="_blank" className="footer-link">
                    GitHub
                </a>
            </div>

            <div className = 'footer_links'>
                <li onClick = {() => navigate('/recipes')}> Recipes </li>
                <li onClick ={() => navigate('mealplanner')}> Meal Planner </li>
                <li onClick = {() => navigate('grocerylist')}> Grocery List </li>
                <li onClick = {() => navigate('nutritionhelper')}> Nutrition Helper </li>
                <li onClick = {() => navigate('forums')}> Forums </li>
            </div>
            
        </footer>
    );
}

export default Footer