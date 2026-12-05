import { lazy, useRef } from 'react';
import LazyCanvas from '../../../components/common/LazyCanvas.jsx';
import { SectionHead } from '../../../components/ui/index.js';
import { CONVOCATION } from '../../../constants/campusData.js';
import { scrollToTarget, useSectionProgress } from '../../../hooks/useScrollProgress.js';

const ConvocationScene = lazy(() => import('../three/ConvocationScene.jsx'));

export default function ConvocationSection() {
  const section = useRef(null);
  const bg = useRef(null);

  useSectionProgress(section, (p) => {
    if (bg.current) {
      const scale = 1.12 - p * 0.06;
      const y = (p - 0.5) * -28;
      bg.current.style.transform = `translate3d(0, ${y}px, 0) scale(${scale})`;
    }
  });

  return (
    <>
      <section
        id="convocation"
        ref={section}
        className="pin convo-sec"
        style={{ height: '210vh' }}
        aria-label="Convocation celebration"
      >
        <div className="stage">
          <div
            ref={bg}
            className="convo-bg"
            style={{ backgroundImage: `url(${CONVOCATION.backdrop})` }}
            aria-hidden="true"
          />
          <LazyCanvas
            shadows={false}
            camera={{ fov: 45, position: [0, 2, 12] }}
            gl={{ alpha: true }}
            fallbackImage={CONVOCATION.backdrop}
          >
            <ConvocationScene />
          </LazyCanvas>
          <div className="convo-shade" />

          <div className="convo-copy">
            <h2 className="display xl">Convocation</h2>
            <p className="lede light">
              Graduates of D Y Patil University, Pune receive their degrees at the annual convocation ceremony on
              campus.
            </p>
            <div className="actions">
              <a
                href="#apply"
                className="btn btn-primary"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget('#apply');
                }}
              >
                Apply for 2026–27
              </a>
              <a
                href="#schools"
                className="btn btn-glass"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget('#schools');
                }}
              >
                Browse programmes
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section dark">
        <div className="wrap">
          <SectionHead light align="left" title="Photographs from convocation" />
          <div className="convo-gallery">
            {CONVOCATION.photos.map((src, i) => (
              <figure key={src}>
                <img src={src} alt={`Convocation ceremony at D Y Patil University, Ambi (photograph ${i + 1})`} loading="lazy" />
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
