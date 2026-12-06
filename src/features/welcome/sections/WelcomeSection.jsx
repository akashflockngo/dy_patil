import { STATS, COUNCILS } from '../../../constants/campusData.js';
import { Heading } from '../../../components/ui/Heading.jsx';

export default function WelcomeSection() {
  return (
    <section className="section welcome" id="about">
      <div className="wrap">
        <div className="welcome-grid">
          <Heading className="display">A residential university between Pune and Mumbai</Heading>
          <div className="welcome-body">
            <p className="lede">
              D Y Patil University, Pune | Ambi is a self-financed private university, established under Maharashtra Act No. VI of 2019, on an 80-acre campus at Talegaon
              Dabhade, in the Maval region. Its seven schools share one campus, so students in architecture, law,
              engineering, pharmacy or hospitality live and study alongside each other.
            </p>
            <p className="lede">
              Teaching leans on practice: labs and workshops, live projects with industry partners, faculty
              mentoring, and a placement cell that works with more than 500 recruiters.
            </p>
            <p className="motto">
              The university motto is <strong>“Knowledge is Supreme”</strong>.
            </p>
          </div>
        </div>

        <dl className="figures">
          {STATS.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd>
                {s.value.toLocaleString('en-IN')}
                {s.suffix}
              </dd>
            </div>
          ))}
        </dl>
        <p className="figures-note">Figures as published by the university.</p>

        <div className="councils">
          <p>Approved and recognised by</p>
          <ul>
            {COUNCILS.map(([n, src]) => (
              <li key={n}>
                <img src={src} alt={n} loading="lazy" width="120" height="54" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
