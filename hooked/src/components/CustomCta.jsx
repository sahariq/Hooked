import { Link } from 'react-router-dom';
import Lift from './Lift';
import useFlood from '../hooks/useFlood';
import './CustomCta.css';

/*
  A burgundy band that floods in from a circle as you scroll to it, pointing people to custom
  orders. Used at the bottom of the shop, product and shipping pages.
*/
export default function CustomCta({ title = ["Can't find exactly", 'what you want?'], text = "Tell us what you have in mind: colours, size, a photo for reference. We'll make it with you." }) {
  const ref = useFlood();
  return (
    <section className="custom-cta" ref={ref} data-no-reveal aria-label="Custom orders">
      <div className="wrap custom-cta-inner">
        <Lift as="h2" lines={title} trigger="inview" />
        <div className="custom-cta-side">
          <p>{text}</p>
          <Link to="/custom" className="btn btn-cherry btn-lg">Start a custom order</Link>
        </div>
      </div>
    </section>
  );
}
