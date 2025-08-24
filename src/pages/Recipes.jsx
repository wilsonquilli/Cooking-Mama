import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import HeaderQuote from "../components/HeaderQuote.jsx";

function Recipes() {
    return (
        <>
           <Navbar />

            <section>
                <HeaderQuote pageKey = "recipes" button = "View Recipes!" />
            </section>

           <Footer /> 
        </>
    );
}

export default Recipes