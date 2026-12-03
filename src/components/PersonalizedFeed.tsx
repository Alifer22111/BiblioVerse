import React from 'react';
import { Book } from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import { getPersonalizedRecommendations, getBestBookMatch } from '../utils/libraryLogic';
import { BookCard } from './BookCard';
import { 
  Sparkles, 
  Award, 
  TrendingUp, 
  Clock, 
  ArrowRight, 
  Layers, 
  RotateCcw,
  BookMarked
} from 'lucide-react';

interface PersonalizedFeedProps {
  onSelectBook: (book: Book) => void;
  onOpenReader: (book: Book) => void;
  onOpenQuiz: () => void;
}

export const PersonalizedFeed: React.FC<PersonalizedFeedProps> = ({
  onSelectBook,
  onOpenReader,
  onOpenQuiz,
}) => {
  const { currentUser, books, loans } = useLibrary();

  const userActiveLoans = currentUser 
    ? loans.filter(l => l.userId === currentUser.id && l.status === 'active')
    : [];
  const userCompletedLoans = currentUser 
    ? loans.filter(l => l.userId === currentUser.id && l.status === 'completed')
    : [];

  const recommendations = getPersonalizedRecommendations(
    books,
    currentUser,
    userActiveLoans,
    userCompletedLoans
  );

  const bestMatch = getBestBookMatch(books, currentUser?.readingDna);

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      
      {/* Top Banner: Best Match for User */}
      {bestMatch ? (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-950 via-stone-900 to-stone-950 text-white p-6 sm:p-8 border border-amber-900/60 shadow-xl">
          <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-center gap-6 sm:gap-8">
            <div className="w-36 sm:w-44 aspect-[3/4] shrink-0 rounded-2xl overflow-hidden shadow-2xl border border-white/20">
              <img
                src={bestMatch.book.coverUrl}
                alt={bestMatch.book.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex-1 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-stone-950 text-xs font-black mb-3">
                <Award className="w-4 h-4" />
                {bestMatch.score}% Afinidade • O Melhor Livro Para Seu Perfil
              </div>

              <h2 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight text-white">
                {bestMatch.book.title}
              </h2>

              <p className="text-amber-200/90 text-sm font-medium mt-1">
                por {bestMatch.book.authorName} • {bestMatch.book.category} ({bestMatch.book.pages} págs)
              </p>

              <p className="text-stone-300 text-xs sm:text-sm mt-3 leading-relaxed max-w-xl">
                {bestMatch.reason}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-3">
                <button
                  onClick={() => onSelectBook(bestMatch.book)}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-lg shadow-amber-600/30 transition-transform hover:scale-105 cursor-pointer"
                >
                  Ver Ficha da Obra
                </button>

                <button
                  onClick={() => onOpenReader(bestMatch.book)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-colors cursor-pointer"
                >
                  Degustar Trecho
                </button>

                <button
                  onClick={onOpenQuiz}
                  className="px-3.5 py-2.5 rounded-xl text-amber-300 hover:text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer ml-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Recalibrar DNA
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-3xl bg-amber-50 border border-amber-200 text-center">
          <Sparkles className="w-8 h-8 text-amber-600 mx-auto mb-2" />
          <h3 className="font-serif text-xl font-bold text-stone-900">
            Descubra o Melhor Livro Para Você
          </h3>
          <p className="text-xs text-stone-600 max-w-md mx-auto mt-1 mb-4">
            Responda à autoavaliação de leitura em 1 minuto para ativarmos o cálculo de afinidade e gerarmos seu perfil de leitor exclusivo.
          </p>
          <button
            onClick={onOpenQuiz}
            className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-md cursor-pointer inline-flex items-center gap-2"
          >
            Fazer Autoavaliação Agora
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Section 1: DNA Recommendations */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-600" />
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
                Afinidade com seu DNA Literário
              </h3>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Obras ranqueadas de acordo com seus gêneros prediletos, ritmo e temas.
            </p>
          </div>

          {currentUser?.readingDna && (
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900">
              {currentUser.readingDna.profileTitle}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {recommendations.dnaRecommendations.map(({ book }) => (
            <BookCard
              key={book.id}
              book={book}
              onSelect={onSelectBook}
              onOpenReader={onOpenReader}
            />
          ))}
        </div>
      </div>

      {/* Section 2: Because you read... */}
      {recommendations.becauseYouRead && (
        <div className="pt-6 border-t border-stone-200">
          <div className="flex items-center gap-2 mb-4">
            <BookMarked className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
                Porque Você Leu "{recommendations.becauseYouRead.basedOnTitle}"
              </h3>
              <p className="text-xs text-stone-500">
                Títulos com atmosferas parecidas e afinidade temática.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            {recommendations.becauseYouRead.recommendations.map(book => (
              <BookCard
                key={book.id}
                book={book}
                onSelect={onSelectBook}
                onOpenReader={onOpenReader}
              />
            ))}
          </div>
        </div>
      )}

      {/* Section 3: Trending Books */}
      <div className="pt-6 border-t border-stone-200">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-amber-600" />
          <div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
              Mais Aclamados da Comunidade
            </h3>
            <p className="text-xs text-stone-500">
              Obras com as maiores notas e resenhas mais curtidas pelos leitores.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          {recommendations.trendingBooks.map(book => (
            <BookCard
              key={book.id}
              book={book}
              onSelect={onSelectBook}
              onOpenReader={onOpenReader}
            />
          ))}
        </div>
      </div>

    </div>
  );
};
