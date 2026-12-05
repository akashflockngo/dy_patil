import { useRef } from 'react';
import { LABS } from '../../../constants/campusData.js';
import { useSectionProgress } from '../../../hooks/useScrollProgress.js';

export default function LabsSection() {
  const section = useRef(null);
  const track = useRef(null);

  useSectionProgress(section, (p) => {
    const el = track.current;
    if (!el) return;
    const maxShift = Math.max(0, el.scrollWidth - window.innerWidth);
    el.style.transform = `translate3d(${-p * maxShift}px, 0, 0)`;
  });

  return (
    <section className="pin labs" ref={section} style={{ height: '280vh' }} aria-label="Labs and workshops">
      <div className="stage">
        <div className="labs-track" ref={track}>
          <div className="labs-intro">
            <h2 className="display">Labs, workshops and shared facilities</h2>
            <p className="lede light">
              Engineering students work in the machine shop, welding bay and fluid mechanics lab; group projects
              are built in the workshop bays. Photographs from the campus.
            </p>
          </div>

          {LABS.map((lab) => (
            <article className="lab" key={lab.title}>
              <img src={lab.img} alt={`${lab.title} at D Y Patil University, Ambi`} loading="lazy" />
              <div className="cap">
                <h3>{lab.title}</h3>
                <p>{lab.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
