import { Heading } from '../../../components/ui/Heading.jsx';
import { HOSPITAL } from '../../../constants/campusData.js';

/**
 * The hospital on the campus. It follows hostel life in the story: after where students live, the care that
 * is on hand while they live there. Facts are from the hospital's own website (see HOSPITAL in campusData.js).
 */
export default function HospitalSection() {
  return (
    <section id="hospital" className="section hosp" aria-labelledby="hosp-title">
      <div className="wrap">
        <div className="hosp-intro">
          <div>
            <Heading id="hosp-title" className="display">
              A hospital on the same campus
            </Heading>
            <p className="lede">
              {HOSPITAL.name} stands on the D Y Patil campus at Ambi, the same campus as the hostels. It is a
              multispeciality hospital with a round-the-clock emergency and trauma centre, so students, staff and
              visiting families have specialist care close at hand.
            </p>
            <p className="lede">
              It also serves patients from Talegaon, Pune, Pimpri Chinchwad and Lonavala, and builds on the D Y
              Patil Hospital in Navi Mumbai, which has treated patients for more than 20 years.
            </p>
          </div>
          <figure className="hosp-building">
            <img src={HOSPITAL.building.src} alt={HOSPITAL.building.alt} width="550" height="420" loading="lazy" />
          </figure>
        </div>

        <dl className="hosp-facts">
          {HOSPITAL.facts.map((f) => (
            <div key={f.title}>
              <dt>{f.title}</dt>
              <dd>{f.text}</dd>
            </div>
          ))}
        </dl>

        <h3 className="list-title">Departments</h3>
        <div className="hosp-specs">
          {HOSPITAL.specialities.map((group) => (
            <div key={group.title}>
              <h4>{group.title}</h4>
              <ul>
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="hosp-diag">
          <strong>Tests and scans on site:</strong> {HOSPITAL.diagnostics}
        </p>

        <div className="photo-row hosp-photos">
          {HOSPITAL.photos.map((p) => (
            <figure key={p.src}>
              <img src={p.src} alt={p.alt} width="550" height="420" loading="lazy" />
              <figcaption>{p.alt}</figcaption>
            </figure>
          ))}
        </div>

        <div className="hosp-contact">
          <a className="btn btn-primary" href={`tel:${HOSPITAL.emergencyTel}`}>
            Emergency: {HOSPITAL.emergency}
          </a>
          <a className="btn btn-ghost" href={`tel:${HOSPITAL.phoneTel}`}>
            Appointments: {HOSPITAL.phone}
          </a>
          <a className="text-link" href={HOSPITAL.url} target="_blank" rel="noopener noreferrer">
            Visit the hospital’s website
          </a>
        </div>
      </div>
    </section>
  );
}
