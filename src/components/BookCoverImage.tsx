import React, { useState } from 'react';
import { BookCategory } from '../types/library';
import { BookOpen, Sparkles, Feather, Compass, Cpu, TrendingUp, Eye, Landmark, Rocket } from 'lucide-react';

interface BookCoverImageProps {
  coverUrl: string;
  title: string;
  authorName: string;
  category: BookCategory;
  className?: string;
  aspectRatio?: string;
  showSpineEffect?: boolean;
}

export const BookCoverImage: React.FC<BookCoverImageProps> = ({
  coverUrl,
  title,
  authorName,
  category,
  className = '',
  aspectRatio = 'aspect-[3/4]',
  showSpineEffect = true,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Category palette for stylized editorial cover fallback
  const getCategoryTheme = (cat: BookCategory) => {
    switch (cat) {
      case 'Clássicos da Literatura':
        return {
          bg: 'from-amber-950 via-stone-900 to-amber-900',
          accent: 'border-amber-400/40 text-amber-200',
          badgeBg: 'bg-amber-900/60',
          icon: BookOpen,
        };
      case 'Ficção Científica':
        return {
          bg: 'from-cyan-950 via-slate-900 to-indigo-950',
          accent: 'border-cyan-400/40 text-cyan-200',
          badgeBg: 'bg-cyan-950/60',
          icon: Rocket,
        };
      case 'Fantasia & Épico':
        return {
          bg: 'from-purple-950 via-violet-950 to-indigo-950',
          accent: 'border-purple-400/40 text-purple-200',
          badgeBg: 'bg-purple-950/60',
          icon: Sparkles,
        };
      case 'Filosofia & Sociedade':
        return {
          bg: 'from-stone-950 via-stone-900 to-neutral-800',
          accent: 'border-stone-400/40 text-stone-200',
          badgeBg: 'bg-stone-800/60',
          icon: Compass,
        };
      case 'Tecnologia & Inovação':
        return {
          bg: 'from-blue-950 via-slate-900 to-sky-950',
          accent: 'border-sky-400/40 text-sky-200',
          badgeBg: 'bg-blue-950/60',
          icon: Cpu,
        };
      case 'Desenvolvimento Pessoal':
        return {
          bg: 'from-emerald-950 via-teal-950 to-stone-900',
          accent: 'border-emerald-400/40 text-emerald-200',
          badgeBg: 'bg-emerald-950/60',
          icon: TrendingUp,
        };
      case 'Poesia & Contos':
        return {
          bg: 'from-rose-950 via-pink-950 to-stone-900',
          accent: 'border-rose-400/40 text-rose-200',
          badgeBg: 'bg-rose-950/60',
          icon: Feather,
        };
      case 'Suspense & Mistério':
        return {
          bg: 'from-red-950 via-stone-950 to-neutral-900',
          accent: 'border-red-400/40 text-red-200',
          badgeBg: 'bg-red-950/60',
          icon: Eye,
        };
      case 'História & Biografias':
      default:
        return {
          bg: 'from-amber-900 via-stone-900 to-orange-950',
          accent: 'border-amber-300/40 text-amber-200',
          badgeBg: 'bg-amber-950/60',
          icon: Landmark,
        };
    }
  };

  const theme = getCategoryTheme(category);
  const IconComponent = theme.icon;

  return (
    <div
      className={`relative w-full ${aspectRatio} overflow-hidden bg-stone-900 select-none shadow-md ${className}`}
    >
      {/* Real Cover Image */}
      {!hasError && (
        <img
          src={coverUrl}
          alt={`Capa do livro ${title}`}
          className={`w-full h-full object-cover object-center transition-all duration-500 ${
            isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
          loading="lazy"
          referrerPolicy="no-referrer"
          crossOrigin="anonymous"
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
        />
      )}

      {/* Styled Authentic Hardcover Fallback when image is loading or unavailable */}
      {(!isLoaded || hasError) && (
        <div
          className={`absolute inset-0 bg-gradient-to-br ${theme.bg} p-4 flex flex-col justify-between text-white border border-white/10`}
        >
          {/* Subtle paper grain texture pattern */}
          <div
            className="absolute inset-0 opacity-15 pointer-events-none mix-blend-overlay"
            style={{
              backgroundImage: `radial-gradient(circle at 50% 50%, rgba(255,255,255,0.2) 1px, transparent 1px)`,
              backgroundSize: '12px 12px',
            }}
          />

          {/* Top header badge */}
          <div className="relative z-10 flex items-center justify-between">
            <span
              className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${theme.accent} ${theme.badgeBg}`}
            >
              {category.split(' ')[0]}
            </span>
            <IconComponent className="w-3.5 h-3.5 opacity-60" />
          </div>

          {/* Center Book Title & Author in gold-foiled style */}
          <div className="relative z-10 my-auto text-center px-1">
            <div className="inline-block p-1 border-y border-amber-300/30 mb-2 w-full max-w-[85%]">
              <span className="text-[9px] tracking-widest text-amber-200/80 uppercase block font-mono">
                Coleção BiblioVerse
              </span>
            </div>
            <h3 className="font-serif text-sm sm:text-base font-bold text-amber-100 leading-snug drop-shadow-sm line-clamp-3">
              {title}
            </h3>
            <p className="mt-2 text-xs text-stone-300 font-sans tracking-wide font-medium line-clamp-1">
              {authorName}
            </p>
          </div>

          {/* Bottom ornament */}
          <div className="relative z-10 pt-2 border-t border-white/10 flex items-center justify-between text-[9px] text-stone-400">
            <span>Edição Oficial</span>
            <span className="font-mono opacity-60">Acervo</span>
          </div>
        </div>
      )}

      {/* Realistic Physical Book Depth Spine Effect on Left Margin */}
      {showSpineEffect && (
        <>
          {/* Spine crease shadow */}
          <div className="absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/40 via-black/15 to-transparent pointer-events-none z-10" />
          {/* Spine highlight line */}
          <div className="absolute inset-y-0 left-2 w-[1px] bg-white/20 pointer-events-none z-10" />
          {/* Top & Bottom page edge shadow */}
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-b from-black/25 to-transparent pointer-events-none z-10" />
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-t from-black/35 to-transparent pointer-events-none z-10" />
        </>
      )}
    </div>
  );
};
