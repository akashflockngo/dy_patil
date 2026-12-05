import { useEffect, useState } from 'react';
import { Crest } from '../ui/index.js';
import { NAV_LINKS } from '../../constants/navigation.js';
import { CONTACT } from '../../constants/campusData.js';
import { scrollToTarget } from '../../hooks/useScrollProgress.js';

export function Nav() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [activeHref, setActiveHref] = useState('');

  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const y = window.scrollY;
      const hero = document.getElementById('top');
      const heroEnd = hero ? hero.offsetHeight - window.innerHeight * 0.95 : window.innerHeight * 0.6;
      setSolid(y > heroEnd);
      setHidden(y > last && y > window.innerHeight * 1.2);
      last = y;

      let current = '';
      const threshold = window.innerHeight * 0.4;
      for (const { href } of NAV_LINKS) {
        const target = document.querySelector(href);
        if (target && target.getBoundingClientRect().top < threshold) {
          current = href;
        }
      }
      setActiveHref(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const navigate = (e, href) => {
    e.preventDefault();
    setOpen(false);
    scrollToTarget(href);
  };

  return (
    <header className={`nav ${solid ? 'solid' : ''} ${hidden && !open ? 'hide' : ''} ${open ? 'open' : ''}`}>
      <a
        href="#top"
        className="brand"
        onClick={(e) => navigate(e, '#top')}
        aria-label="D Y Patil University, Pune — home"
      >
        <Crest size={34} />
        <span className="brand-type">
          <b>D Y PATIL</b>
          <small>University, Pune | Ambi</small>
        </span>
      </a>

      <nav className="nav-links" aria-label="Main navigation">
        {NAV_LINKS.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            className={activeHref === href ? 'active' : ''}
            onClick={(e) => navigate(e, href)}
          >
            {label}
          </a>
        ))}
        <a className="btn btn-primary nav-mobile-apply" href="#apply" onClick={(e) => navigate(e, '#apply')}>
          Apply 2026-27
        </a>
      </nav>

      <div className="nav-cta">
        <a className="nav-phone" href={`tel:${CONTACT.admissionsTel}`}>
          {CONTACT.admissions}
        </a>

        <a className="btn btn-primary btn-sm" href="#apply" onClick={(e) => navigate(e, '#apply')}>
          Apply 2026-27
        </a>

        <button
          type="button"
          className="burger"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
