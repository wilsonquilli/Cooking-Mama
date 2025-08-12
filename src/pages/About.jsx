import Footer from "../components/Footer.jsx";
import Navbar from "../components/Navbar.jsx";
import './About.css';
import PlaceHolder from '../assets/Placeholder_Cooking_Mama_Logo.png';

export default function Home() {
    return (
        <>
        <Navbar />
            <div className = "headers">
                <h1>
                    Cooking Mama
                </h1>
                <h2>
                    Where Love Meets Flavor
                </h2>
                <h4>
                    Cook smarter. Plan better. Live healthier.
                </h4>
            </div>
            <div className = "starter_buttons">
                 <button> Get Started </button>
                 <button> Upload Recipe </button>
            </div>
            <div className = "layer"> 
                <div className = "layer_text">
                    <h3>Upload Recipes</h3> 
                    <p>Contribute your own culinary creations by uploading custom recipes, compete with ingredients, instructions, images, and tags. </p>
                    <button>Upload Recipes!</button>
                </div> 
                <div className = "layer_images">
                    <img src={PlaceHolder} />
                </div>
            </div>
             <div className = "layer"> 
                <div className = "layer_text">
                    <h3>Meal Planner</h3> 
                    <p>Invite family members to join a shared Family Plan using a unique family code. Collaboratively schedule meals for the week, such as planning dinnners or special occasions together. </p>
                    <button>Plan Meals!</button>
                </div> 
                <div className = "layer_images">
                    <img src={PlaceHolder} />
                </div>
            </div>
             <div className = "layer"> 
                <div className = "layer_text">
                    <h3>Grocery List</h3> 
                    <p> Automatically generate grocery lists based on selected recipes or meal plans, helping you stay organized while shopping. </p>
                    <button> Create List! </button>
                </div> 
                <div className = "layer_images">
                    <img src={PlaceHolder} />
                </div>
            </div>
             <div className = "layer"> 
                <div className = "layer_text">
                    <h3>Save Recipes</h3> 
                    <p>Bookmark and organize your favorite recipes for easy access, enabling a personalized digital cookbook experience.</p>
                    <button>Save Recipes!</button>
                </div> 
                <div className = "layer_images">
                    <img src={PlaceHolder} />
                </div>
            </div>
             <div className = "layer"> 
                <div className = "layer_text">
                    <h3>Nutrition Helper</h3> 
                    <p>Track calories per recipe or meal to support users in meeting their nutritional and health goals. Log fasting windows, receive reminders, and monitor progress for various fasting schedules such as 16:8 or 5:2 protocols. </p>
                    <button>Help Your Nutrition!</button>
                </div> 
                <div className = "layer_images">
                    <img src={PlaceHolder} />
                </div>
            </div>
             <div className = "layer"> 
                <div className = "layer_text">
                    <h3> Forums </h3> 
                    <p> Engage with the Cooking Mama community by leaving comments on recipes, sharing tips, and joining discussions in dedicated forums. </p>
                    <button>Discuss!</button>
                </div> 
                <div className = "layer_images">
                    <img src={PlaceHolder} />
                </div>
            </div>
        <Footer /> 
        </>
    );
}