import {
  INITIAL_CATEGORIES,
  INITIAL_AUTHORS,
  INITIAL_BOOKS,
  INITIAL_USERS,
  INITIAL_LOANS,
  INITIAL_RESERVATIONS,
  INITIAL_REVIEWS,
  INITIAL_NOTIFICATIONS,
  INITIAL_EMAILS,
  getBookReaderData,
} from './data.js';

import {
  verifyAdminPassword,
  canBorrowBook,
  filterHistoryByPeriod,
  calculateHistoryStats,
  calculateDnaMatchScore,
  getBestBookMatch,
  filterAndSearchBooks,
  getPersonalizedRecommendations,
  processReturnBook,
  calculateLibraryAnalytics,
  escapeHtml,
} from './logic.js';

// ==========================================
// 1. DATABASE LAYER (IndexedDB + localStorage)
// ==========================================
const DB_NAME = 'BiblioVerseDB';
const DB_VERSION = 1;
const STORE_NAME = 'kv_store';
const LS_PREFIX = 'biblioverse_html_v1_';

const BiblioDB = {
  db: null,
  status: 'Conectando...',

  async init() {
    if (typeof indexedDB === 'undefined') {
      this.status = 'Ativo (LocalStorage)';
      return;
    }
    try {
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      this.status = 'Conectado (IndexedDB + Local)';
    } catch {
      this.status = 'Ativo (LocalStorage)';
    }
  },

  async get(key, fallback) {
    if (this.db) {
      try {
        const val = await new Promise((resolve, reject) => {
          const tx = this.db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.get(key);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        if (val !== undefined) return val;
      } catch {
        // fallback below
      }
    }
    try {
      const raw = localStorage.getItem(LS_PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  async set(key, value) {
    try {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
    } catch {
      // ignore quota error
    }
    if (this.db) {
      try {
        await new Promise((resolve, reject) => {
          const tx = this.db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const req = store.put(value, key);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
      } catch {
        // already in localStorage
      }
    }
  },
};

// ==========================================
// 2. APPLICATION STATE
// ==========================================
const state = {
  tab: 'catalog', // 'catalog' | 'feed' | 'profile' | 'admin'
  profileTab: 'loans', // 'loans' | 'reservations' | 'history' | 'favorites' | 'notes'
  historyPeriod: '3months', // '3months' | 'month' | 'all'
  adminTab: 'inventory', // 'inventory' | 'reports' | 'authors'
  adminSearch: '',
  editingBookId: null,
  editingLoanId: null,
  userMenuOpen: false,

  // Data
  users: [...INITIAL_USERS],
  currentUser: INITIAL_USERS[0],
  books: [...INITIAL_BOOKS],
  authors: [...INITIAL_AUTHORS],
  loans: [...INITIAL_LOANS],
  reservations: [...INITIAL_RESERVATIONS],
  reviews: [...INITIAL_REVIEWS],
  notifications: [...INITIAL_NOTIFICATIONS],
  sentEmails: [...INITIAL_EMAILS],
  pushEnabled: true,
  readingGoal: 10,

  // Search & filters
  quickSearch: '',
  filters: {
    searchTerm: '',
    category: 'all',
    availability: 'all',
    minRating: 0,
    sortBy: 'popularity',
  },

  // Active modals/drawers
  modal: null,
  // e.g. { type: 'auth', role: 'reader'|'admin', authTab: 'demo'|'login'|'register', error: '' }
  // { type: 'book', bookId }
  // { type: 'reader', bookId, loanId, page, theme, fontSize, fontFamily, tocOpen, notesOpen, searchOpen, searchQuery, speaking }
  // { type: 'quiz', step, genres, pace, length, mood, themes, completed, bestMatch }
  // { type: 'admin-book', form: {...} }
  // { type: 'admin-author' }
  // { type: 'advanced-search' }
  // { type: 'notifications', filter: 'all'|'unread' }
  // { type: 'emails', selectedId }
};

let pendingAdminRedirect = false;

// ==========================================
// 3. HELPERS & TOASTS
// ==========================================
function showToast(title, body) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.innerHTML = `
    <div class="toast-title">
      <span>${escapeHtml(title)}</span>
      <button type="button" style="background:none;border:none;color:#a8a29e;font-size:0.85rem;" aria-label="Fechar aviso">✕</button>
    </div>
    <div>${escapeHtml(body)}</div>
  `;
  el.querySelector('button').addEventListener('click', () => el.remove());
  container.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}

function getUserReadingGoal(userId) {
  try {
    const raw = localStorage.getItem(`biblioverse_goal_${userId}`);
    return raw ? Math.max(1, parseInt(raw, 10)) : 10;
  } catch {
    return 10;
  }
}

function saveUserReadingGoal(userId, val) {
  try {
    localStorage.setItem(`biblioverse_goal_${userId}`, String(val));
  } catch {}
}

function formatDateBr(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR');
}

function renderBookCover(book, extraClass = '') {
  const safeUrl = escapeHtml(book.coverUrl || '');
  const safeTitle = escapeHtml(book.title);
  const safeAuthor = escapeHtml(book.authorName || '');
  const shortCat = escapeHtml((book.category || 'Acervo').split(' ')[0]);
  return `
    <div class="book-cover-box ${extraClass}">
      <div class="book-cover-fallback">
        <span style="font-size:0.62rem;text-transform:uppercase;letter-spacing:0.08em;opacity:0.8;">${shortCat}</span>
        <div>
          <div class="book-cover-fallback-title">${safeTitle}</div>
          <div class="book-cover-fallback-author">${safeAuthor}</div>
        </div>
        <span style="font-size:0.62rem;opacity:0.65;">BiblioVerse</span>
      </div>
      ${
        safeUrl
          ? `<img
              src="${safeUrl}"
              alt="Capa do livro ${safeTitle}"
              class="book-cover-img"
              loading="lazy"
              referrerpolicy="no-referrer"
              onload="if(this.naturalWidth<=1){this.style.display='none';}"
              onerror="this.style.display='none';"
            />`
          : ''
      }
      <div class="book-spine-shadow"></div>
    </div>
  `;
}

async function persistAll() {
  await Promise.all([
    BiblioDB.set('books', state.books),
    BiblioDB.set('authors', state.authors),
    BiblioDB.set('users', state.users),
    BiblioDB.set('currentUserId', state.currentUser ? state.currentUser.id : null),
    BiblioDB.set('loans', state.loans),
    BiblioDB.set('reservations', state.reservations),
    BiblioDB.set('reviews', state.reviews),
    BiblioDB.set('notifications', state.notifications),
    BiblioDB.set('emails', state.sentEmails),
    BiblioDB.set('pushEnabled', state.pushEnabled),
  ]);
}

function pushNotificationAndEmail(user, title, message, type, emailSubject, emailHtml) {
  const notif = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: user.id,
    title,
    message,
    type,
    createdAt: new Date().toISOString(),
    isRead: false,
  };
  state.notifications = [notif, ...state.notifications];

  if (emailSubject && emailHtml) {
    state.sentEmails = [
      {
        id: `email-${Date.now()}`,
        toEmail: user.email,
        toName: user.name,
        subject: emailSubject,
        previewText: message,
        bodyHtml: emailHtml,
        sentAt: new Date().toISOString(),
        type: 'loan_confirmation',
      },
      ...state.sentEmails,
    ];
  }

  if (state.pushEnabled) {
    showToast(title, message);
  }
}

// ==========================================
// 4. MUTATION ACTIONS
// ==========================================
function switchTab(tab) {
  if (tab === 'admin' && (!state.currentUser || state.currentUser.role !== 'admin')) {
    pendingAdminRedirect = true;
    openAuthModal('admin');
    return;
  }
  state.tab = tab;
  state.userMenuOpen = false;
  renderApp();
}

function openAuthModal(role = 'reader') {
  state.userMenuOpen = false;
  state.modal = {
    type: 'auth',
    role,
    authTab: 'demo',
    error: '',
  };
  renderModal();
}

function handleBorrowBook(bookId) {
  if (!state.currentUser) {
    showToast('Login Necessário', 'Entre como leitor para retirar um livro emprestado.');
    openAuthModal('reader');
    return false;
  }

  const book = state.books.find((b) => b.id === bookId);
  if (!book) return false;

  const check = canBorrowBook(state.loans, state.currentUser.id, bookId);
  if (!check.allowed) {
    showToast('Limite: 1 Livro por Vez', check.reason);
    return false;
  }

  if (book.availableCopies <= 0) {
    showToast('Exemplares Esgotados', 'Entre na fila de reserva para ser avisado assim que voltar.');
    return false;
  }

  const newLoan = {
    id: `loan-${Date.now()}`,
    bookId: book.id,
    bookTitle: book.title,
    bookCover: book.coverUrl,
    bookAuthor: book.authorName,
    userId: state.currentUser.id,
    userName: state.currentUser.name,
    borrowedAt: new Date().toISOString(),
    status: 'active',
    currentPage: 1,
    totalPages: book.pages,
    personalNotes: '',
  };

  state.loans = [newLoan, ...state.loans];
  state.books = state.books.map((b) =>
    b.id === bookId ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b
  );

  pushNotificationAndEmail(
    state.currentUser,
    'Empréstimo Confirmado!',
    `Você retirou "${book.title}". Limite ativo: 1/1 livro em leitura.`,
    'loan',
    `📚 Empréstimo Confirmado: ${book.title}`,
    `<div style="font-family:sans-serif;padding:16px;border:1px solid #e7e5e4;border-radius:12px;">
       <h3 style="color:#d97706;margin-top:0;">BiblioVerse — Empréstimo Confirmado</h3>
       <p>Olá, <strong>${escapeHtml(state.currentUser.name)}</strong>!</p>
       <p>O livro <strong>${escapeHtml(book.title)}</strong> (${escapeHtml(book.authorName)}) já está disponível na sua estante.</p>
       <p>Lembre-se: você pode manter <strong>1 livro emprestado por vez</strong>, sem prazo rígido de devolução.</p>
     </div>`
  );

  persistAll();
  renderApp();
  return true;
}

function handleReturnBook(loanId) {
  const target = state.loans.find((l) => l.id === loanId);
  if (!target) return;

  const { updatedLoans, updatedReservations, updatedBooks, promotedReservation } = processReturnBook(
    loanId,
    state.loans,
    state.reservations,
    state.books
  );

  state.loans = updatedLoans;
  state.reservations = updatedReservations;
  state.books = updatedBooks;

  if (state.currentUser) {
    pushNotificationAndEmail(
      state.currentUser,
      'Livro Devolvido ao Acervo',
      `"${target.bookTitle}" foi concluído e registrado no seu histórico dos últimos 3 meses.`,
      'loan'
    );
  }

  if (promotedReservation) {
    const resUser = state.users.find((u) => u.id === promotedReservation.userId);
    if (resUser) {
      pushNotificationAndEmail(
        resUser,
        '🎉 Reserva Liberada!',
        `Um exemplar de "${promotedReservation.bookTitle}" foi devolvido e aguarda você!`,
        'reservation'
      );
    }
  }

  persistAll();
  renderApp();
}

function handleReserveBook(bookId) {
  if (!state.currentUser) {
    openAuthModal('reader');
    return;
  }
  const book = state.books.find((b) => b.id === bookId);
  if (!book) return;

  const existing = state.reservations.find(
    (r) =>
      r.bookId === bookId &&
      r.userId === state.currentUser.id &&
      (r.status === 'waiting' || r.status === 'ready_for_loan')
  );
  if (existing) {
    showToast('Reserva Já Ativa', `Você já está na fila para "${book.title}".`);
    return;
  }

  const queueLen = state.reservations.filter(
    (r) => r.bookId === bookId && (r.status === 'waiting' || r.status === 'ready_for_loan')
  ).length;

  const newRes = {
    id: `res-${Date.now()}`,
    bookId: book.id,
    bookTitle: book.title,
    bookCover: book.coverUrl,
    userId: state.currentUser.id,
    userName: state.currentUser.name,
    userEmail: state.currentUser.email,
    reservedAt: new Date().toISOString(),
    status: 'waiting',
    queuePosition: queueLen + 1,
  };

  state.reservations = [newRes, ...state.reservations];
  pushNotificationAndEmail(
    state.currentUser,
    'Reserva Confirmada!',
    `Você entrou na posição ${newRes.queuePosition}º da fila para "${book.title}".`,
    'reservation'
  );
  persistAll();
  renderApp();
}

function handleClaimReservedLoan(resId) {
  const res = state.reservations.find((r) => r.id === resId);
  if (!res || !state.currentUser) return;

  const check = canBorrowBook(state.loans, state.currentUser.id, res.bookId);
  if (!check.allowed) {
    showToast('Limite: 1 Livro por Vez', check.reason);
    return;
  }

  const book = state.books.find((b) => b.id === res.bookId);
  if (!book) return;

  state.reservations = state.reservations.map((r) =>
    r.id === resId ? { ...r, status: 'fulfilled' } : r
  );

  const newLoan = {
    id: `loan-${Date.now()}`,
    bookId: book.id,
    bookTitle: book.title,
    bookCover: book.coverUrl,
    bookAuthor: book.authorName,
    userId: state.currentUser.id,
    userName: state.currentUser.name,
    borrowedAt: new Date().toISOString(),
    status: 'active',
    currentPage: 1,
    totalPages: book.pages,
    personalNotes: '',
  };
  state.loans = [newLoan, ...state.loans];
  showToast('Empréstimo Retirado!', `"${book.title}" foi movido para seus empréstimos ativos.`);
  persistAll();
  renderApp();
}

function handleCancelReservation(resId) {
  state.reservations = state.reservations.map((r) =>
    r.id === resId ? { ...r, status: 'cancelled' } : r
  );
  showToast('Reserva Cancelada', 'Sua solicitação foi removida da fila.');
  persistAll();
  renderApp();
}

function handleToggleFavorite(bookId) {
  if (!state.currentUser) {
    openAuthModal('reader');
    return;
  }
  const favs = state.currentUser.favoriteBookIds || [];
  const nextFavs = favs.includes(bookId)
    ? favs.filter((id) => id !== bookId)
    : [...favs, bookId];

  state.currentUser = { ...state.currentUser, favoriteBookIds: nextFavs };
  state.users = state.users.map((u) => (u.id === state.currentUser.id ? state.currentUser : u));
  persistAll();
  renderApp();
}

function handleUpdateProgress(loanId, page, notes) {
  state.loans = state.loans.map((l) =>
    l.id === loanId
      ? {
          ...l,
          currentPage: Math.min(l.totalPages, Math.max(0, Number(page) || 0)),
          personalNotes: notes !== undefined ? notes : l.personalNotes,
        }
      : l
  );
  persistAll();
}

function handleAddReview(bookId, rating, comment) {
  if (!state.currentUser || !comment.trim()) return;
  const newReview = {
    id: `rev-${Date.now()}`,
    bookId,
    userId: state.currentUser.id,
    userName: state.currentUser.name,
    userAvatar: state.currentUser.avatarUrl,
    rating: Number(rating),
    comment: comment.trim(),
    createdAt: new Date().toISOString(),
    likes: 0,
    isVerifiedReader: true,
    userLiked: false,
  };
  state.reviews = [newReview, ...state.reviews];
  const bookRevs = state.reviews.filter((r) => r.bookId === bookId);
  const avg = bookRevs.reduce((acc, r) => acc + r.rating, 0) / bookRevs.length;
  state.books = state.books.map((b) =>
    b.id === bookId ? { ...b, rating: Number(avg.toFixed(1)), reviewCount: bookRevs.length } : b
  );
  showToast('Avaliação Publicada', 'Sua resenha já está visível para a comunidade.');
  persistAll();
  renderApp();
}

function handleToggleLikeReview(reviewId) {
  state.reviews = state.reviews.map((r) => {
    if (r.id !== reviewId) return r;
    const liked = !r.userLiked;
    return { ...r, userLiked: liked, likes: liked ? r.likes + 1 : Math.max(0, r.likes - 1) };
  });
  persistAll();
  renderModal();
}

function handleAddBookFromAdmin(form) {
  const matchedAuthor = state.authors.find(
    (a) => a.name.toLowerCase() === form.authorName.trim().toLowerCase()
  );
  const tagsArr = form.tags
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const copies = Math.max(1, parseInt(form.totalCopies, 10) || 1);

  const newBook = {
    id: `book-${Date.now()}`,
    title: form.title.trim(),
    authorId: matchedAuthor ? matchedAuthor.id : 'auth-custom',
    authorName: form.authorName.trim(),
    category: form.category,
    isbn: form.isbn.trim() || `978-85${Math.floor(1000000 + Math.random() * 9000000)}`,
    publishedYear: parseInt(form.year, 10) || 2026,
    pages: Math.max(10, parseInt(form.pages, 10) || 220),
    synopsis: form.synopsis.trim(),
    coverUrl:
      form.coverUrl.trim() || 'https://covers.openlibrary.org/b/id/7414780-L.jpg',
    totalCopies: copies,
    availableCopies: copies,
    tags: tagsArr.length ? tagsArr : ['acervo', 'novidade'],
    sampleExcerpt: form.excerpt.trim() || 'CAPÍTULO 1\n\nNova obra adicionada ao acervo oficial.',
    rating: 5.0,
    reviewCount: 1,
    featured: true,
    isNewRelease: true,
  };

  state.books = [newBook, ...state.books];
  if (state.currentUser) {
    pushNotificationAndEmail(
      state.currentUser,
      'Livro Cadastrado no Banco!',
      `"${newBook.title}" foi gravado no banco de dados e disponibilizado no catálogo.`,
      'release'
    );
  }
  persistAll();
  state.modal = null;
  renderApp();
}

function handleAddAuthorFromAdmin(form) {
  const newAuthor = {
    id: `auth-${Date.now()}`,
    name: form.name.trim(),
    country: form.country.trim() || 'Brasil',
    bio: form.bio.trim(),
    avatarUrl:
      form.avatarUrl.trim() ||
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
  };
  state.authors = [newAuthor, ...state.authors];
  showToast('Autor Cadastrado!', `${newAuthor.name} adicionado ao banco de dados.`);
  persistAll();
  state.modal = null;
  renderApp();
}

function handleExportDatabase() {
  const payload = {
    exportedAt: new Date().toISOString(),
    books: state.books,
    authors: state.authors,
    users: state.users,
    loans: state.loans,
    reservations: state.reservations,
    reviews: state.reviews,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `biblioverse-banco-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Backup Exportado!', 'Arquivo JSON do banco de dados baixado.');
}

// ==========================================
// 5. RENDERERS
// ==========================================
function renderNavbarState() {
  document.querySelectorAll('.nav-tab, .mobile-nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === state.tab);
  });

  const adminLock = document.getElementById('admin-lock-badge');
  const mobileAdminLock = document.getElementById('mobile-admin-lock');
  const isAdmin = state.currentUser && state.currentUser.role === 'admin';
  if (adminLock) adminLock.classList.toggle('hidden', isAdmin);
  if (mobileAdminLock) mobileAdminLock.classList.toggle('hidden', isAdmin);

  const dnaDot = document.getElementById('dna-pulse-dot');
  if (dnaDot) dnaDot.classList.toggle('hidden', !(state.currentUser && state.currentUser.readingDna));

  const pushBtn = document.getElementById('push-toggle-btn');
  const pushDot = document.getElementById('push-dot');
  if (pushBtn) pushBtn.classList.toggle('active-push', state.pushEnabled);
  if (pushDot) pushDot.classList.toggle('hidden', !state.pushEnabled);

  const unreadNotifs = state.notifications.filter(
    (n) => !n.isRead && (!state.currentUser || n.userId === state.currentUser.id)
  ).length;
  const notifDot = document.getElementById('notif-dot');
  if (notifDot) notifDot.classList.toggle('hidden', unreadNotifs === 0);

  const emailCount = state.currentUser
    ? state.sentEmails.filter((e) => e.toEmail === state.currentUser.email).length
    : state.sentEmails.length;
  const emailBadge = document.getElementById('email-count-badge');
  if (emailBadge) {
    emailBadge.textContent = String(emailCount);
    emailBadge.classList.toggle('hidden', emailCount === 0);
  }

  const authEl = document.getElementById('auth-controls');
  if (!authEl) return;

  if (!state.currentUser) {
    authEl.innerHTML = `
      <button type="button" class="btn-reader-login" data-action="open-auth" data-role="reader">
        Entrar como Leitor
      </button>
      <button type="button" class="btn-admin-login" data-action="open-auth" data-role="admin">
        Admin 🔐
      </button>
    `;
  } else {
    const firstName = escapeHtml(state.currentUser.name.split(' ')[0]);
    const roleLabel = isAdmin ? 'Administrador' : 'Leitor';
    authEl.innerHTML = `
      ${
        !isAdmin
          ? `<button type="button" class="btn-elevate-admin" data-action="open-auth" data-role="admin" title="Acesso Administrativo (requer senha)">
               Acesso Admin 🔐
             </button>`
          : ''
      }
      <button type="button" class="user-pill-btn" data-action="toggle-user-menu" aria-label="Menu do usuário">
        <img src="${escapeHtml(state.currentUser.avatarUrl)}" alt="${escapeHtml(state.currentUser.name)}" class="user-avatar-sm" />
        <span class="user-pill-meta">
          <span class="user-pill-name">${firstName}</span>
          <span class="user-pill-role">${roleLabel}</span>
        </span>
        <span style="font-size:0.65rem;color:#78716c;">▾</span>
      </button>
      ${
        state.userMenuOpen
          ? `<div class="user-dropdown" id="user-dropdown-menu">
              <div class="dropdown-section">
                <div class="dropdown-label">Perfil Ativo</div>
                <div style="font-weight:800;font-size:0.85rem;">${escapeHtml(state.currentUser.name)}</div>
                <div style="font-size:0.72rem;color:#78716c;">${escapeHtml(state.currentUser.email)}</div>
                <span style="display:inline-block;margin-top:0.35rem;font-size:0.66rem;font-weight:700;padding:0.15rem 0.45rem;border-radius:6px;background:${isAdmin ? '#fef3c7' : '#f5f5f4'};color:${isAdmin ? '#78350f' : '#44403c'};">
                  ${isAdmin ? 'Administrador do Acervo 👑' : 'Leitor Oficial 📖'}
                </span>
              </div>
              <div class="dropdown-section">
                <button type="button" class="dropdown-item" data-action="nav-tab" data-tab="profile">Meu Perfil &amp; Empréstimos</button>
                <button type="button" class="dropdown-item" data-action="open-quiz">Autoavaliação (DNA Literário)</button>
                ${
                  !isAdmin
                    ? `<button type="button" class="dropdown-item" data-action="open-auth" data-role="admin">Entrar como Admin 🔐</button>`
                    : `<button type="button" class="dropdown-item" data-action="nav-tab" data-tab="admin">Abrir Painel Admin</button>`
                }
              </div>
              <div class="dropdown-section">
                <div class="dropdown-label">Trocar Leitor Demo</div>
                ${state.users
                  .filter((u) => u.role === 'reader')
                  .map(
                    (u) => `
                  <button type="button" class="dropdown-item ${u.id === state.currentUser.id ? 'active-user' : ''}" data-action="switch-user" data-userid="${escapeHtml(u.id)}">
                    <span>${escapeHtml(u.name)}</span>
                    <span style="font-size:0.68rem;">${u.id === state.currentUser.id ? '✓' : 'Leitor'}</span>
                  </button>`
                  )
                  .join('')}
              </div>
              <div class="dropdown-section">
                <button type="button" class="dropdown-item" data-action="open-auth" data-role="reader">Login / Novo Cadastro Leitor</button>
                <button type="button" class="dropdown-item danger" data-action="logout">Sair da Conta</button>
              </div>
            </div>`
          : ''
      }
    `;
  }
}

function renderBookCardHtml(book) {
  const userId = state.currentUser ? state.currentUser.id : null;
  const isFav = state.currentUser && (state.currentUser.favoriteBookIds || []).includes(book.id);
  const activeLoan = userId
    ? state.loans.find((l) => l.bookId === book.id && l.userId === userId && l.status === 'active')
    : null;
  const otherActiveLoan = userId
    ? state.loans.find((l) => l.userId === userId && l.status === 'active' && l.bookId !== book.id)
    : null;
  const activeRes = userId
    ? state.reservations.find(
        (r) =>
          r.bookId === book.id &&
          r.userId === userId &&
          (r.status === 'waiting' || r.status === 'ready_for_loan')
      )
    : null;
  const matchScore =
    state.currentUser && state.currentUser.readingDna
      ? calculateDnaMatchScore(book, state.currentUser.readingDna)
      : null;

  const isAvailable = book.availableCopies > 0;
  const shortCat = escapeHtml(book.category.split(' ')[0]);

  let actionBtn = '';
  if (activeLoan) {
    actionBtn = `
      <button type="button" class="btn-card-action active-loan" data-action="open-reader" data-bookid="${escapeHtml(book.id)}">
        <span>📖 Continuar Lendo</span>
        <span class="font-mono" style="font-size:0.68rem;background:rgba(0,0,0,0.22);padding:0.1rem 0.35rem;border-radius:5px;">pág ${activeLoan.currentPage}</span>
      </button>`;
  } else if (activeRes) {
    actionBtn = `
      <div class="btn-card-action" style="background:#fffbeb;color:#92400e;justify-content:space-between;">
        <span>Reservado</span>
        <span class="font-mono">${activeRes.status === 'ready_for_loan' ? '🎉 Liberado!' : `${activeRes.queuePosition}º da fila`}</span>
      </div>`;
  } else if (otherActiveLoan && isAvailable) {
    actionBtn = `
      <button type="button" class="btn-card-action limit-blocked" data-action="open-book" data-bookid="${escapeHtml(book.id)}" title="Limite de 1 livro emprestado por vez">
        ⚠ Limite: 1 Livro
      </button>`;
  } else if (isAvailable) {
    actionBtn = `
      <button type="button" class="btn-card-action borrow" data-action="borrow-book" data-bookid="${escapeHtml(book.id)}">
        📖 Emprestar
      </button>`;
  } else {
    actionBtn = `
      <button type="button" class="btn-card-action reserve" data-action="reserve-book" data-bookid="${escapeHtml(book.id)}">
        🔖 Reservar
      </button>`;
  }

  return `
    <article class="book-card" data-action="open-book" data-bookid="${escapeHtml(book.id)}">
      <div style="position:relative;">
        ${renderBookCover(book)}
        <div class="book-cover-overlay">
          <button type="button" class="btn-read-sample" data-action="open-reader" data-bookid="${escapeHtml(book.id)}">
            📖 Ler Degustação (Trecho)
          </button>
        </div>
        <div class="book-top-badges">
          <span class="pill-category">${shortCat}</span>
          <div class="book-top-right">
            ${matchScore ? `<span class="pill-dna" title="Afinidade DNA">${matchScore}%</span>` : ''}
            <button type="button" class="btn-fav ${isFav ? 'is-fav' : ''}" data-action="toggle-fav" data-bookid="${escapeHtml(book.id)}" aria-label="Favoritar ${escapeHtml(book.title)}">
              ${isFav ? '♥' : '♡'}
            </button>
          </div>
        </div>
        <span class="pill-avail ${isAvailable ? 'free' : 'busy'}">
          ${isAvailable ? `${book.availableCopies} ${book.availableCopies === 1 ? 'livre' : 'livres'}` : 'Fila de Reserva'}
        </span>
      </div>
      <div class="book-card-body">
        <div>
          <div class="book-meta-top">
            <span class="book-author">${escapeHtml(book.authorName)}</span>
            <span class="book-rating"><span class="book-rating-star">★</span> ${Number(book.rating).toFixed(1)} (${book.reviewCount})</span>
          </div>
          <h3 class="book-title">${escapeHtml(book.title)}</h3>
          <p class="book-synopsis">${escapeHtml(book.synopsis)}</p>
        </div>
        <div class="book-card-actions">
          ${actionBtn}
          <button type="button" class="btn-card-preview" data-action="open-reader" data-bookid="${escapeHtml(book.id)}" title="Prévia digital">📖</button>
        </div>
      </div>
    </article>
  `;
}

function renderCatalogView() {
  const effectiveFilters = {
    ...state.filters,
    searchTerm: state.quickSearch || state.filters.searchTerm,
  };
  const filteredBooks = filterAndSearchBooks(state.books, effectiveFilters);
  const userActiveLoans = state.currentUser
    ? state.loans.filter((l) => l.userId === state.currentUser.id && l.status === 'active')
    : [];

  const hasActiveFilter =
    state.filters.category !== 'all' ||
    state.filters.availability !== 'all' ||
    state.filters.minRating > 0 ||
    state.quickSearch.trim() !== '';

  const sortLabels = {
    rating: 'Ordenado por: Maior Nota',
    title_asc: 'Ordenado por: Título (A-Z)',
    year_desc: 'Ordenado por: Mais Recentes',
    pages_desc: 'Ordenado por: Mais Páginas',
    popularity: 'Ordenado por: Mais Populares',
  };

  return `
    <section class="hero-banner">
      <div class="hero-pill">✨ Biblioteca Virtual • Limite de 1 Empréstimo Ativo por Vez</div>
      <h1 class="hero-title">Descubra, leia e mergulhe no seu próprio ritmo.</h1>
      <p class="hero-desc">
        Um catálogo inteligente com clássicos brasileiros e mundiais, capas originais, leitor digital integrado,
        histórico dos últimos 3 meses e recomendações calibradas pelo seu <strong style="color:#fcd34d;">DNA Literário</strong>.
      </p>
      <div class="hero-actions">
        <button type="button" class="btn-primary" data-action="open-quiz">
          ✨ ${state.currentUser && state.currentUser.readingDna ? 'Recalibrar Meu DNA Literário' : 'Descobrir Meu Livro Ideal (Quiz)'} →
        </button>
        <button type="button" class="btn-glass" data-action="scroll-catalog">
          Explorar Acervo (${state.books.length} Livros)
        </button>
      </div>
      <div class="hero-stats">
        <div>
          <span class="hero-stat-label">Regra de Empréstimo</span>
          <span class="hero-stat-value">1 Livro por Vez (Sem Multa)</span>
        </div>
        <div>
          <span class="hero-stat-label">Seu Empréstimo Ativo</span>
          <span class="hero-stat-value" style="color:#fff;">
            ${userActiveLoans.length}/1 ${userActiveLoans.length === 1 ? `(${escapeHtml(userActiveLoans[0].bookTitle)})` : 'disponível'}
          </span>
        </div>
        <div>
          <span class="hero-stat-label">Perfil Literário</span>
          <span class="hero-stat-value">${escapeHtml(state.currentUser?.readingDna?.profileTitle || 'Ainda não avaliado')}</span>
        </div>
        <div>
          <span class="hero-stat-label">Banco de Dados</span>
          <span class="hero-stat-value" style="color:#6ee7b7;">● ${escapeHtml(BiblioDB.status)}</span>
        </div>
      </div>
    </section>

    <section id="catalog-grid">
      <div class="section-header">
        <div>
          <h2 class="section-title">Catálogo de Obras</h2>
          <p class="section-subtitle">
            Capas reais de edições clássicas e contemporâneas. Retire 1 título por vez ou entre na fila de reserva.
          </p>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center;">
          <button type="button" class="btn-outline" data-action="open-advanced-search">
            ⚙ Filtros Avançados
          </button>
          ${
            hasActiveFilter
              ? `<button type="button" class="btn-outline" data-action="reset-filters" title="Limpar filtros">↺ Limpar</button>`
              : ''
          }
        </div>
      </div>

      <div class="category-scroller" role="tablist" aria-label="Categorias">
        <button type="button" class="cat-pill ${state.filters.category === 'all' ? 'active' : ''}" data-action="set-category" data-category="all">
          Todas as Categorias (${state.books.length})
        </button>
        ${INITIAL_CATEGORIES.map((cat) => {
          const count = state.books.filter((b) => b.category === cat.name).length;
          return `
            <button type="button" class="cat-pill ${state.filters.category === cat.name ? 'active' : ''}" data-action="set-category" data-category="${escapeHtml(cat.name)}">
              ${escapeHtml(cat.name)} (${count})
            </button>
          `;
        }).join('')}
      </div>

      <div class="catalog-meta-bar">
        <span>Mostrando <strong>${filteredBooks.length}</strong> de <strong>${state.books.length}</strong> obras</span>
        <span style="color:var(--amber-800);font-weight:700;">${sortLabels[state.filters.sortBy] || sortLabels.popularity}</span>
      </div>

      ${
        filteredBooks.length === 0
          ? `<div class="card" style="text-align:center;padding:3rem 1.5rem;">
               <div style="font-size:2rem;margin-bottom:0.5rem;">🔍</div>
               <h3 class="font-serif" style="margin:0 0 0.4rem 0;">Nenhum livro encontrado</h3>
               <p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 1rem 0;">Tente ajustar sua busca ou limpar os filtros ativos.</p>
               <button type="button" class="btn-primary" data-action="reset-filters">Restaurar Catálogo Completo</button>
             </div>`
          : `<div class="books-grid">${filteredBooks.map(renderBookCardHtml).join('')}</div>`
      }
    </section>
  `;
}

function renderFeedView() {
  const userId = state.currentUser ? state.currentUser.id : null;
  const activeLoans = userId
    ? state.loans.filter((l) => l.userId === userId && l.status === 'active')
    : [];
  const completedLoans = userId
    ? state.loans.filter((l) => l.userId === userId && l.status === 'completed')
    : [];

  const recs = getPersonalizedRecommendations(
    state.books,
    state.currentUser,
    activeLoans,
    completedLoans
  );
  const bestMatch = getBestBookMatch(state.books, state.currentUser?.readingDna);

  return `
    ${
      bestMatch
        ? `<div class="hero-banner" style="display:flex;flex-wrap:wrap;gap:1.5rem;align-items:center;">
             <div style="width:155px;flex-shrink:0;border-radius:16px;overflow:hidden;border:2px solid rgba(255,255,255,0.2);">
               ${renderBookCover(bestMatch.book)}
             </div>
             <div style="flex:1;min-width:240px;">
               <div class="hero-pill">🏆 ${bestMatch.score}% Afinidade • O Melhor Livro Para Seu Perfil</div>
               <h2 class="font-serif" style="font-size:2rem;margin:0 0 0.35rem 0;">${escapeHtml(bestMatch.book.title)}</h2>
               <p style="color:#fde68a;font-size:0.88rem;margin:0 0 0.75rem 0;">
                 por ${escapeHtml(bestMatch.book.authorName)} • ${escapeHtml(bestMatch.book.category)} (${bestMatch.book.pages} págs)
               </p>
               <p style="color:#d6d3d1;font-size:0.85rem;margin:0 0 1.25rem 0;max-width:600px;">${escapeHtml(bestMatch.reason)}</p>
               <div class="hero-actions">
                 <button type="button" class="btn-primary" data-action="open-book" data-bookid="${escapeHtml(bestMatch.book.id)}">Ver Ficha da Obra</button>
                 <button type="button" class="btn-glass" data-action="open-reader" data-bookid="${escapeHtml(bestMatch.book.id)}">Degustar Trecho</button>
                 <button type="button" class="btn-glass" data-action="open-quiz">↺ Recalibrar DNA</button>
               </div>
             </div>
           </div>`
        : ''
    }

    <div style="margin-bottom:2rem;">
      <div class="section-header">
        <div>
          <h3 class="section-title">✨ Afinidade com seu DNA Literário</h3>
          <p class="section-subtitle">Obras ranqueadas pelos seus gêneros, ritmo e temas preferidos.</p>
        </div>
        ${
          state.currentUser?.readingDna
            ? `<span class="brand-badge" style="padding:0.35rem 0.75rem;">${escapeHtml(state.currentUser.readingDna.profileTitle)}</span>`
            : ''
        }
      </div>
      <div class="books-grid">
        ${recs.dnaRecommendations.map((r) => renderBookCardHtml(r.book)).join('')}
      </div>
    </div>

    ${
      recs.becauseYouRead
        ? `<div style="margin-bottom:2rem;padding-top:1.5rem;border-top:1px solid var(--border);">
             <h3 class="section-title" style="font-size:1.35rem;margin-bottom:0.25rem;">
               🔖 Porque Você Leu "${escapeHtml(recs.becauseYouRead.basedOnTitle)}"
             </h3>
             <p class="section-subtitle" style="margin-bottom:1rem;">Títulos com afinidade temática e atmosfera semelhante.</p>
             <div class="books-grid">
               ${recs.becauseYouRead.recommendations.map(renderBookCardHtml).join('')}
             </div>
           </div>`
        : ''
    }

    <div style="padding-top:1.5rem;border-top:1px solid var(--border);">
      <h3 class="section-title" style="font-size:1.35rem;margin-bottom:0.25rem;">📈 Mais Aclamados da Comunidade</h3>
      <p class="section-subtitle" style="margin-bottom:1rem;">Obras com as maiores avaliações entre os leitores.</p>
      <div class="books-grid">
        ${recs.trendingBooks.map(renderBookCardHtml).join('')}
      </div>
    </div>
  `;
}

function renderProfileView() {
  if (!state.currentUser) {
    return `
      <div class="card" style="text-align:center;padding:3rem 1.5rem;">
        <div style="font-size:2.5rem;margin-bottom:0.5rem;">👤</div>
        <h3 class="font-serif" style="margin:0 0 0.4rem 0;">Nenhum Leitor Logado</h3>
        <p style="font-size:0.84rem;color:var(--text-muted);margin:0 0 1.25rem 0;">
          Entre como leitor para acompanhar seu empréstimo ativo e seu histórico de leitura dos últimos 3 meses.
        </p>
        <button type="button" class="btn-primary" data-action="open-auth" data-role="reader">Entrar como Leitor</button>
      </div>
    `;
  }

  const u = state.currentUser;
  const activeLoans = state.loans.filter((l) => l.userId === u.id && l.status === 'active');
  const completedLoans = state.loans.filter((l) => l.userId === u.id && l.status === 'completed');
  const reservations = state.reservations.filter(
    (r) => r.userId === u.id && (r.status === 'waiting' || r.status === 'ready_for_loan')
  );
  const favBooks = state.books.filter((b) => (u.favoriteBookIds || []).includes(b.id));
  const loansWithNotes = state.loans.filter(
    (l) => l.userId === u.id && l.personalNotes && l.personalNotes.trim().length > 0
  );

  // 3-month reading history calculations (default '3months')
  const last3MonthsLoans = filterHistoryByPeriod(completedLoans, '3months');
  const filteredHistory = filterHistoryByPeriod(completedLoans, state.historyPeriod);
  const historyStats = calculateHistoryStats(filteredHistory, state.historyPeriod);

  const totalPagesRead =
    completedLoans.reduce((acc, l) => acc + l.totalPages, 0) +
    activeLoans.reduce((acc, l) => acc + l.currentPage, 0);

  const goal = getUserReadingGoal(u.id);
  const goalPct = Math.min(100, Math.round((completedLoans.length / goal) * 100));

  const primaryLoan = activeLoans[0] || null;
  const primaryBook = primaryLoan
    ? state.books.find((b) => b.id === primaryLoan.bookId) || {
        id: primaryLoan.bookId,
        title: primaryLoan.bookTitle,
        authorName: primaryLoan.bookAuthor,
        category: 'Clássicos da Literatura',
        coverUrl: primaryLoan.bookCover,
        pages: primaryLoan.totalPages,
      }
    : null;

  let tabBody = '';
  if (state.profileTab === 'loans') {
    if (activeLoans.length === 0) {
      tabBody = `
        <div class="card" style="text-align:center;padding:2.5rem;">
          <h4 class="font-serif" style="margin:0 0 0.4rem 0;">Você não tem empréstimos ativos (0/1 livro)</h4>
          <p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 1rem 0;">
            Explore o catálogo e pegue 1 livro emprestado para ler no seu próprio ritmo!
          </p>
          <button type="button" class="btn-primary" data-action="nav-tab" data-tab="catalog">Ir para o Catálogo</button>
        </div>`;
    } else {
      tabBody = `
        <div class="alert-box alert-amber">
          <strong>Regra Ativa:</strong> Você está utilizando seu limite de <strong>1 empréstimo ativo por vez</strong>. Devolva esta obra quando concluir para liberar um novo empréstimo e registrá-la no seu histórico dos últimos 3 meses.
        </div>
        <div class="grid-2">
          ${activeLoans
            .map((loan) => {
              const pct = Math.round((loan.currentPage / loan.totalPages) * 100);
              const isEditing = state.editingLoanId === loan.id;
              return `
                <div class="card">
                  <div style="display:flex;gap:1rem;align-items:flex-start;">
                    <div style="width:86px;flex-shrink:0;border-radius:10px;overflow:hidden;">
                      ${renderBookCover({
                        title: loan.bookTitle,
                        authorName: loan.bookAuthor,
                        coverUrl: loan.bookCover,
                        category: 'Clássicos da Literatura',
                      })}
                    </div>
                    <div style="flex:1;min-width:0;">
                      <span class="brand-badge">1/1 Empréstimo Ativo • Sem Prazo</span>
                      <h4 class="font-serif" style="margin:0.4rem 0 0.2rem 0;font-size:1.1rem;">${escapeHtml(loan.bookTitle)}</h4>
                      <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(loan.bookAuthor)}</div>
                      <div class="font-mono" style="font-size:0.7rem;color:var(--text-muted);margin-top:0.25rem;">
                        Emprestado em: ${formatDateBr(loan.borrowedAt)}
                      </div>
                    </div>
                  </div>
                  <div style="margin-top:1rem;padding-top:0.85rem;border-top:1px solid var(--bg-muted);">
                    <div style="display:flex;justify-content:space-between;font-size:0.76rem;margin-bottom:0.35rem;">
                      <strong>Progresso de Leitura</strong>
                      <span class="font-mono" style="color:var(--amber-800);font-weight:700;">pág ${loan.currentPage} / ${loan.totalPages} (${pct}%)</span>
                    </div>
                    <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                    ${
                      loan.personalNotes && !isEditing
                        ? `<div class="alert-box alert-amber" style="margin-top:0.75rem;margin-bottom:0;font-size:0.75rem;">
                             <strong>Minhas Notas:</strong> "${escapeHtml(loan.personalNotes)}"
                           </div>`
                        : ''
                    }
                    ${
                      isEditing
                        ? `<form data-action="save-loan-progress" data-loanid="${escapeHtml(loan.id)}" style="margin-top:0.85rem;background:var(--bg-page);padding:0.75rem;border-radius:12px;">
                             <div class="form-group">
                               <label class="form-label">Página Atual (máx ${loan.totalPages})</label>
                               <input type="number" name="page" min="0" max="${loan.totalPages}" value="${loan.currentPage}" class="form-input" />
                             </div>
                             <div class="form-group">
                               <label class="form-label">Anotações Pessoais</label>
                               <textarea name="notes" rows="2" class="form-textarea">${escapeHtml(loan.personalNotes || '')}</textarea>
                             </div>
                             <div style="display:flex;gap:0.5rem;justify-content:flex-end;">
                               <button type="button" class="btn-outline" data-action="cancel-edit-loan">Cancelar</button>
                               <button type="submit" class="btn-dark">Salvar</button>
                             </div>
                           </form>`
                        : ''
                    }
                  </div>
                  <div style="margin-top:1rem;display:flex;flex-wrap:wrap;gap:0.5rem;justify-content:space-between;">
                    <button type="button" class="btn-primary" data-action="open-reader" data-bookid="${escapeHtml(loan.bookId)}">
                      📖 Ler Agora (Pág. ${loan.currentPage})
                    </button>
                    <div style="display:flex;gap:0.4rem;">
                      ${
                        !isEditing
                          ? `<button type="button" class="btn-outline" data-action="edit-loan" data-loanid="${escapeHtml(loan.id)}">Marcador</button>`
                          : ''
                      }
                      <button type="button" class="btn-danger-outline" data-action="return-book" data-loanid="${escapeHtml(loan.id)}">
                        Devolver Livro
                      </button>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }
  } else if (state.profileTab === 'reservations') {
    if (reservations.length === 0) {
      tabBody = `
        <div class="card" style="text-align:center;padding:2.5rem;">
          <h4 class="font-serif" style="margin:0 0 0.4rem 0;">Nenhuma reserva ativa</h4>
          <p style="font-size:0.82rem;color:var(--text-muted);margin:0;">Quando um livro estiver esgotado ou você já estiver com 1 empréstimo ativo, reserve títulos aqui.</p>
        </div>`;
    } else {
      tabBody = `<div class="grid-2">
        ${reservations
          .map((r) => {
            const ready = r.status === 'ready_for_loan';
            return `
              <div class="card" style="${ready ? 'border-color:#6ee7b7;background:#ecfdf5;' : ''}">
                <div style="display:flex;gap:0.85rem;align-items:flex-start;">
                  <div style="width:64px;flex-shrink:0;border-radius:8px;overflow:hidden;">
                    ${renderBookCover({ title: r.bookTitle, authorName: '', coverUrl: r.bookCover, category: 'Acervo' })}
                  </div>
                  <div style="flex:1;min-width:0;">
                    <span class="brand-badge">${ready ? '🎉 Liberado para você!' : `Posição: ${r.queuePosition}º da fila`}</span>
                    <h4 class="font-serif" style="margin:0.35rem 0 0.2rem 0;">${escapeHtml(r.bookTitle)}</h4>
                    <div style="font-size:0.72rem;color:var(--text-muted);">Reservado em: ${formatDateBr(r.reservedAt)}</div>
                  </div>
                </div>
                <div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
                  <button type="button" class="btn-danger-outline" data-action="cancel-reservation" data-resid="${escapeHtml(r.id)}">Cancelar Reserva</button>
                  ${
                    ready
                      ? `<button type="button" class="btn-primary" data-action="claim-reservation" data-resid="${escapeHtml(r.id)}">Confirmar Empréstimo</button>`
                      : ''
                  }
                </div>
              </div>`;
          })
          .join('')}
      </div>`;
    }
  } else if (state.profileTab === 'history') {
    const periodLabels = {
      '3months': 'Últimos 3 Meses (90 dias)',
      month: 'Mês Atual (30 dias)',
      all: 'Todo o Histórico',
    };
    tabBody = `
      <div class="history-header-card">
        <div>
          <h3 class="font-serif" style="margin:0;font-size:1.25rem;">📅 Histórico de Leitura — ${periodLabels[state.historyPeriod]}</h3>
          <p style="font-size:0.78rem;color:var(--text-muted);margin:0.25rem 0 0 0;">
            Acompanhe suas obras concluídas nos últimos 3 meses (padrão), no mês atual ou em todo o período.
          </p>
        </div>
        <div class="period-pills" role="group" aria-label="Filtrar histórico por período">
          <button type="button" class="period-pill ${state.historyPeriod === '3months' ? 'active' : ''}" data-action="set-history-period" data-period="3months">
            Últimos 3 Meses (${last3MonthsLoans.length})
          </button>
          <button type="button" class="period-pill ${state.historyPeriod === 'month' ? 'active' : ''}" data-action="set-history-period" data-period="month">
            Mês Atual
          </button>
          <button type="button" class="period-pill ${state.historyPeriod === 'all' ? 'active' : ''}" data-action="set-history-period" data-period="all">
            Todo o Histórico (${completedLoans.length})
          </button>
        </div>
      </div>

      <div class="history-summary-grid">
        <div class="stat-card">
          <span class="stat-label">Livros Concluídos</span>
          <span class="stat-value">${historyStats.totalBooks}</span>
          <span class="stat-sub">${periodLabels[state.historyPeriod]}</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Páginas Lidas no Período</span>
          <span class="stat-value" style="color:var(--amber-600);">${historyStats.totalPages.toLocaleString('pt-BR')}</span>
          <span class="stat-sub">Média ${historyStats.avgPages} págs/livro</span>
        </div>
        <div class="stat-card highlight">
          <span class="stat-label">Ritmo de Leitura</span>
          <span class="stat-value" style="color:var(--amber-900);">${historyStats.booksPerMonth}</span>
          <span class="stat-sub">livros / mês no período</span>
        </div>
      </div>

      ${
        filteredHistory.length === 0
          ? `<div class="card" style="text-align:center;padding:2.5rem;">
               <h4 class="font-serif" style="margin:0 0 0.4rem 0;">Nenhuma leitura concluída neste recorte</h4>
               <p style="font-size:0.82rem;color:var(--text-muted);margin:0;">Conclua e devolva um livro ativo ou altere o filtro para "Todo o Histórico".</p>
             </div>`
          : `<div class="grid-3">
               ${filteredHistory
                 .map((loan) => {
                   const book = state.books.find((b) => b.id === loan.bookId);
                   return `
                     <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;">
                       <div style="display:flex;gap:0.85rem;align-items:flex-start;">
                         <div style="width:60px;flex-shrink:0;border-radius:8px;overflow:hidden;">
                           ${renderBookCover({ title: loan.bookTitle, authorName: loan.bookAuthor, coverUrl: loan.bookCover, category: book?.category || 'Acervo' })}
                         </div>
                         <div style="min-width:0;">
                           <span style="display:inline-block;font-size:0.65rem;font-weight:800;background:#d1fae5;color:#065f46;padding:0.15rem 0.5rem;border-radius:999px;margin-bottom:0.3rem;">
                             ✓ Concluído em ${formatDateBr(loan.returnedAt || loan.borrowedAt)}
                           </span>
                           <h5 class="font-serif" style="margin:0;font-size:0.95rem;">${escapeHtml(loan.bookTitle)}</h5>
                           <div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(loan.bookAuthor)}</div>
                           <div class="font-mono" style="font-size:0.7rem;color:var(--text-muted);margin-top:0.25rem;">${loan.totalPages} páginas lidas</div>
                         </div>
                       </div>
                       ${
                         loan.personalNotes
                           ? `<p style="font-size:0.74rem;color:var(--text-secondary);font-style:italic;background:var(--bg-page);padding:0.55rem;border-radius:10px;margin:0.75rem 0 0 0;">"${escapeHtml(loan.personalNotes)}"</p>`
                           : ''
                       }
                       ${
                         book
                           ? `<div style="margin-top:0.85rem;padding-top:0.7rem;border-top:1px solid var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
                                <button type="button" class="btn-outline" style="padding:0.35rem 0.65rem;font-size:0.74rem;" data-action="open-reader" data-bookid="${escapeHtml(book.id)}">📖 Reler Obra</button>
                                <button type="button" style="background:none;border:none;color:var(--amber-700);font-weight:700;font-size:0.75rem;" data-action="open-book" data-bookid="${escapeHtml(book.id)}">Ver Obra →</button>
                              </div>`
                           : ''
                       }
                     </div>`;
                 })
                 .join('')}
             </div>`
      }
    `;
  } else if (state.profileTab === 'favorites') {
    tabBody =
      favBooks.length === 0
        ? `<div class="card" style="text-align:center;padding:2.5rem;"><p style="color:var(--text-muted);font-size:0.84rem;margin:0;">Sua lista de desejos está vazia. Clique em ♡ em qualquer livro do catálogo.</p></div>`
        : `<div class="books-grid">${favBooks.map(renderBookCardHtml).join('')}</div>`;
  } else if (state.profileTab === 'notes') {
    tabBody =
      loansWithNotes.length === 0
        ? `<div class="card" style="text-align:center;padding:2.5rem;"><p style="color:var(--text-muted);font-size:0.84rem;margin:0;">Nenhuma anotação salva ainda. Use "Marcador" ou o painel de anotações dentro do leitor.</p></div>`
        : `<div class="grid-2">${loansWithNotes
            .map(
              (loan) => `
                <div class="card" style="background:#fffbeb;">
                  <h4 class="font-serif" style="margin:0 0 0.2rem 0;">${escapeHtml(loan.bookTitle)}</h4>
                  <div style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.65rem;">${escapeHtml(loan.bookAuthor)} • Pág. ${loan.currentPage}/${loan.totalPages}</div>
                  <div style="background:#fff;padding:0.85rem;border-radius:12px;border:1px solid var(--amber-200);font-family:var(--font-serif);font-style:italic;font-size:0.85rem;">
                    "${escapeHtml(loan.personalNotes)}"
                  </div>
                </div>`
            )
            .join('')}</div>`;
  }

  return `
    <div class="card" style="display:flex;flex-wrap:wrap;gap:1.25rem;align-items:center;margin-bottom:1.5rem;">
      <img src="${escapeHtml(u.avatarUrl)}" alt="${escapeHtml(u.name)}" style="width:84px;height:84px;border-radius:18px;object-fit:cover;border:3px solid var(--amber-200);" />
      <div style="flex:1;min-width:220px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;">
          <h2 class="font-serif" style="margin:0;font-size:1.6rem;">${escapeHtml(u.name)}</h2>
          <span class="brand-badge">${u.role === 'admin' ? 'Administrador' : 'Leitor Oficial'}</span>
          <span class="brand-badge" style="background:${activeLoans.length >= 1 ? '#fef3c7' : '#d1fae5'};color:${activeLoans.length >= 1 ? '#92400e' : '#065f46'};">
            Limite de Empréstimo: ${activeLoans.length}/1 ativo
          </span>
        </div>
        <div class="font-mono" style="font-size:0.74rem;color:var(--text-muted);margin-top:0.2rem;">${escapeHtml(u.email)}</div>
        <p style="font-size:0.83rem;color:var(--text-secondary);margin:0.45rem 0 0.75rem 0;">${escapeHtml(u.bio || '')}</p>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          ${
            u.readingDna
              ? `<span class="brand-badge" style="padding:0.3rem 0.7rem;">✨ DNA: ${escapeHtml(u.readingDna.profileTitle)}</span>`
              : `<button type="button" class="btn-primary" style="padding:0.4rem 0.8rem;font-size:0.75rem;" data-action="open-quiz">Descobrir DNA Literário</button>`
          }
          <span class="brand-badge" style="background:#ffedd5;color:#9a3412;padding:0.3rem 0.7rem;">🔥 Sequência: 7 dias ativos</span>
        </div>
      </div>
    </div>

    ${
      primaryLoan && primaryBook
        ? `<div class="hero-banner" style="padding:1.5rem;margin-bottom:1.5rem;display:flex;flex-wrap:wrap;gap:1.25rem;align-items:center;">
             <div style="width:92px;flex-shrink:0;border-radius:12px;overflow:hidden;">
               ${renderBookCover(primaryBook)}
             </div>
             <div style="flex:1;min-width:220px;">
               <div class="hero-pill" style="margin-bottom:0.45rem;">📖 Retomar Leitura Imediata • Pág. ${primaryLoan.currentPage} de ${primaryLoan.totalPages}</div>
               <h3 class="font-serif" style="margin:0;font-size:1.45rem;">${escapeHtml(primaryLoan.bookTitle)}</h3>
               <p style="color:#d6d3d1;font-size:0.8rem;margin:0.2rem 0 0.75rem 0;">${escapeHtml(primaryLoan.bookAuthor)}</p>
               <div class="progress-track" style="max-width:440px;background:rgba(255,255,255,0.16);margin-bottom:0.85rem;">
                 <div class="progress-fill" style="width:${Math.round((primaryLoan.currentPage / primaryLoan.totalPages) * 100)}%;background:#fbbf24;"></div>
               </div>
               <button type="button" class="btn-primary" data-action="open-reader" data-bookid="${escapeHtml(primaryLoan.bookId)}">
                 Continuar Lendo Agora →
               </button>
             </div>
           </div>`
        : ''
    }

    <div class="stats-grid">
      <div class="stat-card">
        <span class="stat-label">Empréstimo Ativo</span>
        <span class="stat-value">${activeLoans.length}/1</span>
        <span class="stat-sub">Máx. 1 livro por vez</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Últimos 3 Meses</span>
        <span class="stat-value" style="color:var(--emerald-600);">${last3MonthsLoans.length}</span>
        <span class="stat-sub">Livros nos últimos 90 dias</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Páginas Lidas</span>
        <span class="stat-value" style="color:var(--amber-600);">${totalPagesRead.toLocaleString('pt-BR')}</span>
        <span class="stat-sub">Acumulado total</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Reservas na Fila</span>
        <span class="stat-value">${reservations.length}</span>
        <span class="stat-sub">Notificação ativa</span>
      </div>
      <div class="stat-card highlight">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="stat-label" style="color:var(--amber-900);">🎯 Meta ${new Date().getFullYear()}</span>
          <div style="display:flex;gap:0.25rem;">
            <button type="button" data-action="goal-delta" data-delta="-1" style="border:1px solid var(--amber-200);background:#fff;border-radius:5px;width:20px;height:20px;font-weight:700;">-</button>
            <button type="button" data-action="goal-delta" data-delta="1" style="border:1px solid var(--amber-200);background:#fff;border-radius:5px;width:20px;height:20px;font-weight:700;">+</button>
          </div>
        </div>
        <span class="stat-value" style="color:var(--amber-950);">${completedLoans.length} <span style="font-size:0.8rem;font-family:var(--font-sans);font-weight:500;">de ${goal}</span></span>
        <div class="progress-track" style="height:6px;margin-top:0.35rem;background:var(--amber-200);">
          <div class="progress-fill" style="width:${goalPct}%"></div>
        </div>
      </div>
    </div>

    <div class="sub-tabs" role="tablist">
      <button type="button" class="sub-tab ${state.profileTab === 'loans' ? 'active' : ''}" data-action="set-profile-tab" data-ptab="loans">
        Empréstimos Ativos (${activeLoans.length})
      </button>
      <button type="button" class="sub-tab ${state.profileTab === 'reservations' ? 'active' : ''}" data-action="set-profile-tab" data-ptab="reservations">
        Minhas Reservas (${reservations.length})
      </button>
      <button type="button" class="sub-tab ${state.profileTab === 'history' ? 'active' : ''}" data-action="set-profile-tab" data-ptab="history">
        Histórico (Últimos 3 Meses: ${last3MonthsLoans.length})
      </button>
      <button type="button" class="sub-tab ${state.profileTab === 'favorites' ? 'active' : ''}" data-action="set-profile-tab" data-ptab="favorites">
        Lista de Desejos (${favBooks.length})
      </button>
      <button type="button" class="sub-tab ${state.profileTab === 'notes' ? 'active' : ''}" data-action="set-profile-tab" data-ptab="notes">
        Anotações (${loansWithNotes.length})
      </button>
    </div>

    ${tabBody}
  `;
}

function renderAdminView() {
  if (!state.currentUser || state.currentUser.role !== 'admin') {
    return `
      <div class="card" style="text-align:center;padding:3rem 1.5rem;max-width:540px;margin:2rem auto;">
        <div style="font-size:2.5rem;margin-bottom:0.5rem;">🔐</div>
        <h2 class="font-serif" style="margin:0 0 0.5rem 0;">Área Restrita à Administração</h2>
        <p style="font-size:0.85rem;color:var(--text-muted);margin:0 0 1.25rem 0;">
          O login administrativo é separado do login de leitor. Informe a senha administrativa para gerenciar livros e o banco de dados.
        </p>
        <button type="button" class="btn-dark" data-action="open-auth" data-role="admin">
          Entrar no Painel Administrativo 🔐
        </button>
      </div>
    `;
  }

  const stats = calculateLibraryAnalytics(
    state.books,
    state.loans,
    state.reviews,
    state.users,
    state.reservations
  );

  const filteredBooks = state.books.filter(
    (b) =>
      b.title.toLowerCase().includes(state.adminSearch.toLowerCase()) ||
      b.authorName.toLowerCase().includes(state.adminSearch.toLowerCase()) ||
      b.category.toLowerCase().includes(state.adminSearch.toLowerCase()) ||
      b.isbn.includes(state.adminSearch)
  );

  let tabContent = '';
  if (state.adminTab === 'inventory') {
    tabContent = `
      <div class="card" style="margin-bottom:1rem;display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;justify-content:space-between;">
        <input type="text" id="admin-search-input" class="form-input" style="max-width:420px;" placeholder="Filtrar obras por título, autor, gênero ou ISBN..." value="${escapeHtml(state.adminSearch)}" />
        <div style="display:flex;gap:0.6rem;align-items:center;">
          <span style="font-size:0.78rem;color:var(--text-muted);">${filteredBooks.length} obras listadas</span>
          <button type="button" class="btn-primary" data-action="open-admin-book-modal">
            + Cadastrar Novo Livro no Site &amp; Banco
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Capa &amp; Obra</th>
                <th>Autor &amp; Categoria</th>
                <th>ISBN</th>
                <th style="text-align:center;">Livres / Total</th>
                <th style="text-align:center;">Status</th>
                <th style="text-align:right;">Ações</th>
              </tr>
            </thead>
            <tbody>
              ${filteredBooks
                .map((b) => {
                  const isEditing = state.editingBookId === b.id;
                  return `
                    <tr>
                      <td>
                        <div style="display:flex;gap:0.75rem;align-items:center;">
                          <div style="width:40px;flex-shrink:0;border-radius:6px;overflow:hidden;">
                            ${renderBookCover(b)}
                          </div>
                          <div>
                            <strong style="display:block;">${escapeHtml(b.title)}</strong>
                            <span style="font-size:0.7rem;color:var(--text-muted);">${b.pages} págs • ${b.publishedYear}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>${escapeHtml(b.authorName)}</strong>
                        <div style="font-size:0.72rem;color:var(--text-muted);">${escapeHtml(b.category)}</div>
                      </td>
                      <td class="font-mono" style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(b.isbn)}</td>
                      <td style="text-align:center;">
                        ${
                          isEditing
                            ? `<form data-action="save-book-stock" data-bookid="${escapeHtml(b.id)}" style="display:inline-flex;gap:0.25rem;align-items:center;">
                                 <input type="number" name="available" min="0" value="${b.availableCopies}" style="width:46px;padding:0.25rem;text-align:center;" />
                                 <span>/</span>
                                 <input type="number" name="total" min="1" value="${b.totalCopies}" style="width:46px;padding:0.25rem;text-align:center;" />
                                 <button type="submit" class="btn-dark" style="padding:0.25rem 0.5rem;font-size:0.72rem;">✓</button>
                               </form>`
                            : `<span class="font-mono"><strong>${b.availableCopies}</strong> / ${b.totalCopies}</span>`
                        }
                      </td>
                      <td style="text-align:center;">
                        <span class="brand-badge" style="background:${b.availableCopies > 0 ? '#d1fae5' : '#fef3c7'};color:${b.availableCopies > 0 ? '#065f46' : '#92400e'};">
                          ${b.availableCopies > 0 ? 'Disponível' : 'Esgotado'}
                        </span>
                      </td>
                      <td style="text-align:right;">
                        <button type="button" class="btn-outline" style="padding:0.3rem 0.55rem;font-size:0.72rem;" data-action="edit-book-stock" data-bookid="${escapeHtml(b.id)}">✎ Estoque</button>
                        <button type="button" class="btn-danger-outline" style="padding:0.3rem 0.55rem;font-size:0.72rem;" data-action="delete-book" data-bookid="${escapeHtml(b.id)}">🗑</button>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (state.adminTab === 'reports') {
    tabContent = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:0.75rem;">
        <div>
          <h3 class="font-serif" style="margin:0;">Relatório Executivo do Acervo</h3>
          <p style="font-size:0.78rem;color:var(--text-muted);margin:0.2rem 0 0 0;">Métricas em tempo real gravadas no banco de dados local.</p>
        </div>
        <div style="display:flex;gap:0.5rem;">
          <button type="button" class="btn-outline" data-action="export-db">⬇ Exportar Banco (JSON)</button>
          <button type="button" class="btn-dark" data-action="print-report">🖨 Imprimir</button>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:1.25rem;">
        <div class="card">
          <h4 class="font-serif" style="margin:0 0 0.85rem 0;">📈 Livros Mais Requisitados</h4>
          ${stats.mostReadBooks
            .map(
              (item, idx) => `
                <div style="display:flex;justify-content:space-between;padding:0.55rem 0.75rem;background:var(--bg-page);border-radius:10px;margin-bottom:0.45rem;font-size:0.8rem;">
                  <span><strong>${idx + 1}.</strong> ${escapeHtml(item.title)}</span>
                  <span class="font-mono">${item.loanCount} empréstimo(s)</span>
                </div>`
            )
            .join('')}
        </div>
        <div class="card">
          <h4 class="font-serif" style="margin:0 0 0.85rem 0;">🏷 Distribuição por Categoria</h4>
          ${stats.categoryDistribution
            .map((cat) => {
              const pct = Math.round((cat.count / Math.max(1, stats.totalBooks)) * 100);
              return `
                <div style="margin-bottom:0.65rem;">
                  <div style="display:flex;justify-content:space-between;font-size:0.76rem;margin-bottom:0.2rem;">
                    <span>${escapeHtml(cat.category)}</span>
                    <span class="font-mono">${cat.count} (${pct}%)</span>
                  </div>
                  <div class="progress-track" style="height:7px;"><div class="progress-fill" style="width:${pct}%"></div></div>
                </div>`;
            })
            .join('')}
        </div>
      </div>

      <div class="table-wrap">
        <div style="padding:1rem 1.25rem;border-bottom:1px solid var(--border);font-family:var(--font-serif);font-weight:700;">
          Auditoria de Empréstimos Ativos (Regra 1 por Leitor)
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr><th>Obra</th><th>Leitor</th><th>Progresso</th><th>Retirada</th></tr>
            </thead>
            <tbody>
              ${state.loans
                .filter((l) => l.status === 'active')
                .map(
                  (l) => `
                  <tr>
                    <td><strong>${escapeHtml(l.bookTitle)}</strong></td>
                    <td>${escapeHtml(l.userName)}</td>
                    <td class="font-mono">pág ${l.currentPage} / ${l.totalPages}</td>
                    <td>${formatDateBr(l.borrowedAt)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    tabContent = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
        <h3 class="font-serif" style="margin:0;">Autores Homologados (${state.authors.length})</h3>
        <button type="button" class="btn-primary" data-action="open-admin-author-modal">+ Adicionar Autor</button>
      </div>
      <div class="grid-3">
        ${state.authors
          .map(
            (a) => `
            <div class="card" style="display:flex;gap:0.85rem;align-items:flex-start;">
              <img src="${escapeHtml(a.avatarUrl)}" alt="${escapeHtml(a.name)}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;flex-shrink:0;" />
              <div>
                <strong style="display:block;font-size:0.88rem;">${escapeHtml(a.name)}</strong>
                <span style="font-size:0.72rem;color:var(--amber-700);font-weight:700;">${escapeHtml(a.country)}</span>
                <p style="font-size:0.74rem;color:var(--text-muted);margin:0.35rem 0 0 0;">${escapeHtml(a.bio)}</p>
              </div>
            </div>`
          )
          .join('')}
      </div>
    `;
  }

  return `
    <div class="admin-banner">
      <div>
        <div class="db-badge">🟢 Banco de Dados Ativo (${escapeHtml(BiblioDB.status)})</div>
        <h2 class="font-serif" style="font-size:1.75rem;margin:0.65rem 0 0.35rem 0;">Painel Administrativo da Biblioteca</h2>
        <p style="color:#d6d3d1;font-size:0.84rem;margin:0;max-width:560px;">
          Cadastre novos livros no site e no banco de dados em tempo real, controle cópias e audite empréstimos.
        </p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.65rem;">
        <button type="button" class="btn-primary" data-action="open-admin-book-modal">
          + Novo Livro no Acervo
        </button>
        <button type="button" class="btn-glass" data-action="open-admin-author-modal">
          + Novo Autor
        </button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <span class="stat-label">Títulos no Banco</span>
        <span class="stat-value">${stats.totalBooks}</span>
        <span class="stat-sub">${stats.totalCopies} cópias totais</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Cópias Livres</span>
        <span class="stat-value" style="color:var(--emerald-600);">${stats.totalAvailableCopies}</span>
        <span class="stat-sub">Disponíveis agora</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Empréstimos Ativos</span>
        <span class="stat-value" style="color:var(--amber-600);">${stats.activeLoansCount}</span>
        <span class="stat-sub">Máx. 1 por leitor</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Fila de Reservas</span>
        <span class="stat-value" style="color:var(--sky-600);">${stats.activeReservationsCount}</span>
        <span class="stat-sub">Aguardando devolução</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Leitores Ativos</span>
        <span class="stat-value">${stats.totalReaders}</span>
        <span class="stat-sub">Cadastrados</span>
      </div>
    </div>

    <div class="sub-tabs">
      <button type="button" class="sub-tab ${state.adminTab === 'inventory' ? 'active' : ''}" data-action="set-admin-tab" data-atab="inventory">
        Gestão de Inventário &amp; Cadastro (${state.books.length})
      </button>
      <button type="button" class="sub-tab ${state.adminTab === 'reports' ? 'active' : ''}" data-action="set-admin-tab" data-atab="reports">
        Relatórios &amp; Banco de Dados
      </button>
      <button type="button" class="sub-tab ${state.adminTab === 'authors' ? 'active' : ''}" data-action="set-admin-tab" data-atab="authors">
        Autores (${state.authors.length})
      </button>
    </div>

    ${tabContent}
  `;
}

// ==========================================
// 6. MODAL RENDERERS
// ==========================================
function renderModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  const m = state.modal;
  if (!m) {
    root.innerHTML = '';
    return;
  }

  // AUTH MODAL (SEPARATED READER VS ADMIN)
  if (m.type === 'auth') {
    const isAdminMode = m.role === 'admin';
    root.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Acesso BiblioVerse">
          <div class="modal-header">
            <div>
              <h3 class="font-serif" style="margin:0;font-size:1.25rem;">
                ${isAdminMode ? 'Acesso Administrativo Restrito 🔐' : 'Portal do Leitor — BiblioVerse'}
              </h3>
              <p style="margin:0.2rem 0 0 0;font-size:0.75rem;color:var(--text-muted);">
                ${isAdminMode ? 'Área exclusiva para adicionar livros ao banco de dados' : 'Entre para emprestar (máx. 1 por vez) e ver seu histórico'}
              </p>
            </div>
            <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="Fechar">✕</button>
          </div>
          <div class="modal-body">
            <div class="role-tabs">
              <button type="button" class="role-tab-btn ${!isAdminMode ? 'active-reader' : ''}" data-action="switch-auth-role" data-role="reader">
                📖 Sou Leitor (Normal)
              </button>
              <button type="button" class="role-tab-btn ${isAdminMode ? 'active-admin' : ''}" data-action="switch-auth-role" data-role="admin">
                🛡 Sou Admin 🔐
              </button>
            </div>

            ${m.error ? `<div class="alert-box alert-rose">${escapeHtml(m.error)}</div>` : ''}

            ${
              isAdminMode
                ? `<form data-action="submit-admin-login">
                     <div class="alert-box alert-amber">
                       <strong>Acesso Protegido:</strong> O painel administrativo permite cadastrar novos livros no acervo e gerenciar o banco de dados.
                       <div style="margin-top:0.35rem;font-size:0.74rem;">Senha padrão de demonstração: <code class="font-mono" style="background:#fff;padding:0.1rem 0.35rem;border-radius:5px;font-weight:700;">admin123</code></div>
                     </div>
                     <div class="form-group">
                       <label class="form-label" for="admin-pass-input">Senha Administrativa</label>
                       <input type="password" id="admin-pass-input" name="password" class="form-input" placeholder="Digite admin123" required autofocus />
                     </div>
                     <button type="submit" class="btn-dark" style="width:100%;">Desbloquear Painel Administrativo</button>
                   </form>`
                : `<div>
                     <div class="period-pills" style="margin-bottom:1rem;display:grid;grid-template-columns:repeat(3,1fr);">
                       <button type="button" class="period-pill ${m.authTab === 'demo' ? 'active' : ''}" data-action="switch-auth-tab" data-authtab="demo">Demo Rápido</button>
                       <button type="button" class="period-pill ${m.authTab === 'login' ? 'active' : ''}" data-action="switch-auth-tab" data-authtab="login">Entrar</button>
                       <button type="button" class="period-pill ${m.authTab === 'register' ? 'active' : ''}" data-action="switch-auth-tab" data-authtab="register">Cadastrar</button>
                     </div>
                     ${
                       m.authTab === 'demo'
                         ? `<div style="display:flex;flex-direction:column;gap:0.65rem;">
                              ${state.users
                                .filter((u) => u.role === 'reader')
                                .map(
                                  (u) => `
                                  <button type="button" class="card" style="padding:0.75rem 1rem;display:flex;align-items:center;gap:0.75rem;text-align:left;" data-action="switch-user-close" data-userid="${escapeHtml(u.id)}">
                                    <img src="${escapeHtml(u.avatarUrl)}" alt="" style="width:40px;height:40px;border-radius:50%;object-fit:cover;" />
                                    <div style="flex:1;">
                                      <strong style="display:block;font-size:0.86rem;">${escapeHtml(u.name)}</strong>
                                      <span style="font-size:0.72rem;color:var(--text-muted);">${escapeHtml(u.email)}</span>
                                    </div>
                                    <span class="brand-badge">Entrar →</span>
                                  </button>`
                                )
                                .join('')}
                            </div>`
                         : m.authTab === 'login'
                         ? `<form data-action="submit-reader-login">
                              <div class="form-group">
                                <label class="form-label">E-mail de Leitor</label>
                                <input type="email" name="email" class="form-input" placeholder="ana.leitora@biblioverse.com" required />
                              </div>
                              <button type="submit" class="btn-primary" style="width:100%;">Entrar como Leitor</button>
                            </form>`
                         : `<form data-action="submit-reader-register">
                              <div class="form-group">
                                <label class="form-label">Nome Completo</label>
                                <input type="text" name="name" class="form-input" placeholder="Ex: Maria Clara" required />
                              </div>
                              <div class="form-group">
                                <label class="form-label">E-mail</label>
                                <input type="email" name="email" class="form-input" placeholder="maria@email.com" required />
                              </div>
                              <div class="form-group">
                                <label class="form-label">Sobre suas leituras</label>
                                <input type="text" name="bio" class="form-input" placeholder="Gosto de romances e ficção científica..." />
                              </div>
                              <button type="submit" class="btn-primary" style="width:100%;">Criar Conta de Leitor</button>
                            </form>`
                     }
                   </div>`
            }
          </div>
        </div>
      </div>
    `;
    return;
  }

  // BOOK DETAILS MODAL (WITH 1-BOOK LIMIT RULE & REVIEWS)
  if (m.type === 'book') {
    const book = state.books.find((b) => b.id === m.bookId);
    if (!book) return;
    const author = state.authors.find((a) => a.id === book.authorId);
    const userId = state.currentUser ? state.currentUser.id : null;
    const activeLoan = userId
      ? state.loans.find((l) => l.bookId === book.id && l.userId === userId && l.status === 'active')
      : null;
    const otherActiveLoan = userId
      ? state.loans.find((l) => l.userId === userId && l.status === 'active' && l.bookId !== book.id)
      : null;
    const activeRes = userId
      ? state.reservations.find(
          (r) =>
            r.bookId === book.id &&
            r.userId === userId &&
            (r.status === 'waiting' || r.status === 'ready_for_loan')
        )
      : null;
    const bookReviews = state.reviews.filter((r) => r.bookId === book.id);
    const isAvailable = book.availableCopies > 0;

    let actionBlock = '';
    if (activeLoan) {
      actionBlock = `
        <div class="alert-box alert-emerald" style="margin:0;flex:1;">
          <strong>✓ Livro Emprestado Para Você (1/1 ativo)</strong>
          <div style="font-size:0.75rem;margin-top:0.2rem;">Progresso: pág ${activeLoan.currentPage} de ${activeLoan.totalPages}.</div>
        </div>
        <button type="button" class="btn-primary" data-action="open-reader" data-bookid="${escapeHtml(book.id)}">Continuar Lendo</button>`;
    } else if (activeRes) {
      actionBlock = `
        <div class="alert-box alert-amber" style="margin:0;flex:1;">
          <strong>${activeRes.status === 'ready_for_loan' ? '🎉 Reserva Liberada!' : `Reserva Ativa: ${activeRes.queuePosition}º da fila`}</strong>
        </div>
        ${
          activeRes.status === 'ready_for_loan'
            ? `<button type="button" class="btn-primary" data-action="claim-reservation" data-resid="${escapeHtml(activeRes.id)}">Retirar Empréstimo</button>`
            : `<button type="button" class="btn-outline" data-action="cancel-reservation" data-resid="${escapeHtml(activeRes.id)}">Cancelar Reserva</button>`
        }`;
    } else if (otherActiveLoan) {
      actionBlock = `
        <div class="alert-box alert-amber" style="margin:0;width:100%;">
          <strong>⚠ Regra do Acervo: Limite de 1 Livro Emprestado por Vez</strong>
          <p style="margin:0.35rem 0 0.75rem 0;font-size:0.78rem;">
            Você já está com <strong>"${escapeHtml(otherActiveLoan.bookTitle)}"</strong> em leitura ativa. Devolva o livro atual para pegar este agora, ou entre na fila de reserva.
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
            <button type="button" class="btn-primary" data-action="swap-loan" data-oldloanid="${escapeHtml(otherActiveLoan.id)}" data-newbookid="${escapeHtml(book.id)}">
              ↺ Devolver Atual e Pegar Este Agora
            </button>
            <button type="button" class="btn-outline" data-action="reserve-book" data-bookid="${escapeHtml(book.id)}">
              🔖 Reservar Este Exemplar
            </button>
          </div>
        </div>`;
    } else if (isAvailable) {
      actionBlock = `
        <button type="button" class="btn-primary" style="flex:1;" data-action="borrow-book" data-bookid="${escapeHtml(book.id)}">
          📖 Pegar Emprestado (Limite 1 por vez)
        </button>`;
    } else {
      actionBlock = `
        <button type="button" class="btn-dark" style="flex:1;" data-action="reserve-book" data-bookid="${escapeHtml(book.id)}">
          🔖 Entrar na Fila de Reserva
        </button>`;
    }

    root.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-card wide" role="dialog" aria-modal="true" aria-label="${escapeHtml(book.title)}">
          <div class="modal-header">
            <span class="brand-badge">${escapeHtml(book.category)}</span>
            <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="Fechar detalhes">✕</button>
          </div>
          <div class="modal-body">
            <div style="display:flex;flex-wrap:wrap;gap:1.5rem;align-items:flex-start;margin-bottom:1.5rem;">
              <div style="width:190px;margin:0 auto;flex-shrink:0;">
                <div style="border-radius:16px;overflow:hidden;box-shadow:var(--shadow-md);">
                  ${renderBookCover(book)}
                </div>
                <button type="button" class="btn-outline" style="width:100%;margin-top:0.75rem;" data-action="open-reader" data-bookid="${escapeHtml(book.id)}">
                  📖 Degustar Trecho Digital
                </button>
              </div>
              <div style="flex:1;min-width:250px;">
                <span class="brand-badge" style="background:${isAvailable ? '#d1fae5' : '#fef3c7'};color:${isAvailable ? '#065f46' : '#92400e'};margin-bottom:0.5rem;display:inline-block;">
                  ${isAvailable ? `${book.availableCopies} de ${book.totalCopies} exemplares livres` : 'Esgotado • Fila de Reserva'}
                </span>
                <h2 class="font-serif" style="margin:0 0 0.25rem 0;font-size:1.85rem;">${escapeHtml(book.title)}</h2>
                <p style="margin:0 0 0.75rem 0;font-size:0.95rem;color:var(--text-secondary);">por <strong style="color:var(--amber-800);">${escapeHtml(book.authorName)}</strong></p>
                <div style="font-size:0.82rem;margin-bottom:1rem;">
                  <span style="color:var(--amber-500);">★</span> <strong>${Number(book.rating).toFixed(1)}</strong> (${book.reviewCount} avaliações)
                </div>

                <div style="padding:0.9rem;border-radius:16px;background:var(--bg-page);border:1px solid var(--border);display:flex;flex-wrap:wrap;gap:0.65rem;align-items:center;margin-bottom:1rem;">
                  ${actionBlock}
                </div>

                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.6rem;font-size:0.76rem;">
                  <div class="stat-card" style="padding:0.65rem;">
                    <span class="stat-label">Publicação</span>
                    <strong>${book.publishedYear}</strong>
                  </div>
                  <div class="stat-card" style="padding:0.65rem;">
                    <span class="stat-label">Páginas</span>
                    <strong>${book.pages} págs</strong>
                  </div>
                  <div class="stat-card" style="padding:0.65rem;">
                    <span class="stat-label">ISBN</span>
                    <strong class="font-mono" style="font-size:0.7rem;">${escapeHtml(book.isbn)}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div style="margin-bottom:1.5rem;">
              <h4 style="font-size:0.75rem;text-transform:uppercase;color:var(--text-muted);margin:0 0 0.4rem 0;">Sinopse da Obra</h4>
              <p style="font-size:0.9rem;line-height:1.65;color:var(--text-secondary);margin:0;">${escapeHtml(book.synopsis)}</p>
            </div>

            ${
              author
                ? `<div class="alert-box alert-amber" style="display:flex;gap:0.85rem;align-items:center;">
                     <img src="${escapeHtml(author.avatarUrl)}" alt="${escapeHtml(author.name)}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;flex-shrink:0;" />
                     <div>
                       <strong style="font-size:0.85rem;">Sobre ${escapeHtml(author.name)} (${escapeHtml(author.country)})</strong>
                       <div style="font-size:0.76rem;margin-top:0.2rem;">${escapeHtml(author.bio)}</div>
                     </div>
                   </div>`
                : ''
            }

            <div style="padding-top:1.25rem;border-top:1px solid var(--border);">
              <h3 class="font-serif" style="margin:0 0 0.75rem 0;">Avaliações da Comunidade (${bookReviews.length})</h3>
              ${
                state.currentUser
                  ? `<form data-action="submit-review" data-bookid="${escapeHtml(book.id)}" class="card" style="background:var(--bg-page);margin-bottom:1rem;">
                       <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
                         <label class="form-label" style="margin:0;">Sua Nota</label>
                         <select name="rating" class="form-select" style="width:auto;padding:0.3rem 0.6rem;font-size:0.78rem;">
                           <option value="5">★★★★★ (5 estrelas)</option>
                           <option value="4">★★★★☆ (4 estrelas)</option>
                           <option value="3">★★★☆☆ (3 estrelas)</option>
                           <option value="2">★★☆☆☆ (2 estrelas)</option>
                           <option value="1">★☆☆☆☆ (1 estrela)</option>
                         </select>
                       </div>
                       <textarea name="comment" rows="2" class="form-textarea" placeholder="Escreva sua resenha sobre a obra..." required></textarea>
                       <div style="text-align:right;margin-top:0.5rem;">
                         <button type="submit" class="btn-dark" style="padding:0.45rem 0.9rem;font-size:0.76rem;">Publicar Avaliação</button>
                       </div>
                     </form>`
                  : ''
              }
              <div style="display:flex;flex-direction:column;gap:0.65rem;">
                ${bookReviews
                  .map(
                    (rev) => `
                    <div class="card" style="padding:0.9rem;background:var(--bg-page);">
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
                        <div style="display:flex;align-items:center;gap:0.5rem;">
                          <img src="${escapeHtml(rev.userAvatar)}" alt="" style="width:28px;height:28px;border-radius:50%;object-fit:cover;" />
                          <strong style="font-size:0.8rem;">${escapeHtml(rev.userName)}</strong>
                          <span style="color:var(--amber-500);font-size:0.76rem;">${'★'.repeat(rev.rating)}</span>
                        </div>
                        <button type="button" class="btn-outline" style="padding:0.25rem 0.55rem;font-size:0.72rem;" data-action="like-review" data-reviewid="${escapeHtml(rev.id)}">
                          👍 ${rev.likes}
                        </button>
                      </div>
                      <p style="margin:0;font-size:0.82rem;color:var(--text-secondary);">${escapeHtml(rev.comment)}</p>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // ADMIN ADD BOOK MODAL (WITH LIVE COVER PREVIEW)
  if (m.type === 'admin-book') {
    const f = m.form;
    root.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-card wide" role="dialog" aria-modal="true" aria-label="Cadastrar Novo Livro">
          <div class="modal-header">
            <div>
              <h3 class="font-serif" style="margin:0;font-size:1.3rem;">Cadastrar Novo Livro no Site &amp; Banco de Dados</h3>
              <span style="font-size:0.74rem;color:var(--emerald-700);font-weight:700;">🟢 Será salvo instantaneamente no IndexedDB e exibido no Catálogo</span>
            </div>
            <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="Fechar">✕</button>
          </div>
          <div class="modal-body">
            <form data-action="submit-admin-book" id="admin-book-form">
              <div class="admin-book-form-grid">
                <div>
                  <span class="form-label" style="text-align:center;">Prévia da Capa</span>
                  <div class="cover-preview-box" id="admin-cover-preview">
                    ${renderBookCover({
                      title: f.title || 'Novo Livro',
                      authorName: f.authorName || 'Autor',
                      coverUrl: f.coverUrl,
                      category: f.category,
                    })}
                  </div>
                </div>
                <div class="grid-2" style="gap:0.75rem;">
                  <div class="form-group">
                    <label class="form-label">Título da Obra *</label>
                    <input type="text" name="title" class="form-input" value="${escapeHtml(f.title)}" placeholder="Ex: Capitães da Areia" required />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Autor *</label>
                    <input type="text" name="authorName" class="form-input" value="${escapeHtml(f.authorName)}" placeholder="Ex: Jorge Amado" required />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Categoria / Gênero</label>
                    <select name="category" class="form-select">
                      ${INITIAL_CATEGORIES.map(
                        (c) => `<option value="${escapeHtml(c.name)}" ${f.category === c.name ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
                      ).join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">ISBN</label>
                    <input type="text" name="isbn" class="form-input font-mono" value="${escapeHtml(f.isbn)}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Ano</label>
                    <input type="number" name="year" class="form-input" value="${f.year}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Páginas</label>
                    <input type="number" name="pages" class="form-input" value="${f.pages}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Cópias (Estoque)</label>
                    <input type="number" name="totalCopies" min="1" class="form-input" value="${f.totalCopies}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">URL da Capa Original</label>
                    <input type="url" name="coverUrl" id="admin-cover-url-input" class="form-input font-mono" value="${escapeHtml(f.coverUrl)}" />
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Tags (separadas por vírgula)</label>
                <input type="text" name="tags" class="form-input" value="${escapeHtml(f.tags)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Sinopse Completa *</label>
                <textarea name="synopsis" rows="3" class="form-textarea" placeholder="Descreva a obra..." required>${escapeHtml(f.synopsis)}</textarea>
              </div>
              <div class="form-group">
                <label class="form-label">Trecho de Degustação (Leitor Digital)</label>
                <textarea name="excerpt" rows="3" class="form-textarea">${escapeHtml(f.excerpt)}</textarea>
              </div>
              <div style="display:flex;justify-content:flex-end;gap:0.65rem;padding-top:0.75rem;border-top:1px solid var(--border);">
                <button type="button" class="btn-outline" data-action="close-modal">Cancelar</button>
                <button type="submit" class="btn-primary">Salvar no Banco &amp; Publicar Livro</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // ADMIN ADD AUTHOR MODAL
  if (m.type === 'admin-author') {
    root.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Cadastrar Autor">
          <div class="modal-header">
            <h3 class="font-serif" style="margin:0;">Cadastrar Novo Autor</h3>
            <button type="button" class="modal-close-btn" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body">
            <form data-action="submit-admin-author">
              <div class="form-group">
                <label class="form-label">Nome Completo *</label>
                <input type="text" name="name" class="form-input" placeholder="Ex: Lygia Fagundes Telles" required />
              </div>
              <div class="form-group">
                <label class="form-label">País de Origem</label>
                <input type="text" name="country" class="form-input" value="Brasil" required />
              </div>
              <div class="form-group">
                <label class="form-label">URL da Foto</label>
                <input type="url" name="avatarUrl" class="form-input font-mono" value="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400" />
              </div>
              <div class="form-group">
                <label class="form-label">Biografia *</label>
                <textarea name="bio" rows="3" class="form-textarea" required></textarea>
              </div>
              <div style="display:flex;justify-content:flex-end;gap:0.5rem;">
                <button type="button" class="btn-outline" data-action="close-modal">Cancelar</button>
                <button type="submit" class="btn-primary">Cadastrar Autor</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // READER MODAL
  if (m.type === 'reader') {
    const book = state.books.find((b) => b.id === m.bookId);
    if (!book) return;
    const totalPages = book.pages || 250;
    const readerData = getBookReaderData(book.id, book.title, book.authorName, totalPages);
    const chapters = readerData.chapters;
    const activeChapter =
      chapters.find((c) => m.page >= c.startPage && m.page <= c.endPage) || chapters[0];
    const pct = Math.min(100, Math.round((m.page / totalPages) * 100));
    const currentLoan = state.currentUser
      ? state.loans.find((l) => l.bookId === book.id && l.userId === state.currentUser.id && l.status === 'active')
      : null;

    root.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-card reader-shell" role="dialog" aria-modal="true" aria-label="Leitor Digital ${escapeHtml(book.title)}">
          <div class="modal-header" style="padding:0.75rem 1.25rem;">
            <div style="min-width:0;">
              <strong class="font-serif" style="font-size:1rem;display:block;">${escapeHtml(book.title)}</strong>
              <span style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(book.authorName)} • ${escapeHtml(activeChapter.title)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">
              <button type="button" class="btn-outline" style="padding:0.35rem 0.6rem;font-size:0.74rem;" data-action="reader-toggle-toc">☰ Capítulos</button>
              <button type="button" class="btn-outline" style="padding:0.35rem 0.6rem;font-size:0.74rem;" data-action="reader-speak">
                ${m.speaking ? '🔇 Parar' : '🔊 Ouvir'}
              </button>
              <button type="button" class="btn-outline" style="padding:0.35rem 0.55rem;font-size:0.74rem;" data-action="reader-theme" data-theme="light">☀</button>
              <button type="button" class="btn-outline" style="padding:0.35rem 0.55rem;font-size:0.74rem;" data-action="reader-theme" data-theme="sepia">☕</button>
              <button type="button" class="btn-outline" style="padding:0.35rem 0.55rem;font-size:0.74rem;" data-action="reader-theme" data-theme="dark">🌙</button>
              <button type="button" class="btn-outline" style="padding:0.35rem 0.5rem;font-size:0.74rem;" data-action="reader-font" data-delta="-2">A-</button>
              <button type="button" class="btn-outline" style="padding:0.35rem 0.5rem;font-size:0.74rem;" data-action="reader-font" data-delta="2">A+</button>
              ${
                currentLoan
                  ? `<button type="button" class="btn-primary" style="padding:0.35rem 0.65rem;font-size:0.74rem;" data-action="reader-save-bookmark">🔖 Marcar pág. ${m.page}</button>`
                  : ''
              }
              <button type="button" class="modal-close-btn" data-action="close-modal">✕</button>
            </div>
          </div>
          <div class="modal-body reader-body theme-${m.theme}" style="position:relative;">
            ${
              m.tocOpen
                ? `<div class="card" style="margin-bottom:1rem;color:var(--text-main);">
                     <strong style="display:block;margin-bottom:0.5rem;">Sumário</strong>
                     ${chapters
                       .map(
                         (ch) => `
                         <button type="button" class="dropdown-item" data-action="reader-jump" data-page="${ch.startPage}">
                           <span>Cap. ${ch.number}: ${escapeHtml(ch.title)}</span>
                           <span class="font-mono">pág. ${ch.startPage}</span>
                         </button>`
                       )
                       .join('')}
                   </div>`
                : ''
            }
            <div class="reader-prose" style="font-size:${m.fontSize}px;font-family:${m.fontFamily === 'serif' ? 'var(--font-serif)' : 'var(--font-sans)'};">
              <div style="text-align:center;padding-bottom:1rem;margin-bottom:1.5rem;border-bottom:1px solid rgba(128,128,128,0.2);">
                <div class="font-mono" style="font-size:0.7rem;opacity:0.65;">Capítulo ${activeChapter.number} • Páginas ${activeChapter.startPage}–${activeChapter.endPage}</div>
                <h2 class="font-serif" style="margin:0.4rem 0 0 0;">${escapeHtml(activeChapter.title)}</h2>
              </div>
              ${activeChapter.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
              <div style="display:flex;justify-content:space-between;align-items:center;padding-top:1.5rem;margin-top:2rem;border-top:1px solid rgba(128,128,128,0.2);">
                <button type="button" class="btn-outline" data-action="reader-prev" ${m.page <= 1 ? 'disabled' : ''}>← Anterior</button>
                <span class="font-mono" style="font-size:0.78rem;">Página ${m.page} de ${totalPages} (${pct}%)</span>
                <button type="button" class="btn-primary" data-action="reader-next" ${m.page >= totalPages ? 'disabled' : ''}>Próxima →</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // SELF ASSESSMENT QUIZ MODAL
  if (m.type === 'quiz') {
    root.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-card wide" role="dialog" aria-modal="true" aria-label="Autoavaliação DNA Literário">
          <div class="modal-header">
            <div>
              <h3 class="font-serif" style="margin:0;">✨ Autoavaliação — Seu DNA Literário</h3>
              <span style="font-size:0.74rem;color:var(--text-muted);">${m.completed ? 'Perfil gerado com sucesso' : `Passo ${m.step} de 3`}</span>
            </div>
            <button type="button" class="modal-close-btn" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body">
            ${
              !m.completed
                ? m.step === 1
                  ? `<h4 class="font-serif" style="margin:0 0 0.75rem 0;">Quais gêneros você prefere?</h4>
                     <div class="grid-3">
                       ${INITIAL_CATEGORIES.map((c) => {
                         const sel = m.genres.includes(c.name);
                         return `<button type="button" class="card" style="padding:0.75rem;text-align:left;border-color:${sel ? 'var(--amber-600)' : 'var(--border)'};background:${sel ? 'var(--amber-50)' : '#fff'};" data-action="quiz-toggle-genre" data-genre="${escapeHtml(c.name)}">
                                   <strong style="font-size:0.8rem;">${sel ? '✓ ' : ''}${escapeHtml(c.name)}</strong>
                                 </button>`;
                       }).join('')}
                     </div>`
                  : m.step === 2
                  ? `<h4 class="font-serif" style="margin:0 0 0.75rem 0;">Qual extensão de livro prefere?</h4>
                     <div class="grid-2">
                       ${[
                         { id: 'curto', label: 'Curto (até 200 págs)' },
                         { id: 'medio', label: 'Médio (200–400 págs)' },
                         { id: 'longo', label: 'Épico (+400 págs)' },
                         { id: 'qualquer', label: 'Qualquer extensão' },
                       ]
                         .map(
                           (o) => `
                           <button type="button" class="card" style="padding:0.9rem;text-align:left;border-color:${m.length === o.id ? 'var(--amber-600)' : 'var(--border)'};background:${m.length === o.id ? 'var(--amber-50)' : '#fff'};" data-action="quiz-set-length" data-val="${o.id}">
                             <strong>${o.label}</strong>
                           </button>`
                         )
                         .join('')}
                     </div>`
                  : `<h4 class="font-serif" style="margin:0 0 0.75rem 0;">Qual atmosfera busca na leitura?</h4>
                     <div class="grid-2">
                       ${[
                         { id: 'profundo', label: 'Profundo & Existencial' },
                         { id: 'inspirador', label: 'Inspirador & Transformador' },
                         { id: 'intrigante', label: 'Intrigante & Misterioso' },
                         { id: 'aventura', label: 'Aventura & Mundos Novos' },
                       ]
                         .map(
                           (o) => `
                           <button type="button" class="card" style="padding:0.9rem;text-align:left;border-color:${m.mood === o.id ? 'var(--amber-600)' : 'var(--border)'};background:${m.mood === o.id ? 'var(--amber-50)' : '#fff'};" data-action="quiz-set-mood" data-val="${o.id}">
                             <strong>${o.label}</strong>
                           </button>`
                         )
                         .join('')}
                     </div>`
                : `<div class="alert-box alert-amber" style="text-align:center;">
                     <strong style="font-size:1.15rem;" class="font-serif">${escapeHtml(m.bestMatch.book.title)}</strong>
                     <div style="margin-top:0.25rem;">${m.bestMatch.score}% de afinidade com o seu perfil!</div>
                   </div>
                   <div style="display:flex;justify-content:flex-end;gap:0.5rem;">
                     <button type="button" class="btn-primary" data-action="open-book" data-bookid="${escapeHtml(m.bestMatch.book.id)}">Ver Livro Recomendado</button>
                   </div>`
            }
            ${
              !m.completed
                ? `<div style="display:flex;justify-content:space-between;margin-top:1.5rem;padding-top:1rem;border-top:1px solid var(--border);">
                     ${m.step > 1 ? `<button type="button" class="btn-outline" data-action="quiz-prev">← Voltar</button>` : '<span></span>'}
                     ${
                       m.step < 3
                         ? `<button type="button" class="btn-primary" data-action="quiz-next">Próximo →</button>`
                         : `<button type="button" class="btn-dark" data-action="quiz-finish">Gerar Meu DNA Literário ✨</button>`
                     }
                   </div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
    return;
  }

  // ADVANCED SEARCH DRAWER
  if (m.type === 'advanced-search') {
    const matchCount = filterAndSearchBooks(state.books, state.filters).length;
    root.innerHTML = `
      <div class="drawer-backdrop" data-action="close-modal-backdrop">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Busca Avançada">
          <div class="modal-header">
            <h3 class="font-serif" style="margin:0;">⚙ Busca Avançada</h3>
            <button type="button" class="modal-close-btn" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Palavra-chave</label>
              <input type="text" id="adv-search-term" class="form-input" value="${escapeHtml(state.filters.searchTerm)}" placeholder="Título, autor, ISBN..." />
            </div>
            <div class="form-group">
              <label class="form-label">Disponibilidade</label>
              <select id="adv-search-avail" class="form-select">
                <option value="all" ${state.filters.availability === 'all' ? 'selected' : ''}>Todos</option>
                <option value="available" ${state.filters.availability === 'available' ? 'selected' : ''}>Disponíveis Agora</option>
                <option value="reserved" ${state.filters.availability === 'reserved' ? 'selected' : ''}>Para Reserva</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Ordenar Por</label>
              <select id="adv-search-sort" class="form-select">
                <option value="popularity" ${state.filters.sortBy === 'popularity' ? 'selected' : ''}>Mais Populares</option>
                <option value="rating" ${state.filters.sortBy === 'rating' ? 'selected' : ''}>Maior Nota</option>
                <option value="title_asc" ${state.filters.sortBy === 'title_asc' ? 'selected' : ''}>Título (A-Z)</option>
                <option value="year_desc" ${state.filters.sortBy === 'year_desc' ? 'selected' : ''}>Mais Recentes</option>
              </select>
            </div>
            <button type="button" class="btn-primary" style="width:100%;margin-top:0.5rem;" data-action="close-modal">
              Ver ${matchCount} Livro(s)
            </button>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // NOTIFICATIONS DRAWER
  if (m.type === 'notifications') {
    const userNotifs = state.notifications.filter(
      (n) => !state.currentUser || n.userId === state.currentUser.id
    );
    root.innerHTML = `
      <div class="drawer-backdrop" data-action="close-modal-backdrop">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Notificações">
          <div class="modal-header">
            <h3 class="font-serif" style="margin:0;">🔔 Central de Avisos</h3>
            <button type="button" class="modal-close-btn" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body">
            ${
              userNotifs.length === 0
                ? '<p style="font-size:0.82rem;color:var(--text-muted);">Sem notificações no momento.</p>'
                : userNotifs
                    .map(
                      (n) => `
                      <div class="card" style="margin-bottom:0.65rem;padding:0.85rem;${n.isRead ? 'opacity:0.65;' : 'border-color:var(--amber-400);'}">
                        <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:0.25rem;">
                          <strong>${escapeHtml(n.title)}</strong>
                          <span style="color:var(--text-muted);font-size:0.7rem;">${formatDateBr(n.createdAt)}</span>
                        </div>
                        <p style="margin:0;font-size:0.76rem;color:var(--text-secondary);">${escapeHtml(n.message)}</p>
                      </div>`
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;
    return;
  }

  // EMAIL INBOX MODAL
  if (m.type === 'emails') {
    const userEmails = state.currentUser
      ? state.sentEmails.filter((e) => e.toEmail === state.currentUser.email)
      : state.sentEmails;
    const active = userEmails.find((e) => e.id === m.selectedId) || userEmails[0] || null;
    root.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-card wide" role="dialog" aria-modal="true" aria-label="E-mails da Biblioteca">
          <div class="modal-header">
            <h3 class="font-serif" style="margin:0;">✉ Notificações por E-mail</h3>
            <button type="button" class="modal-close-btn" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body">
            ${
              userEmails.length === 0
                ? '<p style="font-size:0.82rem;color:var(--text-muted);">Nenhum e-mail enviado ainda.</p>'
                : `<div class="grid-2">
                     <div style="display:flex;flex-direction:column;gap:0.45rem;">
                       ${userEmails
                         .map(
                           (e) => `
                           <button type="button" class="card" style="text-align:left;padding:0.7rem;${active && active.id === e.id ? 'border-color:var(--amber-600);background:var(--amber-50);' : ''}" data-action="select-email" data-emailid="${escapeHtml(e.id)}">
                             <strong style="font-size:0.78rem;display:block;">${escapeHtml(e.subject)}</strong>
                             <span style="font-size:0.7rem;color:var(--text-muted);">${formatDateBr(e.sentAt)}</span>
                           </button>`
                         )
                         .join('')}
                     </div>
                     <div class="card">${active ? active.bodyHtml : ''}</div>
                   </div>`
            }
          </div>
        </div>
      </div>
    `;
  }
}

function renderMainContent() {
  const main = document.getElementById('main-content');
  if (!main) return;
  if (state.tab === 'catalog') main.innerHTML = renderCatalogView();
  else if (state.tab === 'feed') main.innerHTML = renderFeedView();
  else if (state.tab === 'profile') main.innerHTML = renderProfileView();
  else if (state.tab === 'admin') main.innerHTML = renderAdminView();
}

function renderApp() {
  renderNavbarState();
  renderMainContent();
  renderModal();
}

// ==========================================
// 7. EVENT DELEGATION & BOOTSTRAP
// ==========================================
function bindEvents() {
  const quickInput = document.getElementById('quick-search-input');
  const suggestionsBox = document.getElementById('quick-suggestions');

  if (quickInput) {
    quickInput.addEventListener('input', (e) => {
      state.quickSearch = e.target.value;
      renderMainContent();
      const term = state.quickSearch.trim().toLowerCase();
      if (!term || !suggestionsBox) {
        if (suggestionsBox) suggestionsBox.classList.add('hidden');
        return;
      }
      const matches = state.books
        .filter(
          (b) =>
            b.title.toLowerCase().includes(term) ||
            b.authorName.toLowerCase().includes(term)
        )
        .slice(0, 4);
      if (matches.length === 0) {
        suggestionsBox.classList.add('hidden');
        return;
      }
      suggestionsBox.innerHTML = `
        <div class="quick-suggestions-head">Resultados Rápidos</div>
        ${matches
          .map(
            (b) => `
            <button type="button" class="quick-suggestion-item" data-action="pick-suggestion" data-bookid="${escapeHtml(b.id)}">
              <img src="${escapeHtml(b.coverUrl)}" alt="" class="quick-suggestion-img" referrerpolicy="no-referrer" />
              <div style="min-width:0;flex:1;">
                <strong style="display:block;font-size:0.8rem;">${escapeHtml(b.title)}</strong>
                <span style="font-size:0.72rem;color:var(--text-muted);">${escapeHtml(b.authorName)}</span>
              </div>
            </button>`
          )
          .join('')}
      `;
      suggestionsBox.classList.remove('hidden');
    });

    quickInput.addEventListener('blur', () => {
      setTimeout(() => suggestionsBox && suggestionsBox.classList.add('hidden'), 180);
    });
  }

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'admin-search-input') {
      state.adminSearch = t.value;
      renderMainContent();
      const refocused = document.getElementById('admin-search-input');
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    } else if (t.id === 'adv-search-term') {
      state.filters.searchTerm = t.value;
      renderMainContent();
    } else if (t.id === 'admin-cover-url-input') {
      const preview = document.getElementById('admin-cover-preview');
      if (preview && state.modal && state.modal.type === 'admin-book') {
        state.modal.form.coverUrl = t.value;
        preview.innerHTML = renderBookCover({
          title: state.modal.form.title || 'Novo Livro',
          authorName: state.modal.form.authorName || 'Autor',
          coverUrl: t.value,
          category: state.modal.form.category,
        });
      }
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'adv-search-avail') {
      state.filters.availability = t.value;
      renderApp();
    } else if (t.id === 'adv-search-sort') {
      state.filters.sortBy = t.value;
      renderApp();
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target;
    const action = form.dataset.action;
    if (!action) return;
    e.preventDefault();
    const fd = new FormData(form);

    if (action === 'submit-admin-login') {
      const pw = fd.get('password');
      if (!verifyAdminPassword(pw)) {
        state.modal.error = 'Senha administrativa incorreta. Tente "admin123".';
        renderModal();
        return;
      }
      const adminUser = state.users.find((u) => u.role === 'admin');
      if (adminUser) {
        state.currentUser = adminUser;
      }
      state.modal = null;
      state.tab = 'admin';
      pendingAdminRedirect = false;
      showToast('Acesso Admin Liberado!', 'Bem-vinda ao painel administrativo.');
      persistAll();
      renderApp();
    } else if (action === 'submit-reader-login') {
      const email = String(fd.get('email') || '').trim().toLowerCase();
      const found = state.users.find((u) => u.email.toLowerCase() === email && u.role === 'reader');
      if (!found) {
        state.modal.error = 'Leitor não encontrado. Use um perfil demo ou cadastre-se.';
        renderModal();
        return;
      }
      state.currentUser = found;
      state.modal = null;
      if (state.tab === 'admin') state.tab = 'catalog';
      persistAll();
      renderApp();
    } else if (action === 'submit-reader-register') {
      const name = String(fd.get('name') || '').trim();
      const email = String(fd.get('email') || '').trim();
      const bio = String(fd.get('bio') || '').trim();
      if (!name || !email) return;
      const newUser = {
        id: `user-${Date.now()}`,
        name,
        email,
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
        role: 'reader',
        bio: bio || 'Leitor oficial da BiblioVerse.',
        favoriteBookIds: [],
        joinedAt: new Date().toISOString(),
      };
      state.users = [newUser, ...state.users];
      state.currentUser = newUser;
      state.modal = null;
      state.tab = 'catalog';
      showToast('Bem-vindo(a)!', `Conta de leitor criada para ${name}.`);
      persistAll();
      renderApp();
    } else if (action === 'submit-admin-book') {
      handleAddBookFromAdmin({
        title: String(fd.get('title') || ''),
        authorName: String(fd.get('authorName') || ''),
        category: String(fd.get('category') || 'Clássicos da Literatura'),
        isbn: String(fd.get('isbn') || ''),
        year: String(fd.get('year') || '2026'),
        pages: String(fd.get('pages') || '240'),
        totalCopies: String(fd.get('totalCopies') || '3'),
        coverUrl: String(fd.get('coverUrl') || ''),
        tags: String(fd.get('tags') || ''),
        synopsis: String(fd.get('synopsis') || ''),
        excerpt: String(fd.get('excerpt') || ''),
      });
    } else if (action === 'submit-admin-author') {
      handleAddAuthorFromAdmin({
        name: String(fd.get('name') || ''),
        country: String(fd.get('country') || 'Brasil'),
        avatarUrl: String(fd.get('avatarUrl') || ''),
        bio: String(fd.get('bio') || ''),
      });
    } else if (action === 'save-book-stock') {
      const bookId = form.dataset.bookid;
      const available = parseInt(String(fd.get('available')), 10) || 0;
      const total = Math.max(1, parseInt(String(fd.get('total')), 10) || 1);
      state.books = state.books.map((b) =>
        b.id === bookId ? { ...b, availableCopies: Math.min(total, Math.max(0, available)), totalCopies: total } : b
      );
      state.editingBookId = null;
      persistAll();
      renderApp();
    } else if (action === 'save-loan-progress') {
      const loanId = form.dataset.loanid;
      handleUpdateProgress(loanId, fd.get('page'), String(fd.get('notes') || ''));
      state.editingLoanId = null;
      renderApp();
    } else if (action === 'submit-review') {
      handleAddReview(form.dataset.bookid, fd.get('rating'), String(fd.get('comment') || ''));
    }
  });

  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) {
      if (state.userMenuOpen && !e.target.closest('#auth-controls')) {
        state.userMenuOpen = false;
        renderNavbarState();
      }
      return;
    }

    const action = target.dataset.action;

    if (action === 'close-modal-backdrop') {
      if (e.target === target) {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        state.modal = null;
        renderModal();
      }
      return;
    }

    if (action === 'close-modal') {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      state.modal = null;
      renderModal();
      return;
    }

    // Prevent card container open-book when clicking nested buttons
    if (action !== 'open-book') {
      e.stopPropagation();
    }

    if (action === 'nav-tab') {
      switchTab(target.dataset.tab);
    } else if (action === 'open-auth') {
      openAuthModal(target.dataset.role || 'reader');
    } else if (action === 'switch-auth-role') {
      state.modal.role = target.dataset.role;
      state.modal.error = '';
      renderModal();
    } else if (action === 'switch-auth-tab') {
      state.modal.authTab = target.dataset.authtab;
      state.modal.error = '';
      renderModal();
    } else if (action === 'toggle-user-menu') {
      state.userMenuOpen = !state.userMenuOpen;
      renderNavbarState();
    } else if (action === 'switch-user' || action === 'switch-user-close') {
      const u = state.users.find((x) => x.id === target.dataset.userid);
      if (u) {
        state.currentUser = u;
        state.userMenuOpen = false;
        if (u.role !== 'admin' && state.tab === 'admin') state.tab = 'catalog';
        if (action === 'switch-user-close') state.modal = null;
        persistAll();
        renderApp();
      }
    } else if (action === 'logout') {
      state.currentUser = null;
      state.userMenuOpen = false;
      if (state.tab === 'admin') state.tab = 'catalog';
      persistAll();
      renderApp();
    } else if (action === 'set-category') {
      state.filters.category = target.dataset.category;
      renderMainContent();
    } else if (action === 'reset-filters') {
      state.quickSearch = '';
      state.filters = { searchTerm: '', category: 'all', availability: 'all', minRating: 0, sortBy: 'popularity' };
      if (quickInput) quickInput.value = '';
      renderMainContent();
    } else if (action === 'scroll-catalog') {
      const el = document.getElementById('catalog-grid');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else if (action === 'open-book' || action === 'pick-suggestion') {
      state.modal = { type: 'book', bookId: target.dataset.bookid };
      if (suggestionsBox) suggestionsBox.classList.add('hidden');
      renderModal();
    } else if (action === 'borrow-book') {
      handleBorrowBook(target.dataset.bookid);
    } else if (action === 'swap-loan') {
      handleReturnBook(target.dataset.oldloanid);
      handleBorrowBook(target.dataset.newbookid);
    } else if (action === 'return-book') {
      handleReturnBook(target.dataset.loanid);
    } else if (action === 'reserve-book') {
      handleReserveBook(target.dataset.bookid);
    } else if (action === 'claim-reservation') {
      handleClaimReservedLoan(target.dataset.resid);
    } else if (action === 'cancel-reservation') {
      handleCancelReservation(target.dataset.resid);
    } else if (action === 'toggle-fav') {
      handleToggleFavorite(target.dataset.bookid);
    } else if (action === 'like-review') {
      handleToggleLikeReview(target.dataset.reviewid);
    } else if (action === 'set-profile-tab') {
      state.profileTab = target.dataset.ptab;
      renderMainContent();
    } else if (action === 'set-history-period') {
      state.historyPeriod = target.dataset.period;
      renderMainContent();
    } else if (action === 'goal-delta' && state.currentUser) {
      const delta = parseInt(target.dataset.delta, 10) || 0;
      const next = Math.max(1, getUserReadingGoal(state.currentUser.id) + delta);
      saveUserReadingGoal(state.currentUser.id, next);
      renderMainContent();
    } else if (action === 'edit-loan') {
      state.editingLoanId = target.dataset.loanid;
      renderMainContent();
    } else if (action === 'cancel-edit-loan') {
      state.editingLoanId = null;
      renderMainContent();
    } else if (action === 'set-admin-tab') {
      state.adminTab = target.dataset.atab;
      renderMainContent();
    } else if (action === 'open-admin-book-modal') {
      state.modal = {
        type: 'admin-book',
        form: {
          title: '',
          authorName: '',
          category: 'Clássicos da Literatura',
          isbn: `978-85${Math.floor(1000000 + Math.random() * 9000000)}`,
          year: 2026,
          pages: 240,
          totalCopies: 3,
          coverUrl: 'https://covers.openlibrary.org/b/id/7414780-L.jpg',
          tags: 'literatura, novidade, acervo',
          synopsis: '',
          excerpt: 'CAPÍTULO 1\n\nEra uma vez...',
        },
      };
      renderModal();
    } else if (action === 'open-admin-author-modal') {
      state.modal = { type: 'admin-author' };
      renderModal();
    } else if (action === 'edit-book-stock') {
      state.editingBookId = state.editingBookId === target.dataset.bookid ? null : target.dataset.bookid;
      renderMainContent();
    } else if (action === 'delete-book') {
      const b = state.books.find((x) => x.id === target.dataset.bookid);
      if (b) {
        state.books = state.books.filter((x) => x.id !== b.id);
        showToast('Livro Removido', `"${b.title}" foi removido do banco de dados.`);
        persistAll();
        renderMainContent();
      }
    } else if (action === 'export-db') {
      handleExportDatabase();
    } else if (action === 'print-report') {
      window.print();
    } else if (action === 'open-advanced-search') {
      state.modal = { type: 'advanced-search' };
      renderModal();
    } else if (action === 'open-notifications') {
      state.modal = { type: 'notifications', filter: 'all' };
      renderModal();
    } else if (action === 'open-emails') {
      state.modal = { type: 'emails', selectedId: null };
      renderModal();
    } else if (action === 'select-email') {
      state.modal.selectedId = target.dataset.emailid;
      renderModal();
    } else if (action === 'toggle-push') {
      state.pushEnabled = !state.pushEnabled;
      persistAll();
      renderNavbarState();
    } else if (action === 'open-reader') {
      const book = state.books.find((b) => b.id === target.dataset.bookid);
      if (!book) return;
      const loan = state.currentUser
        ? state.loans.find((l) => l.bookId === book.id && l.userId === state.currentUser.id && l.status === 'active')
        : null;
      state.modal = {
        type: 'reader',
        bookId: book.id,
        loanId: loan ? loan.id : null,
        page: loan && loan.currentPage > 0 ? loan.currentPage : 1,
        theme: 'sepia',
        fontSize: 18,
        fontFamily: 'serif',
        tocOpen: false,
        speaking: false,
      };
      renderModal();
    } else if (action === 'reader-toggle-toc') {
      state.modal.tocOpen = !state.modal.tocOpen;
      renderModal();
    } else if (action === 'reader-theme') {
      state.modal.theme = target.dataset.theme;
      renderModal();
    } else if (action === 'reader-font') {
      const delta = parseInt(target.dataset.delta, 10) || 0;
      state.modal.fontSize = Math.min(26, Math.max(14, state.modal.fontSize + delta));
      renderModal();
    } else if (action === 'reader-prev') {
      if (state.modal.page > 1) {
        state.modal.page -= 1;
        if (state.modal.loanId) handleUpdateProgress(state.modal.loanId, state.modal.page);
        renderModal();
      }
    } else if (action === 'reader-next') {
      const book = state.books.find((b) => b.id === state.modal.bookId);
      const max = book ? book.pages : 250;
      if (state.modal.page < max) {
        state.modal.page += 1;
        if (state.modal.loanId) handleUpdateProgress(state.modal.loanId, state.modal.page);
        renderModal();
      }
    } else if (action === 'reader-jump') {
      state.modal.page = parseInt(target.dataset.page, 10) || 1;
      state.modal.tocOpen = false;
      if (state.modal.loanId) handleUpdateProgress(state.modal.loanId, state.modal.page);
      renderModal();
    } else if (action === 'reader-save-bookmark') {
      if (state.modal.loanId) {
        handleUpdateProgress(state.modal.loanId, state.modal.page);
        showToast('Marcador Salvo!', `Página ${state.modal.page} gravada no banco de dados.`);
      }
    } else if (action === 'reader-speak') {
      if (!('speechSynthesis' in window)) return;
      if (state.modal.speaking) {
        window.speechSynthesis.cancel();
        state.modal.speaking = false;
      } else {
        const book = state.books.find((b) => b.id === state.modal.bookId);
        const rd = getBookReaderData(book.id, book.title, book.authorName, book.pages);
        const ch = rd.chapters.find((c) => state.modal.page >= c.startPage && state.modal.page <= c.endPage) || rd.chapters[0];
        const utt = new SpeechSynthesisUtterance(`${ch.title}. ${ch.paragraphs.join(' ')}`);
        utt.lang = 'pt-BR';
        utt.onend = () => {
          if (state.modal && state.modal.type === 'reader') {
            state.modal.speaking = false;
            renderModal();
          }
        };
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utt);
        state.modal.speaking = true;
      }
      renderModal();
    } else if (action === 'open-quiz') {
      state.userMenuOpen = false;
      state.modal = {
        type: 'quiz',
        step: 1,
        genres: state.currentUser?.readingDna?.favoriteGenres || ['Clássicos da Literatura'],
        length: state.currentUser?.readingDna?.preferredLength || 'medio',
        mood: state.currentUser?.readingDna?.preferredMood || 'profundo',
        completed: false,
        bestMatch: null,
      };
      renderModal();
    } else if (action === 'quiz-toggle-genre') {
      const g = target.dataset.genre;
      state.modal.genres = state.modal.genres.includes(g)
        ? state.modal.genres.filter((x) => x !== g)
        : [...state.modal.genres, g];
      renderModal();
    } else if (action === 'quiz-set-length') {
      state.modal.length = target.dataset.val;
      renderModal();
    } else if (action === 'quiz-set-mood') {
      state.modal.mood = target.dataset.val;
      renderModal();
    } else if (action === 'quiz-prev') {
      state.modal.step = Math.max(1, state.modal.step - 1);
      renderModal();
    } else if (action === 'quiz-next') {
      state.modal.step = Math.min(3, state.modal.step + 1);
      renderModal();
    } else if (action === 'quiz-finish') {
      const dna = {
        favoriteGenres: state.modal.genres.length ? state.modal.genres : ['Clássicos da Literatura'],
        readingPace: 'moderado',
        preferredLength: state.modal.length,
        preferredMood: state.modal.mood,
        favoriteThemes: ['sociedade', 'filosofia'],
        profileTitle: 'Explorador Literário Personalizado',
        completedAt: new Date().toISOString(),
      };
      if (state.currentUser) {
        state.currentUser = { ...state.currentUser, readingDna: dna };
        state.users = state.users.map((u) => (u.id === state.currentUser.id ? state.currentUser : u));
        persistAll();
      }
      state.modal.bestMatch = getBestBookMatch(state.books, dna);
      state.modal.completed = true;
      renderApp();
    }
  });
}

async function bootstrap() {
  await BiblioDB.init();

  const storedBooks = await BiblioDB.get('books', null);
  if (Array.isArray(storedBooks) && storedBooks.length >= INITIAL_BOOKS.length) {
    // Auto-upgrade any legacy Wikimedia links to reliable OpenLibrary links
    const coverMap = Object.fromEntries(INITIAL_BOOKS.map((b) => [b.id, b.coverUrl]));
    state.books = storedBooks.map((b) =>
      b.coverUrl && b.coverUrl.includes('wikimedia') && coverMap[b.id]
        ? { ...b, coverUrl: coverMap[b.id] }
        : b
    );
  }

  const storedAuthors = await BiblioDB.get('authors', null);
  if (Array.isArray(storedAuthors) && storedAuthors.length >= INITIAL_AUTHORS.length) {
    state.authors = storedAuthors;
  }

  const storedUsers = await BiblioDB.get('users', null);
  if (Array.isArray(storedUsers) && storedUsers.length > 0) {
    state.users = storedUsers;
  }

  const storedUid = await BiblioDB.get('currentUserId', 'user-ana');
  if (storedUid === null) {
    state.currentUser = null;
  } else {
    state.currentUser = state.users.find((u) => u.id === storedUid) || state.users[0];
  }

  const storedLoans = await BiblioDB.get('loans', null);
  if (Array.isArray(storedLoans) && storedLoans.length > 0) {
    state.loans = storedLoans;
  }

  const storedRes = await BiblioDB.get('reservations', null);
  if (Array.isArray(storedRes)) state.reservations = storedRes;

  const storedRevs = await BiblioDB.get('reviews', null);
  if (Array.isArray(storedRevs)) state.reviews = storedRevs;

  const storedNotifs = await BiblioDB.get('notifications', null);
  if (Array.isArray(storedNotifs)) state.notifications = storedNotifs;

  const storedEmails = await BiblioDB.get('emails', null);
  if (Array.isArray(storedEmails)) state.sentEmails = storedEmails;

  await persistAll();
  bindEvents();
  renderApp();
}

bootstrap();
