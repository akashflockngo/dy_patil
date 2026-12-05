import { useMemo, useState } from 'react';
import { SectionHead } from '../../../components/ui/index.js';
import { PROGRAMS, SCHOOLS } from '../../../constants/programsData.js';
import { useApp } from '../../../app/providers/AppProvider.jsx';
import SchoolGrid from '../components/SchoolGrid.jsx';
import ProgramCatalog from '../components/ProgramCatalog.jsx';
import ProgramModal from '../components/ProgramModal.jsx';

export default function SchoolsSection() {
  const [selectedSchool, setSelectedSchool] = useState('all');
  const [level, setLevel] = useState('All');
  const [query, setQuery] = useState('');
  const [activeProgram, setActiveProgram] = useState(null);
  const { requestEnquiry } = useApp();

  const schoolNames = useMemo(
    () => Object.fromEntries(SCHOOLS.map((s) => [s.id, s.name])),
    []
  );

  const programCounts = useMemo(() => {
    const counts = {};
    PROGRAMS.forEach((p) => {
      counts[p.s] = (counts[p.s] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredPrograms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROGRAMS.filter((p) => {
      if (selectedSchool !== 'all' && p.s !== selectedSchool) return false;
      if (level !== 'All' && p.l !== level) return false;
      if (!q) return true;
      return `${p.n} ${schoolNames[p.s]} ${p.l}`.toLowerCase().includes(q);
    });
  }, [selectedSchool, level, query, schoolNames]);

  const handleEnquire = (program) => {
    setActiveProgram(null);
    requestEnquiry(program.s, program.n);
  };

  return (
    <section id="schools" className="section tint">
      <div className="wrap">
        <SectionHead
          align="left"
          title="Schools and programmes"
          text="Choose a school to filter the list, or search the full catalogue of undergraduate, postgraduate, diploma and doctoral programmes. Select a programme for eligibility and intake details."
        />

        <SchoolGrid
          schools={SCHOOLS}
          programCounts={programCounts}
          selectedSchool={selectedSchool}
          onSelectSchool={setSelectedSchool}
        />

        <ProgramCatalog
          programs={filteredPrograms}
          schoolNames={schoolNames}
          selectedSchool={selectedSchool}
          onClearSchool={() => setSelectedSchool('all')}
          level={level}
          onLevelChange={setLevel}
          query={query}
          onQueryChange={setQuery}
          onSelectProgram={setActiveProgram}
        />
      </div>

      <ProgramModal
        program={activeProgram}
        schoolName={activeProgram ? schoolNames[activeProgram.s] : ''}
        onClose={() => setActiveProgram(null)}
        onEnquire={handleEnquire}
      />
    </section>
  );
}
