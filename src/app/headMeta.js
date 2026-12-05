// Keeps <title>, the description, canonical URL and social tags in step with the page on screen.
// The server render writes these into each page's HTML; this updates them after in-app navigation.

export const HOME_HEAD = {
  title: 'D Y Patil University, Pune (Ambi) | Admissions 2026–27',
  description:
    'D Y Patil University, Pune, at Ambi, Talegaon Dabhade: an 80-acre residential campus with seven schools: Architecture, Design, Engineering & Technology, Hospitality, Law, Management and Pharmacy. Admissions for 2026–27 are open.',
  path: '/'
};

function setAttr(selector, attr, value) {
  const el = document.head.querySelector(selector);
  if (el && value != null) el.setAttribute(attr, value);
}

export function applyHead({ title, description, path }) {
  if (typeof document === 'undefined') return;
  document.title = title;
  setAttr('meta[name="description"]', 'content', description);
  setAttr('meta[property="og:title"]', 'content', title);
  setAttr('meta[property="og:description"]', 'content', description);
  setAttr('meta[name="twitter:title"]', 'content', title);
  setAttr('meta[name="twitter:description"]', 'content', description);
  const canonical = document.head.querySelector('link[rel="canonical"]');
  if (canonical) {
    const origin = new URL(canonical.href, window.location.href).origin;
    const url = origin + (path === '/' ? '/' : path);
    canonical.href = url;
    setAttr('meta[property="og:url"]', 'content', url);
  }
}
