import { useMemo, useRef, useState } from 'react';
import { PROGRAMS, SCHOOLS } from '../../../constants/programsData.js';
import { ENV } from '../../../config/env.js';
import { submitAdmissionEnquiry } from '../../../services/api/admissionsService.js';
import { sanitizePhoneInput, validateEnquiryField, validateEnquiryForm } from '../../../utils/validators.js';
import { useApp } from '../../../app/providers/AppProvider.jsx';
import { scrollToTarget } from '../../../hooks/useScrollProgress.js';

const INITIAL_VALUES = {
  name: '',
  email: '',
  phone: '',
  school: '',
  program: '',
  city: ''
};

// form order, for moving focus to the first field with an error
const FIELD_ORDER = [
  ['name', 'Name'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['school', 'School'],
  ['program', 'Program'],
  ['consent', 'Consent']
];

/**
 * idPrefix keeps element ids unique when a second form is on screen (a programme page keeps the home
 * page mounted in the background). initialSchool/initialProgram pre-select the programme being viewed.
 */
export default function EnquiryForm({ idPrefix = 'f', initialSchool = '', initialProgram = '', title = 'Admission Enquiry' }) {
  const { toast } = useApp();
  const id = (key) => idPrefix + key;
  const startValues = { ...INITIAL_VALUES, school: initialSchool, program: initialProgram };
  const [values, setValues] = useState(startValues);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState(null);
  const nameRef = useRef(null);
  const startedAt = useRef(Date.now());
  const [honeypot, setHoneypot] = useState('');

  const availablePrograms = useMemo(() => {
    if (!values.school) return [];
    return PROGRAMS.filter((p) => p.s === values.school);
  }, [values.school]);

  const handleFieldChange = (field, rawValue) => {
    const nextValue = field === 'phone' ? sanitizePhoneInput(rawValue) : rawValue;
    setValues((prev) => {
      const updated = { ...prev, [field]: nextValue };
      if (field === 'school') updated.program = '';
      return updated;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateEnquiryField(field, nextValue) }));
    }
  };

  const handleBlur = (field) => {
    const msg = validateEnquiryField(field, values[field]);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  // ties each field to its error message, so screen readers announce what is wrong with it
  const a11y = (field, id) => ({
    id,
    'aria-invalid': errors[field] ? 'true' : undefined,
    'aria-describedby': `${id}-err`
  });

  // after a failed submit, take the visitor to the first field that needs attention (on a phone it is
  // usually off-screen above the button)
  const focusFirstError = (errs) => {
    const first = FIELD_ORDER.find(([field]) => errs[field]);
    const el = first && document.getElementById(id(first[1]));
    if (!el) return;
    el.focus({ preventScroll: true });
    scrollToTarget(el, { offset: -window.innerHeight * 0.3, duration: 0.8 });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = validateEnquiryForm(values, consent);
    if (!result.valid) {
      setErrors(result.errors);
      focusFirstError(result.errors);
      toast.showToast('Please complete the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitAdmissionEnquiry({
        ...values,
        consent: true,
        website: honeypot,
        startedAt: startedAt.current
      });
      const firstName = values.name.trim().split(/\s+/)[0];
      setSubmittedSummary({
        firstName,
        program: values.program,
        mode: response.mode
      });
      toast.showToast(
        response.mode === 'remote'
          ? `Thank you, ${firstName}! Our admissions team will contact you about ${values.program}.`
          : `Thank you, ${firstName}! Please call +91 844 8444 230 to complete your enquiry.`
      );
      setValues(startValues);
      setConsent(false);
      startedAt.current = Date.now();
      setErrors({});
    } catch (err) {
      const serverMessage = err?.payload?.error;
      if (err?.payload?.field) {
        setErrors((prev) => ({ ...prev, [err.payload.field]: serverMessage }));
        focusFirstError({ [err.payload.field]: serverMessage });
      }
      toast.showToast(serverMessage || 'Unable to submit right now. Please call +91 844 8444 230.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedSummary) {
    return (
      <div className="form">
        <div className="ok-box">
          <div className="tick" aria-hidden="true">
            ✓
          </div>
          <h3>{submittedSummary.mode === 'remote' ? 'Enquiry received' : 'Please call to complete your enquiry'}</h3>
          {submittedSummary.mode === 'remote' ? (
            <p>
              Thank you, {submittedSummary.firstName}. Our admissions counsellors will contact you about{' '}
              <b>{submittedSummary.program}</b>.
            </p>
          ) : (
            <p>
              Thank you, {submittedSummary.firstName}. Online enquiries are not yet connected to the admissions office
              on this site, so please call <a href="tel:+918448444230">+91 844 8444 230</a> or email{' '}
              <a href="mailto:admissions@dypatiluniversitypune.edu.in">admissions@dypatiluniversitypune.edu.in</a>{' '}
              about <b>{submittedSummary.program}</b>.
            </p>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setSubmittedSummary(null)}
          >
            Submit another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <h3>{title}</h3>
      <p>Share your details for 2026-27 eligibility, fee structure and scholarship guidance.</p>

      <div className={`fld ${errors.name ? 'err' : ''}`}>
        <label htmlFor={id('Name')}>Full name</label>
        <input
          ref={nameRef}
          {...a11y('name', id('Name'))}
          name="name"
          type="text"
          required
          autoComplete="name"
          value={values.name}
          onChange={(e) => handleFieldChange('name', e.target.value)}
          onBlur={() => handleBlur('name')}
        />
        <small id={id('Name-err')} role="alert">{errors.name || ''}</small>
      </div>

      <div className="row">
        <div className={`fld ${errors.email ? 'err' : ''}`}>
          <label htmlFor={id('Email')}>Email</label>
          <input
            {...a11y('email', id('Email'))}
            name="email"
            type="email"
            required
            autoComplete="email"
            value={values.email}
            onChange={(e) => handleFieldChange('email', e.target.value)}
            onBlur={() => handleBlur('email')}
          />
          <small id={id('Email-err')} role="alert">{errors.email || ''}</small>
        </div>

        <div className={`fld ${errors.phone ? 'err' : ''}`}>
          <label htmlFor={id('Phone')}>Mobile</label>
          <input
            {...a11y('phone', id('Phone'))}
            name="phone"
            type="tel"
            required
            inputMode="numeric"
            placeholder="10-digit"
            autoComplete="tel-national"
            value={values.phone}
            onChange={(e) => handleFieldChange('phone', e.target.value)}
            onBlur={() => handleBlur('phone')}
          />
          <small id={id('Phone-err')} role="alert">{errors.phone || ''}</small>
        </div>
      </div>

      <div className="row">
        <div className={`fld ${errors.school ? 'err' : ''}`}>
          <label htmlFor={id('School')}>School</label>
          <select
            {...a11y('school', id('School'))}
            name="school"
            required
            value={values.school}
            onChange={(e) => handleFieldChange('school', e.target.value)}
            onBlur={() => handleBlur('school')}
          >
            <option value="">Select school</option>
            {SCHOOLS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <small id={id('School-err')} role="alert">{errors.school || ''}</small>
        </div>

        <div className={`fld ${errors.program ? 'err' : ''}`}>
          <label htmlFor={id('Program')}>Programme</label>
          <select
            {...a11y('program', id('Program'))}
            name="program"
            required
            value={values.program}
            onChange={(e) => handleFieldChange('program', e.target.value)}
            onBlur={() => handleBlur('program')}
          >
            <option value="">{values.school ? 'Select programme' : 'Choose a school first'}</option>
            {availablePrograms.map((p) => (
              <option key={p.n} value={p.n}>
                {p.n}
              </option>
            ))}
          </select>
          <small id={id('Program-err')} role="alert">{errors.program || ''}</small>
        </div>
      </div>

      {/* Honeypot: hidden from people and assistive tech; bots that fill every field are ignored by the server. */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor={id('Website')}>Leave this empty</label>
        <input
          id={id('Website')}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="fld">
        <label htmlFor={id('City')}>City</label>
        <input
          id={id('City')}
          name="city"
          type="text"
          autoComplete="address-level2"
          value={values.city}
          onChange={(e) => handleFieldChange('city', e.target.value)}
        />
        <small />
      </div>

      <label className={`consent ${errors.consent ? 'err' : ''}`}>
        <input
          type="checkbox"
          id={id('Consent')}
          aria-invalid={errors.consent ? 'true' : undefined}
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            if (errors.consent) setErrors((prev) => ({ ...prev, consent: '' }));
          }}
        />
        <span>I agree to be contacted by D Y Patil University, Pune about my enquiry.</span>
      </label>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        {submitting ? 'Submitting…' : 'Submit Enquiry'}
      </button>

      {!ENV.crmEndpoint && (
        <p className="form-note">
          Demo mode: enquiries are saved in this browser. Set <code>VITE_CRM_ENDPOINT</code> to connect your CRM.
        </p>
      )}
    </form>
  );
}
