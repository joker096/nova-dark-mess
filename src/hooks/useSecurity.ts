import { useContext } from 'react';
import { SecurityContext, type SecurityContextType } from '../context/SecurityContext';

export { type SecurityContextType };

export function useSecurity(): SecurityContextType {
  const context = useContext(SecurityContext);
  if (!context) {
    throw new Error('useSecurity must be used within a SecurityProvider');
  }
  return context;
}
