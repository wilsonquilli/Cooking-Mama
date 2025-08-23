import './Components.css';

function Card({ title, description, image, variant }) {
    const cardClass = `card ${variant ? `card-${variant}` : ''}`;

    return(
        <div className = {cardClass}>
            {image && <img className = 'card-image' src = {image} alt = {title} />}
            <h2 className = "card-title"> {title} </h2>
            <p className = "card-description"> {description} </p>
        </div>
    );
}

export default Card