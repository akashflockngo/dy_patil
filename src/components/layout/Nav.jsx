import { useEffect, useRef, useState } from 'react';
import { Crest } from '../ui/index.js';
import { NAV_LINKS } from '../../constants/navigation.js';
import { CONTACT } from '../../constants/campusData.js';
import { scrollToTarget } from '../../hooks/useScrollProgress.js';
import { goToSection, navigate as goTo, sectionHref } from '../../app/router.js';

/** overPhoto: the page opens on a photograph, so the header starts transparent over it. */
export function Nav({ isHome = true, overPhoto = true }) {
  const [solid, setSolid] = useState(!isHome && !overPhoto); // correct in the prerendered HTML too
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [activeHref, setActiveHref] = useState('');
  const header = useRef(null);

  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const y = window.scrollY;
      const nextHidden = y > last && y > window.innerHeight * (isHome ? 1.2 : 0.6);
      setHidden(nextHidden);
      // lets sticky bars further down the page sit just under the header while it is showing
      document.documentElement.dataset.nav = nextHidden ? 'hidden' : 'shown';
      if (header.current) document.documentElement.style.setProperty('--nav-h', `${header.current.offsetHeight}px`);
      last = y;
      if (!isHome) {
        // other pages open on a photograph: the bar turns solid once the visitor scrolls past it
        setSolid(!overPhoto || y > window.innerHeight * 0.5);
        setActiveHref('');
        return;
      }
      const hero = document.getElementById('top');
      const heroEnd = hero ? hero.offsetHeight - window.innerHeight * 0.95 : window.innerHeight * 0.6;
      setSolid(y > heroEnd);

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
  }, [isHome, overPhoto]);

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
    if (href === '#top' && !isHome) goTo('/');
    else goToSection(href);
  };

  // on a programme or school page, "Apply" opens that page's own enquiry form
  const apply = (e) => {
    e.preventDefault();
    setOpen(false);
    if (!isHome && document.getElementById('enquire')) scrollToTarget('#enquire', { offset: -96 });
    else goToSection('#apply');
  };
  const applyHref = isHome ? '#apply' : '#enquire';

  return (
    <header ref={header} className={`nav ${solid ? 'solid' : ''} ${hidden && !open ? 'hide' : ''} ${open ? 'open' : ''}`}>
      <a
        href={isHome ? '#top' : '/'}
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
            href={sectionHref(href, isHome)}
            className={activeHref === href ? 'active' : ''}
            onClick={(e) => navigate(e, href)}
          >
            {label}
          </a>
        ))}
        <a className="btn btn-primary nav-mobile-apply" href={applyHref} onClick={apply}>
          Apply 2026-27
        </a>
      </nav>

      <div className="nav-cta">
        <a className="nav-phone" href={`tel:${CONTACT.admissionsTel}`}>
          {CONTACT.admissions}
        </a>

        <a className="btn btn-primary btn-sm" href={applyHref} onClick={apply}>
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
