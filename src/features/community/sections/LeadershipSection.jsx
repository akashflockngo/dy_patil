import { SectionHead } from '../../../components/ui/index.js';
import { LEADERS } from '../../../constants/campusData.js';

export default function LeadershipSection() {
  return (
    <section id="leadership" className="section tint">
      <div className="wrap">
        <SectionHead
          align="left"
          title="Leadership"
          text="Dr. D. Y. Patil founded the D Y Patil Group in 1983. The university is led today by its President and Chancellor, and its Vice President and Pro Chancellor."
        />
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
