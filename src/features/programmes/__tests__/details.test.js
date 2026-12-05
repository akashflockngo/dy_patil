import { PROGRAMS, SCHOOLS } from '../../../constants/programsData.js';
import { PROGRAMME_DETAILS, SCHOOL_DETAILS } from '../data/details.js';
import { ALL_PATHS, matchRoute } from '../../../app/routes.js';
import { normalise } from '../../../app/router.js';

const OFFICIAL = /^https:\/\/dypatiluniversitypune\.edu\.in\//;

describe('programme and school details', () => {
  it('has a details entry, sourced from the official site, for every programme', () => {
    for (const p of PROGRAMS) {
      const d = PROGRAMME_DETAILS[p.slug];
      expect(d, p.slug).toBeDefined();
      expect(d.source, p.slug).toMatch(OFFICIAL);
      expect(d.overview.length, p.slug).toBeGreaterThan(40);
      expect(d.eligibility.length, p.slug).toBeGreaterThan(0);
    }
    expect(Object.keys(PROGRAMME_DETAILS).sort()).toEqual(PROGRAMS.map((p) => p.slug).sort());
  });

  it('has details for every school', () => {
    for (const s of SCHOOLS) {
      expect(SCHOOL_DETAILS[s.id].source, s.id).toMatch(OFFICIAL);
      expect(SCHOOL_DETAILS[s.id].photo, s.id).toMatch(/^\/media\//);
    }
  });

  it('uses unique, URL-safe slugs', () => {
    const slugs = [...PROGRAMS.map((p) => p.slug), ...SCHOOLS.map((s) => s.slug)];
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(new Set(PROGRAMS.map((p) => p.slug)).size).toBe(PROGRAMS.length);
    expect(new Set(SCHOOLS.map((s) => s.slug)).size).toBe(SCHOOLS.length);
  });
});

describe('routes', () => {
  it('matches home, school, programme and unknown paths', () => {
    expect(matchRoute('/').name).toBe('home');
    expect(matchRoute('/index.html').name).toBe('home');
    expect(matchRoute('/schools/law')).toMatchObject({ name: 'school', school: { id: 'law' } });
    expect(matchRoute('/programmes/mba/')).toMatchObject({ name: 'programme', program: { n: 'MBA' } });
    expect(matchRoute('/programmes/not-a-course').name).toBe('notfound');
    expect(matchRoute('/schools').name).toBe('notfound');
    expect(matchRoute('/programmes/MBA').name).toBe('notfound');
  });

  it('lists every page once', () => {
    expect(ALL_PATHS).toHaveLength(1 + SCHOOLS.length + PROGRAMS.length);
    expect(new Set(ALL_PATHS).size).toBe(ALL_PATHS.length);
    for (const p of ALL_PATHS) expect(matchRoute(p).name).not.toBe('notfound');
  });

  it('normalises trailing slashes', () => {
    expect(normalise('')).toBe('/');
    expect(normalise('/programmes/mba///')).toBe('/programmes/mba');
  });
});
