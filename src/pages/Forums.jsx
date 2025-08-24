import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import HeaderQuote from "../components/HeaderQuote.jsx";

function Forums() {
    return(
        <>
            <Navbar />

            <HeaderQuote pageKey = "forums" button = "discuss" />

            <Footer />
        </>
    );
}

export default Forums