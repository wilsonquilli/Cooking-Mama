import { Link } from 'react-router-dom';
import Mascot from '../components/Mascot.jsx';

function InfoPage({ title, children }) {
  return (
    <article className="page prose">
      <title>{`${title} | Cooking Mama`}</title>
      <Mascot />
      <h1>{title}</h1>
      {children}
    </article>
  );
}

export function Privacy() {
  return (
    <InfoPage title="Privacy">
      <p>Without an account, everything you add is saved only in your browser on this device. Clearing this site&rsquo;s data in your browser settings permanently deletes it.</p>
      <p>With an account, your name, email, recipes, meals, groceries and nutrition log are saved in Cooking Mama&rsquo;s database so you can use them on any device. Photos stay on the device where you added them.</p>
      <p>People in your families can see the family&rsquo;s meal plan and grocery list, the recipes you share with them, and a note of who made each change. They can&rsquo;t see your personal lists, private recipes, nutrition log or email.</p>
    </InfoPage>
  );
}

export function NotFound() {
  return (
    <InfoPage title="Page not found">
      <p>There&rsquo;s nothing at this address.</p>
      <Link className="button" to="/">Go to Home</Link>
    </InfoPage>
  );
}
