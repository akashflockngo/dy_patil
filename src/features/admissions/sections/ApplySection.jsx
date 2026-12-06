import { ADMISSIONS_STEPS } from '../../../constants/campusData.js';
import EnquiryForm from '../components/EnquiryForm.jsx';
import { Heading } from '../../../components/ui/Heading.jsx';

export default function ApplySection() {
  return (
    <section id="apply" className="section apply">
      <div className="wrap apply-grid">
        <div>
          <Heading className="display">Admissions 2026–27</Heading>
          <p className="lede light">
            Share a few details and our admissions team will call you back with eligibility, fee structure and
            scholarship information.
          </p>

          <ol className="steps">
            {ADMISSIONS_STEPS.map((step) => (
              <li key={step.title}>
                <div>
                  <b>{step.title}</b>
                  <span>{step.text}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <EnquiryForm />
      </div>
    </section>
  );
}
