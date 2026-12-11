import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Check Your Bill & Khata Statement',
  description:
    'View and download your Chaiwale tax invoices, thermal receipts, and monthly corporate khata statements online.',
  alternates: {
    canonical: '/check-bill'
  }
};

export default function CheckBillLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
