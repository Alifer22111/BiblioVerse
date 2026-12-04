import React, { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { Book, Loan, Reservation } from '../types/library';
import { BookCoverImage } from './BookCoverImage';
import { 
  User, 
  BookOpen, 
  Bookmark, 
  Heart, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  Sliders, 
  Save, 
  RotateCcw, 
  Calendar,
  Layers,
  BookMarked,
  ArrowRight,
  Trash2,
  Flame,
  Target,
  FileText,
  Plus,
  Minus,
  Edit3
} from 'lucide-react';

interface UserProfileViewProps {
  onSelectBook: (book: Book) => void;
  onOpenReader: (book: Book, loan?: Loan) => void;
  onOpenQuiz: () => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  onSelectBook,
  onOpenReader,
  onOpenQuiz,
}) => {
  const { 
    currentUser, 
    loans, 
    reservations, 
    books, 
    returnBook, 
    updateReadingProgress, 
    claimReservedLoan, 
    cancelReservation, 
    toggleFavoriteBook 
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<'loans' | 'reservations' | 'history' | 'favorites' | 'notes'>('loans');
  const [editingLoanId, setEditingLoanId] = useState<string | null>(null);
  const [tempPage, setTempPage] = useState<number>(0);
  const [tempNotes, setTempNotes] = useState<string>('');
  
  const [readingGoal, setReadingGoal] = useState<number>(() => {
    if (!currentUser) return 10;
    const saved = localStorage.getItem(`reading_goal_${currentUser.id}`);
    return saved ? parseInt(saved, 10) : 10;
  });

  const handleUpdateGoal = (delta: number) => {
    if (!currentUser) return;
    const newGoal = Math.max(1, readingGoal + delta);
    setReadingGoal(newGoal);
    localStorage.setItem(`reading_goal_${currentUser.id}`, newGoal.toString());
  };

  if (!currentUser) {
    return (
      <div className="p-12 text-center bg-white rounded-3xl border border-stone-200">
        <User className="w-12 h-12 text-stone-400 mx-auto mb-3" />
        <h3 className="font-serif text-xl font-bold text-stone-900">Nenhum Leitor Logado</h3>
        <p className="text-xs text-stone-500 mt-1">Por favor faça login ou selecione um perfil de demonstração no topo da página.</p>
      </div>
    );
  }

  const userActiveLoans = loans.filter(l => l.userId === currentUser.id && l.status === 'active');
  const userCompletedLoans = loans.filter(l => l.userId === currentUser.id && l.status === 'completed');
  const userReservations = reservations.filter(r => r.userId === currentUser.id && (r.status === 'waiting' || r.status === 'ready_for_loan'));
  const userFavoriteBooks = books.filter(b => currentUser.favoriteBookIds.includes(b.id));
  const userLoansWithNotes = loans.filter(l => l.userId === currentUser.id && l.personalNotes && l.personalNotes.trim().length > 0);

  // Statistics
  const totalPagesRead = userCompletedLoans.reduce((acc, l) => acc + l.totalPages, 0) + 
    userActiveLoans.reduce((acc, l) => acc + l.currentPage, 0);

  const startEditProgress = (loan: Loan) => {
    setEditingLoanId(loan.id);
    setTempPage(loan.currentPage);
    setTempNotes(loan.personalNotes || '');
  };

  const saveProgress = (loanId: string) => {
    updateReadingProgress(loanId, tempPage, tempNotes);
    setEditingLoanId(null);
  };

  // Primary active loan for instant resumption hero
  const primaryLoan = userActiveLoans.length > 0 ? userActiveLoans[0] : null;
  const primaryBook: Book | null = primaryLoan ? (
    books.find(b => b.id === primaryLoan.bookId) || 
    books.find(b => b.title.toLowerCase().trim() === primaryLoan.bookTitle.toLowerCase().trim()) || {
      id: primaryLoan.bookId,
      title: primaryLoan.bookTitle,
      authorId: 'auth-1',
      authorName: primaryLoan.bookAuthor,
      category: 'Clássicos da Literatura',
      isbn: '978-0000000000',
      publishedYear: 2024,
      pages: primaryLoan.totalPages,
      synopsis: 'Exemplar retirado na sua estante virtual da BiblioVerse.',
      coverUrl: primaryLoan.bookCover,
      totalCopies: 1,
      availableCopies: 0,
      tags: ['leitura'],
      sampleExcerpt: '',
      rating: 5,
      reviewCount: 1,
    }
  ) : null;

  const primaryProgressPercent = primaryLoan 
    ? Math.round((primaryLoan.currentPage / primaryLoan.totalPages) * 100) 
    : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Profile Header Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-stone-200 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <img
          src={currentUser.avatarUrl}
          alt={currentUser.name}
          className="w-24 h-24 rounded-2xl object-cover ring-4 ring-amber-500/20 shadow-md shrink-0"
        />

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
              {currentUser.name}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-stone-100 text-stone-700">
              {currentUser.role === 'admin' ? 'Administrador' : 'Leitor Oficial'}
            </span>
          </div>

          <p className="text-xs text-stone-500 font-mono mb-2">{currentUser.email}</p>
          <p className="text-xs sm:text-sm text-stone-600 max-w-xl">{currentUser.bio}</p>

          {/* DNA Literário Badge & Reading Streak */}
          <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-3">
            {currentUser.readingDna ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                <Sparkles className="w-4 h-4 text-amber-600" />
                DNA: {currentUser.readingDna.profileTitle}
                <button
                  onClick={onOpenQuiz}
                  className="text-amber-700 hover:text-amber-950 underline ml-2 font-medium cursor-pointer"
                >
                  Recalibrar
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenQuiz}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold shadow-sm hover:bg-amber-500 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Descubra seu DNA Literário
              </button>
            )}

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-xs font-bold text-orange-800">
              <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
              <span>Sequência: 7 dias ativos</span>
            </div>
          </div>
        </div>
      </div>

      {/* HERO: RETOMAR LEITURA IMEDIATA (Quando houver empréstimo ativo) */}
      {primaryLoan && primaryBook && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-950 via-stone-900 to-amber-900 text-white p-6 sm:p-7 shadow-xl border border-amber-900/40">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-60 h-60 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
            {/* Book Cover with subtle glow */}
            <div 
              onClick={() => onOpenReader(primaryBook, primaryLoan)}
              className="w-24 sm:w-28 h-36 sm:h-40 rounded-xl overflow-hidden shadow-2xl shrink-0 cursor-pointer transition-transform hover:scale-105 border border-white/20"
              title="Clique para ler agora"
            >
              <BookCoverImage
                coverUrl={primaryLoan.bookCover}
                title={primaryLoan.bookTitle}
                authorName={primaryLoan.bookAuthor}
                category={primaryBook.category}
                aspectRatio="aspect-[3/4]"
              />
            </div>

            {/* Reading Details & Action */}
            <div className="flex-1 text-center md:text-left min-w-0">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                  Retomar Leitura Imediata
                </span>
                <span className="text-xs text-stone-300 font-mono">
                  Página {primaryLoan.currentPage} de {primaryLoan.totalPages} ({primaryProgressPercent}%)
                </span>
              </div>

              <h3 
                onClick={() => onOpenReader(primaryBook, primaryLoan)}
                className="font-serif text-xl sm:text-2xl font-bold text-white hover:text-amber-200 transition-colors cursor-pointer truncate"
              >
                {primaryLoan.bookTitle}
              </h3>
              <p className="text-xs text-stone-300 font-medium mt-0.5">{primaryLoan.bookAuthor}</p>

              {/* Progress bar */}
              <div className="w-full bg-white/10 h-2.5 rounded-full overflow-hidden mt-3 max-w-lg">
                <div 
                  className="bg-amber-400 h-2.5 rounded-full transition-all duration-300 shadow-[0_0_10px_rgba(251,191,36,0.5)]"
                  style={{ width: `${primaryProgressPercent}%` }}
                />
              </div>

              {primaryLoan.personalNotes && (
                <p className="text-xs text-amber-200/80 italic mt-2 line-clamp-1">
                  "{primaryLoan.personalNotes}"
                </p>
              )}

              {/* CTAs */}
              <div className="mt-4 flex flex-wrap items-center justify-center md:justify-start gap-3">
                <button
                  onClick={() => onOpenReader(primaryBook, primaryLoan)}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg hover:shadow-amber-500/25 transition-all cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Continuar Lendo Agora (Pág. {primaryLoan.currentPage})
                </button>

                <button
                  onClick={() => startEditProgress(primaryLoan)}
                  className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs flex items-center gap-1.5 border border-white/15 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Atualizar Marcador / Notas
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Statistics & Reading Goal Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">Empréstimos Ativos</span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mt-1 block">
            {userActiveLoans.length}
          </span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Sem prazo forçado</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">Livros Concluídos</span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mt-1 block">
            {userCompletedLoans.length}
          </span>
          <span className="text-[11px] text-emerald-600 font-medium mt-0.5 block">Leituras finalizadas</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">Páginas Lidas</span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-amber-600 mt-1 block">
            {totalPagesRead.toLocaleString('pt-BR')}
          </span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Acumulado total</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">Reservas na Fila</span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mt-1 block">
            {userReservations.length}
          </span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Notificação via Push</span>
        </div>

        {/* Reading Goal Widget */}
        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 shadow-sm col-span-2 sm:col-span-4 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-amber-600" />
              Meta {new Date().getFullYear()}
            </span>
            <div className="flex items-center gap-1">
              <button 
                onClick={() => handleUpdateGoal(-1)} 
                className="w-5 h-5 rounded bg-white border border-amber-200 text-stone-600 hover:bg-stone-100 flex items-center justify-center text-xs cursor-pointer"
                title="Diminuir meta"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button 
                onClick={() => handleUpdateGoal(1)} 
                className="w-5 h-5 rounded bg-white border border-amber-200 text-stone-600 hover:bg-stone-100 flex items-center justify-center text-xs cursor-pointer"
                title="Aumentar meta"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="font-serif text-2xl font-bold text-amber-950 mt-1">
            {userCompletedLoans.length} <span className="text-xs text-amber-700 font-sans font-normal">de {readingGoal} livros</span>
          </div>
          <div className="w-full bg-amber-200/60 h-1.5 rounded-full overflow-hidden mt-1.5">
            <div 
              className="bg-amber-600 h-1.5 rounded-full"
              style={{ width: `${Math.min(100, Math.round((userCompletedLoans.length / readingGoal) * 100))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-stone-200 gap-2 overflow-x-auto">
        {[
          { id: 'loans', label: `Empréstimos Ativos (${userActiveLoans.length})`, icon: BookOpen },
          { id: 'reservations', label: `Minhas Reservas (${userReservations.length})`, icon: Bookmark },
          { id: 'history', label: `Histórico de Leitura (${userCompletedLoans.length})`, icon: CheckCircle2 },
          { id: 'favorites', label: `Lista de Desejos (${userFavoriteBooks.length})`, icon: Heart },
          { id: 'notes', label: `Caderno de Anotações (${userLoansWithNotes.length})`, icon: FileText },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-4 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-amber-600 text-amber-900 bg-amber-50/50'
                  : 'border-transparent text-stone-500 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Empréstimos Ativos */}
      {activeTab === 'loans' && (
        <div className="space-y-4">
          {userActiveLoans.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-stone-200">
              <BookOpen className="w-10 h-10 text-stone-300 mx-auto mb-2" />
              <h4 className="font-serif text-lg font-bold text-stone-900">Você não tem empréstimos ativos no momento</h4>
              <p className="text-xs text-stone-500 mt-1">Explore o catálogo e retire livros para ler no seu próprio ritmo sem pressa!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {userActiveLoans.map(loan => {
                const foundBook = books.find(b => b.id === loan.bookId) || 
                  books.find(b => b.title.toLowerCase().trim() === loan.bookTitle.toLowerCase().trim());
                
                const book: Book = foundBook || {
                  id: loan.bookId,
                  title: loan.bookTitle,
                  authorId: 'auth-1',
                  authorName: loan.bookAuthor,
                  category: 'Clássicos da Literatura',
                  isbn: '978-0000000000',
                  publishedYear: 2024,
                  pages: loan.totalPages,
                  synopsis: 'Exemplar retirado na sua estante virtual da BiblioVerse.',
                  coverUrl: loan.bookCover,
                  totalCopies: 1,
                  availableCopies: 0,
                  tags: ['leitura'],
                  sampleExcerpt: '',
                  rating: 5,
                  reviewCount: 1,
                };

                const progressPercent = Math.round((loan.currentPage / loan.totalPages) * 100);
                const isEditing = editingLoanId === loan.id;

                return (
                  <div 
                    key={loan.id}
                    className="p-5 sm:p-6 rounded-3xl bg-white border border-stone-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-start gap-4">
                        <button
                          onClick={() => onOpenReader(book, loan)}
                          className="w-20 sm:w-24 h-28 sm:h-32 rounded-xl shadow-md border border-stone-100 overflow-hidden shrink-0 cursor-pointer transition-transform hover:scale-105"
                          title="Clique para abrir o leitor"
                        >
                          <BookCoverImage
                            coverUrl={loan.bookCover}
                            title={loan.bookTitle}
                            authorName={loan.bookAuthor}
                            category={book.category}
                            aspectRatio="aspect-[3/4]"
                          />
                        </button>

                        <div className="flex-1 min-w-0">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 inline-block mb-1.5">
                            Sem Prazo de Devolução
                          </span>
                          <h4 
                            onClick={() => onOpenReader(book, loan)}
                            className="font-serif font-bold text-stone-900 text-base sm:text-lg leading-snug truncate hover:text-amber-700 transition-colors cursor-pointer"
                            title="Clique para ler"
                          >
                            {loan.bookTitle}
                          </h4>
                          <p className="text-xs text-stone-500 font-medium">{loan.bookAuthor}</p>
                          <p className="text-[11px] text-stone-400 mt-1 font-mono">
                            Emprestado em: {new Date(loan.borrowedAt).toLocaleDateString('pt-BR')}
                          </p>

                          {/* Quick Read Badge */}
                          <div className="mt-2 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                              <BookOpen className="w-3 h-3 text-amber-600" />
                              Página atual: {loan.currentPage} de {loan.totalPages}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Progress Section */}
                      <div className="mt-4 pt-3 border-t border-stone-100">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-bold text-stone-700">Progresso de Leitura</span>
                          <span className="font-mono font-bold text-amber-800">
                            {loan.currentPage} de {loan.totalPages} páginas ({progressPercent}%)
                          </span>
                        </div>

                        <div className="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-amber-600 h-2.5 rounded-full transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>

                        {/* Personal Reading Notes */}
                        {loan.personalNotes && !isEditing && (
                          <div className="mt-3 p-2.5 rounded-xl bg-amber-50/50 border border-amber-100 text-xs text-stone-700">
                            <span className="font-bold text-amber-900 block text-[10px] uppercase">Minhas Notas:</span>
                            "{loan.personalNotes}"
                          </div>
                        )}

                        {/* Edit Progress Drawer */}
                        {isEditing && (
                          <div className="mt-3 p-3 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-xs font-bold text-stone-700">Página Atual:</label>
                              <input
                                type="number"
                                min={0}
                                max={loan.totalPages}
                                value={tempPage}
                                onChange={(e) => setTempPage(Math.min(loan.totalPages, Math.max(0, parseInt(e.target.value) || 0)))}
                                className="w-20 text-xs p-1.5 rounded-lg border border-stone-300 font-mono text-center font-bold"
                              />
                            </div>

                            <textarea
                              rows={2}
                              placeholder="Suas anotações ou pensamentos de leitura..."
                              value={tempNotes}
                              onChange={(e) => setTempNotes(e.target.value)}
                              className="w-full text-xs p-2 rounded-lg border border-stone-200 outline-none resize-none bg-white"
                            />

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                onClick={() => setEditingLoanId(null)}
                                className="px-2.5 py-1 text-xs text-stone-500 hover:text-stone-800 cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                onClick={() => saveProgress(loan.id)}
                                className="px-3 py-1 rounded-lg bg-stone-900 text-white text-xs font-bold cursor-pointer"
                              >
                                Salvar
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action buttons with prominent reading button */}
                    <div className="mt-5 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => onOpenReader(book, loan)}
                        className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4" />
                        Ler Livro Agora (Pág. {loan.currentPage})
                      </button>

                      <div className="flex items-center gap-2 ml-auto">
                        {!isEditing && (
                          <button
                            onClick={() => startEditProgress(loan)}
                            className="px-3 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
                            title="Atualizar página manualmente"
                          >
                            Marcador
                          </button>
                        )}

                        <button
                          onClick={() => returnBook(loan.id)}
                          className="px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
                          title="Devolver este exemplar à biblioteca"
                        >
                          Devolver
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Minhas Reservas */}
      {activeTab === 'reservations' && (
        <div className="space-y-4">
          {userReservations.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-stone-200">
              <Bookmark className="w-10 h-10 text-stone-300 mx-auto mb-2" />
              <h4 className="font-serif text-lg font-bold text-stone-900">Nenhuma reserva ativa</h4>
              <p className="text-xs text-stone-500 mt-1">Quando um livro estiver esgotado no catálogo, você pode reservá-lo para ser notificado assim que outro leitor devolver.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {userReservations.map(res => {
                const book = books.find(b => b.id === res.bookId);
                const isReady = res.status === 'ready_for_loan';

                return (
                  <div
                    key={res.id}
                    className={`p-5 rounded-3xl border transition-all ${
                      isReady ? 'bg-emerald-50/60 border-emerald-300 shadow-md' : 'bg-white border-stone-200 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-24 rounded-xl shadow-sm overflow-hidden shrink-0">
                        <BookCoverImage
                          coverUrl={res.bookCover}
                          title={res.bookTitle}
                          authorName=""
                          category={book?.category || 'Clássicos da Literatura'}
                          aspectRatio="aspect-[2/3]"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {isReady ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white animate-pulse">
                              🎉 Liberado para você!
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                              Posição: {res.queuePosition}º lugar na fila
                            </span>
                          )}
                        </div>

                        <h4 className="font-serif font-bold text-stone-900 text-base leading-snug truncate">
                          {res.bookTitle}
                        </h4>
                        <p className="text-[11px] text-stone-400 mt-1">
                          Reservado em: {new Date(res.reservedAt).toLocaleDateString('pt-BR')}
                        </p>
                        <p className="text-xs text-stone-600 mt-2">
                          {isReady 
                            ? 'Um exemplar foi devolvido e aguarda seu empréstimo prioritário.'
                            : 'Você receberá notificação push e e-mail assim que a cópia for devolvida.'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => cancelReservation(res.id)}
                        className="text-xs text-rose-600 hover:text-rose-800 font-medium cursor-pointer"
                      >
                        Cancelar Reserva
                      </button>

                      {isReady && (
                        <button
                          onClick={() => claimReservedLoan(res.id)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                        >
                          Confirmar Empréstimo
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Histórico de Leituras */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {userCompletedLoans.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-stone-200">
              <CheckCircle2 className="w-10 h-10 text-stone-300 mx-auto mb-2" />
              <h4 className="font-serif text-lg font-bold text-stone-900">Nenhum livro concluído ainda</h4>
              <p className="text-xs text-stone-500 mt-1">Quando você terminar de ler um livro e devolvê-lo, ele aparecerá aqui com suas anotações.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {userCompletedLoans.map(loan => {
                const book = books.find(b => b.id === loan.bookId);

                return (
                  <div key={loan.id} className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm flex flex-col justify-between">
                    <div className="flex items-start gap-3">
                      <div className="w-14 h-20 rounded-lg shadow-sm overflow-hidden shrink-0">
                        <BookCoverImage
                          coverUrl={loan.bookCover}
                          title={loan.bookTitle}
                          authorName={loan.bookAuthor}
                          category={book?.category || 'Clássicos da Literatura'}
                          aspectRatio="aspect-[2/3]"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full inline-block mb-1">
                          Concluído
                        </span>
                        <h5 className="font-serif font-bold text-stone-900 text-sm truncate">{loan.bookTitle}</h5>
                        <p className="text-xs text-stone-500">{loan.bookAuthor}</p>
                        <p className="text-[10px] text-stone-400 mt-1 font-mono">
                          {loan.totalPages} páginas lidas
                        </p>
                      </div>
                    </div>

                    {book && (
                      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                        <button
                          onClick={() => onOpenReader(book)}
                          className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                          title="Abrir obra para releitura"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Reler Obra
                        </button>
                        <button
                          onClick={() => onSelectBook(book)}
                          className="text-xs text-amber-700 font-bold hover:underline cursor-pointer"
                        >
                          Ver Obra →
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Favoritos / Desejos */}
      {activeTab === 'favorites' && (
        <div className="space-y-4">
          {userFavoriteBooks.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-stone-200">
              <Heart className="w-10 h-10 text-stone-300 mx-auto mb-2" />
              <h4 className="font-serif text-lg font-bold text-stone-900">Sua lista de desejos está vazia</h4>
              <p className="text-xs text-stone-500 mt-1">Clique no ícone de coração nos livros do catálogo para salvá-los aqui.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {userFavoriteBooks.map(book => (
                <div key={book.id} className="relative group bg-white rounded-2xl border border-stone-200 p-3 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="w-full aspect-[3/4] rounded-xl overflow-hidden shadow-sm mb-2">
                      <BookCoverImage
                        coverUrl={book.coverUrl}
                        title={book.title}
                        authorName={book.authorName}
                        category={book.category}
                        aspectRatio="aspect-[3/4]"
                      />
                    </div>
                    <h5 className="font-serif font-bold text-xs sm:text-sm text-stone-900 line-clamp-1">{book.title}</h5>
                    <p className="text-[11px] text-stone-500 truncate">{book.authorName}</p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-1 pt-2 border-t border-stone-100">
                    <button
                      onClick={() => onOpenReader(book)}
                      className="text-xs text-amber-800 font-bold hover:underline cursor-pointer flex items-center gap-1"
                      title="Ler obra agora"
                    >
                      <BookOpen className="w-3 h-3 text-amber-600" />
                      Ler
                    </button>
                    <button
                      onClick={() => onSelectBook(book)}
                      className="text-xs text-stone-600 hover:text-stone-900 cursor-pointer"
                    >
                      Detalhes
                    </button>
                    <button
                      onClick={() => toggleFavoriteBook(book.id)}
                      className="p-1 text-stone-400 hover:text-rose-500 cursor-pointer"
                      title="Remover dos favoritos"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Caderno de Anotações & Citações */}
      {activeTab === 'notes' && (
        <div className="space-y-4">
          {userLoansWithNotes.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-stone-200">
              <FileText className="w-10 h-10 text-stone-300 mx-auto mb-2" />
              <h4 className="font-serif text-lg font-bold text-stone-900">Seu caderno está vazio</h4>
              <p className="text-xs text-stone-500 mt-1">Ao ler ou atualizar seus livros na aba Empréstimos, salve anotações, pensamentos ou citações marcantes.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {userLoansWithNotes.map(loan => {
                const book = books.find(b => b.id === loan.bookId) || {
                  id: loan.bookId,
                  title: loan.bookTitle,
                  authorId: 'auth-1',
                  authorName: loan.bookAuthor,
                  category: 'Clássicos da Literatura',
                  isbn: '978-0000000000',
                  publishedYear: 2024,
                  pages: loan.totalPages,
                  synopsis: '',
                  coverUrl: loan.bookCover,
                  totalCopies: 1,
                  availableCopies: 0,
                  tags: ['leitura'],
                  sampleExcerpt: '',
                  rating: 5,
                  reviewCount: 1,
                };

                return (
                  <div key={loan.id} className="p-5 rounded-3xl bg-amber-50/40 border border-amber-200 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-12 h-16 rounded-lg overflow-hidden shrink-0 shadow-sm">
                          <BookCoverImage
                            coverUrl={loan.bookCover}
                            title={loan.bookTitle}
                            authorName={loan.bookAuthor}
                            category={book.category}
                            aspectRatio="aspect-[3/4]"
                          />
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-serif font-bold text-stone-900 text-sm truncate">{loan.bookTitle}</h5>
                          <p className="text-xs text-stone-500">{loan.bookAuthor}</p>
                          <span className="text-[10px] text-amber-800 font-mono font-semibold">
                            Marcador: Página {loan.currentPage} de {loan.totalPages}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-white border border-amber-100/80 text-xs text-stone-800 leading-relaxed font-serif italic">
                        "{loan.personalNotes}"
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-amber-200/60 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onOpenReader(book, loan)}
                        className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Abrir Livro no Leitor
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('loans');
                          startEditProgress(loan);
                        }}
                        className="text-xs text-stone-600 hover:text-stone-950 font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        Editar Nota
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
