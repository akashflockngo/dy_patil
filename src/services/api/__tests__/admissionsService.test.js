import { getSavedEnquiries, submitAdmissionEnquiry } from '../admissionsService.js';

describe('admissionsService', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists enquiry locally when no CRM endpoint is configured', async () => {
    const result = await submitAdmissionEnquiry({
      name: 'Riya Deshmukh',
      email: 'riya@example.com',
      phone: '9822012345',
      school: 'arch',
      program: 'B.Arch',
      city: 'Pune'
    });

    expect(result.mode).toBe('local');
    expect(result.saved).toBe(true);
    const stored = getSavedEnquiries();
    expect(stored).toHaveLength(1);
    expect(stored[0].program).toBe('B.Arch');
    expect(stored[0].submittedAt).toBeTruthy();
  });
});

describe('admissionsService local retention', () => {
  beforeEach(() => window.localStorage.clear());

  it('keeps only the five most recent local enquiries', async () => {
    for (let i = 0; i < 7; i += 1) {
      await submitAdmissionEnquiry({ name: `Student ${i}`, email: 'a@example.com', phone: '9822012345', school: 'arch', program: 'B.Arch', city: 'Pune' });
    }
    const stored = getSavedEnquiries();
    expect(stored).toHaveLength(5);
    expect(stored[0].name).toBe('Student 2');
  });
});
