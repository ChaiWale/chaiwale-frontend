import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { CateringClient } from '../../../components/catering/CateringClient';

export const metadata: Metadata = {
  title: 'Corporate Catering & Office Lunch Boxes in Rohini & Delhi NCR | Chaiwale',
  description:
    'Daily corporate lunch thalis, 4-hour thermal Kulhad Chai dispensers, and office meeting snack platters in Rohini, Pitampura, NSP & Delhi NCR. Monthly corporate khata billing available.',
  keywords: [
    'corporate catering rohini',
    'office lunch delivery rohini',
    'corporate lunch boxes delhi',
    'office chai dispenser catering delhi',
    'corporate tea snacks catering rohini',
    'nsp pitampura office catering'
  ],
  alternates: {
    canonical: '/catering/corporate'
  },
  openGraph: {
    title: 'Corporate Catering & Office Lunch Delivery | Chaiwale Rohini Delhi',
    description:
      'Insulated thermal chai flasks, executive office lunch thalis, and meeting snack platters delivered on time across Rohini & Delhi NCR.',
    url: 'https://chaiwale.co.in/catering/corporate'
  }
};

export default function CorporateCateringPage() {
  return (
    <Suspense fallback={<div style={{ padding: '60px', textAlign: 'center' }}>Loading Corporate catering...</div>}>
      <CateringClient initialService="corporate" />
    </Suspense>
  );
}
