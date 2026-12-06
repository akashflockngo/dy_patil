import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import App from '../../../app/App.jsx';
import { navigate } from '../../../app/router.js';
import { routeMeta } from '../pages/DetailPages.jsx';
import { matchRoute, loadDetailPages } from '../../../app/routes.js';

// compile the on-demand page code once up front, so no test pays that one-off cost inside its wait
beforeAll(() => loadDetailPages(), 30000);

afterEach(() => {
  act(() => {
    navigate('/');
  });
});

describe('detail pages', () => {
  it('opens a programme page from the catalogue and returns home with Back', async () => {
    render(<App />);
    fireEvent.click(document.querySelector('a.prog-item[href="/programmes/b-arch"]'));

    expect(await screen.findByRole('heading', { level: 1, name: 'B.Arch' }, { timeout: 5000 })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/programmes/b-arch');
    await waitFor(() => expect(document.title).toMatch(/^B\.Arch \| School of Architecture/));
    expect(screen.getByRole('heading', { name: 'Eligibility' })).toBeInTheDocument();
    expect(screen.getByText(/NATA/)).toBeInTheDocument();
    // the home page stays mounted but hidden, so coming back is instant
    expect(document.querySelector('.home-view')).toHaveAttribute('hidden');
    // the page's own enquiry form starts on this programme
    expect(document.getElementById('pProgram').value).toBe('B.Arch');

    act(() => {
      window.history.back();
    });
    await waitFor(() => expect(document.querySelector('.home-view')).not.toHaveAttribute('hidden'));
    expect(window.location.pathname).toBe('/');
  });

  it('opens a school page listing its programmes', async () => {
    render(<App />);
    fireEvent.click(document.querySelector('a.school-row[href="/schools/law"]'));
    expect(await screen.findByRole('heading', { level: 1, name: 'School of Law' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /BBA-LLB/ })).toHaveAttribute('href', '/programmes/bba-llb');
    expect(screen.getByText(/Bar Council of India/, { selector: 'li' })).toBeInTheDocument();
  });

  it('shows a not-found page for unknown paths', async () => {
    act(() => {
      navigate('/programmes/does-not-exist');
    });
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: /could not find/i })).toBeInTheDocument();
  });

  it('builds page metadata with structured data', () => {
    const meta = routeMeta(matchRoute('/programmes/mba'), 'https://example.edu');
    expect(meta.title).toMatch(/^MBA \| School of Management/);
    expect(meta.description.length).toBeLessThanOrEqual(160);
    expect(meta.jsonLd[0]).toMatchObject({ '@type': 'Course', url: 'https://example.edu/programmes/mba', timeRequired: 'P2Y' });
    expect(routeMeta(matchRoute('/nope')).robots).toBe('noindex');
  });
});
