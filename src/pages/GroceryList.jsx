import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import "./Pages.css";
import Placeholder from "../assets/Placeholder_Cooking_Mama_Logo.png";
import FruitsIcon from "../assets/fruits.png";
import VegetablesIcon from "../assets/vegetables.png";
import GrainsIcon from "../assets/grains.png";
import ProteinIcon from "../assets/protein.png";
import HouseholdIcon from "../assets/household.png";
import FrozenIcon from "../assets/frozen.png";
import BeveragesIcon from "../assets/beverages.png";
import MeatIcon from "../assets/meat.png";
import CannedIcon from "../assets/canned.png";
import SnacksIcon from "../assets/snacks.png";
import SaucesIcon from "../assets/sauces.png";
import ExtraIcon from "../assets/extra.png";

function GroceryList() {
    const categories = [
        { name: "Fruits", icon: FruitsIcon },
        { name: "Vegetables", icon: VegetablesIcon },
        { name: "Grains", icon: GrainsIcon },
        { name: "Protein", icon: ProteinIcon },
        { name: "Household", icon: HouseholdIcon },
        { name: "Frozen", icon: FrozenIcon },
        { name: "Beverages", icon: BeveragesIcon },
        { name: "Meat", icon: MeatIcon },
        { name: "Canned Goods", icon: CannedIcon },
        { name: "Snacks", icon: SnacksIcon },
        { name: "Sauces", icon: SaucesIcon },
        { name: "Extra", icon: ExtraIcon }
    ];

    const handleCategoryClick = (category) => {
        alert(`You clicked: ${category}`);
        // Later: Open a modal or input field to add/edit items for this category
    };

    const GroceryListQuotes = [

    ];

    return (
        <>
            <Navbar />

            <section>
                <div className="gl-header">
                    <img src={Placeholder} alt="groceries" />
                    <div className="gl-text">
                        <h1>"Plans are nothing; Planning is Everything" - Dwight D. Eisenhower</h1>
                        <button>Create Grocery List Now!</button>
                    </div>
                </div>
            </section>

            <section className="grocery-list">
                <h1>Grocery List</h1>
                <div className="grocery-grid">
                    {categories.map((cat, index) => (
                        <div key={index} className="grocery-card" onClick={() => handleCategoryClick(cat.name)}>
                            <img src={cat.icon} alt={cat.name} />
                            <h2>{cat.name}</h2>
                        </div>
                    ))}
                </div>

                <div className="grocery-buttons">
                    <button>Edit List</button>
                    <button>Save as PDF File</button>
                </div>
            </section>

            <section className="gl-suggestions">
                <h1>Suggestions</h1>
                <p>Item 1</p>
            </section>

            <button className = "BackToMeal">
                Back to Meal Planner
            </button>

            <Footer />
        </>
    );
}

export default GroceryList;