import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { ENV } from '../../config/env.js';
import { isWebGLAvailable } from '../../utils/webgl.js';
import { useToast } from '../../hooks/useToast.js';
import { scrollToTarget } from '../../hooks/useScrollProgress.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [enquiryPrefill, setEnquiryPrefill] = useState(null);
  const toast = useToast(4200);
  const webglEnabled = useMemo(() => ENV.enable3D && isWebGLAvailable(), []);

  const requestEnquiry = useCallback((schoolId, programName = '') => {
    setEnquiryPrefill({
      school: schoolId,
      program: programName,
      nonce: Date.now()
    });
    scrollToTarget('#apply');
  }, []);

  const value = useMemo(
    () => ({
      enquiryPrefill,
      requestEnquiry,
      toast,
      webglEnabled
    }),
    [enquiryPrefill, requestEnquiry, toast, webglEnabled]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
