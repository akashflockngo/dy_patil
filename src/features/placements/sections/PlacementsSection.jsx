import { SectionHead } from '../../../components/ui/index.js';
import { AWARDS, CONTACT, PLACEMENT_SERVICES, PLACEMENT_STATS, RECRUITERS } from '../../../constants/campusData.js';

export default function PlacementsSection() {
  const recruiterItems = [...RECRUITERS, ...RECRUITERS];

  return (
    <section id="placements" className="section dark">
      <div className="wrap">
        <SectionHead
          light
          align="left"
          title="Training and placements"
          text="Placement work is run by the Corporate Relations & Career Services office, which organises internships, campus recruitment and industry partnerships."
        />

        <dl className="figures figures-dark">
          {PLACEMENT_STATS.map((stat) => (
            <div key={stat.label}>
              <dt>{stat.label}</dt>
              <dd>
                {stat.value.toLocaleString('en-IN')}
                {stat.suffix}
              </dd>
            </div>
          ))}
        </dl>
        <p className="figures-note">Figures as published by the university.</p>

        <div className="place-cols">
          <div>
            <h3>Career services</h3>
            <p>The office’s work is organised under these programmes:</p>
            <ul className="plain-list">
              {PLACEMENT_SERVICES.map((service) => (
                <li key={service}>{service}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Contact the placement office</h3>
            <p>
              Recruiters and students can reach the Training &amp; Placement Office on{' '}
              <a href={`tel:${CONTACT.placementsTel}`}>{CONTACT.placements}</a>.
            </p>
          </div>
        </div>

        <h3 className="list-title">Companies that have recruited from the campus</h3>
        <div className="marquee" role="region" aria-label="Recruiting companies">
          <ul className="marquee-track">
            {recruiterItems.map((r, idx) => (
              <li key={`${r.name}-${idx}`} aria-hidden={idx >= RECRUITERS.length}>
                <img src={r.src} alt={idx >= RECRUITERS.length ? '' : r.name} loading="lazy" width="150" height="64" />
              </li>
            ))}
          </ul>
        </div>

        <h3 className="list-title">Awards and recognition</h3>
        <ul className="award-grid">
          {AWARDS.map((src, idx) => (
            <li key={src}>
              <img src={src} alt={`Award received by D Y Patil University, Ambi (${idx + 1} of ${AWARDS.length})`} loading="lazy" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
