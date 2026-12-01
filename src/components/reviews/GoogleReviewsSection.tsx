import { useState } from 'react';
import { ArrowUpRight, MessageSquarePlus, Star } from 'lucide-react';
import { useLangStore } from '@/hooks/useLang';
import rawReviewsData from '../../../data/reviews.json';

export interface GoogleReviewItem {
  author: string;
  authorUrl?: string;
  photo?: string;
  reviewPhoto?: string;
  rating: number;
  date: string;
  text: string;
}

export interface GoogleReviewsData {
  googleMapsUrl: string;
  writeReviewUrl?: string;
  rating: number;
  totalCount: number;
  reviews: GoogleReviewItem[];
}

const DEFAULT_WRITE_REVIEW_URL =
  'https://search.google.com/local/writereview?placeid=ChIJmfeXHiqxyhQRUdiWkixWtZ4';

const TRUNCATE_LENGTH = 175;

function GoogleGIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="flex-shrink-0"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
  const clamped = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} / 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={
            star <= clamped
              ? 'fill-amber-400 text-amber-400'
              : 'fill-taam-tile text-taam-tile'
          }
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^ÖRNEK\s*[-–:]\s*/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'T';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ReviewAvatar({ author, photo }: { author: string; photo?: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (photo && !imgFailed) {
    return (
      <img
        src={photo}
        alt={author}
        width={44}
        height={44}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="w-11 h-11 rounded-full object-cover border border-taam-tile flex-shrink-0"
      />
    );
  }

  return (
    <div
      className="w-11 h-11 rounded-full bg-taam-blue text-white font-display text-sm tracking-wider flex items-center justify-center flex-shrink-0 select-none"
      aria-hidden="true"
    >
      {getInitials(author)}
    </div>
  );
}

function ReviewCard({ review, lang }: { review: GoogleReviewItem; lang: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = review.text.length > TRUNCATE_LENGTH;
  const displayedText =
    isLong && !expanded
      ? `${review.text.slice(0, TRUNCATE_LENGTH).trimEnd()}...`
      : review.text;

  return (
    <article className="w-[84vw] sm:w-[340px] lg:w-auto flex-shrink-0 snap-start bg-white rounded-2xl border border-taam-tile p-6 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md transition-shadow duration-200">
      <div>
        {/* Author Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <ReviewAvatar author={review.author} photo={review.photo} />
            <div className="min-w-0">
              {review.authorUrl ? (
                <a
                  href={review.authorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-accent font-semibold text-taam-charcoal text-sm hover:text-taam-blue transition-colors truncate block"
                >
                  {review.author}
                </a>
              ) : (
                <div className="font-accent font-semibold text-taam-charcoal text-sm truncate">
                  {review.author}
                </div>
              )}
              <div className="font-accent text-taam-gray text-xs mt-0.5">
                {review.date}
              </div>
            </div>
          </div>
          <GoogleGIcon size={18} />
        </div>

        {/* Stars */}
        <div className="mb-3">
          <StarRating rating={review.rating} size={15} />
        </div>

        {/* Review Text (kept in original language, never translated) */}
        <p className="font-accent text-taam-charcoal/85 text-sm leading-relaxed whitespace-pre-line">
          {displayedText}
        </p>

        {isLong && (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="font-accent text-xs font-semibold text-taam-blue hover:text-taam-red transition-colors cursor-pointer"
            >
              {expanded
                ? lang === 'tr'
                  ? 'Daha az göster'
                  : 'Show less'
                : lang === 'tr'
                  ? 'Devamını oku'
                  : 'Read more'}
            </button>
          </div>
        )}
      </div>

      {/* Customer Photo from Google Review */}
      {review.reviewPhoto && (
        <div className="mt-1 rounded-xl overflow-hidden border border-taam-tile bg-taam-off-white">
          <img
            src={review.reviewPhoto}
            alt={`${review.author} — TAAM Club`}
            loading="lazy"
            className="w-full h-44 object-cover hover:scale-105 transition-transform duration-500"
          />
        </div>
      )}
    </article>
  );
}

export default function GoogleReviewsSection() {
  const { lang } = useLangStore();
  const data = rawReviewsData as GoogleReviewsData;

  if (!data || !Array.isArray(data.reviews) || data.reviews.length === 0) {
    return null;
  }

  const writeReviewUrl = data.writeReviewUrl || DEFAULT_WRITE_REVIEW_URL;

  return (
    <section
      className="bg-taam-off-white section-padding border-t border-taam-tile"
      aria-label={lang === 'tr' ? 'Google Müşteri Yorumları' : 'Google Customer Reviews'}
    >
      <div className="container-taam">
        {/* Top Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10 md:mb-12">
          <div>
            {/* Google Reviews Attribution Badge */}
            <div className="inline-flex items-center gap-2 bg-white border border-taam-tile rounded-full px-3.5 py-1.5 mb-4">
              <GoogleGIcon size={16} />
              <span className="font-accent text-taam-charcoal text-xs font-semibold uppercase tracking-widest">
                {lang === 'tr' ? 'Google Yorumları' : 'Google Reviews'}
              </span>
            </div>

            <h2 className="text-display-md text-taam-charcoal leading-none">
              {lang === 'tr' ? 'Müşteri Yorumları' : 'Customer Reviews'}
            </h2>

            {/* Average Rating & Total Count */}
            <div className="flex flex-wrap items-center gap-3 mt-4">
              <span className="font-display text-4xl text-taam-charcoal leading-none">
                {data.rating.toFixed(1)}
              </span>
              <div className="flex flex-col gap-1">
                <StarRating rating={data.rating} size={18} />
                <span className="font-accent text-taam-gray text-xs">
                  {lang === 'tr'
                    ? `${data.totalCount} Google değerlendirmesi`
                    : `${data.totalCount} Google reviews`}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={writeReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-taam btn-taam-red text-sm px-6 py-3 inline-flex items-center gap-2"
            >
              <MessageSquarePlus size={16} />
              {lang === 'tr' ? 'Bize Yorum Bırakın' : 'Leave a Review'}
            </a>
            <a
              href={data.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-taam btn-taam-outline text-sm px-6 py-3 inline-flex items-center gap-2 group"
            >
              {lang === 'tr' ? "Google'da tüm yorumları gör" : 'See all reviews on Google'}
              <ArrowUpRight
                size={15}
                className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
              />
            </a>
          </div>
        </div>

        {/* Responsive Cards: Mobile horizontal snap slider, Desktop balanced grid */}
        <div
          className={`flex overflow-x-auto snap-x snap-mandatory gap-4 pb-4 -mx-4 px-4 lg:mx-0 lg:px-0 lg:pb-0 lg:grid lg:gap-6 lg:overflow-visible ${
            data.reviews.length === 4 ? 'lg:grid-cols-2 xl:grid-cols-4' : 'lg:grid-cols-3'
          }`}
        >
          {data.reviews.map((review, index) => (
            <ReviewCard key={`${review.author}-${index}`} review={review} lang={lang} />
          ))}
        </div>

        {/* Subtle Google Attribution Footer */}
        <div className="mt-6 flex items-center justify-between flex-wrap gap-2 text-xs font-accent text-taam-gray">
          <span className="inline-flex items-center gap-1.5">
            <GoogleGIcon size={14} />
            {lang === 'tr'
              ? 'Değerlendirmeler Google Haritalar üzerinden alınmıştır.'
              : 'Reviews sourced from Google Maps.'}
          </span>
          <span className="lg:hidden text-taam-light-gray">
            {lang === 'tr' ? '← Kaydırarak tüm yorumları inceleyin →' : '← Swipe to read more →'}
          </span>
        </div>
      </div>
    </section>
  );
}
