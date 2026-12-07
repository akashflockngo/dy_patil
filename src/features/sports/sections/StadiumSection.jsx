import { lazy, useRef } from 'react';
import LazyCanvas from '../../../components/common/LazyCanvas.jsx';
import LazyVideo from '../../../components/common/LazyVideo.jsx';
import { SectionHead } from '../../../components/ui/index.js';
import { SPORTS } from '../../../constants/campusData.js';
import { useSectionProgress } from '../../../hooks/useScrollProgress.js';
import { band, smooth } from '../../../utils/math.js';
import { Heading } from '../../../components/ui/Heading.jsx';

const StadiumScene = lazy(() => import('../three/StadiumScene.jsx'));

export default function StadiumSection() {
  const section = useRef(null);
  const copy = useRef(null);
  const end = useRef(null);

  // copy leads the fly-in, steps aside for the delivery, the score lands with the wicket
  useSectionProgress(section, (p) => {
    const show = (el, o, y) => {
      if (!el) return;
      el.style.opacity = o;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      el.style.translate = `0 ${y}px`;
    };
    const a = 1 - smooth(0.24, 0.34, p);
    show(copy.current, a, (1 - a) * -30);
    const b = band(p, 0.86, 0.93, 2, 3);
    show(end.current, b, (1 - b) * 24);
  });

  return (
    <>
      <section id="sports" ref={section} className="pin stadium-sec" style={{ height: '460vh' }} aria-label="The Multi-Sports Stadium">
        <div className="stage">
          <LazyCanvas camera={{ fov: 40, position: [70, 70, 150], near: 0.05, far: 900 }} fallbackImage="/media/posters/sports.webp">
            <StadiumScene sectionRef={section} />
          </LazyCanvas>
          <div className="stadium-shade" />

          <div className="stadium-copy" ref={copy}>
            <h2 className="display">The multi-sports stadium</h2>
            <p className="lede light">
              The campus stadium is built around a floodlit cricket ground. Students also play football,
              basketball and volleyball, and hostel residents can use the gymnasium at set times.
            </p>
            <p className="sport-list">{SPORTS.disciplines.join(', ')}</p>
          </div>

          <div className="stadium-end" ref={end} style={{ opacity: 0, visibility: 'hidden' }}>
            <h2 className="display">Cricket under floodlights</h2>
            <p className="lede light">The ground is lit for evening matches. It has hosted tournaments including the Rajveer Trophy in 2023.</p>
          </div>

        </div>
      </section>

      <section className="video-band" aria-label="Sports at DYPU">
        <LazyVideo src={SPORTS.video} poster={SPORTS.poster} />
        <div className="video-band-copy">
          <Heading className="display">Sport on campus</Heading>
        </div>
      </section>

      <section className="section dark">
        <div className="wrap">
          <SectionHead
            light
            align="left"
            title="D Y Patil Sports Academy"
            text="Matches, tournaments and practice sessions at the campus ground."
          />

          <div className="sports-gallery">
            {SPORTS.photos.map((src, i) => (
              <figure key={src}>
                <img src={src} alt={`Sport at D Y Patil University, Ambi (photograph ${i + 1})`} loading="lazy" />
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
