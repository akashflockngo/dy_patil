import { PROGRAM_LEVELS } from '../../../constants/programsData.js';

export default function ProgramCatalog({
  programs,
  schoolNames,
  selectedSchool,
  onClearSchool,
  level,
  onLevelChange,
  query,
  onQueryChange,
  onSelectProgram
}) {
  return (
    <div className="programs">
      <div className="prog-bar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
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

          {selectedSchool !== 'all' && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClearSchool}
              aria-label={`Clear ${schoolNames[selectedSchool]} filter`}
            >
              {schoolNames[selectedSchool]} ×
            </button>
          )}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search programmes…"
          aria-label="Search programmes"
        />
      </div>

      {programs.length > 0 ? (
        <div className="prog-list">
          {programs.map((prog, idx) => (
            <button
              key={prog.n}
              type="button"
              className="prog-item"
              style={{ animationDelay: `${Math.min(idx, 10) * 0.03}s` }}
              onClick={() => onSelectProgram(prog)}
            >
              <div>
                <b>{prog.n}</b>
                <small>
                  {prog.l}, {schoolNames[prog.s]}
                </small>
              </div>
              {prog.i ? <span className="intake">Intake {prog.i}</span> : <span className="intake">{prog.l}</span>}
            </button>
          ))}
        </div>
      ) : (
        <p className="empty-state">No programmes match your current filters.</p>
      )}
    </div>
  );
}
