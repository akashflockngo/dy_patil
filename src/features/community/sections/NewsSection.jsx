import { SectionHead } from '../../../components/ui/index.js';
import { NEWS } from '../../../constants/campusData.js';

export default function NewsSection() {
  const [lead, ...rest] = NEWS;
  return (
    <section id="news" className="section">
      <div className="wrap">
        <SectionHead align="left" title="News and events" text="Recent awards, programmes and festivals at the university." />

        <div className="news-layout">
          <article className="news-lead">
            <img src={lead.img} alt={lead.title} loading="lazy" />
            <div>
              <p className="news-tag">{lead.tag}</p>
              <h3>{lead.title}</h3>
              <p>{lead.text}</p>
              {lead.url && (
                <a className="text-link" href={lead.url} target="_blank" rel="noopener noreferrer">
                  Read on the university website
                </a>
              )}
            </div>
          </article>

          <ul className="news-list">
            {rest.map((item) => (
              <li key={item.title}>
                <img src={item.img} alt="" loading="lazy" />
                <div>
                  <p className="news-tag">{item.tag}</p>
                  <h3>
                    {item.url ? (
                      <a href={item.url} target="_blank" rel="noopener noreferrer">
                        {item.title}
                      </a>
                    ) : (
                      item.title
                    )}
                  </h3>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
