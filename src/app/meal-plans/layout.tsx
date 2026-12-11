import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Monthly Meal Plans & PG Tiffin Service in Rohini Delhi | ₹79 Trial',
  description:
    'Fresh homestyle monthly tiffin & PG meal plans in Rohini Sector 2, Sector 3 & Pitampura. Basic ₹3,499, Standard ₹5,500 (Breakfast, Lunch & Dinner), Premium ₹6,999. Start with a 3-Day Trial Meal at ₹79 only.',
  keywords: [
    'tiffin service rohini',
    'pg meal plan rohini sector 3',
    'monthly meal plan rohini delhi',
    'homestyle tiffin delivery rohini',
    'student tiffin rohini sector 2',
    'ghar ka khana delivery rohini'
  ],
  alternates: {
    canonical: '/meal-plans'
  },
  openGraph: {
    title: 'Monthly Meal Plans & PG Tiffin in Rohini | Chaiwale',
    description:
      'Homestyle daily breakfast, lunch & dinner subscriptions for students, PGs & working professionals in Rohini. Try 3-Day Trial @ ₹79.',
    url: 'https://chaiwale.co.in/meal-plans'
  }
};

export default function MealPlansLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
