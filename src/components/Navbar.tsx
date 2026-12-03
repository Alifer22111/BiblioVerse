import React, { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { 
  BookOpen, 
  Search, 
  User, 
  Bell, 
  Mail, 
  Sparkles, 
  ShieldCheck, 
  SlidersHorizontal,
  ChevronDown,
  LogOut,
  UserCheck,
  Compass,
  Library,
  BookMarked
} from 'lucide-react';

interface NavbarProps {
  currentTab: 'catalog' | 'feed' | 'profile' | 'admin';
  setCurrentTab: (tab: 'catalog' | 'feed' | 'profile' | 'admin') => void;
  openAdvancedSearch: () => void;
  openNotifications: () => void;
  openEmailInbox: () => void;
  openAuthModal: () => void;
  openSelfAssessment: () => void;
  quickSearchText: string;
  setQuickSearchText: (text: string) => void;
  onSelectBook: (bookId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  openAdvancedSearch,
  openNotifications,
  openEmailInbox,
  openAuthModal,
  openSelfAssessment,
  quickSearchText,
  setQuickSearchText,
  onSelectBook,
}) => {
  const { 
    currentUser, 
    users, 
    switchUser, 
    logout, 
    notifications, 
    sentEmails, 
    pushEnabled, 
    togglePushNotifications,
    books
  } = useLibrary();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const unreadNotifications = notifications.filter(n => !n.isRead && (!currentUser || n.userId === currentUser.id)).length;
  const userEmailsCount = currentUser 
    ? sentEmails.filter(e => e.toEmail === currentUser.email).length 
    : sentEmails.length;

  const quickSuggestions = quickSearchText.trim() 
    ? books.filter(b => 
        b.title.toLowerCase().includes(quickSearchText.toLowerCase()) || 
        b.authorName.toLowerCase().includes(quickSearchText.toLowerCase())
      ).slice(0, 4)
    : [];

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-stone-200 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-8">
            <button 
              onClick={() => setCurrentTab('catalog')}
              className="flex items-center gap-2.5 group text-left cursor-pointer focus:outline-none"
              aria-label="Ir para a página inicial"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center text-white shadow-md shadow-amber-600/20 group-hover:scale-105 transition-transform">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="font-serif text-xl font-bold tracking-tight text-stone-900 flex items-center gap-1.5">
                  BiblioVerse
                  <span className="text-xs font-sans font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    Virtual
                  </span>
                </span>
                <span className="text-[11px] block font-sans text-stone-500 font-medium -mt-0.5">
                  Biblioteca & Acervo Aberto
                </span>
              </div>
            </button>

            {/* Navigation tabs */}
            <nav className="hidden md:flex items-center gap-1">
              <button
                onClick={() => setCurrentTab('catalog')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  currentTab === 'catalog'
                    ? 'bg-amber-50 text-amber-900 font-semibold border border-amber-200/60'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                <Library className="w-4 h-4" />
                Catálogo
              </button>

              <button
                onClick={() => setCurrentTab('feed')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  currentTab === 'feed'
                    ? 'bg-amber-50 text-amber-900 font-semibold border border-amber-200/60'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                Para Você
                {currentUser?.readingDna && (
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                )}
              </button>

              <button
                onClick={() => setCurrentTab('profile')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  currentTab === 'profile'
                    ? 'bg-amber-50 text-amber-900 font-semibold border border-amber-200/60'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                <BookMarked className="w-4 h-4" />
                Meu Perfil
              </button>

              <button
                onClick={() => setCurrentTab('admin')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  currentTab === 'admin'
                    ? 'bg-stone-900 text-white font-semibold'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                Administração
              </button>
            </nav>
          </div>

          {/* Quick Search */}
          <div className="relative flex-1 max-w-md hidden sm:block">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar livro, autor, gênero ou ISBN..."
                value={quickSearchText}
                onChange={(e) => setQuickSearchText(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                className="w-full bg-stone-100/90 hover:bg-stone-100 focus:bg-white text-stone-900 text-sm pl-9 pr-10 py-2 rounded-xl border border-stone-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all outline-none"
              />
              <button
                onClick={openAdvancedSearch}
                title="Busca Avançada com Filtros"
                className="absolute right-2 text-stone-400 hover:text-stone-700 p-1 rounded-md transition-colors"
                aria-label="Abrir busca avançada"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Live Autocomplete suggestions */}
            {searchFocused && quickSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-xl shadow-xl border border-stone-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1">
                <div className="p-2 border-b border-stone-100 text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                  Resultados Rápidos
                </div>
                {quickSuggestions.map(book => (
                  <button
                    key={book.id}
                    onClick={() => {
                      onSelectBook(book.id);
                      setSearchFocused(false);
                      setQuickSearchText('');
                    }}
                    className="w-full text-left p-2.5 hover:bg-stone-50 flex items-center gap-3 transition-colors cursor-pointer"
                  >
                    <img 
                      src={book.coverUrl} 
                      alt={book.title} 
                      className="w-8 h-11 object-cover rounded shadow-sm shrink-0" 
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-stone-900 truncate">{book.title}</div>
                      <div className="text-xs text-stone-500 truncate">{book.authorName} • {book.category}</div>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-stone-100 text-stone-600 shrink-0">
                      {book.availableCopies > 0 ? `${book.availableCopies} livres` : 'Reservar'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2">
            
            {/* Filter icon for mobile */}
            <button
              onClick={openAdvancedSearch}
              className="sm:hidden p-2 rounded-lg text-stone-600 hover:bg-stone-100 cursor-pointer"
              title="Busca Avançada"
              aria-label="Busca Avançada"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* Push Notifications Toggle */}
            <button
              onClick={togglePushNotifications}
              title={pushEnabled ? "Notificações Push ativadas (clique para pausar)" : "Ativar notificações Push"}
              className={`p-2 rounded-lg transition-colors cursor-pointer relative ${
                pushEnabled 
                  ? 'text-amber-700 bg-amber-50 hover:bg-amber-100' 
                  : 'text-stone-400 hover:text-stone-600 hover:bg-stone-100'
              }`}
              aria-label="Alternar notificações push"
            >
              <Bell className="w-4 h-4" />
              {pushEnabled && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white" />
              )}
            </button>

            {/* Email Inbox simulator */}
            <button
              onClick={openEmailInbox}
              title="Caixa de E-mails da Biblioteca (Notificações por E-mail)"
              className="p-2 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 relative transition-colors cursor-pointer"
              aria-label="Abrir caixa de emails da biblioteca"
            >
              <Mail className="w-4 h-4" />
              {userEmailsCount > 0 && (
                <span className="absolute top-1 right-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-600 text-white ring-1 ring-white">
                  {userEmailsCount}
                </span>
              )}
            </button>

            {/* Notifications Central */}
            <button
              onClick={openNotifications}
              title="Central de Avisos e Lançamentos"
              className="p-2 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 relative transition-colors cursor-pointer"
              aria-label="Abrir avisos e lançamentos"
            >
              <Compass className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </button>

            {/* User Profile Menu */}
            <div className="relative">
              {currentUser ? (
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1 pl-2 pr-2.5 rounded-full hover:bg-stone-100 transition-colors cursor-pointer border border-stone-200"
                  aria-label="Menu do usuário"
                >
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-full object-cover ring-1 ring-stone-300"
                  />
                  <span className="text-xs font-semibold text-stone-800 max-w-[100px] truncate hidden md:inline">
                    {currentUser.name.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
                </button>
              ) : (
                <button
                  onClick={openAuthModal}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  Entrar / Cadastro
                </button>
              )}

              {/* User Dropdown */}
              {userMenuOpen && currentUser && (
                <div 
                  className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-stone-200 py-2 z-50"
                  onMouseLeave={() => setUserMenuOpen(false)}
                >
                  <div className="px-4 py-2.5 border-b border-stone-100">
                    <p className="text-xs text-stone-400 uppercase tracking-wider font-semibold">Perfil Ativo</p>
                    <p className="text-sm font-bold text-stone-900 truncate">{currentUser.name}</p>
                    <p className="text-xs text-stone-500 truncate">{currentUser.email}</p>
                    {currentUser.role === 'admin' && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">
                        Administrador do Acervo
                      </span>
                    )}
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        setCurrentTab('profile');
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 flex items-center gap-2"
                    >
                      <User className="w-3.5 h-3.5 text-stone-400" />
                      Meu Perfil & Empréstimos
                    </button>
                    
                    <button
                      onClick={() => {
                        openSelfAssessment();
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-amber-800 hover:bg-amber-50 flex items-center gap-2"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      Autoavaliação (DNA Literário)
                    </button>
                  </div>

                  <div className="border-t border-stone-100 px-4 py-2">
                    <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider mb-1.5">
                      Trocar Leitor Demo
                    </p>
                    <div className="flex flex-col gap-1">
                      {users.map(u => (
                        <button
                          key={u.id}
                          onClick={() => {
                            switchUser(u.id);
                            setUserMenuOpen(false);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors ${
                            u.id === currentUser.id 
                              ? 'bg-amber-50 text-amber-900 font-bold' 
                              : 'text-stone-600 hover:bg-stone-50'
                          }`}
                        >
                          <span className="truncate">{u.name}</span>
                          {u.id === currentUser.id ? (
                            <UserCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          ) : (
                            <span className="text-[10px] text-stone-400">{u.role === 'admin' ? 'Admin' : 'Leitor'}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-stone-100 pt-1">
                    <button
                      onClick={() => {
                        openAuthModal();
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-stone-600 hover:bg-stone-50"
                    >
                      Criar Novo Cadastro
                    </button>
                    <button
                      onClick={() => {
                        logout();
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sair
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>
      </div>
      
      {/* Mobile nav bar */}
      <div className="md:hidden border-t border-stone-100 px-4 py-2 flex items-center justify-around bg-stone-50">
        <button
          onClick={() => setCurrentTab('catalog')}
          className={`text-xs font-medium py-1 px-2.5 rounded-lg flex items-center gap-1 ${
            currentTab === 'catalog' ? 'bg-amber-100 text-amber-900 font-bold' : 'text-stone-600'
          }`}
        >
          <Library className="w-3.5 h-3.5" />
          Catálogo
        </button>
        <button
          onClick={() => setCurrentTab('feed')}
          className={`text-xs font-medium py-1 px-2.5 rounded-lg flex items-center gap-1 ${
            currentTab === 'feed' ? 'bg-amber-100 text-amber-900 font-bold' : 'text-stone-600'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Para Você
        </button>
        <button
          onClick={() => setCurrentTab('profile')}
          className={`text-xs font-medium py-1 px-2.5 rounded-lg flex items-center gap-1 ${
            currentTab === 'profile' ? 'bg-amber-100 text-amber-900 font-bold' : 'text-stone-600'
          }`}
        >
          <BookMarked className="w-3.5 h-3.5" />
          Perfil
        </button>
        <button
          onClick={() => setCurrentTab('admin')}
          className={`text-xs font-medium py-1 px-2.5 rounded-lg flex items-center gap-1 ${
            currentTab === 'admin' ? 'bg-stone-900 text-white font-bold' : 'text-stone-600'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Admin
        </button>
      </div>
    </header>
  );
};
