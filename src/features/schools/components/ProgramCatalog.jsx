import { Link } from '../../../components/common/Link.jsx';
import { PROGRAM_LEVELS, programPath } from '../../../constants/programsData.js';
import { loadDetailPages } from '../../../app/routes.js';

export default function ProgramCatalog({
  programs,
  schools,
  schoolNames,
  selectedSchool,
  onSchoolChange,
  level,
  onLevelChange,
  query,
  onQueryChange
}) {
  return (
    <div className="programs">
      <div className="prog-bar">
        <div className="seg" role="tablist" aria-label="Filter programmes by level">
          {PROGRAM_LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              role="tab"
              aria-selected={level === lvl}
              className={level === lvl ? 'on' : ''}
              onClick={() => onLevelChange(lvl)}
            >
              {lvl === 'All' ? 'All levels' : lvl}
            </button>
          ))}
        </div>

        <div className="prog-filters">
          <select
            value={selectedSchool}
            onChange={(e) => onSchoolChange(e.target.value)}
            aria-label="Filter programmes by school"
          >
            <option value="all">All schools</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search programmes…"
            aria-label="Search programmes"
          />
        </div>
      </div>

      {programs.length > 0 ? (
        <ul className="prog-list">
          {programs.map((prog, idx) => (
            <li key={prog.slug}>
              <Link
                to={programPath(prog)}
                className="prog-item"
                style={{ animationDelay: `${Math.min(idx, 10) * 0.03}s` }}
                onPointerEnter={loadDetailPages}
                onFocus={loadDetailPages}
              >
                <div>
                  <b>{prog.n}</b>
                  <small>
                    {prog.l}, {schoolNames[prog.s]}
                  </small>
                </div>
                <span className="intake">
                  {prog.i ? `Intake ${prog.i}` : prog.l}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-state">No programmes match your current filters.</p>
      )}
    </div>
  );
}
