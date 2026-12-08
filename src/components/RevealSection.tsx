import React from 'react';

interface RevealSectionProps {
  id?: string;
  className?: string;
  children: React.ReactNode;
}

export const RevealSection: React.FC<RevealSectionProps> = ({
  id,
  className = '',
  children,
}) => {
  return (
    <section id={id} className={`scroll-mt-20 ${className}`}>
      {children}
    </section>
  );
};
