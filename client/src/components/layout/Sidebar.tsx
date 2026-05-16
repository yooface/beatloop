import React from 'react';

interface Props {
  children: React.ReactNode;
}

export default function Sidebar({ children }: Props) {
  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {children}
    </div>
  );
}
