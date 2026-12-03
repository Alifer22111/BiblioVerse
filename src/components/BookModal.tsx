import React, { useState } from 'react';
import { Book, Review } from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import { calculateDnaMatchScore } from '../utils/libraryLogic';
import { BookCoverImage } from './BookCoverImage';
import { 
  X, 
  Star, 
  BookOpen, 
  BookmarkPlus, 
  Heart, 
  Sparkles, 
  CheckCircle2, 
  ThumbsUp, 
  UserCheck, 
  Calendar, 
  Layers, 
  Hash, 
  Send
} from 'lucide-react';

interface BookModalProps {
  book: Book;
  onClose: () => void;
  onOpenReader: (book: Book) => void;
}

export const BookModal: React.FC<BookModalProps> = ({ book, onClose, onOpenReader }) => {
  const { 
    currentUser, 
    loans, 
    reservations, 
    reviews, 
    authors, 
    borrowBook, 
    reserveBook, 
    claimReservedLoan,
    cancelReservation,
    addReview, 
    toggleLikeReview, 
    toggleFavoriteBook 
  } = useLibrary();

  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const author = authors.find(a => a.id === book.authorId);
  const isFavorite = currentUser?.favoriteBookIds.includes(book.id);

  const activeLoan = currentUser 
    ? loans.find(l => l.bookId === book.id && l.userId === currentUser.id && l.status === 'active')
    : null;

  const activeReservation = currentUser
    ? reservations.find(r => r.bookId === book.id && r.userId === currentUser.id && (r.status === 'waiting' || r.status === 'ready_for_loan'))
    : null;

  const bookReviews = reviews.filter(r => r.bookId === book.id);
  const matchScore = currentUser?.readingDna 
    ? calculateDnaMatchScore(book, currentUser.readingDna) 
    : null;

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    addReview(book.id, reviewRating, reviewComment.trim());
    setReviewComment('');
  };

  const isAvailable = book.availableCopies > 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/90 hover:bg-white text-stone-600 hover:text-stone-900 shadow-md transition-all cursor-pointer"
          aria-label="Fechar detalhes"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="max-h-[85vh] overflow-y-auto">
          {/* Top Hero Section */}
          <div className="p-6 sm:p-8 bg-gradient-to-b from-stone-50 to-white border-b border-stone-100 flex flex-col md:flex-row gap-6 sm:gap-8 items-start">
            {/* Book Cover */}
            <div className="w-full md:w-56 shrink-0 flex flex-col items-center">
              <div className="relative aspect-[3/4] w-48 md:w-56 rounded-2xl shadow-xl overflow-hidden border border-stone-200 bg-stone-900">
                <BookCoverImage
                  coverUrl={book.coverUrl}
                  title={book.title}
                  authorName={book.authorName}
                  category={book.category}
                  aspectRatio="aspect-[3/4]"
                />
                {matchScore && (
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-black bg-amber-500 text-stone-950 flex items-center gap-1 shadow-md z-20">
                    <Sparkles className="w-3.5 h-3.5" />
                    {matchScore}% Afinidade DNA
                  </div>
                )}
              </div>

              {/* Action buttons under cover */}
              <button
                onClick={() => onOpenReader(book)}
                className="mt-4 w-full py-2.5 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-amber-600" />
                Degustar Trecho Digital
              </button>
            </div>

            {/* Book Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                  {book.category}
                </span>

                {isAvailable ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {book.availableCopies} de {book.totalCopies} exemplares livres
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    Esgotado • Fila de Reserva Disponível
                  </span>
                )}
              </div>

              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-stone-900 tracking-tight mb-2">
                {book.title}
              </h2>

              <p className="text-base text-stone-600 font-medium mb-3">
                por <span className="text-amber-800 font-semibold">{book.authorName}</span>
              </p>

              {/* Rating and Reviews count */}
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(book.rating) ? 'fill-current' : 'text-stone-300'
                      }`}
                    />
                  ))}
                  <span className="text-sm font-bold text-stone-900 ml-1.5">{book.rating.toFixed(1)}</span>
                </div>
                <span className="text-stone-300">•</span>
                <span className="text-xs text-stone-500 font-medium">
                  {book.reviewCount} avaliações da comunidade
                </span>
              </div>

              {/* Action Bar (Borrow / Reserve) */}
              <div className="p-4 rounded-2xl bg-stone-100/80 border border-stone-200/80 flex flex-wrap items-center gap-3 mb-6">
                {activeLoan ? (
                  <div className="flex-1 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Livro Emprestado Para Você
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Sem prazo de devolução obrigatório. Progresso: pág {activeLoan.currentPage} de {activeLoan.totalPages}.
                      </p>
                    </div>
                  </div>
                ) : activeReservation ? (
                  <div className="flex-1 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-amber-900">
                        {activeReservation.status === 'ready_for_loan' 
                          ? '🎉 Seu exemplar reservado está disponível!' 
                          : `Reserva Ativa: Posição ${activeReservation.queuePosition} na fila`}
                      </p>
                      <p className="text-xs text-stone-500">
                        {activeReservation.status === 'ready_for_loan'
                          ? 'Clique abaixo para retirar seu empréstimo prioritário.'
                          : 'Avisaremos você por e-mail e push assim que for devolvido.'}
                      </p>
                    </div>
                    {activeReservation.status === 'ready_for_loan' ? (
                      <button
                        onClick={() => claimReservedLoan(activeReservation.id)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                      >
                        Retirar Empréstimo
                      </button>
                    ) : (
                      <button
                        onClick={() => cancelReservation(activeReservation.id)}
                        className="px-3 py-1.5 rounded-lg border border-stone-300 text-stone-600 hover:bg-stone-200 text-xs transition-colors cursor-pointer"
                      >
                        Cancelar Reserva
                      </button>
                    )}
                  </div>
                ) : isAvailable ? (
                  <button
                    onClick={() => borrowBook(book.id)}
                    className="flex-1 py-3 px-5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm shadow-md transition-all hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    Pegar Emprestado (Sem Prazo de Devolução)
                  </button>
                ) : (
                  <button
                    onClick={() => reserveBook(book.id)}
                    className="flex-1 py-3 px-5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BookmarkPlus className="w-4 h-4 text-amber-400" />
                    Entrar na Fila de Reserva
                  </button>
                )}

                <button
                  onClick={() => toggleFavoriteBook(book.id)}
                  title={isFavorite ? "Remover dos favoritos" : "Salvar nos favoritos"}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    isFavorite 
                      ? 'bg-rose-50 border-rose-200 text-rose-600' 
                      : 'border-stone-300 text-stone-600 hover:bg-stone-200'
                  }`}
                  aria-label={isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>
              </div>

              {/* Metadata Pills */}
              <div className="grid grid-cols-3 gap-3 text-xs text-stone-600">
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/60">
                  <span className="flex items-center gap-1.5 text-stone-400 font-medium">
                    <Calendar className="w-3.5 h-3.5" /> Publicação
                  </span>
                  <span className="font-bold text-stone-900 mt-0.5 block">{book.publishedYear}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/60">
                  <span className="flex items-center gap-1.5 text-stone-400 font-medium">
                    <Layers className="w-3.5 h-3.5" /> Páginas
                  </span>
                  <span className="font-bold text-stone-900 mt-0.5 block">{book.pages} páginas</span>
                </div>
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/60">
                  <span className="flex items-center gap-1.5 text-stone-400 font-medium">
                    <Hash className="w-3.5 h-3.5" /> ISBN
                  </span>
                  <span className="font-mono font-medium text-stone-900 mt-0.5 block truncate">{book.isbn}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Book Body: Synopsis & Author Details */}
          <div className="p-6 sm:p-8 space-y-8">
            <div>
              <h3 className="text-base font-bold text-stone-900 uppercase tracking-wider text-xs mb-2">
                Sinopse da Obra
              </h3>
              <p className="text-stone-700 text-sm sm:text-base leading-relaxed">
                {book.synopsis}
              </p>
              
              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 mt-4">
                {book.tags.map(tag => (
                  <span key={tag} className="text-xs px-2.5 py-1 rounded-lg bg-stone-100 text-stone-600 font-medium">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Author Spotlight */}
            {author && (
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/60 border border-amber-200/60 flex items-start gap-4">
                <img
                  src={author.avatarUrl}
                  alt={author.name}
                  className="w-14 h-14 rounded-full object-cover ring-2 ring-amber-400/50 shrink-0"
                />
                <div>
                  <h4 className="text-sm font-bold text-stone-900">
                    Sobre {author.name} ({author.country})
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed mt-1">
                    {author.bio}
                  </p>
                </div>
              </div>
            )}

            {/* Community Reviews & Comments */}
            <div className="pt-6 border-t border-stone-200">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-serif text-xl font-bold text-stone-900">
                    Avaliações e Resenhas da Comunidade
                  </h3>
                  <p className="text-xs text-stone-500">
                    Compartilhe suas reflexões e veja o que outros leitores acharam.
                  </p>
                </div>
              </div>

              {/* Add Review Form */}
              {currentUser ? (
                <form onSubmit={handleReviewSubmit} className="mb-8 p-4 rounded-2xl bg-stone-50 border border-stone-200">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-bold text-stone-700">Sua Nota:</span>
                    <div className="flex items-center gap-1 text-amber-500">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => setReviewRating(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(null)}
                          className="p-1 hover:scale-110 transition-transform cursor-pointer"
                          aria-label={`Nota ${star}`}
                        >
                          <Star
                            className={`w-5 h-5 ${
                              star <= (hoverRating ?? reviewRating)
                                ? 'fill-current'
                                : 'text-stone-300'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-stone-800 ml-1">
                        {(hoverRating ?? reviewRating)} estrelas
                      </span>
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    placeholder="Escreva sua resenha ou comentário sobre o livro... (o que mais chamou sua atenção?)"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full text-xs sm:text-sm bg-white p-3 rounded-xl border border-stone-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all resize-none"
                    required
                  />

                  <div className="mt-2.5 flex justify-end">
                    <button
                      type="submit"
                      disabled={!reviewComment.trim()}
                      className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Publicar Avaliação
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mb-6 p-4 rounded-xl bg-stone-50 border border-stone-200 text-center text-xs text-stone-500">
                  Faça login para deixar uma avaliação sobre este livro.
                </div>
              )}

              {/* Review list */}
              {bookReviews.length === 0 ? (
                <div className="text-center py-8 text-stone-400 text-xs">
                  Seja o primeiro a avaliar este livro!
                </div>
              ) : (
                <div className="space-y-4">
                  {bookReviews.map(rev => (
                    <div 
                      key={rev.id} 
                      className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/70 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={rev.userAvatar}
                            alt={rev.userName}
                            className="w-8 h-8 rounded-full object-cover ring-1 ring-stone-300"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-stone-900">{rev.userName}</span>
                              {rev.isVerifiedReader && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-full">
                                  <UserCheck className="w-3 h-3" /> Leitor Verificado
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-amber-500 text-xs mt-0.5">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3 h-3 ${i < rev.rating ? 'fill-current' : 'text-stone-300'}`}
                                />
                              ))}
                              <span className="text-[10px] text-stone-400 ml-1">
                                {new Date(rev.createdAt).toLocaleDateString('pt-BR')}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Like button */}
                        <button
                          onClick={() => toggleLikeReview(rev.id)}
                          className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                            rev.userLiked 
                              ? 'bg-amber-100 border-amber-300 text-amber-900 font-bold' 
                              : 'bg-white border-stone-200 text-stone-500 hover:text-stone-900'
                          }`}
                          aria-label="Curtir resenha"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>{rev.likes}</span>
                        </button>
                      </div>

                      <p className="text-xs sm:text-sm text-stone-700 mt-3 leading-relaxed">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
