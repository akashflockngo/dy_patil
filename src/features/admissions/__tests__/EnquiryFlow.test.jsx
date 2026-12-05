import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AppProvider } from '../../../app/providers/AppProvider.jsx';
import { Toast } from '../../../components/ui/index.js';
import { useApp } from '../../../app/providers/AppProvider.jsx';
import ApplySection from '../sections/ApplySection.jsx';
import SchoolsSection from '../../schools/sections/SchoolsSection.jsx';

function ToastHost() {
  const { toast } = useApp();
  return <Toast message={toast.message} visible={toast.visible} />;
}

describe('Admissions Enquiry Flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('marks invalid fields for assistive tech and moves focus to the first one', () => {
    render(
      <AppProvider>
        <ApplySection />
      </AppProvider>
    );
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Karan Kulkarni' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    const name = screen.getByLabelText('Full name');
    const email = screen.getByLabelText('Email');
    expect(name).not.toHaveAttribute('aria-invalid');
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription(/.+/);
    expect(document.activeElement).toBe(email);
  });

  it('validates form, sanitizes phone, submits enquiry and shows confirmation', async () => {
    render(
      <AppProvider>
        <ApplySection />
        <ToastHost />
      </AppProvider>
    );

    // Submit empty form -> shows errors and toast
    fireEvent.click(screen.getByRole('button', { name: /Submit Enquiry/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/complete the highlighted fields/i);

    // Fill fields
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Karan Kulkarni' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'karan@example.com' } });
    fireEvent.change(screen.getByLabelText('Mobile'), { target: { value: '98765abc43210' } });
    expect(screen.getByLabelText('Mobile').value).toBe('9876543210');

    fireEvent.change(screen.getByLabelText('School'), { target: { value: 'engg' } });
    fireEvent.change(screen.getByLabelText('Programme'), {
      target: { value: 'B.Tech Computer Science & Engineering' }
    });
    fireEvent.click(screen.getByLabelText(/I agree to be contacted/i));

    fireEvent.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    await waitFor(() => {
      expect(screen.getByText('Please call to complete your enquiry')).toBeInTheDocument();
    });
    expect(screen.getByRole('status')).toHaveTextContent(/Thank you, Karan!/i);
  });

  it('pre-fills school and programme when clicking Enquire from ProgramModal', () => {
    render(
      <AppProvider>
        <SchoolsSection />
        <ApplySection />
      </AppProvider>
    );

    fireEvent.click(screen.getByText('B.Arch').closest('button'));
    fireEvent.click(screen.getByRole('button', { name: /Enquire about this programme/i }));

    expect(screen.getByLabelText('School').value).toBe('arch');
    expect(screen.getByLabelText('Programme').value).toBe('B.Arch');
  });
});
