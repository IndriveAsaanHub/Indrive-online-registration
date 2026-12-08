import { useEffect } from 'react';
import { DICTIONARY, Lang } from '../i18n/dictionary';

interface UseSeoMetadataParams {
  lang: Lang;
  whatsappNumber: string;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, extra?: Record<string, string>): void {
  const selector = extra?.hreflang
    ? `link[rel="${rel}"][hreflang="${extra.hreflang}"]`
    : `link[rel="${rel}"]`;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
  if (extra) {
    Object.entries(extra).forEach(([k, v]) => el!.setAttribute(k, v));
  }
}

export function useSeoMetadata({ lang, whatsappNumber }: UseSeoMetadataParams): void {
  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = origin + window.location.pathname;
    const ogImageUrl = new URL(
      `${import.meta.env.BASE_URL}src/assets/images/hero_driver_showcase_1795823872798.jpg`,
      window.location.href
    ).toString();
    const cleanPhone = whatsappNumber.startsWith('+') ? whatsappNumber : `+${whatsappNumber}`;

    const title =
      lang === 'ur'
        ? 'inDrive AsaanHub (IAH) – لاہور ڈرائیور رجسٹریشن و دفاتر'
        : 'inDrive AsaanHub (IAH) – Lahore Driver Offices & Signup';

    const description =
      lang === 'ur'
        ? 'لاہور میں inDrive بائیک، کار یا رکشہ رجسٹریشن، بند آئی ڈی بحالی، بینک ٹاپ اپ حل اور داروغہ والا یا ٹھوکر آفس وزٹ کی مکمل رہنمائی۔'
        : 'Register for inDrive Bike, Car or Rickshaw in Lahore, unblock your driver ID, fix top-up issues & visit our Daroghawala or Thokar offices.';

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', ogImageUrl);
    upsertMeta('property', 'og:locale', lang === 'ur' ? 'ur_PK' : 'en_PK');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', ogImageUrl);

    upsertLink('canonical', canonicalUrl);
    upsertLink('alternate', canonicalUrl, { hreflang: 'ur-PK' });
    upsertLink('alternate', canonicalUrl, { hreflang: 'en-PK' });
    upsertLink('alternate', canonicalUrl, { hreflang: 'x-default' });

    const offices = DICTIONARY.roman.offices.list;
    const faqItems = [...DICTIONARY.roman.faq.items, ...DICTIONARY.ur.faq.items];

    const graph = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${origin}/#organization`,
          name: 'inDrive AsaanHub (IAH)',
          alternateName: ['IAH', 'inDrive Lahore Driver Support Hub', 'ان ڈرائیو آسان ہب'],
          url: origin,
          logo: `${origin}/favicon.svg`,
          image: ogImageUrl,
          telephone: cleanPhone,
          areaServed: [
            { '@type': 'City', name: 'Lahore' },
            { '@type': 'AdministrativeArea', name: 'Punjab' },
            { '@type': 'Country', name: 'Pakistan' },
          ],
          knowsLanguage: ['ur', 'en'],
          contactPoint: {
            '@type': 'ContactPoint',
            telephone: cleanPhone,
            contactType: 'customer support',
            areaServed: 'PK',
            availableLanguage: ['Urdu', 'English'],
            url: `https://wa.me/${whatsappNumber}`,
          },
        },
        {
          '@type': 'AutomotiveBusiness',
          '@id': `${origin}/#office-daroghawala`,
          name: 'inDrive AsaanHub – Daroghawala Hub (East Lahore Office)',
          parentOrganization: { '@id': `${origin}/#organization` },
          url: `${origin}/#offices`,
          image: ogImageUrl,
          telephone: cleanPhone,
          priceRange: 'Free Driver Guidance (0% Starter Fee Window)',
          address: {
            '@type': 'PostalAddress',
            streetAddress:
              'Shop 14, Al-Makkah Plaza, Main GT Road Daroghawala Chowk, Near Orange Line Salamatpura Station',
            addressLocality: 'Lahore',
            addressRegion: 'Punjab',
            postalCode: '54840',
            addressCountry: 'PK',
          },
          geo: {
            '@type': 'GeoCoordinates',
            latitude: 31.5916,
            longitude: 74.4052,
          },
          hasMap: offices[0].mapsUrl,
          openingHoursSpecification: [
            {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: [
                'Monday',
                'Tuesday',
                'Wednesday',
                'Thursday',
                'Friday',
                'Saturday',
              ],
              opens: '10:00',
              closes: '19:00',
            },
          ],
          areaServed: [
            'Daroghawala',
            'Salamatpura',
            'Mughalpura',
            'Shalamar',
            'Baghbanpura',
            'Harbanspura',
            'East Lahore',
          ],
        },
        {
          '@type': 'AutomotiveBusiness',
          '@id': `${origin}/#office-thokar`,
          name: 'inDrive AsaanHub – Thokar Niaz Baig & Johar Town Office (South Lahore)',
          parentOrganization: { '@id': `${origin}/#organization` },
          url: `${origin}/#offices`,
          image: ogImageUrl,
          telephone: cleanPhone,
          priceRange: 'Free Driver Guidance (0% Starter Fee Window)',
          address: {
            '@type': 'PostalAddress',
            streetAddress:
              'Office 203, 2nd Floor, Al-Madina Arcade, Canal Bank Road Thokar Niaz Baig, Near Thokar Flyover & EME Society',
            addressLocality: 'Lahore',
            addressRegion: 'Punjab',
            postalCode: '53700',
            addressCountry: 'PK',
          },
          geo: {
            '@type': 'GeoCoordinates',
            latitude: 31.4815,
            longitude: 74.2818,
          },
          hasMap: offices[1].mapsUrl,
          openingHoursSpecification: [
            {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: [
                'Monday',
                'Tuesday',
                'Wednesday',
                'Thursday',
                'Friday',
                'Saturday',
              ],
              opens: '10:00',
              closes: '19:00',
            },
          ],
          areaServed: [
            'Thokar Niaz Baig',
            'Johar Town',
            'Township',
            'Iqbal Town',
            'Model Town',
            'Gulberg',
            'DHA Lahore',
            'South Lahore',
          ],
        },
        {
          '@type': 'FAQPage',
          '@id': `${origin}/#faq`,
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Where is the inDrive driver support office in Lahore?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: `inDrive AsaanHub (IAH) operates two walk-in offices in Lahore open Mon-Sat 10:00 AM to 7:00 PM: (1) Daroghawala Hub (East Lahore) at Shop 14, Al-Makkah Plaza, Main GT Road Daroghawala Chowk near Orange Line Salamatpura Station (GPS: 31.5916, 74.4052), and (2) Thokar / Johar Town Hub (South Lahore) at Office 203, 2nd Floor, Al-Madina Arcade, Canal Bank Road Thokar Niaz Baig near Thokar Flyover & EME Society (GPS: 31.4815, 74.2818). WhatsApp: ${cleanPhone}.`,
              },
            },
            ...faqItems.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a,
              },
            })),
          ],
        },
      ],
    };

    const existingStatic = document.head.querySelector('#iah-static-jsonld');
    if (existingStatic) {
      existingStatic.textContent = JSON.stringify(graph);
    } else {
      let script = document.head.querySelector('#iah-live-jsonld') as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = 'iah-live-jsonld';
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(graph);
    }
  }, [lang, whatsappNumber]);
}
