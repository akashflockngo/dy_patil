import { Crest } from '../ui/index.js';
import { CONTACT } from '../../constants/campusData.js';
import { EXPLORE_LINKS, GROUP_CAMPUSES } from '../../constants/navigation.js';
import { scrollToTarget } from '../../hooks/useScrollProgress.js';

export function Footer() {
  const handleAnchor = (e, href) => {
    e.preventDefault();
    scrollToTarget(href);
  };

  return (
    <footer id="contact" className="footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <div className="foot-brand">
              <Crest size={38} />
              <div>
                <b>D Y PATIL UNIVERSITY</b>
                <small>Pune | Ambi</small>
              </div>
            </div>
            <address>
              {CONTACT.address.map((line) => (
                <span key={line} style={{ display: 'block' }}>
                  {line}
                </span>
              ))}
            </address>
            <a href={`tel:${CONTACT.admissionsTel}`}>Admissions: {CONTACT.admissions}</a>
            <a href={`tel:${CONTACT.placementsTel}`}>Placements: {CONTACT.placements}</a>
            <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            <p className="foot-hours">Visiting hours: {CONTACT.hours}</p>
            <div className="socials">
              {CONTACT.social.map(({ name, url }) => (
                <a key={name} href={url} target="_blank" rel="noopener noreferrer">
                  {name}
                </a>
              ))}
            </div>
          </div>

          <div>
            <h2 className="foot-title">Explore</h2>
            {EXPLORE_LINKS.map(({ href, label }) => (
              <a key={href} href={href} onClick={(e) => handleAnchor(e, href)}>
                {label}
              </a>
            ))}
          </div>

          <div>
            <h2 className="foot-title">Group campuses</h2>
            {GROUP_CAMPUSES.map(({ label, url }) => (
              <a key={label} href={url} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            ))}
          </div>

          <div className="map">
            <iframe
              title="Map of D Y Patil University Pune, Ambi"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allow="fullscreen"
              allowFullScreen
              src={CONTACT.mapEmbed}
            />
          </div>
        </div>

        <div className="foot-bottom">
          <p>© {new Date().getFullYear()} D Y Patil University Pune | Ambi. All rights reserved.</p>
          <p>Established under Govt. of Maharashtra Act No. VI of 2019. Recognised by the UGC.</p>
        </div>
      </div>
    </footer>
  );
}
