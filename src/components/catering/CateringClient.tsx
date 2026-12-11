'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { submitCateringEnquiry } from '../../services/api.client';

export type CateringServiceId = 'corporate' | 'bhandara' | 'event' | 'custom';
export type CateringServiceType = 'OFFICE_LUNCH' | 'BHANDARA' | 'EVENT_BULK' | 'CUSTOM_EVENT';

const SERVICE_EVENT_TYPE_MAP: Record<CateringServiceId, CateringServiceType> = {
  corporate: 'OFFICE_LUNCH',
  bhandara: 'BHANDARA',
  event: 'EVENT_BULK',
  custom: 'CUSTOM_EVENT'
};

const EVENT_TYPE_SERVICE_MAP: Record<CateringServiceType, CateringServiceId> = {
  OFFICE_LUNCH: 'corporate',
  BHANDARA: 'bhandara',
  EVENT_BULK: 'event',
  CUSTOM_EVENT: 'custom'
};

interface ServiceContent {
  eyebrow: string;
  heading: string;
  subheading: string;
  highlightsTitle: string;
  highlights: string[];
  faqs: Array<{ q: string; a: string }>;
}

const SERVICE_CONTENT: Record<CateringServiceId, ServiceContent> = {
  corporate: {
    eyebrow: 'Corporate Office Meals & Chai Dispensers',
    heading: 'Corporate & Office Catering in Rohini & Delhi NCR',
    subheading:
      'Daily office lunch thalis, 4-hour heat-retention thermal chai flasks, and conference snack platters delivered right on time.',
    highlightsTitle: 'Popular Corporate & Office Packages',
    highlights: [
      '4-Hour Insulated Kulhad Chai & Coffee Flasks (20–500+ cups)',
      'Executive North Indian Lunch Boxes & Thalis',
      'Meeting & Conference High-Tea Snack Platters',
      'Monthly Corporate Khata & GST-Ready Invoices'
    ],
    faqs: [
      {
        q: 'What is the minimum headcount for corporate office catering?',
        a: 'We cater daily office orders and corporate events starting from 10 people up to 1,000+ team members across Rohini, Pitampura, Netaji Subhash Place, and Delhi NCR.'
      },
      {
        q: 'Do you offer monthly corporate billing / canteen khata?',
        a: 'Yes, registered offices and clinics can opt for weekly or monthly consolidated billing with itemized online receipts at chaiwale.co.in/check-bill.'
      }
    ]
  },
  bhandara: {
    eyebrow: '100% Shuddh Satvik Prasad & Mass Feasts',
    heading: 'Bhandara Catering & Mandir Prasad Seva in Delhi NCR',
    subheading:
      'Hygienic, pure Satvik (No Onion, No Garlic) Bhandara food for 50 to 5,000+ devotees — Mandir Langar, Jagran, Sundarkand, Puja & Community Seva.',
    highlightsTitle: 'Authentic Bhandara Menu & Seva Standards',
    highlights: [
      'Live Garam Poori + Halwai-Style Aloo Tamatar Rasedar Sabzi',
      'Desi Ghee Sooji Halwa, Kesari Kheer & Boondi Raita',
      'Punjabi Kadhi Pakoda Chawal & Pindi Chole Boxes',
      '100% Satvik Kitchen Prep (No Onion, No Garlic, Pure RO Water)'
    ],
    faqs: [
      {
        q: 'Is your Bhandara food prepared strictly without onion and garlic?',
        a: 'Yes, all Bhandara and Puja prasad catering is prepared in a dedicated Satvik setup with zero onion and zero garlic, using pure ingredients and RO water.'
      },
      {
        q: 'Can you handle 500 to 2,000+ plates or pre-packed prasad boxes?',
        a: 'Yes! We offer both bulk hot containers/chafing dishes for live distribution as well as neatly sealed hygienic Bhandara food packets for temple and roadside distribution.'
      }
    ]
  },
  event: {
    eyebrow: 'Birthdays, House Parties, Kitty Parties & Gatherings',
    heading: 'Party & Event Catering in Rohini & North Delhi',
    subheading:
      'Crowd-pleasing North Indian mains, Momos, Chaat, Dum Biryani, Kulhad Chai & Thick Shakes for birthdays, anniversaries, and family celebrations.',
    highlightsTitle: 'Best-Selling Party & Event Options',
    highlights: [
      'Chicken & Mutton Dum Biryani Bulk Handis + Veg Biryani',
      'Live Chai, Sandwich, Samosa & Momos Counter Setup',
      'Custom Veg & Non-Veg Party Snack Boxes (20–500 Guests)',
      'Dedicated Event Coordinator & Punctual Rohini Dispatch'
    ],
    faqs: [
      {
        q: 'How early should I book party or birthday catering?',
        a: 'For small house parties (15–50 guests), same-day or 24-hour notice works. For 100+ guests or live counters, booking 2–3 days in advance ensures full menu customization.'
      },
      {
        q: 'Can we mix Veg and Non-Veg items in our party order?',
        a: 'Yes, you can choose pure vegetarian menus, separate Veg + Non-Veg spreads, or signature Mom’s Daawat handi specials.'
      }
    ]
  },
  custom: {
    eyebrow: 'Bihari Specials, Champaran Handi & Bulk Orders',
    heading: 'Custom Food Orders & Champaran Handi Bulk Catering',
    subheading:
      'Authentic slow-cooked Champaran Ahuna Mutton & Chicken Handi, Litti Chokha, and fully customized bulk menus tailored to your budget and taste.',
    highlightsTitle: 'Signature Custom & Bulk Specialties',
    highlights: [
      'Authentic Earthen-Pot Champaran Ahuna Mutton & Chicken',
      'Desi Ghee Litti Chokha & Bihari Special Meal Boxes',
      'Custom Spice, Jain / No-Onion-Garlic & Packaging Options',
      'Bulk Family Packs & Festival Feast Trays'
    ],
    faqs: [
      {
        q: 'Can I customize spice levels, Jain options, or packaging?',
        a: 'Yes! Mention your exact dietary preferences, Jain requirements, or individual box vs bulk container preference in the form below and our team will share a custom quote.'
      },
      {
        q: 'Which areas do you deliver bulk custom orders to?',
        a: 'Direct fast dispatch covers Rohini Sector 1–24, DC Chowk, Prashant Vihar, Pitampura, Shalimar Bagh, and across Delhi NCR for bulk catering.'
      }
    ]
  }
};

export interface CateringClientProps {
  initialService?: CateringServiceId;
  hidePageHero?: boolean;
}

export function CateringClient({ initialService = 'corporate', hidePageHero = false }: CateringClientProps) {
  const searchParams = useSearchParams();
  const [selectedService, setSelectedService] = useState<CateringServiceId>(initialService);

  const [submitted, setSubmitted] = useState<{ leadNumber: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [form, setForm] = useState<{
    name: string;
    phone: string;
    company: string;
    eventType: CateringServiceType;
    peopleCount: string;
    eventDate: string;
    requirements: string;
  }>({
    name: '',
    phone: '',
    company: '',
    eventType: SERVICE_EVENT_TYPE_MAP[initialService],
    peopleCount: initialService === 'bhandara' ? '150' : '50',
    eventDate: '',
    requirements: ''
  });

  const applyService = useCallback((id: CateringServiceId) => {
    setSelectedService(id);
    setForm((prev) => ({
      ...prev,
      eventType: SERVICE_EVENT_TYPE_MAP[id],
      peopleCount: id === 'bhandara' && prev.peopleCount === '50' ? '150' : prev.peopleCount
    }));
  }, []);

  // Sync from URL ?service=... or #hash on load AND hashchange
  useEffect(() => {
    const syncFromUrl = () => {
      if (typeof window === 'undefined') return;
      const queryService = searchParams.get('service')?.toLowerCase() as CateringServiceId | undefined;
      const hashService = window.location.hash.replace('#', '').toLowerCase() as CateringServiceId | undefined;
      const candidate = queryService || hashService;

      if (candidate && SERVICE_EVENT_TYPE_MAP[candidate]) {
        applyService(candidate);
      } else if (!queryService && !hashService) {
        applyService(initialService);
      }
    };

    syncFromUrl();
    window.addEventListener('hashchange', syncFromUrl);
    return () => window.removeEventListener('hashchange', syncFromUrl);
  }, [searchParams, initialService, applyService]);

  const serviceTabs: Array<{
    id: CateringServiceId;
    serviceType: CateringServiceType;
    title: string;
    subtitle: string;
    icon: string;
    href: string;
  }> = [
    {
      id: 'corporate',
      serviceType: 'OFFICE_LUNCH',
      title: 'Corporate Catering',
      subtitle: 'Office meals, meetings & events',
      icon: '🏢',
      href: '/catering/corporate'
    },
    {
      id: 'bhandara',
      serviceType: 'BHANDARA',
      title: 'Bhandara Catering',
      subtitle: 'For religious & community events',
      icon: '🪔',
      href: '/catering/bhandara'
    },
    {
      id: 'event',
      serviceType: 'EVENT_BULK',
      title: 'Event Catering',
      subtitle: 'Parties, functions & gatherings',
      icon: '🎉',
      href: '/catering/party-events'
    },
    {
      id: 'custom',
      serviceType: 'CUSTOM_EVENT',
      title: 'Custom Food Orders',
      subtitle: 'Bihari, Champaran, Bulk & more',
      icon: '🍲',
      href: '/catering/custom'
    }
  ];

  const handleSelectService = (id: CateringServiceId) => {
    applyService(id);
    if (typeof window !== 'undefined' && window.location.pathname === '/catering') {
      const nextHash = id === 'corporate' ? '' : `#${id}`;
      window.history.replaceState(null, '', `/catering${nextHash}`);
    }
  };

  const handleEventTypeChange = (nextType: CateringServiceType) => {
    const mappedService = EVENT_TYPE_SERVICE_MAP[nextType];
    if (mappedService) {
      setSelectedService(mappedService);
    }
    setForm((prev) => ({ ...prev, eventType: nextType }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await submitCateringEnquiry({
        customerName: form.name.trim(),
        phone: form.phone.trim(),
        companyName: form.company.trim() || undefined,
        serviceType: form.eventType,
        headcount: parseInt(form.peopleCount, 10) || 50,
        eventDate: form.eventDate || undefined,
        requirements: form.requirements.trim() || undefined
      });

      setSubmitted({ leadNumber: res.leadNumber });
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to submit enquiry. Please try again or contact us on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const content = SERVICE_CONTENT[selectedService];

  return (
    <div style={{ backgroundColor: '#FAF5EE', paddingBottom: 'var(--cw-space-16)' }}>
      {/* Header Banner */}
      {!hidePageHero && (
        <section style={{ backgroundColor: '#FAF5EE', padding: 'var(--cw-space-10) 0 var(--cw-space-6)', borderBottom: '1px solid #EAE0D2' }}>
          <div className="cw-container" style={{ maxWidth: '900px', textAlign: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--cw-color-primary)', letterSpacing: '0.05em' }}>
              {content.eyebrow}
            </span>
            <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, color: 'var(--cw-color-dark)', marginTop: '6px' }}>
              {content.heading}
            </h1>
            <p style={{ color: 'var(--cw-color-text-muted)', fontSize: '16px', marginTop: '8px', lineHeight: 1.55 }}>
              {content.subheading}
            </p>
          </div>
        </section>
      )}

      <div className="cw-container" style={{ maxWidth: '960px', marginTop: 'var(--cw-space-8)' }}>
        {/* 4 Interactive Service Category Selector Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
            marginBottom: 'var(--cw-space-8)'
          }}
        >
          {serviceTabs.map((s) => {
            const isSelected = selectedService === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectService(s.id)}
                aria-pressed={isSelected}
                style={{
                  backgroundColor: isSelected ? '#FFFFFF' : '#F4EAE0',
                  border: isSelected ? '2px solid var(--cw-color-primary)' : '1px solid #E5D7C9',
                  borderRadius: 'var(--cw-radius-lg)',
                  padding: '16px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  boxShadow: isSelected ? '0 4px 12px rgba(111, 67, 42, 0.12)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>{s.icon}</span>
                <h2 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--cw-color-dark)', marginBottom: '4px' }}>
                  {s.title}
                </h2>
                <p style={{ fontSize: '12px', color: 'var(--cw-color-text-muted)', lineHeight: 1.3 }}>
                  {s.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* Direct Quote Request Form */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--cw-radius-xl)',
            border: '1px solid var(--cw-color-border)',
            padding: 'var(--cw-space-8)',
            boxShadow: 'var(--cw-shadow-sm)',
            marginBottom: 'var(--cw-space-8)'
          }}
        >
          <div style={{ borderBottom: '1px solid var(--cw-color-border-light)', paddingBottom: '16px', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--cw-color-dark)' }}>
              Request a Catering Quote
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--cw-color-text-muted)', marginTop: '4px' }}>
              Service: <strong style={{ color: 'var(--cw-color-primary)' }}>{serviceTabs.find((t) => t.id === selectedService)?.title}</strong>
            </p>
          </div>

          {submitted ? (
            <div style={{ textAlign: 'center', padding: '32px 16px' }}>
              <span style={{ fontSize: '48px' }}>✅</span>
              <h3 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--cw-color-primary)', marginTop: '12px' }}>
                Requirement Submitted Successfully!
              </h3>
              <p style={{ fontSize: '16px', fontWeight: 700, color: '#1E293B', marginTop: '6px' }}>
                Lead Reference: #{submitted.leadNumber}
              </p>
              <p style={{ color: 'var(--cw-color-text-muted)', fontSize: '15px', maxWidth: '480px', margin: '8px auto 20px' }}>
                Our Rohini catering coordinator will review your requirements for <strong>{form.peopleCount} people</strong> and send a tailored quotation to <strong>{form.phone}</strong>.
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <a
                  href={`https://wa.me/919310112564?text=${encodeURIComponent(`Hello Chaiwale, I have submitted a ${serviceTabs.find((t) => t.id === selectedService)?.title || 'catering'} quote (Ref: ${submitted.leadNumber}) for ${form.peopleCount} people.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    backgroundColor: 'var(--cw-color-whatsapp)',
                    color: '#FFFFFF',
                    padding: '12px 24px',
                    borderRadius: 'var(--cw-radius-md)',
                    fontWeight: 700,
                    fontSize: '14px',
                    textDecoration: 'none'
                  }}
                >
                  Connect on WhatsApp (+91 93101 12564)
                </a>
                <button
                  type="button"
                  onClick={() => setSubmitted(null)}
                  style={{
                    backgroundColor: '#FAF5EE',
                    color: '#6F432A',
                    border: '1px solid #EAE0D2',
                    padding: '12px 20px',
                    borderRadius: 'var(--cw-radius-md)',
                    fontWeight: 700,
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  Submit Another Enquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {submitError && (
                <div style={{ padding: '12px 14px', backgroundColor: '#FEE2E2', color: '#991B1B', borderRadius: 'var(--cw-radius-md)', fontSize: '13px', fontWeight: 600 }}>
                  ⚠️ {submitError}
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--cw-color-dark)' }}>
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your Full Name"
                    style={{ width: '100%', padding: '11px 14px', borderRadius: 'var(--cw-radius-md)', border: '1px solid var(--cw-color-border)', backgroundColor: '#FAF5EE', fontSize: '14px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--cw-color-dark)' }}>
                    Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 99999 99999"
                    style={{ width: '100%', padding: '11px 14px', borderRadius: 'var(--cw-radius-md)', border: '1px solid var(--cw-color-border)', backgroundColor: '#FAF5EE', fontSize: '14px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--cw-color-dark)' }}>
                  Company / Organization / Mandir / RWA
                </label>
                <input
                  type="text"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="e.g. Acme Technologies / RWA Sector 3 / Shiv Mandir Committee"
                  style={{ width: '100%', padding: '11px 14px', borderRadius: 'var(--cw-radius-md)', border: '1px solid var(--cw-color-border)', backgroundColor: '#FAF5EE', fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--cw-color-dark)' }}>
                    Event Type
                  </label>
                  <select
                    value={form.eventType}
                    onChange={(e) => handleEventTypeChange(e.target.value as CateringServiceType)}
                    style={{ width: '100%', padding: '11px 14px', borderRadius: 'var(--cw-radius-md)', border: '1px solid var(--cw-color-border)', backgroundColor: '#FAF5EE', fontSize: '14px' }}
                  >
                    <option value="OFFICE_LUNCH">Corporate Event / Office Lunch</option>
                    <option value="BHANDARA">Temple Bhandara / Religious Feast</option>
                    <option value="EVENT_BULK">Social Gathering / Birthday / Party</option>
                    <option value="CUSTOM_EVENT">Custom Food Order / Champaran / Other</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--cw-color-dark)' }}>
                    No. of People
                  </label>
                  <input
                    type="number"
                    min="10"
                    required
                    value={form.peopleCount}
                    onChange={(e) => setForm({ ...form, peopleCount: e.target.value })}
                    placeholder="e.g. 50"
                    style={{ width: '100%', padding: '11px 14px', borderRadius: 'var(--cw-radius-md)', border: '1px solid var(--cw-color-border)', backgroundColor: '#FAF5EE', fontSize: '14px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--cw-color-dark)' }}>
                  Event Date
                </label>
                <input
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  style={{ width: '100%', padding: '11px 14px', borderRadius: 'var(--cw-radius-md)', border: '1px solid var(--cw-color-border)', backgroundColor: '#FAF5EE', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--cw-color-dark)' }}>
                  Your Requirements
                </label>
                <textarea
                  rows={4}
                  value={form.requirements}
                  onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                  placeholder="Tell us what you need (e.g. Pure Satvik Poori-Sabzi-Halwa, Jain options, time slot, disposable packaging, delivery address in Rohini...)"
                  style={{ width: '100%', padding: '11px 14px', borderRadius: 'var(--cw-radius-md)', border: '1px solid var(--cw-color-border)', backgroundColor: '#FAF5EE', fontSize: '14px' }}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  backgroundColor: submitting ? '#94A3B8' : 'var(--cw-color-primary)',
                  color: '#FFFFFF',
                  padding: '14px 28px',
                  borderRadius: 'var(--cw-radius-md)',
                  fontFamily: 'var(--cw-font-heading)',
                  fontSize: '16px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  marginTop: '8px',
                  boxShadow: '0 4px 12px rgba(111, 67, 42, 0.2)'
                }}
              >
                {submitting ? 'Submitting Requirement...' : 'Submit Request →'}
              </button>
            </form>
          )}
        </div>

        {/* Service Highlights & FAQs (Great for Users + SEO Crawlability) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '28px' }}>
          <section style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--cw-radius-xl)', border: '1px solid var(--cw-color-border)', padding: '24px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--cw-color-dark)', marginBottom: '12px' }}>
              {content.highlightsTitle}
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {content.highlights.map((item, idx) => (
                <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '14px', color: '#4B3B35', lineHeight: 1.45 }}>
                  <span style={{ color: '#16A34A', fontWeight: 800 }}>✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid #F0E6D8', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <a
                href={`https://wa.me/918800410441?text=${encodeURIComponent(`Hello Chaiwale, I want to enquire about ${serviceTabs.find((t) => t.id === selectedService)?.title || 'Catering'}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '13px', fontWeight: 700, color: '#16A34A', textDecoration: 'underline' }}
              >
                WhatsApp Catering Desk (+91 88004 10441) →
              </a>
            </div>
          </section>

          <section style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--cw-radius-xl)', border: '1px solid var(--cw-color-border)', padding: '24px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--cw-color-dark)', marginBottom: '12px' }}>
              Frequently Asked Questions
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {content.faqs.map((faq, idx) => (
                <div key={idx}>
                  <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#211510', marginBottom: '4px' }}>{faq.q}</h4>
                  <p style={{ fontSize: '13px', color: '#6F6058', lineHeight: 1.5, margin: 0 }}>{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Dedicated Service Links for Crawlers & Quick Switching */}
        <nav aria-label="Catering Categories" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
          {serviceTabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #EAE0D2',
                borderRadius: '999px',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 700,
                color: '#6F432A',
                textDecoration: 'none'
              }}
            >
              {t.icon} {t.title}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
