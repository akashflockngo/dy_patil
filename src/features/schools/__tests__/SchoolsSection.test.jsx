import { render, screen, fireEvent } from '@testing-library/react';
import { AppProvider } from '../../../app/providers/AppProvider.jsx';
import SchoolsSection from '../sections/SchoolsSection.jsx';

describe('SchoolsSection', () => {
  it('filters programmes by level and search query, and opens programme modal', () => {
    render(
      <AppProvider>
        <SchoolsSection />
      </AppProvider>
    );

    // Search for Architecture programme
    const searchInput = screen.getByLabelText('Search programmes');
    fireEvent.change(searchInput, { target: { value: 'B.Arch' } });
    expect(screen.getByText('B.Arch')).toBeInTheDocument();
    expect(screen.queryByText('MBA')).not.toBeInTheDocument();

    // Open modal
    fireEvent.click(screen.getByText('B.Arch').closest('button'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Council of Architecture/i)).toBeInTheDocument();

    // Close modal
    fireEvent.click(screen.getByLabelText('Close dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Clear search and filter by PG tab
    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('tab', { name: 'PG' }));
    expect(screen.getByText('MBA')).toBeInTheDocument();
    expect(screen.queryByText('B.Arch')).not.toBeInTheDocument();

    // Empty state on unmatched search
    fireEvent.change(searchInput, { target: { value: 'nonexistent-degree-xyz' } });
    expect(screen.getByText(/No programmes match your current filters/i)).toBeInTheDocument();
  });
});
