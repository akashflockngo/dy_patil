import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App.jsx';
import { CHAPTER_LINKS, NAV_LINKS } from '../../constants/navigation.js';

describe('App integration & navigation', () => {
  it('renders all sections and verifies every nav and chapter anchor exists', () => {
    render(<App />);

    NAV_LINKS.forEach(({ href }) => {
      const id = href.replace('#', '');
      expect(document.getElementById(id)).toBeInTheDocument();
    });

    CHAPTER_LINKS.forEach(({ id }) => {
      const targetId = id.replace('#', '');
      expect(document.getElementById(targetId)).toBeInTheDocument();
    });

    expect(document.getElementById('apply')).toBeInTheDocument();
  });

  it('plays no audio and offers no sound control', () => {
    render(<App />);
    expect(screen.queryByRole('button', { name: /sound/i })).not.toBeInTheDocument();
    expect(document.querySelector('audio')).toBeNull();
  });

  it('toggles mobile navigation drawer and closes on Escape', () => {
    render(<App />);
    const burger = screen.getByRole('button', { name: /Open menu/i });
    const header = burger.closest('header');
    expect(header).not.toHaveClass('open');

    fireEvent.click(burger);
    expect(header).toHaveClass('open');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(header).not.toHaveClass('open');
  });
});
