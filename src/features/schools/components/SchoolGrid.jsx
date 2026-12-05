import { scrollToTarget } from '../../../hooks/useScrollProgress.js';

/** Schools as a selectable index: one row per school, selecting a row filters the catalogue below. */
export default function SchoolGrid({ schools, programCounts, selectedSchool, onSelectSchool }) {
  return (
    <div className="school-index">
      <ul>
        {schools.map((school) => {
          const active = selectedSchool === school.id;
          const count = programCounts[school.id] || 0;
          return (
            <li key={school.id}>
              <button
                type="button"
                className={`school-row ${active ? 'on' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectSchool(active ? 'all' : school.id)}
              >
                <img src={school.icon} alt="" aria-hidden="true" loading="lazy" width="40" height="40" />
                <span className="school-name">{school.name}</span>
                <span className="school-line">{school.line}</span>
                <span className="school-count">
                  {count} {count === 1 ? 'programme' : 'programmes'}
                </span>
              </button>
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
