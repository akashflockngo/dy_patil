import { PROGRAMS, SCHOOLS, programBySlug, programPath, schoolBySlug, schoolPath } from '../constants/programsData.js';
import { normalise } from './router.js';

/** Works out which page a path shows. Unknown paths get the not-found page (served with status 404). */
export function matchRoute(rawPath) {
  const path = normalise(rawPath);
  if (path === '/') return { name: 'home', path };

  let m = /^\/schools\/([a-z0-9-]+)$/.exec(path);
  if (m) {
    const school = schoolBySlug(m[1]);
    if (school) return { name: 'school', path, school };
  }

  m = /^\/programmes\/([a-z0-9-]+)$/.exec(path);
  if (m) {
    const program = programBySlug(m[1]);
    if (program) return { name: 'programme', path, program };
  }

  return { name: 'notfound', path };
}

/** Every page the site has, for the prerender step and the sitemap. */
export const ALL_PATHS = ['/', ...SCHOOLS.map(schoolPath), ...PROGRAMS.map(programPath)];

// Loads the detail pages on demand. Once loaded (or put in place by the server render) the module is
// kept, so later navigations render at once without a loading state.
let detailPages = null;
export const loadDetailPages = () =>
  import('../features/programmes/pages/DetailPages.jsx').then((m) => (detailPages = m));
export const loadedDetailPages = () => detailPages;
export const setDetailPages = (m) => {
  detailPages = m;
};
