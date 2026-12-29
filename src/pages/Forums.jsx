import { Link } from 'react-router-dom';
import Mascot from '../components/Mascot.jsx';
import PageHeader from '../components/PageHeader.jsx';

function Forums() {
  return (
    <div className="page">
      <PageHeader title="Forums" />
      <section className="empty">
        <Mascot />
        <h2>The forums aren&rsquo;t open yet</h2>
        <p>This is where you&rsquo;ll be able to comment on recipes, share tips and join discussions with the Cooking Mama community.</p>
        <Link className="button button-quiet" to="/recipes">Go to your recipes</Link>
      </section>
    </div>
  );
}

export default Forums;
