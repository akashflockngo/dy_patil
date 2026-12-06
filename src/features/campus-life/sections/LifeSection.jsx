import { useState } from 'react';
import LazyVideo from '../../../components/common/LazyVideo.jsx';
import { HOSTEL } from '../../../constants/campusData.js';
import { Heading } from '../../../components/ui/Heading.jsx';

export default function LifeSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const total = HOSTEL.photos.length;

  const cyclePhoto = () => setActiveIdx((prev) => (prev + 1) % total);

  return (
    <>
      <section className="video-band" aria-label="Residential campus aerial film">
        <LazyVideo src={HOSTEL.video} poster={HOSTEL.poster} />
        <div className="wrap">
          <Heading className="display">Aerial film of the residential campus</Heading>
        </div>
      </section>

      <section id="life" className="section tint">
        <div className="wrap">
          <div className="life-grid">
            <div className="room-stack" role="region" aria-label="Hostel photographs">
              {HOSTEL.photos.map((src, idx) => {
                const offset = (idx - activeIdx + total) % total;
                const isFront = offset === 0;
                const translateX = offset * 24;
                const translateY = offset * 14;
                const scale = 1 - offset * 0.04;
                const rotate = offset === 0 ? 0 : (offset % 2 ? 1 : -1) * offset * 1.4;
                return (
                  <img
                    key={src}
                    src={src}
                    alt={`DYPU Ambi residential hostel view ${idx + 1}`}
                    loading="lazy"
                    onClick={cyclePhoto}
                    style={{
                      zIndex: total - offset,
                      opacity: offset > 3 ? 0 : 1 - offset * 0.14,
                      transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale}) rotate(${rotate}deg)`,
                      pointerEvents: isFront ? 'auto' : 'none'
                    }}
                  />
                );
              })}
            </div>

            <div>
              <Heading className="display">Hostels and campus life</Heading>
              <p className="lede" style={{ marginTop: '1rem' }}>
                Hostel rooms are furnished and look out over the hills around Ambi. Places are allotted through the
                online hostel enquiry form, and some seats are reserved for reserved-category and international
                students under university policy.
              </p>
              <p className="lede" style={{ marginTop: '0.8rem' }}>
                Residents eat in the hostel mess, and the campus has its own Sports Café.
              </p>

              <div className="room-dots" aria-label="Choose hostel photograph">
                {HOSTEL.photos.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    aria-label={`View hostel photo ${idx + 1}`}
                    className={idx === activeIdx ? 'on' : ''}
                    onClick={() => setActiveIdx(idx)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="amen">
            <h3 className="amen-title">Living in the hostels</h3>
            <dl>
              {HOSTEL.amenities.map((item) => (
                <div key={item.title}>
                  <dt>{item.title}</dt>
                  <dd>{item.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}
