import { useEffect, useRef, useState } from 'react';
import { Link } from '../../../components/common/Link.jsx';
import { scrollToTarget } from '../../../hooks/useScrollProgress.js';
import { CONTACT } from '../../../constants/campusData.js';
import EnquiryForm from '../../admissions/components/EnquiryForm.jsx';
import { CHECKED_ON } from '../data/details.js';
import { Heading } from '../../../components/ui/Heading.jsx';

/** Moves to a section of the current page, below the sticky section bar. */
export function jumpTo(id) {
  const el = document.getElementById(id);
  if (!el) return;
  scrollToTarget(el, { offset: -96 });
  history.replaceState(history.state, '', `#${id}`);
}

export function Breadcrumbs({ items }) {
  return (
    <nav className="pg-crumbs" aria-label="Breadcrumb">
      <ol>
        {items.map(({ label, to }, i) => (
          <li key={label}>
            {i === items.length - 1 ? <span aria-current="page">{label}</span> : <Link to={to}>{label}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Full-width campus photograph behind the title, darkened at the bottom so the type stays readable.
 * The photo is decoration (empty alt); the page's meaning is all in the text.
 */
export function PageHero({ photo, crumbs, title, subtitle, children }) {
  return (
    <header className="pg-hero">
      <div className="pg-hero-media" aria-hidden="true">
        <img src={photo} alt="" width="1600" height="900" fetchpriority="high" decoding="async" />
      </div>
      <div className="pg-hero-shade" aria-hidden="true" />
      <div className="wrap pg-hero-inner">
        <Breadcrumbs items={crumbs} />
        <Heading as="h1" id="page-title" className="display xl" tabIndex={-1}>
          {title}
        </Heading>
        {subtitle && (
          <p className="lede light">
            {subtitle}
          </p>
        )}
        <div className="pg-hero-cta">
          {children}
        </div>
      </div>
    </header>
  );
}

export function FactStrip({ facts }) {
  return (
    <div className="pg-facts-band">
      <dl className="wrap pg-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Sticky "on this page" bar; the section in view is marked, and the bar keeps it scrolled into sight. */
export function PageTabs({ items }) {
  const [active, setActive] = useState(items[0]?.id);
  const listRef = useRef(null);
  const ids = items.map((i) => i.id).join(',');

  // The current section is the last one whose top has passed 40% of the screen height. (The enquiry
  // form sits beside the content on wide screens, so its box starts near the top: ties keep the earlier one.)
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.4;
      let best = null;
      let bestTop = -Infinity;
      for (const id of ids.split(',')) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top < line && top > bestTop) {
          best = id;
          bestTop = top;
        }
      }
      setActive(best || ids.split(',')[0]);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector(`[data-id="${active}"]`);
    if (!list || !tab) return;
    const left = tab.offsetLeft - list.clientWidth / 2 + tab.offsetWidth / 2;
    if (list.scrollTo) list.scrollTo({ left, behavior: 'smooth' });
    else list.scrollLeft = left;
  }, [active]);

  return (
    <nav className="pg-tabs" aria-label="On this page">
      <ul className="wrap" ref={listRef}>
        {items.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              data-id={id}
              aria-current={active === id ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault();
                jumpTo(id);
              }}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Block({ id, title, children, className = '' }) {
  return (
    <section id={id} className={`pg-block ${className}`} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="pg-h2">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function CheckList({ items }) {
  return (
    <ul className="pg-checks">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

/** A plain list set in columns on wide screens (roles, specialisations). */
export function ColumnList({ items }) {
  return (
    <ul className="pg-cols">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

/** Label and value rows, used for fees and published placement figures. */
export function Rows({ rows, className = '' }) {
  return (
    <dl className={`pg-rows ${className}`}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Where the facts came from, the date they were read, and anything the official page contradicts. */
export function SourceNote({ source, notes = [] }) {
  return (
    <aside className="pg-source" aria-label="About this information">
      <h2 className="pg-h3">About this information</h2>
      {notes.length > 0 && (
        <ul>
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      <p>
        Details are taken from the university&apos;s{' '}
        <a href={source} target="_blank" rel="noopener noreferrer">
          official page
        </a>{' '}
        as checked on {CHECKED_ON}. Fees, intake and dates can change every year, so please confirm them with the
        admissions office before you apply or pay.
      </p>
    </aside>
  );
}

/** The enquiry form, beside the content on wide screens and after it on phones. */
export function EnquiryAside({ schoolId, programName, title }) {
  return (
    <aside id="enquire" className="pg-aside" aria-label="Admission enquiry">
      <div className="pg-aside-inner">
        <EnquiryForm idPrefix="p" initialSchool={schoolId} initialProgram={programName} title={title} />
        <p className="pg-call">
          Prefer to talk? Call <a href={`tel:${CONTACT.admissionsTel}`}>{CONTACT.admissions}</a>
          <br />
          {CONTACT.hours}
        </p>
      </div>
    </aside>
  );
}

/** Phone-only action bar, hidden once the form itself is reached. */
export function MobileActions({ label = 'Enquire now' }) {
  const [hide, setHide] = useState(false);
  useEffect(() => {
    const el = document.getElementById('enquire');
    if (!el) return undefined;
    // hidden from the moment the form comes on screen and for everything after it (the footer must stay
    // uncovered); checked on every scroll, because a long jump can pass the form without ever showing it
    let raf = 0;
    const update = () => {
      raf = 0;
      setHide(el.getBoundingClientRect().top < window.innerHeight * 0.95);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return (
    <div className={`pg-mobile-bar ${hide ? 'off' : ''}`} aria-hidden={hide} data-motion="off">
      <a className="btn btn-glass btn-sm" href={`tel:${CONTACT.admissionsTel}`} tabIndex={hide ? -1 : undefined}>
        Call
      </a>
      <a
        className="btn btn-primary btn-sm"
        href="#enquire"
        tabIndex={hide ? -1 : undefined}
        onClick={(e) => {
          e.preventDefault();
          jumpTo('enquire');
        }}
      >
        {label}
      </a>
    </div>
  );
}
