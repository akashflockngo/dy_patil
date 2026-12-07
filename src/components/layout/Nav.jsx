import { useEffect, useRef, useState } from 'react';
import { Crest } from '../ui/index.js';
import { NAV_LINKS } from '../../constants/navigation.js';
import { CONTACT } from '../../constants/campusData.js';
import { scrollToTarget } from '../../hooks/useScrollProgress.js';
import { goToSection, navigate as goTo, sectionHref } from '../../app/router.js';

/** Holds the page still behind the open small-screen menu. */
function lockPage(on) {
  document.documentElement.classList.toggle('menu-open', on);
  if (on) window.__lenis?.stop();
  else window.__lenis?.start();
}

/** overPhoto: the page opens on a photograph, so the header starts transparent over it. */
export function Nav({ isHome = true, overPhoto = true }) {
  const [solid, setSolid] = useState(!isHome && !overPhoto); // correct in the prerendered HTML too
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [activeHref, setActiveHref] = useState('');
  const header = useRef(null);
  const burger = useRef(null);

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

  // the small-screen menu: the page behind it stays still, Escape closes it, and Tab stays inside the header
  useEffect(() => {
    if (!open) return undefined;
    lockPage(true);
    header.current?.querySelector('.nav-links a')?.focus({ preventScroll: true });
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        burger.current?.focus();
      } else if (e.key === 'Tab' && header.current) {
        const items = [...header.current.querySelectorAll('a[href], button')].filter((el) => el.offsetParent !== null);
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      lockPage(false);
    };
  }, [open]);

  // a wide window has no menu to close
  useEffect(() => {
    if (!open) return undefined;
    const wide = window.matchMedia('(min-width: 861px)');
    const onChange = () => wide.matches && setOpen(false);
    wide.addEventListener?.('change', onChange);
    return () => wide.removeEventListener?.('change', onChange);
  }, [open]);

  const close = () => {
    lockPage(false); // before scrolling to the chosen section, which a locked page would ignore
    setOpen(false);
  };

  const navigate = (e, href) => {
    e.preventDefault();
    close();
    if (href === '#top' && !isHome) goTo('/');
    else goToSection(href);
  };

  // on a programme or school page, "Apply" opens that page's own enquiry form
  const apply = (e) => {
    e.preventDefault();
    close();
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
        <p className="nav-drawer-kicker" aria-hidden="true">
          Explore the university
        </p>
        {NAV_LINKS.map(({ href, label }, i) => (
          <a
            key={href}
            href={sectionHref(href, isHome)}
            className={activeHref === href ? 'active' : ''}
            aria-current={activeHref === href ? 'true' : undefined}
            onClick={(e) => navigate(e, href)}
            style={{ '--i': i }}
          >
            <span className="nav-num" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            {label}
          </a>
        ))}
        <div className="nav-drawer-foot" style={{ '--i': NAV_LINKS.length }}>
          <a className="btn btn-primary nav-mobile-apply" href={applyHref} onClick={apply}>
            Apply 2026-27
          </a>
          <p>
            Admissions <a href={`tel:${CONTACT.admissionsTel}`}>{CONTACT.admissions}</a>
            <br />
            <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          </p>
        </div>
      </nav>
      <button type="button" className="nav-scrim" tabIndex={-1} aria-hidden="true" onClick={close} />

      <div className="nav-cta">
        <a className="nav-phone" href={`tel:${CONTACT.admissionsTel}`}>
          {CONTACT.admissions}
        </a>

        <a className="btn btn-primary btn-sm" href={applyHref} onClick={apply}>
          Apply 2026-27
        </a>

        <button
          ref={burger}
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
