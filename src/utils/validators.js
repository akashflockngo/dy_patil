export const ENQUIRY_RULES = {
  name: (v) => (v && v.trim().length >= 2) || 'Please enter your full name',
  email: (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v || '').trim()) || 'Please enter a valid email address',
  phone: (v) => /^[6-9]\d{9}$/.test(v || '') || 'Enter a valid 10-digit Indian mobile number',
  school: (v) => Boolean(v) || 'Please choose a school',
  program: (v) => Boolean(v) || 'Please choose a programme'
};

/** Keeps the 10-digit mobile number, accepting pasted forms like "+91 98220 12345" or "098220 12345". */
export function sanitizePhoneInput(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function validateEnquiryField(field, value) {
  const rule = ENQUIRY_RULES[field];
  if (!rule) return '';
  const result = rule(value);
  return result === true ? '' : result;
}

export function validateEnquiryForm(values, consent) {
  const errors = {};
  Object.keys(ENQUIRY_RULES).forEach((field) => {
    const msg = validateEnquiryField(field, values[field]);
    if (msg) errors[field] = msg;
  });
  if (!consent) {
    errors.consent = 'Please accept the contact consent to proceed';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}
