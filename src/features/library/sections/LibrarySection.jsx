import { lazy, useRef } from 'react';
import LazyCanvas from '../../../components/common/LazyCanvas.jsx';

import { LIBRARY } from '../../../constants/campusData.js';
import { band } from '../../../utils/math.js';
import { useSectionProgress } from '../../../hooks/useScrollProgress.js';
import { Heading } from '../../../components/ui/Heading.jsx';

const LibraryScene = lazy(() => import('../three/LibraryScene.jsx'));

const WINDOWS = [
  [-1, 0, 0.18, 0.26],
  [0.3, 0.36, 0.52, 0.58],
  [0.9, 0.95, 2, 3]
];

export default function LibrarySection() {
  const section = useRef(null);
  const steps = useRef([]);

  useSectionProgress(section, (p) => {
    steps.current.forEach((el, i) => {
      if (!el) return;
      const [a, b, c, d] = WINDOWS[i];
      const o = band(p, a, b, c, d);
      el.style.opacity = o;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      el.style.marginTop = `${(1 - o) * 24}px`;
    });
  });

  return (
    <>
      <section id="library" ref={section} className="pin library-sec" style={{ height: '560vh' }} aria-label="The library">
        <div className="stage">
          <LazyCanvas
            camera={{ fov: 42, position: [0, 1.7, 6.4], near: 0.05, far: 80 }}
            fallbackImage="/media/posters/library.webp"
          >
            <LibraryScene sectionRef={section} />
          </LazyCanvas>
          <div className="lib-shade" />
          <div className="chapter-copy">
            <div className="chapter-step" ref={(el) => (steps.current[0] = el)} style={{ opacity: 1, visibility: 'visible' }}>
              <h2 className="display">The library</h2>
              <p className="lede light">
                Books, journals and reports on open shelves, reading tables for individual study, and online
                databases that students can also use off campus.
              </p>
            </div>
            <div className="chapter-step" ref={(el) => (steps.current[1] = el)}>
              <h2 className="display small">How the library works</h2>
              <dl className="facts">
                {LIBRARY.facts.map(([t, d]) => (
                  <div className="fact" key={t}>
                    <dt>{t}</dt>
                    <dd>{d}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="chapter-step" ref={(el) => (steps.current[2] = el)}>
              <h2 className="display small">Other services</h2>
              <ul className="plain-list">
                {LIBRARY.services.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section dark lib-photos">
        <div className="wrap">
          <div className="lib-photos-head">
            <Heading className="display">Photographs of the library</Heading>
            <p className="lede">
              The reading rooms, stacks and digital library on campus. Issue and return are automated, and students
              receive SMS reminders before books are due.
            </p>
          </div>
          <div className="photo-row">
            {LIBRARY.photos.slice(0, 5).map((src, i) => (
              <figure key={src}>
                <img src={src} alt={`Library at D Y Patil University, Ambi (photograph ${i + 1})`} loading="lazy" />
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
