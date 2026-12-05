import { useState } from 'react';
import { SectionHead } from '../../../components/ui/index.js';
import { SPEAKERS, TESTIMONIALS } from '../../../constants/campusData.js';

export default function VoicesSection() {
  const [active, setActive] = useState(0);
  const current = TESTIMONIALS[active];

  return (
    <section className="section" aria-label="Alumni testimonials and corporate speakers">
      <div className="wrap">
        <SectionHead
          align="left"
          title="What alumni say"
          text="Four graduates describe their time at the university, in their own words."
        />

        <div className="voices-grid">
          <div>
            <div className="quote-card">
              {TESTIMONIALS.map((item, i) => (
                <article
                  key={item.name}
                  className={`quote ${i === active ? 'on' : ''}`}
                  aria-hidden={i !== active}
                >
                  <blockquote>{item.quote}</blockquote>
                  <div className="who">
                    <img src={item.img} alt={item.name} loading="lazy" />
                    <div>
                      <b>{item.name}</b>
                      <small>{item.school}</small>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="voice-thumbs" role="tablist" aria-label="Select alumnus testimonial">
              {TESTIMONIALS.map((item, i) => (
                <button
                  key={item.name}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={`Read testimonial from ${item.name}`}
                  className={i === active ? 'on' : ''}
                  onClick={() => setActive(i)}
                >
                  <img src={item.img} alt={item.name} loading="lazy" />
                </button>
              ))}
            </div>
          </div>

          <div className="voice-photo">
            <img src={current.img} alt={`${current.name}, ${current.school}`} loading="lazy" />
          </div>
        </div>

        <div className="speakers-head">
          <h3 className="display small">Guest speakers from industry</h3>
        </div>

        <div className="speakers">
          {SPEAKERS.map((sp) => (
            <figure key={sp.name} className="speaker">
              <img src={sp.img} alt={sp.name} loading="lazy" />
              <figcaption>{sp.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
