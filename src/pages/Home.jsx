import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import HeaderQuote from "../components/HeaderQuote";
import { useEffect, useState } from "react";

function Home() {
    return(
        <>
            <Navbar />

            <HeaderQuote pageKey = "home" button = "Let's Go!" />

            <Footer />
        </>
    );
}

export default Home