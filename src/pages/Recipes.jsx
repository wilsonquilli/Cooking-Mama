import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import HeaderQuote from "../components/HeaderQuote.jsx";
import { useEffect, useState } from "react";

function Recipes() {
    const [recipes, setRecipes] = useState([]);
    const [newRecipe, setNewRecipe] = useState({
        title: "",
        ingredients: "",
        instructions: "",
        tags: "",
        imageFile: null
    });

    // Fetch existing recipes
    useEffect(() => {
        fetch("http://localhost:5000/recipes")
        .then(res => res.json())
        .then(data => setRecipes(data));
    }, []);

    // Handle form input changes
    const handleChange = (e) => {
        const { name, value, files } = e.target;
        if (name === "imageFile") {
            setNewRecipe(prev => ({ ...prev, imageFile: files[0] }));
        } else {
            setNewRecipe(prev => ({ ...prev, [name]: value }));
        }
    };

    // Submit new recipe with FormData
    const addRecipe = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append("title", newRecipe.title);
        formData.append("ingredients", JSON.stringify(newRecipe.ingredients.split("\n")));
        formData.append("instructions", newRecipe.instructions);
        formData.append("tags", JSON.stringify(newRecipe.tags.split(",")));
        if (newRecipe.imageFile) {
            formData.append("image", newRecipe.imageFile);
        }

        await fetch("http://localhost:5000/recipes", {
            method: "POST",
            body: formData
        });

        // Reset form and refresh recipes
        setNewRecipe({ title: "", ingredients: "", instructions: "", tags: "", imageFile: null });
        fetch("http://localhost:5000/recipes")
        .then(res => res.json())
        .then(data => setRecipes(data));
    };

    return (
        <>
            <Navbar />

            <section>
                <HeaderQuote pageKey="recipes" button="View Recipes!" />

                <h2>Upload a Recipe</h2>
                <form onSubmit={addRecipe} encType="multipart/form-data">
                    <input
                        type="text"
                        name="title"
                        placeholder="Recipe Title"
                        value={newRecipe.title}
                        onChange={handleChange}
                        required
                    />
                    <textarea
                        name="ingredients"
                        placeholder="Ingredients (one per line)"
                        value={newRecipe.ingredients}
                        onChange={handleChange}
                        required
                    />
                    <textarea
                        name="instructions"
                        placeholder="Instructions"
                        value={newRecipe.instructions}
                        onChange={handleChange}
                        required
                    />
                    <input
                        type="text"
                        name="tags"
                        placeholder="Tags (comma separated)"
                        value={newRecipe.tags}
                        onChange={handleChange}
                    />
                    <input
                        type="file"
                        name="imageFile"
                        accept="image/*"
                        onChange={handleChange}
                    />
                    <button type="submit">Add Recipe</button>
                </form>

                <h2>All Recipes</h2>
                <ul>
                    {recipes.map(recipe => (
                        <li key={recipe.id}>
                            <h3>{recipe.title}</h3>
                            {recipe.image && <img src={`http://localhost:5000/uploads/${recipe.image}`} alt={recipe.title} width="200" />}
                            <p><strong>Ingredients:</strong> {recipe.ingredients.join(", ")}</p>
                            <p><strong>Instructions:</strong> {recipe.instructions}</p>
                            <p><strong>Tags:</strong> {recipe.tags.join(", ")}</p>
                        </li>
                    ))}
                </ul>
            </section>

            <Footer />
        </>
    );
}

export default Recipes;