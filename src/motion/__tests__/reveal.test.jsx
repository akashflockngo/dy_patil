import { render, screen } from '@testing-library/react';
import { Heading } from '../../components/ui/Heading.jsx';
import { revealIn } from '../reveal.js';

// an observer the test controls: arrive(el) reports that element as on screen
let observed;
class TestObserver {
  constructor(cb) {
    this.cb = cb;
  }
  observe(el) {
    observed.set(el, this);
  }
  unobserve(el) {
    observed.delete(el);
  }
  disconnect() {}
}
const arrive = (el) => observed.get(el)?.cb([{ isIntersecting: true, target: el }]);

const realIO = window.IntersectionObserver;
const realMatchMedia = window.matchMedia;
beforeEach(() => {
  observed = new Map();
  window.IntersectionObserver = TestObserver;
  vi.useFakeTimers();
});
afterEach(() => {
  window.IntersectionObserver = realIO;
  window.matchMedia = realMatchMedia;
  vi.useRealTimers();
  document.documentElement.classList.remove('motion');
});

function Page() {
  return (
    <main>
      <Heading className="display">Schools and programmes</Heading>
      <p>Seven schools on one campus.</p>
      <figure>
        <img src="/a.jpg" alt="Campus" />
      </figure>
      <div className="pin">
        <p>Driven by scroll elsewhere.</p>
      </div>
    </main>
  );
}

describe('Heading', () => {
  it('splits the words for the entrance but is read as one title', () => {
    render(<Heading as="h1">Crafting futures, nurturing excellence.</Heading>);
    const h = screen.getByRole('heading', { level: 1, name: 'Crafting futures, nurturing excellence.' });
    expect(h.querySelectorAll('.w')).toHaveLength(4);
    expect(h.textContent).toBe('Crafting futures, nurturing excellence.');
  });
});

describe('revealIn', () => {
  it('hides content until it arrives, plays the entrance, then leaves no trace', () => {
    const { container } = render(<Page />);
    const root = container.querySelector('main');
    const stop = revealIn(root);
    const h2 = root.querySelector('h2');
    const p = root.querySelector('p');
    const img = root.querySelector('img');
    Object.defineProperty(img, 'complete', { value: true });

    expect(document.documentElement).toHaveClass('motion');
    expect(h2.dataset.rv).toBe('words');
    expect(p.dataset.rv).toBe('up');
    expect(img.dataset.rv).toBe('media');
    expect(root.querySelector('.pin p').dataset.rv).toBeUndefined(); // the 3D chapters move on their own

    arrive(p);
    arrive(img.parentElement); // a photograph is watched through its frame
    expect('rvIn' in p.dataset).toBe(true);
    expect('rvIn' in img.dataset).toBe(true);
    expect('rvIn' in h2.dataset).toBe(false);

    vi.advanceTimersByTime(3000);
    expect(p.dataset.rv).toBeUndefined();
    expect(img.dataset.rv).toBeUndefined();

    stop(); // the heading never arrived: cleanup must not leave it hidden
    expect(h2.dataset.rv).toBeUndefined();
  });

  it('does nothing for visitors who asked for reduced motion', () => {
    window.matchMedia = (q) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} });
    const { container } = render(<Page />);
    revealIn(container.querySelector('main'));
    expect(container.querySelectorAll('[data-rv]')).toHaveLength(0);
    expect(document.documentElement).not.toHaveClass('motion');
  });
});
