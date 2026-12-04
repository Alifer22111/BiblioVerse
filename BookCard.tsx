import React from 'react';
import { Book } from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import { calculateDnaMatchScore } from '../utils/libraryLogic';
import { BookCoverImage } from './BookCoverImage';
import { 
  Star, 
  Heart, 
  BookOpen, 
  BookmarkPlus, 
  Sparkles, 
  CheckCircle,
  Eye
} from 'lucide-react';

interface BookCardProps {
  book: Book;
  onSelect: (book: Book) => void;
  onOpenReader: (book: Book) => void;
}

export const BookCard: React.FC<BookCardProps> = ({ book, onSelect, onOpenReader }) => {
  const { 
    currentUser, 
    loans, 
    reservations, 
    borrowBook, 
    reserveBook, 
    toggleFavoriteBook 
  } = useLibrary();

  const isFavorite = currentUser?.favoriteBookIds.includes(book.id);
  const activeLoan = currentUser 
    ? loans.find(l => l.bookId === book.id && l.userId === currentUser.id && l.status === 'active')
    : null;
  const activeReservation = currentUser
    ? reservations.find(r => r.bookId === book.id && r.userId === currentUser.id && (r.status === 'waiting' || r.status === 'ready_for_loan'))
    : null;

  // DNA match score
  const matchScore = currentUser?.readingDna 
    ? calculateDnaMatchScore(book, currentUser.readingDna) 
    : null;

  const handleBorrow = (e: React.MouseEvent) => {
    e.stopPropagation();
    borrowBook(book.id);
  };

  const handleReserve = (e: React.MouseEvent) => {
    e.stopPropagation();
    reserveBook(book.id);
  };

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavoriteBook(book.id);
  };

  const isAvailable = book.availableCopies > 0;

  return (
    <div 
      onClick={() => onSelect(book)}
      className="group relative bg-white rounded-2xl border border-stone-200/80 shadow-sm hover:shadow-xl hover:border-amber-300 transition-all duration-300 flex flex-col overflow-hidden cursor-pointer"
    >
      {/* Cover image container with realistic book depth */}
      <div className="relative aspect-[3/4] w-full bg-stone-900 overflow-hidden group-hover:shadow-md transition-shadow">
        <BookCoverImage
          coverUrl={book.coverUrl}
          title={book.title}
          authorName={book.authorName}
          category={book.category}
          aspectRatio="aspect-[3/4]"
          className="group-hover:scale-105 transition-transform duration-500"
        />

        {/* Gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-900/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4 z-20">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenReader(book);
            }}
            className="w-full py-2 px-3 rounded-xl bg-white/95 hover:bg-white text-stone-900 text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg backdrop-blur-sm transition-transform hover:scale-[1.02] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-600" />
            Ler Degustação (Trecho)
          </button>
        </div>

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 pointer-events-none z-20">
          {/* Category pill */}
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-stone-900/80 text-white backdrop-blur-sm">
            {book.category.split(' ')[0]}
          </span>

          <div className="flex items-center gap-1 pointer-events-auto">
            {/* Match score badge */}
            {matchScore && (
              <span 
                title={`Afinidade calculada pelo seu DNA Literário: ${matchScore}%`}
                className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-amber-950 flex items-center gap-1 shadow-sm"
              >
                <Sparkles className="w-3 h-3" />
                {matchScore}%
              </span>
            )}

            {/* Favorite button */}
            <button
              onClick={handleFavorite}
              title={isFavorite ? "Remover dos favoritos" : "Salvar nos favoritos"}
              className={`p-1.5 rounded-full backdrop-blur-md transition-transform hover:scale-110 cursor-pointer ${
                isFavorite 
                  ? 'bg-rose-500 text-white' 
                  : 'bg-white/80 text-stone-600 hover:text-rose-500'
              }`}
              aria-label={isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
            >
              <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Availability tag at bottom corner */}
        <div className="absolute bottom-2.5 left-2.5">
          {isAvailable ? (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-600 text-white shadow-sm flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-ping" />
              {book.availableCopies} {book.availableCopies === 1 ? 'livre' : 'livres'}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-600 text-white shadow-sm">
              Fila de Reserva
            </span>
          )}
        </div>
      </div>

      {/* Book details */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-xs text-stone-500 font-medium truncate">{book.authorName}</span>
            <div className="flex items-center gap-1 shrink-0 text-amber-500">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span className="text-xs font-bold text-stone-800">{book.rating.toFixed(1)}</span>
              <span className="text-[10px] text-stone-400">({book.reviewCount})</span>
            </div>
          </div>

          <h3 className="font-serif font-bold text-stone-900 text-base leading-snug line-clamp-1 group-hover:text-amber-700 transition-colors">
            {book.title}
          </h3>

          <p className="text-stone-600 text-xs mt-1.5 line-clamp-2 leading-relaxed">
            {book.synopsis}
          </p>
        </div>

        {/* Action Button Section */}
        <div className="mt-4 pt-3 border-t border-stone-100 flex items-center gap-2">
          {activeLoan ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenReader(book);
              }}
              className="w-full flex items-center justify-between bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer group/btn"
              title="Continuar leitura imediatamente"
            >
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Continuar Lendo
              </span>
              <span className="text-[11px] font-mono bg-emerald-700 px-1.5 py-0.5 rounded">
                pág {activeLoan.currentPage}
              </span>
            </button>
          ) : activeReservation ? (
            <div className="w-full flex items-center justify-between bg-amber-50 text-amber-800 px-3 py-1.5 rounded-xl text-xs font-semibold">
              <span>Reservado</span>
              <span className="text-[11px] font-medium font-mono">
                {activeReservation.status === 'ready_for_loan' ? '🎉 Liberado!' : `${activeReservation.queuePosition}º da fila`}
              </span>
            </div>
          ) : isAvailable ? (
            <button
              onClick={handleBorrow}
              className="w-full py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Emprestar (Sem Prazo)
            </button>
          ) : (
            <button
              onClick={handleReserve}
              className="w-full py-2 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-amber-400" />
              Reservar Título
            </button>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenReader(book);
            }}
            title="Degustar / Prévia de Leitura"
            className="p-2 rounded-xl text-stone-500 hover:text-amber-800 hover:bg-amber-50 transition-colors shrink-0 cursor-pointer border border-stone-200"
            aria-label="Degustação do livro"
          >
            <BookOpen className="w-4 h-4 text-amber-600" />
          </button>
        </div>
      </div>
    </div>
  );
};
