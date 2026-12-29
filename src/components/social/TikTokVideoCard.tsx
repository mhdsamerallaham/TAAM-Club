import { useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, ArrowUpRight } from 'lucide-react';
import { TikTokIcon } from '@/components/ui/Icons';
import { TIKTOK_PROFILE_URL, type TikTokVideoItem } from './tiktokVideos';

export default function TikTokVideoCard({
  video,
  lang,
}: {
  video: TikTokVideoItem;
  lang: 'tr' | 'en';
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    const next = !muted;
    el.muted = next;
    setMuted(next);
  };

  return (
    <div
      className="group relative aspect-[9/16] rounded-2xl overflow-hidden bg-taam-charcoal border border-taam-tile shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer select-none"
      onClick={togglePlay}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          togglePlay();
        }
      }}
      aria-label={lang === 'en' ? video.titleEn : video.titleTr}
    >
      <video
        ref={videoRef}
        src={`${video.src}#t=0.3`}
        poster={video.thumbnailUrl}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        className="w-full h-full object-cover"
      />

      {/* Top gradient & badges */}
      <div
        className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/60 to-transparent pointer-events-none"
        aria-hidden="true"
      />
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-taam-blue/85 backdrop-blur-xs text-white text-[11px] font-accent font-semibold">
          <TikTokIcon size={12} />
          {lang === 'en' ? video.tagEn : video.tagTr}
        </span>

        <button
          type="button"
          onClick={toggleMute}
          className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-xs transition-colors"
          aria-label={muted ? (lang === 'en' ? 'Unmute video' : 'Sesi aç') : (lang === 'en' ? 'Mute video' : 'Sesi kapat')}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
      </div>

      {/* Center Play / Pause Indicator */}
      <div
        className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 pointer-events-none ${
          playing ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
        }`}
      >
        <div className="w-14 h-14 rounded-full bg-taam-blue/85 text-white flex items-center justify-center shadow-lg backdrop-blur-xs border border-white/20">
          {playing ? <Pause size={22} /> : <Play size={22} className="translate-x-0.5" />}
        </div>
      </div>

      {/* Bottom gradient & caption */}
      <div
        className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none"
        aria-hidden="true"
      />
      <div className="absolute inset-x-0 bottom-0 p-3.5 z-10 space-y-2">
        <p className="font-accent text-white text-xs sm:text-sm font-semibold leading-snug line-clamp-2">
          {lang === 'en' ? video.titleEn : video.titleTr}
        </p>
        <a
          href={TIKTOK_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 text-[11px] font-accent font-semibold text-white/80 hover:text-white transition-colors"
        >
          <span>@taamclub</span>
          <ArrowUpRight size={12} />
        </a>
      </div>
    </div>
  );
}
