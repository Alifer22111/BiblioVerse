/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import { Book, Loan } from './types/library';
import { INITIAL_CATEGORIES } from './data/seedData';
import { filterAndSearchBooks, SearchFilters } from './utils/libraryLogic';

import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { BookCard } from './components/BookCard';
import { BookModal } from './components/BookModal';
import { BookReaderModal } from './components/BookReaderModal';
import { SelfAssessmentModal } from './components/SelfAssessmentModal';
import { AdvancedSearchDrawer } from './components/AdvancedSearchDrawer';
import { PersonalizedFeed } from './components/PersonalizedFeed';
import { UserProfileView } from './components/UserProfileView';
import { AdminDashboard } from './components/AdminDashboard';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { EmailInboxModal } from './components/EmailInboxModal';
import { AuthModal } from './components/AuthModal';
import { ToastContainer } from './components/ToastContainer';

import { 
  Sparkles, 
  SlidersHorizontal, 
  Library, 
  RotateCcw, 
  Search,
  BookOpen,
  BookmarkCheck,
  HeartHandshake
} from 'lucide-react';

const MainContent: React.FC = () => {
  const { books, currentUser } = useLibrary();

  // Navigation tab
  const [currentTab, setCurrentTab] = useState<'catalog' | 'feed' | 'profile' | 'admin'>('catalog');

  // Modals state
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [readerBook, setReaderBook] = useState<Book | null>(null);
  const [readerLoan, setReaderLoan] = useState<Loan | null>(null);
  const [isSelfAssessmentOpen, setIsSelfAssessmentOpen] = useState(false);
  const [isAdvancedSearchOpen, setIsAdvancedSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isEmailInboxOpen, setIsEmailInboxOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Search & Filter state
  const [quickSearchText, setQuickSearchText] = useState('');
  const [filters, setFilters] = useState<SearchFilters>({
    searchTerm: '',
    category: 'all',
    availability: 'all',
    minRating: 0,
    sortBy: 'popularity',
  });

  // Combine quick search into filters
  const effectiveFilters = useMemo<SearchFilters>(() => ({
    ...filters,
    searchTerm: quickSearchText || filters.searchTerm,
  }), [filters, quickSearchText]);

  const filteredBooks = useMemo(() => {
    return filterAndSearchBooks(books, effectiveFilters);
  }, [books, effectiveFilters]);

  const handleSelectBookById = (bookId: string) => {
    const book = books.find(b => b.id === bookId);
    if (book) {
      setSelectedBook(book);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col selection:bg-amber-200 selection:text-amber-950">
      
      {/* Toast Notification Container */}
      <ToastContainer />

      {/* Top Navigation */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        openAdvancedSearch={() => setIsAdvancedSearchOpen(true)}
        openNotifications={() => setIsNotificationsOpen(true)}
        openEmailInbox={() => setIsEmailInboxOpen(true)}
        openAuthModal={() => setIsAuthModalOpen(true)}
        openSelfAssessment={() => setIsSelfAssessmentOpen(true)}
        quickSearchText={quickSearchText}
        setQuickSearchText={setQuickSearchText}
        onSelectBook={handleSelectBookById}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* TAB: CATALOG */}
        {currentTab === 'catalog' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Inspiring Hero Banner */}
            <HeroBanner
              onStartQuiz={() => setIsSelfAssessmentOpen(true)}
              onExploreCatalog={() => {
                const el = document.getElementById('catalog-grid');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            {/* Catalog Controls: Categories Pills & Filter trigger */}
            <div id="catalog-grid" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
                    Catálogo de Obras
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Explore os títulos disponíveis para empréstimo imediato sem prazo rígido ou fila de reserva.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsAdvancedSearchOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-700 hover:border-amber-400 hover:bg-stone-50 text-xs font-semibold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
                    Filtros Avançados
                    {(filters.category !== 'all' || filters.availability !== 'all' || (filters.minRating ?? 0) > 0) && (
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                    )}
                  </button>

                  {(filters.category !== 'all' || filters.availability !== 'all' || (filters.minRating ?? 0) > 0 || quickSearchText) && (
                    <button
                      onClick={() => {
                        setQuickSearchText('');
                        setFilters({ category: 'all', availability: 'all', minRating: 0, sortBy: 'popularity' });
                      }}
                      title="Limpar filtros"
                      className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs transition-colors cursor-pointer"
                      aria-label="Limpar filtros"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Horizontal Category Scroller */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                <button
                  onClick={() => setFilters(prev => ({ ...prev, category: 'all' }))}
                  className={`text-xs px-3.5 py-2 rounded-xl font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    !filters.category || filters.category === 'all'
                      ? 'bg-amber-600 text-white font-bold shadow-sm'
                      : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  Todas as Categorias ({books.length})
                </button>
                {INITIAL_CATEGORIES.map(cat => {
                  const isSelected = filters.category === cat.name;
                  const count = books.filter(b => b.category === cat.name).length;

                  return (
                    <button
                      key={cat.name}
                      onClick={() => setFilters(prev => ({ ...prev, category: cat.name }))}
                      className={`text-xs px-3.5 py-2 rounded-xl font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-600 text-white font-bold shadow-sm'
                          : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {cat.name} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Active search summary */}
              <div className="flex items-center justify-between text-xs text-stone-500 px-1">
                <span>
                  Mostrando <strong>{filteredBooks.length}</strong> de <strong>{books.length}</strong> obras
                </span>
                <span className="text-[11px] font-medium text-amber-800">
                  {filters.sortBy === 'rating' ? 'Ordenado por: Maior Nota' : 
                   filters.sortBy === 'title_asc' ? 'Ordenado por: Título (A-Z)' : 
                   filters.sortBy === 'year_desc' ? 'Ordenado por: Mais Recentes' : 'Ordenado por: Mais Populares'}
                </span>
              </div>

              {/* Books Grid */}
              {filteredBooks.length === 0 ? (
                <div className="p-12 text-center bg-white rounded-3xl border border-stone-200 shadow-sm">
                  <Search className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                  <h3 className="font-serif text-lg font-bold text-stone-900">Nenhum livro encontrado</h3>
                  <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                    Não encontramos resultados para seus critérios de busca. Tente ajustar os filtros ou pesquisar outro termo.
                  </p>
                  <button
                    onClick={() => {
                      setQuickSearchText('');
                      setFilters({ category: 'all', availability: 'all', minRating: 0, sortBy: 'popularity' });
                    }}
                    className="mt-4 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer hover:bg-amber-500"
                  >
                    Restaurar Catálogo Completo
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                  {filteredBooks.map(book => (
                    <BookCard
                      key={book.id}
                      book={book}
                      onSelect={(b) => setSelectedBook(b)}
                      onOpenReader={(b) => setReaderBook(b)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: PERSONALIZED FEED */}
        {currentTab === 'feed' && (
          <PersonalizedFeed
            onSelectBook={(b) => setSelectedBook(b)}
            onOpenReader={(b) => setReaderBook(b)}
            onOpenQuiz={() => setIsSelfAssessmentOpen(true)}
          />
        )}

        {/* TAB: USER PROFILE */}
        {currentTab === 'profile' && (
          <UserProfileView
            onSelectBook={(b) => setSelectedBook(b)}
            onOpenReader={(b, loan) => {
              setReaderBook(b);
              setReaderLoan(loan || null);
            }}
            onOpenQuiz={() => setIsSelfAssessmentOpen(true)}
          />
        )}

        {/* TAB: ADMIN DASHBOARD */}
        {currentTab === 'admin' && (
          <AdminDashboard
            onSelectBook={(b) => setSelectedBook(b)}
          />
        )}

      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-stone-200 bg-white/60 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-stone-800 text-sm">BiblioVerse</span>
            <span>•</span>
            <span>Biblioteca Virtual Aberta e Inteligente</span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span>Política: Empréstimos Sem Prazo Rígido</span>
            <span>•</span>
            <span>Notificações Push & E-mail</span>
            <span>•</span>
            <span>DNA Literário 2026</span>
          </div>
        </div>
      </footer>

      {/* Overlays and Modals */}
      {selectedBook && (
        <BookModal
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
          onOpenReader={(b) => {
            setSelectedBook(null);
            setReaderBook(b);
          }}
        />
      )}

      {readerBook && (
        <BookReaderModal
          book={readerBook}
          activeLoan={readerLoan}
          onClose={() => {
            setReaderBook(null);
            setReaderLoan(null);
          }}
        />
      )}

      <SelfAssessmentModal
        isOpen={isSelfAssessmentOpen}
        onClose={() => setIsSelfAssessmentOpen(false)}
        onSelectBook={(b) => setSelectedBook(b)}
      />

      <AdvancedSearchDrawer
        isOpen={isAdvancedSearchOpen}
        onClose={() => setIsAdvancedSearchOpen(false)}
        filters={filters}
        setFilters={setFilters}
        matchingCount={filteredBooks.length}
      />

      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />

      <EmailInboxModal
        isOpen={isEmailInboxOpen}
        onClose={() => setIsEmailInboxOpen(false)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

    </div>
  );
};

export default function App() {
  return (
    <LibraryProvider>
      <MainContent />
    </LibraryProvider>
  );
}
