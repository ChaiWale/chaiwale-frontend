import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://chaiwale.co.in';
  const currentDate = new Date();

  return [
    {
      url: `${baseUrl}/`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1.0
    },
    {
      url: `${baseUrl}/menu`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9
    },
    {
      url: `${baseUrl}/catering`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.9
    },
    {
      url: `${baseUrl}/catering/bhandara`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.95
    },
    {
      url: `${baseUrl}/catering/corporate`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.85
    },
    {
      url: `${baseUrl}/catering/party-events`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.85
    },
    {
      url: `${baseUrl}/catering/custom`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.8
    },
    {
      url: `${baseUrl}/meal-plans`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.85
    },
    {
      url: `${baseUrl}/quote`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.8
    },
    {
      url: `${baseUrl}/reach-us`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.75
    },
    {
      url: `${baseUrl}/track`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.6
    },
    {
      url: `${baseUrl}/check-bill`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.5
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: currentDate,
      changeFrequency: 'yearly',
      priority: 0.3
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: currentDate,
      changeFrequency: 'yearly',
      priority: 0.3
    }
  ];
}
