import "./Components.css";
import quotesData from "./quotesData.js";
import { useEffect, useState } from "react";

function HeaderQuote({ pageKey, button, variant }) {
    const [selectedQuote, setSelectedQuote] = useState(null);

    useEffect(() => {
        if (quotesData[pageKey]) {
            const randomIndex = Math.floor(Math.random() * quotesData[pageKey].length);
            setSelectedQuote(quotesData[pageKey][randomIndex]);
        }
    }, [pageKey]);

    if (!selectedQuote) return null;

    const HeaderQuoteClass = `quote ${variant ? `quote-${variant}` : ''}`;

    return (
        <div className={HeaderQuoteClass}>
            {selectedQuote.image && (
                <img
                    className="quote-image"
                    src={selectedQuote.image}
                    alt={selectedQuote.quote}
                />
            )}
            <div className="quoteheader-text">
                <h1 className="quote-text">{selectedQuote.quote}</h1>
                <button
                    className="quote-button"
                    onClick={() => {
                        const aboutSection = document.getElementById('about');
                        if (aboutSection) {
                            aboutSection.scrollIntoView({ behavior: 'smooth' });
                        }
                    }}
                >
                    {button}
                </button>
            </div>
        </div>
    );
}

export default HeaderQuote;