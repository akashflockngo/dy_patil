import { useMemo, useState } from 'react';
import { SectionHead } from '../../../components/ui/index.js';
import { PROGRAMS, SCHOOLS } from '../../../constants/programsData.js';
import SchoolGrid from '../components/SchoolGrid.jsx';
import ProgramCatalog from '../components/ProgramCatalog.jsx';

const SCHOOL_NAMES = Object.fromEntries(SCHOOLS.map((s) => [s.id, s.name]));
const PROGRAM_COUNTS = PROGRAMS.reduce((acc, p) => ({ ...acc, [p.s]: (acc[p.s] || 0) + 1 }), {});

export default function SchoolsSection() {
  const [selectedSchool, setSelectedSchool] = useState('all');
  const [level, setLevel] = useState('All');
  const [query, setQuery] = useState('');

  const filteredPrograms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROGRAMS.filter((p) => {
      if (selectedSchool !== 'all' && p.s !== selectedSchool) return false;
      if (level !== 'All' && p.l !== level) return false;
      if (!q) return true;
      return `${p.n} ${SCHOOL_NAMES[p.s]} ${p.l}`.toLowerCase().includes(q);
    });
  }, [selectedSchool, level, query]);

  return (
    <section id="schools" className="section tint">
      <div className="wrap">
        <SectionHead
          align="left"
          title="Schools and programmes"
          text="Open a school to see its programmes, approvals and faculty heads, or search the full catalogue. Each programme has its own page with eligibility, specialisations, careers and published fees."
        />

        <SchoolGrid schools={SCHOOLS} programCounts={PROGRAM_COUNTS} />

        <ProgramCatalog
          programs={filteredPrograms}
          schools={SCHOOLS}
          schoolNames={SCHOOL_NAMES}
          selectedSchool={selectedSchool}
          onSchoolChange={setSelectedSchool}
          level={level}
          onLevelChange={setLevel}
          query={query}
          onQueryChange={setQuery}
        />
      </div>
    </section>
  );
}
