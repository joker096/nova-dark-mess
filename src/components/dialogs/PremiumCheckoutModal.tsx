import React, { Suspense } from 'react';
import { CryptoCheckoutModal } from '../CryptoCheckoutModal';

interface PremiumCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const PremiumCheckoutModal: React.FC<PremiumCheckoutModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  if (!isOpen) return null;

  return (
    <Suspense fallback={null}>
      <CryptoCheckoutModal
        isOpen={isOpen}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </Suspense>
  );
};