import { render, screen, fireEvent, within } from '@testing-library/react';
import { AppProvider } from '../../../app/providers/AppProvider.jsx';
import SchoolsSection from '../sections/SchoolsSection.jsx';
import { PROGRAMS, SCHOOLS } from '../../../constants/programsData.js';

function renderSection() {
  render(
    <AppProvider>
      <SchoolsSection />
    </AppProvider>
  );
}

describe('SchoolsSection', () => {
  it('links every school and every programme to its own page', () => {
    renderSection();
    for (const school of SCHOOLS) {
      const row = document.querySelector(`a.school-row[href="/schools/${school.slug}"]`);
      expect(row, school.id).not.toBeNull();
      expect(row).toHaveTextContent(school.name);
    }
    for (const p of PROGRAMS) {
      const link = document.querySelector(`a.prog-item[href="/programmes/${p.slug}"]`);
      expect(link, p.n).not.toBeNull();
      expect(within(link).getByText(p.n)).toBeInTheDocument();
    }
  });

  it('filters the catalogue by school, level and search', () => {
    renderSection();
    const search = screen.getByLabelText('Search programmes');

    fireEvent.change(search, { target: { value: 'B.Arch' } });
    expect(document.querySelector('a.prog-item[href="/programmes/b-arch"]')).not.toBeNull();
    expect(document.querySelector('a.prog-item[href="/programmes/mba"]')).toBeNull();

    fireEvent.change(search, { target: { value: '' } });
    fireEvent.click(screen.getByRole('tab', { name: 'PG' }));
    expect(document.querySelector('a.prog-item[href="/programmes/mba"]')).not.toBeNull();
    expect(document.querySelector('a.prog-item[href="/programmes/b-arch"]')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: 'All levels' }));
    fireEvent.change(screen.getByLabelText('Filter programmes by school'), { target: { value: 'law' } });
    expect(document.querySelectorAll('a.prog-item')).toHaveLength(PROGRAMS.filter((p) => p.s === 'law').length);

    fireEvent.change(search, { target: { value: 'nonexistent-degree-xyz' } });
    expect(screen.getByText(/No programmes match your current filters/i)).toBeInTheDocument();
  });
});
