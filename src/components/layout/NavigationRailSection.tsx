import React from 'react';

interface NavigationRailSectionProps {
  children: React.ReactNode;
  className?: string;
}

export const NavigationRailSection: React.FC<NavigationRailSectionProps> = React.memo(
  ({ children, className = '' }: NavigationRailSectionProps) => (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {children}
    </div>
  )
);

NavigationRailSection.displayName = 'NavigationRailSection';