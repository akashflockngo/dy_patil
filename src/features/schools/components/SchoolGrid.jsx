import { Link } from '../../../components/common/Link.jsx';
import { schoolPath } from '../../../constants/programsData.js';
import { loadDetailPages } from '../../../app/routes.js';
import { scrollToTarget } from '../../../hooks/useScrollProgress.js';

/** Schools as an index: each row opens the school's own page. */
export default function SchoolGrid({ schools, programCounts }) {
  return (
    <div className="school-index">
      <ul>
        {schools.map((school) => {
          const count = programCounts[school.id] || 0;
          return (
            <li key={school.id}>
              <Link
                to={schoolPath(school)}
                className="school-row"
                onPointerEnter={loadDetailPages}
                onFocus={loadDetailPages}
              >
                <img src={school.icon} alt="" aria-hidden="true" loading="lazy" width="40" height="40" />
                <span className="school-name">{school.name}</span>
                <span className="school-line">{school.line}</span>
                <span className="school-count">
                  {count} {count === 1 ? 'programme' : 'programmes'}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="school-help">
        Not sure which programme fits?{' '}
        <a
          href="#apply"
          onClick={(e) => {
            e.preventDefault();
            scrollToTarget('#apply');
          }}
        >
          Ask the admissions team
        </a>{' '}
        about eligibility, fees and scholarships.
      </p>
    </div>
  );
}
