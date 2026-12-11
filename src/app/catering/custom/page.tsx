import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { CateringClient } from '../../../components/catering/CateringClient';

export const metadata: Metadata = {
  title: 'Custom Bulk Food Orders & Champaran Handi Catering in Delhi NCR | Chaiwale',
  description:
    'Order customized bulk meals, authentic Bihari Champaran Ahuna Mutton & Chicken Handi, Litti Chokha, and Jain-friendly catering menus across Rohini & Delhi NCR.',
  keywords: [
    'custom food order rohini',
    'champaran handi bulk order delhi',
    'ahuna mutton party order rohini',
    'litti chokha bulk catering delhi',
    'bulk food delivery north delhi'
  ],
  alternates: {
    canonical: '/catering/custom'
  },
  openGraph: {
    title: 'Custom Bulk Food Orders & Champaran Handi Catering | Chaiwale',
    description:
      'Tailored bulk food menus, Champaran Ahuna Handi, Litti Chokha, and flexible packaging across Rohini & Delhi NCR.',
    url: 'https://chaiwale.co.in/catering/custom'
  }
};

export default function CustomCateringPage() {
  return (
    <Suspense fallback={<div style={{ padding: '60px', textAlign: 'center' }}>Loading Custom Food Orders...</div>}>
      <CateringClient initialService="custom" />
    </Suspense>
  );
}
