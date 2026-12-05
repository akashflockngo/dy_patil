import { createContext, useContext, useMemo } from 'react';
import { ENV } from '../../config/env.js';
import { isWebGLAvailable } from '../../utils/webgl.js';
import { useToast } from '../../hooks/useToast.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const toast = useToast(4200);
  const webglEnabled = useMemo(() => ENV.enable3D && isWebGLAvailable(), []);
  const value = useMemo(() => ({ toast, webglEnabled }), [toast, webglEnabled]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
