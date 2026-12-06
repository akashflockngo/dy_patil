import { FAQ } from '../../../constants/campusData.js';
import { Heading } from '../../../components/ui/Heading.jsx';

export default function FaqSection() {
  return (
    <section id="faq" className="section faq" aria-labelledby="faq-title">
      <div className="wrap faq-grid">
        <Heading id="faq-title" className="display small">
          Common questions
        </Heading>
        <div className="faq-list">
          {FAQ.map((item) => (
            <details key={item.q} className="faq-item">
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
