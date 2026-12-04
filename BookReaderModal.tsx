import React, { useState, useEffect } from 'react';
import { Book, Loan } from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import { getBookReaderData, ReaderChapter } from '../data/bookReaderContent';
import { 
  X, 
  Sun, 
  Moon, 
  Coffee, 
  BookOpen, 
  ChevronLeft, 
  ChevronRight,
  Bookmark,
  CheckCircle2,
  List,
  Maximize2,
  Minimize2,
  FileText,
  Save,
  Sparkles,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Search,
  Clock
} from 'lucide-react';

interface BookReaderModalProps {
  book: Book;
  activeLoan?: Loan | null;
  onClose: () => void;
}

export const BookReaderModal: React.FC<BookReaderModalProps> = ({ 
  book, 
  activeLoan, 
  onClose 
}) => {
  const { borrowBook, loans, currentUser, updateReadingProgress } = useLibrary();

  // Find active loan if not explicitly passed
  const currentLoan = activeLoan || (currentUser 
    ? loans.find(l => (l.bookId === book.id || l.bookTitle.toLowerCase() === book.title.toLowerCase()) && l.userId === currentUser.id && l.status === 'active')
    : null);

  const totalPages = book.pages || currentLoan?.totalPages || 250;
  
  // Current page state
  const [currentPage, setCurrentPage] = useState<number>(() => {
    if (currentLoan && currentLoan.currentPage > 0) {
      return Math.min(totalPages, currentLoan.currentPage);
    }
    return 1;
  });

  // Reader settings
  const [theme, setTheme] = useState<'light' | 'sepia' | 'dark' | 'cream'>('sepia');
  const [fontSize, setFontSize] = useState<number>(18);
  const [fontFamily, setFontFamily] = useState<'serif' | 'sans'>('serif');
  const [isTocOpen, setIsTocOpen] = useState<boolean>(false);
  const [isNotesOpen, setIsNotesOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [personalNotes, setPersonalNotes] = useState<string>(currentLoan?.personalNotes || '');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Audio Narrator (Text-to-Speech)
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speechRate, setSpeechRate] = useState<number>(1.0);

  // Retrieve chapters & text data
  const readerData = getBookReaderData(book.id, book.title, book.authorName, totalPages);
  const chapters = readerData.chapters;

  // Find current chapter based on currentPage
  const currentChapterIndex = chapters.findIndex(c => currentPage >= c.startPage && currentPage <= c.endPage);
  const activeChapter: ReaderChapter = currentChapterIndex !== -1 ? chapters[currentChapterIndex] : chapters[0];

  // Progress percentage
  const progressPercent = Math.min(100, Math.round((currentPage / totalPages) * 100));

  // Sync bookmark to library state
  const saveBookmark = (pageToSave: number, customNotes?: string) => {
    if (currentLoan) {
      const notesToUse = customNotes !== undefined ? customNotes : personalNotes;
      updateReadingProgress(currentLoan.id, pageToSave, notesToUse);
      setSaveFeedback(`Marcador salvo na pág. ${pageToSave}!`);
      setTimeout(() => setSaveFeedback(null), 3000);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        goToNextPage();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        goToPrevPage();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, totalPages, currentLoan, personalNotes]);

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      if (currentLoan) {
        updateReadingProgress(currentLoan.id, nextPage, personalNotes);
      }
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 1) {
      const prevPage = currentPage - 1;
      setCurrentPage(prevPage);
      if (currentLoan) {
        updateReadingProgress(currentLoan.id, prevPage, personalNotes);
      }
    }
  };

  // Speech synthesis (Text-to-Speech)
  const toggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSaveFeedback('Navegador não suporta áudio.');
      setTimeout(() => setSaveFeedback(null), 3000);
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      window.speechSynthesis.cancel();
      const textToSpeak = `${activeChapter.title}. ${activeChapter.paragraphs.join(' ')}`;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = 'pt-BR';
      utterance.rate = speechRate;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (isSpeaking && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [activeChapter.id]);

  // In-book search matches
  const searchMatches = React.useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return [];
    const query = searchQuery.toLowerCase().trim();
    const matches: { chapter: ReaderChapter; paragraph: string; paragraphIndex: number }[] = [];
    chapters.forEach(ch => {
      ch.paragraphs.forEach((p, idx) => {
        if (p.toLowerCase().includes(query)) {
          matches.push({ chapter: ch, paragraph: p, paragraphIndex: idx });
        }
      });
    });
    return matches;
  }, [searchQuery, chapters]);

  // Estimated reading time for current chapter
  const estimatedChapterMinutes = Math.max(1, Math.round(activeChapter.paragraphs.join(' ').split(/\s+/).length / 150));

  const jumpToPage = (target: number) => {
    const validPage = Math.max(1, Math.min(totalPages, target));
    setCurrentPage(validPage);
    if (currentLoan) {
      saveBookmark(validPage);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  const themeClasses = {
    light: 'bg-white text-stone-900 border-stone-200',
    cream: 'bg-[#faf6ee] text-[#2c251e] border-[#e8dfcf]',
    sepia: 'bg-[#fbf0d9] text-[#433422] border-[#ebd4aa]',
    dark: 'bg-stone-900 text-stone-100 border-stone-800',
  }[theme];

  const contentBg = {
    light: 'bg-[#fafafa] text-stone-800',
    cream: 'bg-[#f6f0e2] text-[#2d251c]',
    sepia: 'bg-[#f7ebd1] text-[#3e2f1f]',
    dark: 'bg-stone-950 text-stone-200',
  }[theme];

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 animate-in fade-in duration-200">
      <div 
        className={`w-full max-w-4xl h-[94vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border transition-colors ${themeClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setIsTocOpen(!isTocOpen)}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0"
              title="Sumário de Capítulos"
            >
              <List className="w-4 h-4 text-amber-600" />
              <span className="hidden sm:inline">Capítulos</span>
            </button>

            <div className="truncate">
              <h3 className="font-serif font-bold text-sm sm:text-base truncate flex items-center gap-2">
                {book.title}
                {currentLoan && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-sans font-bold bg-amber-500/20 text-amber-800 dark:text-amber-300">
                    Em Leitura
                  </span>
                )}
              </h3>
              <p className="text-xs opacity-75 truncate">
                {book.authorName} • {activeChapter.title}
              </p>
            </div>
          </div>

          {/* Reader Controls: Audio Narrator, Search, Font, Themes, Notes, Close */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Save indicator toast */}
            {saveFeedback && (
              <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {saveFeedback}
              </span>
            )}

            {/* Audio Narrator Button */}
            <button
              onClick={toggleSpeech}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                isSpeaking 
                  ? 'bg-amber-600 text-white animate-pulse' 
                  : 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20'
              }`}
              title={isSpeaking ? "Pausar Narração de Voz" : "Ouvir Capítulo com Narrador de Voz"}
            >
              {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-amber-600" />}
              <span className="hidden sm:inline">{isSpeaking ? 'Pausar Áudio' : 'Ouvir'}</span>
            </button>

            {/* In-Book Search Button */}
            <button
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isSearchOpen ? 'bg-amber-500 text-white' : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title="Pesquisar texto no livro"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Bookmark button */}
            {currentLoan && (
              <button
                onClick={() => saveBookmark(currentPage)}
                className="px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                title="Salvar página atual como marcador"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Marcar Pág. {currentPage}</span>
              </button>
            )}

            {/* Notes button */}
            {currentLoan && (
              <button
                onClick={() => setIsNotesOpen(!isNotesOpen)}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  isNotesOpen ? 'bg-amber-500 text-white' : 'hover:bg-black/5 dark:hover:bg-white/10'
                }`}
                title="Minhas Anotações de Leitura"
              >
                <FileText className="w-4 h-4" />
              </button>
            )}

            {/* Theme selector */}
            <div className="flex items-center rounded-xl p-1 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10">
              <button
                onClick={() => setTheme('light')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${theme === 'light' ? 'bg-white shadow text-stone-900' : 'opacity-60 hover:opacity-100'}`}
                title="Papel Branco"
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setTheme('sepia')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${theme === 'sepia' ? 'bg-[#f3dfba] shadow text-[#433422]' : 'opacity-60 hover:opacity-100'}`}
                title="Sépia Clássico"
              >
                <Coffee className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${theme === 'dark' ? 'bg-stone-800 shadow text-amber-400' : 'opacity-60 hover:opacity-100'}`}
                title="Modo Noturno"
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Font Family switch */}
            <button
              onClick={() => setFontFamily(prev => prev === 'serif' ? 'sans' : 'serif')}
              className="px-2 py-1.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold transition-opacity cursor-pointer hidden sm:block"
              title="Alternar tipografia"
            >
              {fontFamily === 'serif' ? 'Serif' : 'Sans'}
            </button>

            {/* Font Size */}
            <div className="flex items-center rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 px-1">
              <button
                onClick={() => setFontSize(prev => Math.max(14, prev - 2))}
                className="p-1.5 text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
                title="Diminuir fonte"
              >
                A-
              </button>
              <span className="text-[11px] px-1 font-mono font-medium opacity-60 hidden sm:inline">{fontSize}</span>
              <button
                onClick={() => setFontSize(prev => Math.min(26, prev + 2))}
                className="p-1.5 text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
                title="Aumentar fonte"
              >
                A+
              </button>
            </div>

            {/* Fullscreen toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer hidden md:block"
              title={isFullscreen ? "Sair da Tela Cheia" : "Tela Cheia"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Close button */}
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 transition-colors ml-1 cursor-pointer"
              aria-label="Fechar leitor"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Reader Body Area with Chapters Drawer and Notes */}
        <div className="flex-1 flex overflow-hidden relative">
          
          {/* Table of Contents Drawer */}
          {isTocOpen && (
            <div className="absolute inset-y-0 left-0 w-72 sm:w-80 bg-white dark:bg-stone-900 border-r border-stone-200 dark:border-stone-800 shadow-xl z-20 flex flex-col animate-in slide-in-from-left duration-200">
              <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
                <span className="font-serif font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <List className="w-4 h-4 text-amber-600" />
                  Sumário da Obra
                </span>
                <button
                  onClick={() => setIsTocOpen(false)}
                  className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {chapters.map((ch, idx) => {
                  const isCurrent = ch.id === activeChapter.id;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => {
                        jumpToPage(ch.startPage);
                        setIsTocOpen(false);
                      }}
                      className={`w-full text-left p-3 rounded-2xl text-xs transition-all cursor-pointer flex items-start justify-between gap-2 ${
                        isCurrent
                          ? 'bg-amber-600 text-white font-bold shadow-sm'
                          : 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider opacity-75">
                          Capítulo {ch.number}
                        </span>
                        <span className="font-serif font-semibold text-sm leading-tight block mt-0.5">
                          {ch.title}
                        </span>
                        {ch.subtitle && (
                          <span className="text-[11px] opacity-80 block mt-0.5">{ch.subtitle}</span>
                        )}
                      </div>
                      <span className={`text-[11px] font-mono px-2 py-0.5 rounded-md shrink-0 ${
                        isCurrent ? 'bg-amber-700 text-white' : 'bg-stone-200/60 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                      }`}>
                        pág. {ch.startPage}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Personal Reading Notes Drawer */}
          {isNotesOpen && (
            <div className="absolute inset-y-0 right-0 w-72 sm:w-80 bg-white dark:bg-stone-900 border-l border-stone-200 dark:border-stone-800 shadow-xl z-20 flex flex-col animate-in slide-in-from-right duration-200">
              <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
                <span className="font-serif font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-600" />
                  Anotações do Leitor
                </span>
                <button
                  onClick={() => setIsNotesOpen(false)}
                  className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 flex-1 flex flex-col">
                <p className="text-[11px] text-stone-500 mb-2">
                  Escreva seus pensamentos sobre este trecho. Eles ficarão gravados na sua ficha de empréstimo.
                </p>
                <textarea
                  value={personalNotes}
                  onChange={(e) => setPersonalNotes(e.target.value)}
                  placeholder="Escreva reflexões, citações favoritas ou dúvidas sobre a leitura..."
                  className="flex-1 p-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-xs resize-none outline-none focus:ring-2 focus:ring-amber-500 text-stone-800 dark:text-stone-200"
                />
                <button
                  onClick={() => {
                    saveBookmark(currentPage, personalNotes);
                    setIsNotesOpen(false);
                  }}
                  className="mt-3 w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  Salvar Anotações
                </button>
              </div>
            </div>
          )}

          {/* In-Book Search Drawer */}
          {isSearchOpen && (
            <div className="absolute inset-y-0 right-0 w-80 sm:w-96 bg-white dark:bg-stone-900 border-l border-stone-200 dark:border-stone-800 shadow-xl z-20 flex flex-col animate-in slide-in-from-right duration-200">
              <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
                <span className="font-serif font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Search className="w-4 h-4 text-amber-600" />
                  Pesquisar na Obra
                </span>
                <button
                  onClick={() => setIsSearchOpen(false)}
                  className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 border-b border-stone-200 dark:border-stone-800">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar palavra, nome ou frase..."
                  className="w-full p-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-xs outline-none focus:ring-2 focus:ring-amber-500 text-stone-800 dark:text-stone-200 font-medium"
                  autoFocus
                />
                <div className="flex items-center justify-between text-[11px] text-stone-500 mt-2 px-1">
                  <span>{searchMatches.length} {searchMatches.length === 1 ? 'ocorrência encontrada' : 'ocorrências encontradas'}</span>
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="text-amber-600 hover:underline cursor-pointer"
                    >
                      Limpar
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {searchMatches.length === 0 ? (
                  <div className="text-center py-8 text-stone-400 text-xs">
                    {searchQuery.trim().length < 2 
                      ? 'Digite pelo menos 2 caracteres para buscar.' 
                      : 'Nenhuma correspondência encontrada nesta obra.'}
                  </div>
                ) : (
                  searchMatches.map((m, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        jumpToPage(m.chapter.startPage);
                        setIsSearchOpen(false);
                      }}
                      className="w-full text-left p-3 rounded-2xl bg-stone-50 hover:bg-amber-50 dark:bg-stone-800/50 dark:hover:bg-amber-950/30 border border-stone-200/60 dark:border-stone-800 transition-colors cursor-pointer text-xs group"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-amber-700 dark:text-amber-400 mb-1">
                        <span>{m.chapter.title}</span>
                        <span className="font-mono">Pág. {m.chapter.startPage}</span>
                      </div>
                      <p className="line-clamp-3 text-stone-600 dark:text-stone-300 text-[11px] leading-relaxed">
                        ...{m.paragraph}...
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Reading Canvas */}
          <div className={`flex-1 overflow-y-auto px-6 sm:px-12 md:px-16 py-8 sm:py-12 transition-colors ${contentBg}`}>
            <div className="max-w-2xl mx-auto space-y-6">
              
              {/* Chapter Header */}
              <div className="text-center pb-6 border-b border-black/10 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-widest font-mono opacity-60">
                  <span>Capítulo {activeChapter.number} • Páginas {activeChapter.startPage}–{activeChapter.endPage}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-bold">
                    <Clock className="w-3 h-3" />
                    ~{estimatedChapterMinutes} min
                  </span>
                </div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-2">
                  {activeChapter.title}
                </h1>
                {activeChapter.subtitle && (
                  <p className="text-sm opacity-75 mt-1 italic font-serif">
                    {activeChapter.subtitle}
                  </p>
                )}
                {isSpeaking && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 text-xs font-bold animate-pulse">
                    <Volume2 className="w-3.5 h-3.5" />
                    Lendo em voz alta com narrador...
                    <button 
                      onClick={toggleSpeech} 
                      className="underline ml-1 hover:text-amber-950 cursor-pointer"
                    >
                      Parar
                    </button>
                  </div>
                )}
              </div>

              {/* Chapter Content Paragraphs */}
              <div 
                style={{ fontSize: `${fontSize}px` }}
                className={`leading-relaxed space-y-5 tracking-normal ${
                  fontFamily === 'serif' ? 'font-serif' : 'font-sans'
                }`}
              >
                {activeChapter.paragraphs.map((p, pIdx) => {
                  const isFirst = pIdx === 0;
                  return (
                    <p 
                      key={pIdx} 
                      className={`text-justify ${
                        isFirst && fontFamily === 'serif' ? 'first-letter:text-4xl first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:leading-none first-letter:text-amber-700 dark:first-letter:text-amber-400' : ''
                      }`}
                    >
                      {p}
                    </p>
                  );
                })}
              </div>

              {/* Book Details & Borrow Action if Not Borrowed */}
              {!currentLoan && (
                <div className="mt-12 p-6 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-center">
                  <Sparkles className="w-6 h-6 text-amber-600 mx-auto mb-2" />
                  <h4 className="font-serif font-bold text-base">Gostou da leitura?</h4>
                  <p className="text-xs opacity-80 mt-1 max-w-md mx-auto">
                    Você está visualizando a amostra digital. Adicione este exemplar à sua estante virtual para ler no seu próprio ritmo sem prazo de devolução!
                  </p>
                  <button
                    onClick={() => {
                      borrowBook(book.id);
                      setSaveFeedback('Livro adicionado aos seus empréstimos!');
                    }}
                    className="mt-4 px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-2 shadow-md cursor-pointer transition-transform hover:scale-105"
                  >
                    <Bookmark className="w-4 h-4" />
                    Emprestar Livro Completo Sem Prazo
                  </button>
                </div>
              )}

              {/* Bottom Reading Navigator */}
              <div className="pt-8 mt-8 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-4">
                <button
                  onClick={goToPrevPage}
                  disabled={currentPage <= 1}
                  className={`px-4 py-2.5 rounded-2xl flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                    currentPage <= 1 
                      ? 'opacity-30 cursor-not-allowed' 
                      : 'bg-black/5 dark:bg-white/10 hover:bg-black/10'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Página Anterior
                </button>

                <div className="text-center font-mono text-xs opacity-70">
                  Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong>
                </div>

                <button
                  onClick={goToNextPage}
                  disabled={currentPage >= totalPages}
                  className={`px-4 py-2.5 rounded-2xl flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                    currentPage >= totalPages 
                      ? 'opacity-30 cursor-not-allowed' 
                      : 'bg-amber-600 text-white hover:bg-amber-500 shadow-md'
                  }`}
                >
                  Próxima Página
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          </div>
        </div>

        {/* Bottom Status & Scrubbing Bar */}
        <div className="px-4 sm:px-6 py-3 border-t border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shrink-0">
          
          {/* Progress status */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
            <span className="font-mono font-bold text-xs">
              {progressPercent}% concluído
            </span>
            <span className="opacity-60 text-[11px]">
              Página {currentPage} de {totalPages}
            </span>
          </div>

          {/* Interactive Page Scrubber Slider */}
          <div className="flex items-center gap-3 w-full sm:w-80">
            <span className="text-[10px] font-mono opacity-50">1</span>
            <input
              type="range"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={(e) => jumpToPage(parseInt(e.target.value) || 1)}
              className="flex-1 accent-amber-600 h-1.5 bg-stone-300 dark:bg-stone-700 rounded-lg cursor-pointer"
            />
            <span className="text-[10px] font-mono opacity-50">{totalPages}</span>
          </div>

          {/* Direct jump to page */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] opacity-70">Ir pág:</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={(e) => {
                const p = parseInt(e.target.value);
                if (!isNaN(p)) jumpToPage(p);
              }}
              className="w-14 text-center font-mono font-bold py-1 px-1 rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-stone-800 text-xs"
            />
          </div>

        </div>

      </div>
    </div>
  );
};
