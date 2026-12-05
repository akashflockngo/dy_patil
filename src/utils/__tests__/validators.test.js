import { sanitizePhoneInput, validateEnquiryField, validateEnquiryForm } from '../validators.js';

describe('enquiry validators', () => {
  it('sanitizes phone input to max 10 digits', () => {
    expect(sanitizePhoneInput('+91 98765-43210')).toBe('9876543210');
    expect(sanitizePhoneInput('+91 98765 43210 ext 1')).toBe('9876543210');
    expect(sanitizePhoneInput('098765 43210')).toBe('9876543210');
    expect(sanitizePhoneInput('9876543210')).toBe('9876543210');
    expect(sanitizePhoneInput('98765abc43210')).toBe('9876543210');
  });

  it('validates individual fields correctly', () => {
    expect(validateEnquiryField('name', 'A')).toBeTruthy();
    expect(validateEnquiryField('name', 'Aarav Patil')).toBe('');
    expect(validateEnquiryField('email', 'invalid-email')).toBeTruthy();
    expect(validateEnquiryField('email', 'aarav@example.com')).toBe('');
    expect(validateEnquiryField('phone', '1234567890')).toBeTruthy();
    expect(validateEnquiryField('phone', '9876543210')).toBe('');
  });

  it('validates full form including consent', () => {
    const invalid = validateEnquiryForm(
      { name: 'Aarav Patil', email: 'aarav@example.com', phone: '9876543210', school: 'engg', program: 'B.Tech CSE' },
      false
    );
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.consent).toBeTruthy();

    const valid = validateEnquiryForm(
      { name: 'Aarav Patil', email: 'aarav@example.com', phone: '9876543210', school: 'engg', program: 'B.Tech CSE' },
      true
    );
    expect(valid.valid).toBe(true);
    expect(valid.errors).toEqual({});
  });
});
