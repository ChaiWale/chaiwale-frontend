import React, { Suspense } from 'react';
import { CateringClient } from '../../components/catering/CateringClient';

export default function CateringPage() {
  return (
    <Suspense fallback={<div style={{ padding: '60px', textAlign: 'center' }}>Loading catering options...</div>}>
      <CateringClient initialService="corporate" />
    </Suspense>
  );
}
