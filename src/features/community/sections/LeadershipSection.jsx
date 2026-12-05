import { SectionHead } from '../../../components/ui/index.js';
import { LEADERS } from '../../../constants/campusData.js';

export default function LeadershipSection() {
  return (
    <section id="leadership" className="section tint">
      <div className="wrap">
        <SectionHead align="left" title="Leadership" />
        <div className="leaders">
          {LEADERS.map((leader) => (
            <article key={leader.name} className="leader">
              <h3>{leader.name}</h3>
              <p className="role">{leader.role}</p>
              <p>{leader.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
