import { useEffect } from 'react';
import { Link } from '../../../components/common/Link.jsx';
import { LEVEL_LABEL, SCHOOLS, schoolById, schoolPath } from '../../../constants/programsData.js';
import { applyHead } from '../../../app/headMeta.js';
import { hasNavigated } from '../../../app/router.js';
import { revealIn } from '../../../motion/reveal.js';
import { PROGRAMME_DETAILS, SCHOOL_DETAILS } from '../data/details.js';
import ProgrammePage from './ProgrammePage.jsx';
import SchoolPage from './SchoolPage.jsx';
import { Heading } from '../../../components/ui/Heading.jsx';

const BRAND = 'D Y Patil University, Pune';

function clip(text, max = 158) {
  return text.length <= max ? text : `${text.slice(0, text.lastIndexOf(' ', max - 1))}…`;
}

/** Title, description, image and structured data for a page; used by the server render and in the browser. */
export function routeMeta(route, site = '') {
  if (route.name === 'programme') {
    const { program } = route;
    const school = schoolById(program.s);
    const d = PROGRAMME_DETAILS[program.slug];
    const url = `${site}${route.path}`;
    return {
      title: `${program.n} | ${school.name} | ${BRAND}`,
      description: clip(`${program.n} (${LEVEL_LABEL[program.l]}${d.duration ? `, ${d.duration}` : ''}) at ${BRAND}. ${d.overview}`),
      image: SCHOOL_DETAILS[school.id].photo,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: d.full,
          alternateName: program.n,
          description: d.overview,
          url,
          provider: { '@type': 'CollegeOrUniversity', '@id': `${site}/#university`, name: 'D Y Patil University, Pune (Ambi)' },
          ...(d.duration ? { timeRequired: `P${parseInt(d.duration, 10)}Y` } : {})
        },
        breadcrumbs(site, [
          ['Home', '/'],
          [school.name, schoolPath(school)],
          [program.n, route.path]
        ])
      ]
    };
  }
  if (route.name === 'school') {
    const { school } = route;
    const sd = SCHOOL_DETAILS[school.id];
    return {
      title: `${school.name} | ${BRAND}`,
      description: clip(`${sd.overview} Admissions for 2026–27 are open.`),
      image: sd.photo,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'EducationalOrganization',
          name: school.name,
          url: `${site}${route.path}`,
          description: sd.overview,
          parentOrganization: { '@id': `${site}/#university` }
        },
        breadcrumbs(site, [
          ['Home', '/'],
          [school.name, route.path]
        ])
      ]
    };
  }
  return {
    title: `Page not found | ${BRAND}`,
    description: 'This page does not exist. Browse the schools and programmes of D Y Patil University, Pune.',
    robots: 'noindex',
    jsonLd: []
  };
}

function breadcrumbs(site, items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${site}${path}` }))
  };
}

function NotFoundPage() {
  return (
    <main id="page-content" className="pg pg-404">
      <div className="wrap">
        <Heading as="h1" id="page-title" className="display" tabIndex={-1}>
          We could not find that page
        </Heading>
        <p className="lede">The link may be old or mistyped. The home page and the seven schools are good places to start.</p>
        <ul className="pg-links">
          <li>
            <Link to="/">Home page</Link>
          </li>
          {SCHOOLS.map((s) => (
            <li key={s.id}>
              <Link to={schoolPath(s)}>{s.name}</Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

export function DetailPage({ route }) {
  useEffect(() => {
    applyHead({ ...routeMeta(route), path: route.path });
    // after an in-app page change, start screen readers and keyboard focus at the new page's title
    if (hasNavigated()) document.getElementById('page-title')?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the path identifies the page
  }, [route.path]);

  // sections rise into view as they are scrolled to; the first screen plays its entrance only after an
  // in-app page change (on a direct visit it has already been painted, and hiding it again would flash)
  useEffect(() => revealIn(document.getElementById('page-content'), { animateVisible: hasNavigated() }), []);

  if (route.name === 'programme') return <ProgrammePage program={route.program} />;
  if (route.name === 'school') return <SchoolPage school={route.school} />;
  return <NotFoundPage />;
}
