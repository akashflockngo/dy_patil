import { render, screen, fireEvent } from '@testing-library/react';
import { AppProvider } from '../../app/providers/AppProvider.jsx';
import { Modal, Toast } from '../ui/index.js';
import LazyCanvas from '../common/LazyCanvas.jsx';

describe('shared UI and LazyCanvas fallback', () => {
  it('renders Modal and closes on close button or Escape', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} labelledBy="m-title">
        <h3 id="m-title">B.Arch</h3>
        <p>Five-year architecture programme</p>
      </Modal>
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText('Close dialog'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders Toast status message', () => {
    render(<Toast message="Enquiry submitted" visible={true} />);
    expect(screen.getByRole('status')).toHaveTextContent('Enquiry submitted');
  });

  it('falls back gracefully in LazyCanvas when WebGL is unavailable in jsdom', () => {
    const { container } = render(
      <AppProvider>
        <LazyCanvas fallbackImage="/media/campus/aerial.jpg">
          <mesh />
        </LazyCanvas>
      </AppProvider>
    );

    const fallback = container.querySelector('.canvas-fallback');
    expect(fallback).toBeInTheDocument();
    expect(fallback.style.backgroundImage).toContain('/media/campus/aerial.jpg');
  });
});
