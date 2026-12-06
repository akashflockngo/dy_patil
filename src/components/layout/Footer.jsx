import { Crest } from '../ui/index.js';
import { CONTACT } from '../../constants/campusData.js';
import { EXPLORE_LINKS, GROUP_CAMPUSES } from '../../constants/navigation.js';
import { SCHOOLS, schoolPath } from '../../constants/programsData.js';
import { goToSection, navigate, sectionHref } from '../../app/router.js';
import { useRef } from 'react';
import { Link } from '../common/Link.jsx';
import { useReveal } from '../../motion/reveal.js';

export function Footer({ isHome = true }) {
  const ref = useRef(null);
  useReveal(ref, { animateVisible: false });

  const handleAnchor = (e, href) => {
    e.preventDefault();
    if (href === '#top' && !isHome) navigate('/');
    else goToSection(href);
  };

  return (
    <footer id="contact" className="footer" ref={ref}>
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
              <a key={href} href={sectionHref(href, isHome)} onClick={(e) => handleAnchor(e, href)}>
                {label}
              </a>
            ))}
          </div>

          <div>
            <h2 className="foot-title">Schools</h2>
            {SCHOOLS.map((s) => (
              <Link key={s.id} to={schoolPath(s)}>
                {s.name.replace(/^School of /, '')}
              </Link>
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
          <p className="foot-credit">
            <img src="/media/people/akash-kumar-shukla.jpg" alt="" width="40" height="40" loading="lazy" />
            <span>
              Website designed and developed by{' '}
              <a href="https://www.linkedin.com/in/akash-shukla-962895328" target="_blank" rel="noopener noreferrer">
                Akash Kumar Shukla
              </a>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
