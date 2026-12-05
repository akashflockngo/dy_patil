import { ENV } from '../../config/env.js';
import { postJson } from './httpClient.js';
import { readJson, writeJson } from '../storage/safeStorage.js';

const STORAGE_KEY = 'dypu_enquiries';
// Local fallback keeps personal data on the visitor's device only; keep just the latest few.
const MAX_LOCAL_ENTRIES = 5;

export function getSavedEnquiries() {
  return readJson(STORAGE_KEY, []);
}

export async function submitAdmissionEnquiry(payload) {
  const entry = {
    ...payload,
    submittedAt: new Date().toISOString()
  };

  if (ENV.crmEndpoint) {
    const response = await postJson(ENV.crmEndpoint, entry);
    return { mode: 'remote', entry, response };
  }

  // demo mode: keep only the form fields, not the bot-check fields
  const local = { ...entry };
  delete local.website;
  delete local.startedAt;
  const existing = getSavedEnquiries();
  const saved = writeJson(STORAGE_KEY, [...existing, local].slice(-MAX_LOCAL_ENTRIES));
  return { mode: 'local', saved, entry: local };
}
