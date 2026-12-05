const rawEnv = import.meta.env || {};

export const ENV = {
  // Production builds post to the bundled serverless function unless told otherwise;
  // set VITE_CRM_ENDPOINT to an empty value to use the browser-only demo mode.
  crmEndpoint: String(rawEnv.VITE_CRM_ENDPOINT ?? (rawEnv.PROD ? '/api/enquiry' : '')).trim(),
  enable3D: String(rawEnv.VITE_ENABLE_3D ?? 'true').toLowerCase() !== 'false',
  siteUrl: (rawEnv.VITE_SITE_URL || 'https://dypatiluniversitypune.edu.in').trim()
};
