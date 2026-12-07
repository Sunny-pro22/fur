import React from 'react';

interface SectionHeaderProps {
  eyebrow?: string;
  title: React.ReactNode;
  sub?: string;
  align?: 'center' | 'left';
  light?: boolean;
}

export default function SectionHeader({
  eyebrow,
  title,
  sub,
  align = 'center',
  light = false,
}: SectionHeaderProps) {
  return (
    <div className={`section-head ${align === 'left' ? 'section-head--left' : ''}`}>
      {eyebrow && (
        <div
          className={`eyebrow ${align === 'center' ? 'eyebrow--center' : ''} ${
            light ? 'eyebrow--light' : ''
          }`}
        >
          <span className="eyebrow__line" />
          <span>{eyebrow}</span>
          {align === 'center' && <span className="eyebrow__line" />}
        </div>
      )}
      <h2 className="section-title">{title}</h2>
      {sub && <p className="section-sub">{sub}</p>}
    </div>
  );
}
