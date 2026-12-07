import { lazy, useRef, useState, useCallback } from 'react';
import LazyCanvas from '../../../components/common/LazyCanvas.jsx';
import { CAMPUS_STOPS } from '../../../constants/campusData.js';
import { scrollToTarget } from '../../../hooks/useScrollProgress.js';

const CampusScene = lazy(() => import('../three/CampusScene.jsx'));

const SHORT = ['Overview', 'Academics', 'Crimson block', 'Hostels', 'Hospital', 'Stadium'];

export default function CampusTourSection() {
  const section = useRef(null);
  const [stop, setStop] = useState(0);
  const onStop = useCallback((i) => setStop(i), []);

  const goTo = useCallback((i) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    const p = (i / (CAMPUS_STOPS.length - 1) + 0.02) / 1.08;
    scrollToTarget(top + span * p, { duration: 2 });
  }, []);

  return (
    <section id="campus" ref={section} className="pin campus" style={{ height: '740vh' }} aria-label="Aerial tour of the campus">
      <div className="stage">
        <LazyCanvas camera={{ fov: 34, position: [78, 70, 128], far: 2000 }} fallbackImage="/media/posters/campus.webp">
          <CampusScene sectionRef={section} active={stop} onStop={onStop} onPick={goTo} />
        </LazyCanvas>
        <div className="campus-shade" />

        <div className={`tour-head ${stop > 0 ? 'dim' : ''}`}>
          <h2 className="display">The campus from above</h2>
          <p className="lede light">Scroll, or pick a stop, to move between the main parts of the campus.</p>
        </div>

        <div className="tour-panel">
          {CAMPUS_STOPS.map((s, i) => (
            <article key={s.id} className={`tour-card ${i === stop ? 'on' : ''}`} aria-hidden={i !== stop}>
              <p className="kicker light">{s.kicker}</p>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <div className="tour-photos">
                {s.photos.map((src) => (
                  <img key={src} src={src} alt={s.title} loading="lazy" />
                ))}
              </div>
            </article>
          ))}
        </div>

        <nav className="tour-dots" aria-label="Campus stops">
          {CAMPUS_STOPS.map((s, i) => (
            <button key={s.id} type="button" className={i === stop ? 'on' : ''} onClick={() => goTo(i)}>
              {SHORT[i]}
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
