import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';

export interface BreadcrumbItem {
  name: string;
  item: string;
}

export interface SEOHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  ogType?: 'website' | 'article' | 'restaurant.menu' | 'profile';
  ogImage?: string;
  noindex?: boolean;
  breadcrumbs?: BreadcrumbItem[];
  schema?: Record<string, unknown> | Array<Record<string, unknown>>;
}

const SITE_URL = 'https://www.taamclub.com';
const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&h=630&fit=crop&q=85';
const BRAND_NAME = 'TAAM Club';

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  canonicalPath = '',
  ogType = 'website',
  ogImage = DEFAULT_IMAGE,
  noindex = false,
  breadcrumbs,
  schema,
}) => {
  const { i18n } = useTranslation();
  const currentLang = i18n.language?.startsWith('en') ? 'en' : 'tr';

  // Normalize canonical URL (no trailing slash except root)
  const cleanPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
  const canonicalUrl = cleanPath === '/' ? `${SITE_URL}/` : `${SITE_URL}${cleanPath.replace(/\/+$/, '')}`;
  const trAlternate = cleanPath === '/en' ? `${SITE_URL}/` : canonicalUrl;
  const enAlternate = `${SITE_URL}/en`;

  // Truncate to recommended character budgets
  const metaTitle = title.length > 60 ? `${title.slice(0, 57)}...` : title;
  const metaDescription = description.length > 155 ? `${description.slice(0, 152)}...` : description;

  // Root WebSite & Restaurant entities with explicit Developer attribution
  const rootGraphEntities: Array<Record<string, unknown>> = [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      'url': SITE_URL,
      'name': BRAND_NAME,
      'description': 'TAAM Club – İstanbul Gourmet Burgers, Crispy Chicken & Artisanal Experience',
      'inLanguage': ['tr-TR', 'en-US'],
      'publisher': {
        '@id': `${SITE_URL}/#organization`,
      },
    },
    {
      '@type': ['Restaurant', 'FastFoodRestaurant'],
      '@id': `${SITE_URL}/#organization`,
      'name': BRAND_NAME,
      'alternateName': ['TAAM', 'TAAM Club by Güzide Mertcan', 'TAAM Restaurant', "Güzide Mertcan'ın Restoranı"],
      'url': SITE_URL,
      'logo': `${SITE_URL}/taam-logo.svg`,
      'image': DEFAULT_IMAGE,
      'description': 'MasterChef 2019 yarışmacısı Güzide Mertcan\'a ait TAAM Club; İstanbul Gaziosmanpaşa\'da gurme smash burgerler, çıtır tavuk, taş fırın pizza ve el yapımı soslar sunan modern restorandır.',
      'founder': {
        '@type': 'Person',
        '@id': `${SITE_URL}/kurucu-hakkinda#person`,
        'name': 'Güzide Mertcan',
        'url': `${SITE_URL}/kurucu-hakkinda`,
        'image': `${SITE_URL}/images/founder/guzide-mertcan-2.jpg`,
        'jobTitle': 'Kurucu Şef, Restoran İşletmecisi ve Yazar',
        'sameAs': [
          'https://www.instagram.com/guzidemertcan/?hl=tr',
          'https://www.youtube.com/@Guzide_Mertcan',
          'https://eksisozluk.com/guzide-mertcan--6165025',
          'https://www.cnnturk.com/magazin/masterchef-guzide-kimdir-guzide-mertcan-kac-yasinda-guzide-mertcan-restorani-nerede-1747391',
          'https://www.milligazete.com.tr/guzide-mertcan-kimdir-kac-yasinda-nereli-guzide-mertcanin-yeni-meslegi-ne-masterchefte-kacinci-olmustu',
        ],
      },
      'telephone': '+905393891537',
      'email': 'info@taamclub.com',
      'hasMap': 'https://maps.app.goo.gl/NT6mi5H2JUG4ynMF8',
      'priceRange': '₺₺',
      'servesCuisine': ['American', 'Burgers', 'Crispy Chicken', 'Fast Casual', 'Desserts'],
      'address': {
        '@type': 'PostalAddress',
        'streetAddress': 'Mevlana Mahallesi, 881. Sokak, No: 13',
        'addressLocality': 'Gaziosmanpaşa',
        'addressRegion': 'İstanbul',
        'addressCountry': 'TR',
      },
      'geo': {
        '@type': 'GeoCoordinates',
        'latitude': 41.0663,
        'longitude': 28.9126,
      },
      'openingHoursSpecification': [
        {
          '@type': 'OpeningHoursSpecification',
          'dayOfWeek': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          'opens': '10:00',
          'closes': '22:00',
        },
      ],
      'potentialAction': {
        '@type': 'ReserveAction',
        'target': {
          '@type': 'EntryPoint',
          'urlTemplate': `${SITE_URL}/iletisim-ulasim`,
          'actionPlatform': [
            'http://schema.org/DesktopWebPlatform',
            'http://schema.org/MobileWebPlatform',
          ],
        },
        'result': {
          '@type': 'FoodEstablishmentReservation',
          'name': 'TAAM Club Masa Rezervasyonu',
        },
      },
      'sameAs': [
        'https://www.instagram.com/taamclub/',
        'https://maps.app.goo.gl/NT6mi5H2JUG4ynMF8',
      ],
    },
  ];

  // Breadcrumbs schema if provided
  if (breadcrumbs && breadcrumbs.length > 0) {
    rootGraphEntities.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumbs`,
      'itemListElement': breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        'position': idx + 1,
        'name': crumb.name,
        'item': crumb.item.startsWith('http') ? crumb.item : `${SITE_URL}${crumb.item}`,
      })),
    });
  }

  // Merge extra schemas into graph
  if (schema) {
    if (Array.isArray(schema)) {
      rootGraphEntities.push(...schema);
    } else {
      rootGraphEntities.push(schema);
    }
  }

  const jsonLdGraph = {
    '@context': 'https://schema.org',
    '@graph': rootGraphEntities,
  };

  return (
    <Helmet>
      {/* HTML Lang */}
      <html lang={currentLang} />

      {/* Basic Metadata */}
      <title>{metaTitle}</title>
      <meta name="description" content={metaDescription} />
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      )}

      {/* Canonical & Hreflang */}
      <link rel="canonical" href={canonicalUrl} />
      <link rel="alternate" hrefLang="tr" href={trAlternate} />
      <link rel="alternate" hrefLang="en" href={enAlternate} />
      <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:site_name" content={BRAND_NAME} />
      <meta property="og:title" content={metaTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={metaTitle} />
      <meta property="og:locale" content={currentLang === 'en' ? 'en_US' : 'tr_TR'} />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={metaTitle} />
      <meta name="twitter:description" content={metaDescription} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={metaTitle} />

      {/* JSON-LD Structured Data */}
      <script type="application/ld+json">
        {JSON.stringify(jsonLdGraph)}
      </script>
    </Helmet>
  );
};

export default SEOHead;
