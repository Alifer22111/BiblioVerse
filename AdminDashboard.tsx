import React, { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { Book, Author, BookCategory } from '../types/library';
import { INITIAL_CATEGORIES } from '../data/seedData';
import { calculateLibraryAnalytics } from '../utils/libraryLogic';
import { BookCoverImage } from './BookCoverImage';
import { 
  ShieldCheck, 
  BookPlus, 
  Layers, 
  Users, 
  Bookmark, 
  BookOpen, 
  BarChart3, 
  Search, 
  Edit, 
  Trash2, 
  Plus, 
  FileText, 
  Printer, 
  Check, 
  X,
  UserPlus,
  TrendingUp,
  Tag
} from 'lucide-react';

interface AdminDashboardProps {
  onSelectBook: (book: Book) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onSelectBook }) => {
  const { 
    books, 
    authors, 
    loans, 
    reservations, 
    reviews, 
    users, 
    addBook, 
    updateBook, 
    deleteBook, 
    addAuthor 
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<'inventory' | 'reports' | 'authors'>('inventory');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);

  // New Book Form State
  const [newTitle, setNewTitle] = useState('');
  const [newAuthorName, setNewAuthorName] = useState(authors[0]?.name || 'Machado de Assis');
  const [newCategory, setNewCategory] = useState<BookCategory>('Ficção Científica');
  const [newIsbn, setNewIsbn] = useState('978-85' + Math.floor(1000000 + Math.random() * 9000000));
  const [newYear, setNewYear] = useState(2024);
  const [newPages, setNewPages] = useState(280);
  const [newTotalCopies, setNewTotalCopies] = useState(3);
  const [newCoverUrl, setNewCoverUrl] = useState('https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=600');
  const [newSynopsis, setNewSynopsis] = useState('');
  const [newExcerpt, setNewExcerpt] = useState('CAPÍTULO 1\n\nEra uma vez um novo início...');
  const [newTags, setNewTags] = useState('inovação, literatura, futuro');

  // New Author Form State
  const [showAddAuthorModal, setShowAddAuthorModal] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [authorCountry, setAuthorCountry] = useState('Brasil');
  const [authorBio, setAuthorBio] = useState('');
  const [authorAvatarUrl, setAuthorAvatarUrl] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400');

  // Analytics calculation
  const stats = calculateLibraryAnalytics(books, loans, reviews, users);
  stats.activeReservationsCount = reservations.filter(r => r.status === 'waiting' || r.status === 'ready_for_loan').length;

  const handleAddBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSynopsis.trim()) return;

    const matchedAuthor = authors.find(a => a.name.toLowerCase() === newAuthorName.toLowerCase()) || authors[0];

    const tagsArray = newTags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);

    addBook({
      title: newTitle.trim(),
      authorId: matchedAuthor ? matchedAuthor.id : 'auth-custom',
      authorName: newAuthorName.trim(),
      category: newCategory,
      isbn: newIsbn,
      publishedYear: Number(newYear),
      pages: Number(newPages),
      synopsis: newSynopsis.trim(),
      coverUrl: newCoverUrl || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=600',
      totalCopies: Number(newTotalCopies),
      availableCopies: Number(newTotalCopies),
      tags: tagsArray.length ? tagsArray : ['acervo'],
      sampleExcerpt: newExcerpt.trim(),
      featured: false,
      isNewRelease: true,
    });

    // Reset
    setShowAddBookModal(false);
    setNewTitle('');
    setNewSynopsis('');
  };

  const handleAddAuthorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !authorBio.trim()) return;

    addAuthor({
      name: authorName.trim(),
      country: authorCountry.trim(),
      bio: authorBio.trim(),
      avatarUrl: authorAvatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
    });

    setShowAddAuthorModal(false);
    setAuthorName('');
    setAuthorBio('');
  };

  const filteredBooks = books.filter(b => 
    b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.authorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.isbn.includes(searchTerm)
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Top Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-stone-900 text-white shadow-xl flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 border border-stone-800">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            Painel de Controle e Governança do Acervo
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Administração da Biblioteca Virtual
          </h2>
          <p className="text-stone-300 text-xs sm:text-sm mt-1 max-w-xl">
            Monitore o inventário em tempo real, gerencie cópias, cadastre novos títulos e autores, e emita relatórios analíticos de leitura.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setShowAddBookModal(true)}
            className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-lg flex items-center gap-2 transition-transform hover:scale-105 cursor-pointer"
          >
            <BookPlus className="w-4 h-4" />
            Novo Livro
          </button>

          <button
            onClick={() => setShowAddAuthorModal(true)}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Novo Autor
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Títulos Cadastrados</span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mt-1 block">
            {stats.totalBooks}
          </span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">{stats.totalCopies} cópias físicas</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Cópias Disponíveis</span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-emerald-600 mt-1 block">
            {stats.totalAvailableCopies}
          </span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Prontas para empréstimo</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Empréstimos Ativos</span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-amber-600 mt-1 block">
            {stats.activeLoansCount}
          </span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Em circulação</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Fila de Reservas</span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-sky-600 mt-1 block">
            {stats.activeReservationsCount}
          </span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Leitores aguardando</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm col-span-2 sm:col-span-1">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Leitores Ativos</span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mt-1 block">
            {stats.totalReaders}
          </span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Usuários no sistema</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-stone-200 gap-2">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`py-3 px-4 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'inventory'
              ? 'border-amber-600 text-amber-900 bg-amber-50/50'
              : 'border-transparent text-stone-500 hover:text-stone-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          Gestão de Inventário ({books.length})
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`py-3 px-4 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'reports'
              ? 'border-amber-600 text-amber-900 bg-amber-50/50'
              : 'border-transparent text-stone-500 hover:text-stone-900'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Relatórios & Auditoria de Leitura
        </button>

        <button
          onClick={() => setActiveTab('authors')}
          className={`py-3 px-4 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'authors'
              ? 'border-amber-600 text-amber-900 bg-amber-50/50'
              : 'border-transparent text-stone-500 hover:text-stone-900'
          }`}
        >
          <Users className="w-4 h-4" />
          Autores ({authors.length})
        </button>
      </div>

      {/* TAB 1: INVENTORY MANAGEMENT */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          {/* Search bar inside admin */}
          <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-stone-200">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Filtrar por título, autor, gênero ou ISBN..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs sm:text-sm pl-9 pr-3 py-2 rounded-xl border border-stone-200 outline-none focus:border-amber-500"
              />
            </div>
            <span className="text-xs text-stone-500 font-medium whitespace-nowrap">
              {filteredBooks.length} obras listadas
            </span>
          </div>

          {/* Table */}
          <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-4">Capa & Obra</th>
                    <th className="p-4">Autor & Categoria</th>
                    <th className="p-4">ISBN</th>
                    <th className="p-4 text-center">Exemplares Livres / Total</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredBooks.map(book => {
                    const isEditing = editingBookId === book.id;

                    return (
                      <tr key={book.id} className="hover:bg-stone-50/70 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-14 rounded-lg shadow-sm overflow-hidden shrink-0">
                              <BookCoverImage
                                coverUrl={book.coverUrl}
                                title={book.title}
                                authorName={book.authorName}
                                category={book.category}
                                aspectRatio="aspect-[3/4]"
                              />
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-stone-900 block truncate text-xs sm:text-sm">
                                {book.title}
                              </span>
                              <span className="text-[11px] text-stone-400">
                                {book.pages} páginas • {book.publishedYear}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="p-4">
                          <span className="font-semibold text-stone-800 block truncate">{book.authorName}</span>
                          <span className="text-[11px] text-stone-500">{book.category}</span>
                        </td>

                        <td className="p-4 font-mono text-[11px] text-stone-500">
                          {book.isbn}
                        </td>

                        <td className="p-4 text-center">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                type="number"
                                min={0}
                                max={book.totalCopies}
                                defaultValue={book.availableCopies}
                                id={`edit-avail-${book.id}`}
                                className="w-12 text-center p-1 rounded border border-stone-300 font-bold"
                              />
                              <span className="text-stone-400">/</span>
                              <input
                                type="number"
                                min={1}
                                defaultValue={book.totalCopies}
                                id={`edit-total-${book.id}`}
                                className="w-12 text-center p-1 rounded border border-stone-300 font-bold"
                              />
                              <button
                                onClick={() => {
                                  const avEl = document.getElementById(`edit-avail-${book.id}`) as HTMLInputElement;
                                  const totEl = document.getElementById(`edit-total-${book.id}`) as HTMLInputElement;
                                  if (avEl && totEl) {
                                    updateBook(book.id, {
                                      availableCopies: parseInt(avEl.value) || 0,
                                      totalCopies: parseInt(totEl.value) || 1,
                                    });
                                  }
                                  setEditingBookId(null);
                                }}
                                className="p-1 rounded bg-stone-900 text-white cursor-pointer ml-1"
                                title="Salvar"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="font-mono font-bold text-xs">
                              <span className={book.availableCopies > 0 ? 'text-emerald-600' : 'text-rose-600'}>
                                {book.availableCopies}
                              </span>
                              <span className="text-stone-400 font-normal"> / {book.totalCopies}</span>
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-center">
                          {book.availableCopies > 0 ? (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              Disponível
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              Esgotado (Reservas)
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setEditingBookId(isEditing ? null : book.id)}
                              className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
                              title="Editar estoque"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => {
                                if (confirm(`Deseja realmente remover "${book.title}" do catálogo?`)) {
                                  deleteBook(book.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                              title="Excluir livro"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DETAILED REPORTS & AUDIT */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-xl font-bold text-stone-900">Relatório Executivo do Acervo</h3>
              <p className="text-xs text-stone-500">Métricas consolidadas de empréstimos, rotatividade e leitores assíduos.</p>
            </div>

            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir Relatório
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Most Read Books */}
            <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4 text-amber-600" />
                <h4 className="font-serif font-bold text-stone-900 text-base">Livros Mais Requisitados</h4>
              </div>

              <div className="space-y-3">
                {stats.mostReadBooks.map((item, idx) => (
                  <div key={item.bookId} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-stone-50">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-900 font-bold flex items-center justify-center text-[10px]">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-stone-800">{item.title}</span>
                    </div>
                    <span className="font-mono text-stone-500 font-medium">
                      {item.loanCount} {item.loanCount === 1 ? 'empréstimo' : 'empréstimos'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Distribution by Category */}
            <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Tag className="w-4 h-4 text-amber-600" />
                <h4 className="font-serif font-bold text-stone-900 text-base">Distribuição por Categoria</h4>
              </div>

              <div className="space-y-3">
                {stats.categoryDistribution.map((cat) => {
                  const percent = Math.round((cat.count / stats.totalBooks) * 100);
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-stone-700">{cat.category}</span>
                        <span className="font-mono font-bold text-stone-500">{cat.count} ({percent}%)</span>
                      </div>
                      <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-amber-600 h-2 rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Audit Table: Real-time Loans & Reservations */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
            <h4 className="font-serif font-bold text-stone-900 text-base mb-4">
              Auditoria de Todos os Empréstimos & Reservas em Andamento
            </h4>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-400 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Obra</th>
                    <th className="p-3">Leitor</th>
                    <th className="p-3">Tipo</th>
                    <th className="p-3">Progresso / Posição</th>
                    <th className="p-3">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {loans.filter(l => l.status === 'active').map(l => (
                    <tr key={l.id} className="hover:bg-stone-50">
                      <td className="p-3 font-bold text-stone-800">{l.bookTitle}</td>
                      <td className="p-3 text-stone-600">{l.userName}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">
                          Empréstimo Ativo
                        </span>
                      </td>
                      <td className="p-3 font-mono">
                        pág {l.currentPage} / {l.totalPages} ({Math.round((l.currentPage / l.totalPages) * 100)}%)
                      </td>
                      <td className="p-3 text-stone-400">
                        {new Date(l.borrowedAt).toLocaleDateString('pt-BR')}
                      </td>
                    </tr>
                  ))}

                  {reservations.filter(r => r.status === 'waiting' || r.status === 'ready_for_loan').map(r => (
                    <tr key={r.id} className="hover:bg-stone-50">
                      <td className="p-3 font-bold text-stone-800">{r.bookTitle}</td>
                      <td className="p-3 text-stone-600">{r.userName}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-900">
                          Reserva
                        </span>
                      </td>
                      <td className="p-3 font-mono text-sky-700">
                        {r.status === 'ready_for_loan' ? 'Pronto para empréstimo' : `${r.queuePosition}º lugar na fila`}
                      </td>
                      <td className="p-3 text-stone-400">
                        {new Date(r.reservedAt).toLocaleDateString('pt-BR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AUTHORS LIST */}
      {activeTab === 'authors' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-serif text-lg font-bold text-stone-900">Autores Homologados</h3>
            <button
              onClick={() => setShowAddAuthorModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white font-bold text-xs shadow-sm hover:bg-amber-500 cursor-pointer"
            >
              + Adicionar Autor
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {authors.map(author => (
              <div key={author.id} className="p-4 rounded-2xl bg-white border border-stone-200 shadow-sm flex items-start gap-3">
                <img
                  src={author.avatarUrl}
                  alt={author.name}
                  className="w-12 h-12 rounded-full object-cover ring-1 ring-stone-200 shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="font-bold text-stone-900 text-sm truncate">{author.name}</h4>
                  <span className="text-[11px] text-amber-700 font-semibold block">{author.country}</span>
                  <p className="text-[11px] text-stone-500 mt-1 line-clamp-2">{author.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADD BOOK MODAL */}
      {showAddBookModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
          <div className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-auto p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <h3 className="font-serif font-bold text-xl text-stone-900">Cadastrar Novo Livro no Acervo</h3>
              <button
                onClick={() => setShowAddBookModal(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBookSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Título da Obra</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ex: Admirável Mundo Novo"
                    className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Autor</label>
                  <input
                    type="text"
                    required
                    value={newAuthorName}
                    onChange={(e) => setNewAuthorName(e.target.value)}
                    placeholder="Ex: Aldous Huxley"
                    className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Categoria / Gênero</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as BookCategory)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none bg-white cursor-pointer"
                  >
                    {INITIAL_CATEGORIES.map(cat => (
                      <option key={cat.name} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">ISBN</label>
                  <input
                    type="text"
                    required
                    value={newIsbn}
                    onChange={(e) => setNewIsbn(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Ano de Publicação</label>
                  <input
                    type="number"
                    value={newYear}
                    onChange={(e) => setNewYear(parseInt(e.target.value) || 2024)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Número de Páginas</label>
                  <input
                    type="number"
                    value={newPages}
                    onChange={(e) => setNewPages(parseInt(e.target.value) || 250)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Quantidade de Cópias (Estoque)</label>
                  <input
                    type="number"
                    min={1}
                    value={newTotalCopies}
                    onChange={(e) => setNewTotalCopies(parseInt(e.target.value) || 1)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">URL da Imagem da Capa</label>
                  <input
                    type="url"
                    value={newCoverUrl}
                    onChange={(e) => setNewCoverUrl(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Tags (separadas por vírgula)</label>
                <input
                  type="text"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder="distopia, futuro, sociedade, clássico"
                  className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Sinopse Completa</label>
                <textarea
                  rows={3}
                  required
                  value={newSynopsis}
                  onChange={(e) => setNewSynopsis(e.target.value)}
                  placeholder="Escreva a sinopse do livro..."
                  className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Trecho de Degustação para o Leitor Digital</label>
                <textarea
                  rows={3}
                  value={newExcerpt}
                  onChange={(e) => setNewExcerpt(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none font-serif resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  Salvar e Disponibilizar no Catálogo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD AUTHOR MODAL */}
      {showAddAuthorModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
          <div className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-auto p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <h3 className="font-serif font-bold text-xl text-stone-900">Cadastrar Novo Autor</h3>
              <button
                onClick={() => setShowAddAuthorModal(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAuthorSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Nome Completo</label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Ex: Lygia Fagundes Telles"
                  className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">País de Origem</label>
                <input
                  type="text"
                  required
                  value={authorCountry}
                  onChange={(e) => setAuthorCountry(e.target.value)}
                  placeholder="Ex: Brasil"
                  className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">URL da Foto / Avatar</label>
                <input
                  type="url"
                  value={authorAvatarUrl}
                  onChange={(e) => setAuthorAvatarUrl(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Biografia Curta</label>
                <textarea
                  rows={3}
                  required
                  value={authorBio}
                  onChange={(e) => setAuthorBio(e.target.value)}
                  placeholder="Trajetória, estilo e principais contribuições..."
                  className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-stone-200 outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowAddAuthorModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  Cadastrar Autor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
