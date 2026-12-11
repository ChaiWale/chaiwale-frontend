import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { CateringClient } from '../../../components/catering/CateringClient';

export const metadata: Metadata = {
  title: 'Party & Event Catering in Rohini Delhi | Birthday, Kitty Party & Bulk Food',
  description:
    'Order Veg & Non-Veg party food, Dum Biryani bulk handis, Momos, Chaats, and live Kulhad Chai counters for birthdays, house parties, and family events in Rohini & North Delhi.',
  keywords: [
    'party catering rohini',
    'birthday party food order rohini',
    'house party catering north delhi',
    'kitty party food rohini',
    'bulk biryani order rohini',
    'event catering rohini sector 2 sector 3'
  ],
  alternates: {
    canonical: '/catering/party-events'
  },
  openGraph: {
    title: 'Party & Event Catering in Rohini & North Delhi | Chaiwale',
    description:
      'Bulk Dum Biryani, snacks, live chai counters, and custom party menus for birthdays and gatherings across Rohini & Delhi NCR.',
    url: 'https://chaiwale.co.in/catering/party-events'
  }
};

export default function PartyEventsCateringPage() {
  return (
    <Suspense fallback={<div style={{ padding: '60px', textAlign: 'center' }}>Loading Party & Event catering...</div>}>
      <CateringClient initialService="event" />
    </Suspense>
  );
}
