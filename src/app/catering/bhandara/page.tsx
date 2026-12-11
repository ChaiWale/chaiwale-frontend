import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { CateringClient } from '../../../components/catering/CateringClient';

export const metadata: Metadata = {
  title: 'Bhandara Catering in Rohini & Delhi NCR | Pure Satvik Poori Sabzi & Halwa Seva',
  description:
    'Book 100% pure Satvik (No Onion, No Garlic) Bhandara Catering in Rohini, Pitampura & Delhi NCR. Live Garam Poori, Aloo Tamatar Sabzi, Sooji Halwa, Kesari Kheer & Chole Chawal for 50 to 5,000+ devotees. Mandir, Jagran, Sundarkand & Puja feasts by Chaiwale.',
  keywords: [
    'bhandara catering delhi',
    'bhandara catering rohini',
    'bhandara food booking delhi',
    'satvik bhandara catering',
    'poori sabzi bhandara delhi',
    'halwa poori bhandara catering',
    'mandir bhandara food service rohini',
    'jagran prasad catering delhi',
    'no onion no garlic catering rohini',
    'community feast catering north delhi'
  ],
  alternates: {
    canonical: '/catering/bhandara'
  },
  openGraph: {
    title: 'Bhandara Catering & Satvik Prasad Seva in Rohini & Delhi NCR | Chaiwale',
    description:
      'Pure Satvik Bhandara food for 50 to 5,000+ devotees across Rohini & Delhi NCR. Garam Poori, Aloo Sabzi, Halwa & Kheer.',
    url: 'https://chaiwale.co.in/catering/bhandara'
  }
};

const bhandaraSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      name: 'Bhandara & Religious Feast Catering by Chaiwale',
      serviceType: 'Satvik Bhandara Catering',
      provider: { '@id': 'https://chaiwale.co.in/#restaurant' },
      areaServed: ['Rohini', 'Pitampura', 'Shalimar Bagh', 'Prashant Vihar', 'North Delhi', 'Delhi NCR'],
      description:
        '100% Satvik (No Onion, No Garlic) Bhandara catering for 50 to 5,000+ devotees in Rohini and Delhi NCR including Garam Poori, Aloo Tamatar Sabzi, Desi Ghee Sooji Halwa, Kesari Kheer, and Kadhi Chawal.',
      url: 'https://chaiwale.co.in/catering/bhandara'
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Is your Bhandara food prepared strictly without onion and garlic?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, all Bhandara and Puja prasad catering is prepared in a dedicated Satvik setup with zero onion and zero garlic, using pure ingredients and RO water.'
          }
        },
        {
          '@type': 'Question',
          name: 'Can you handle 500 to 2,000+ plates or pre-packed prasad boxes?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, we offer both bulk hot containers for live distribution as well as neatly sealed hygienic Bhandara food packets for temple and community distribution.'
          }
        }
      ]
    }
  ]
};

export default function BhandaraCateringPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bhandaraSchema) }}
      />
      <Suspense fallback={<div style={{ padding: '60px', textAlign: 'center' }}>Loading Bhandara catering...</div>}>
        <CateringClient initialService="bhandara" />
      </Suspense>
    </>
  );
}
