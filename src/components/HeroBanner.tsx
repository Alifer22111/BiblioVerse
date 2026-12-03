import React from 'react';
import { useLibrary } from '../context/LibraryContext';
import { Sparkles, Compass, ShieldCheck, Heart, ArrowRight, BookOpen } from 'lucide-react';

interface HeroBannerProps {
  onStartQuiz: () => void;
  onExploreCatalog: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ onStartQuiz, onExploreCatalog }) => {
  const { currentUser, loans, books } = useLibrary();

  const userActiveLoans = currentUser 
    ? loans.filter(l => l.userId === currentUser.id && l.status === 'active')
    : [];

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-stone-900 via-stone-850 to-amber-950 text-white shadow-2xl p-6 sm:p-10 mb-8 border border-amber-900/40">
      {/* Decorative background shapes */}
      <div className="absolute -right-20 -bottom-20 w-96 h-96 rounded-full bg-amber-600/10 blur-3xl pointer-events-none" />
      <div className="absolute left-1/3 -top-20 w-72 h-72 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />

      <div className="relative z-10 max-w-3xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-4">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          Biblioteca Virtual Sem Prazo de Devolução
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight sm:leading-none text-white mb-4">
          Descubra, leia e mergulhe no seu próprio ritmo.
        </h1>

        <p className="text-stone-300 text-sm sm:text-base leading-relaxed mb-6 max-w-2xl">
          Um catálogo inteligente com clássicos universais, ficção científica, inovação e filosofia.
          Pegue títulos emprestados com liberdade total, reserve obras concorridas e receba recomendações calibradas pelo seu 
          <span className="text-amber-300 font-semibold"> DNA Literário</span>.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onStartQuiz}
            className="px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm shadow-lg shadow-amber-600/30 flex items-center gap-2 transition-all hover:scale-[1.02] cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {currentUser?.readingDna ? 'Recalibrar Meu DNA Literário' : 'Descobrir Meu Livro Ideal (Quiz)'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={onExploreCatalog}
            className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/10 backdrop-blur-sm transition-all cursor-pointer"
          >
            Explorar Acervo ({books.length} Livros)
          </button>
        </div>

        {/* Dynamic Reader Status Pills */}
        <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="block text-stone-400 font-medium">Política de Empréstimo</span>
            <span className="font-bold text-amber-200 mt-0.5 block">Sem Prazo Rígido</span>
          </div>
          <div>
            <span className="block text-stone-400 font-medium">Seus Empréstimos Ativos</span>
            <span className="font-bold text-white mt-0.5 block">
              {userActiveLoans.length} {userActiveLoans.length === 1 ? 'livro em leitura' : 'livros em leitura'}
            </span>
          </div>
          <div>
            <span className="block text-stone-400 font-medium">Perfil Literário</span>
            <span className="font-bold text-amber-200 mt-0.5 block truncate">
              {currentUser?.readingDna?.profileTitle || 'Ainda não avaliado'}
            </span>
          </div>
          <div>
            <span className="block text-stone-400 font-medium">Avisos e Lançamentos</span>
            <span className="font-bold text-emerald-400 mt-0.5 block">Push & E-mail Ativos</span>
          </div>
        </div>
      </div>
    </div>
  );
};
