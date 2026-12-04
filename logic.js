/**
 * Pure business logic for BiblioVerse (decoupled from DOM/UI for fast unit testing)
 */

export const ADMIN_PASSCODE = 'admin123';

export function verifyAdminPassword(password) {
  return String(password || '').trim() === ADMIN_PASSCODE;
}

/**
 * Enforces strict 1-book-at-a-time active loan limit per user.
 */
export function canBorrowBook(loans, userId, targetBookId = null) {
  if (!userId) {
    return {
      allowed: false,
      activeLoan: null,
      reason: 'Faça login como leitor para retirar um livro emprestado.',
    };
  }

  const activeLoans = (loans || []).filter(
    (l) => l.userId === userId && l.status === 'active'
  );

  if (targetBookId) {
    const sameBook = activeLoans.find((l) => l.bookId === targetBookId);
    if (sameBook) {
      return {
        allowed: false,
        activeLoan: sameBook,
        reason: `Você já está com "${sameBook.bookTitle}" emprestado no momento.`,
      };
    }
  }

  if (activeLoans.length >= 1) {
    const active = activeLoans[0];
    return {
      allowed: false,
      activeLoan: active,
      reason: `Regra do acervo: você só pode emprestar 1 livro por vez. Devolva "${active.bookTitle}" ou reserve este título.`,
    };
  }

  return { allowed: true, activeLoan: null };
}

/**
 * Filters completed reading history by time window:
 * - '3months' (last 90 days - default)
 * - 'month' (last 30 days)
 * - 'all' (full history)
 */
export function filterHistoryByPeriod(completedLoans, period = '3months', referenceDate = new Date()) {
  const list = (completedLoans || []).filter((l) => l.status === 'completed');
  const nowMs = referenceDate instanceof Date ? referenceDate.getTime() : new Date(referenceDate).getTime();

  const sorted = [...list].sort((a, b) => {
    const dateA = new Date(a.returnedAt || a.borrowedAt).getTime();
    const dateB = new Date(b.returnedAt || b.borrowedAt).getTime();
    return dateB - dateA;
  });

  if (period === 'all') {
    return sorted;
  }

  const days = period === 'month' ? 30 : 90;
  const cutoffMs = nowMs - days * 24 * 60 * 60 * 1000;

  return sorted.filter((loan) => {
    const targetDate = new Date(loan.returnedAt || loan.borrowedAt).getTime();
    return !Number.isNaN(targetDate) && targetDate >= cutoffMs && targetDate <= nowMs + 86400000;
  });
}

/**
 * Calculates reading metrics for a filtered history list
 */
export function calculateHistoryStats(filteredLoans, period = '3months') {
  const totalBooks = filteredLoans.length;
  const totalPages = filteredLoans.reduce((sum, l) => sum + (Number(l.totalPages) || 0), 0);
  const avgPages = totalBooks > 0 ? Math.round(totalPages / totalBooks) : 0;
  const monthsDivisor = period === 'month' ? 1 : period === '3months' ? 3 : Math.max(1, totalBooks > 0 ? 6 : 1);
  const booksPerMonth = Number((totalBooks / monthsDivisor).toFixed(1));
  return { totalBooks, totalPages, avgPages, booksPerMonth };
}

/**
 * Calculates a match score (0-100) between a book and a user's Reading DNA
 */
export function calculateDnaMatchScore(book, dna) {
  if (!dna) return 70;

  let score = 25;

  if (dna.favoriteGenres && dna.favoriteGenres.length > 0) {
    if (dna.favoriteGenres.includes(book.category)) {
      score += 40;
    } else {
      const relatedGenres = {
        'Ficção Científica': ['Tecnologia & Inovação', 'Fantasia & Épico'],
        'Fantasia & Épico': ['Ficção Científica', 'Clássicos da Literatura'],
        'Filosofia & Sociedade': ['Desenvolvimento Pessoal', 'Clássicos da Literatura', 'História & Biografias'],
        'Clássicos da Literatura': ['Filosofia & Sociedade', 'Poesia & Contos'],
        'Tecnologia & Inovação': ['Ficção Científica', 'Desenvolvimento Pessoal'],
      };
      const related = relatedGenres[book.category] || [];
      if (dna.favoriteGenres.some((g) => related.includes(g))) {
        score += 20;
      }
    }
  }

  if (dna.preferredLength) {
    if (dna.preferredLength === 'curto' && book.pages < 200) score += 15;
    else if (dna.preferredLength === 'medio' && book.pages >= 200 && book.pages <= 400) score += 15;
    else if (dna.preferredLength === 'longo' && book.pages > 400) score += 15;
    else if (dna.preferredLength === 'qualquer') score += 12;
    else score += 5;
  }

  const bookText = `${book.title} ${book.synopsis} ${(book.tags || []).join(' ')}`.toLowerCase();
  if (dna.favoriteThemes && dna.favoriteThemes.length > 0) {
    const matchedThemes = dna.favoriteThemes.filter((theme) =>
      bookText.includes(theme.toLowerCase())
    );
    score += Math.min(15, matchedThemes.length * 6);
  }

  if (dna.preferredMood) {
    const moodKeywords = {
      profundo: ['filosofia', 'existência', 'reflexão', 'sociedade', 'humanidade', 'alma'],
      inspirador: ['superação', 'vida', 'crescimento', 'sabedoria', 'futuro'],
      aventura: ['jornada', 'viagem', 'batalha', 'fantasia', 'magia', 'espaço'],
      intrigante: ['mistério', 'segredo', 'enigma', 'distopia', 'crime', 'conspiração'],
      conhecimento: ['história', 'ciência', 'tecnologia', 'mente', 'evolução'],
    };
    const keywords = moodKeywords[dna.preferredMood] || [];
    if (keywords.some((kw) => bookText.includes(kw))) {
      score += 10;
    }
  }

  return Math.min(99, Math.max(30, score));
}

export function getBestBookMatch(books, dna) {
  if (!books || !books.length) return null;
  if (!dna) {
    const sorted = [...books].sort((a, b) => b.rating - a.rating);
    return {
      book: sorted[0],
      score: 95,
      reason: 'Livro mais aclamado pelos leitores da nossa comunidade.',
    };
  }

  let bestBook = books[0];
  let maxScore = -1;

  for (const book of books) {
    const score = calculateDnaMatchScore(book, dna);
    if (score > maxScore) {
      maxScore = score;
      bestBook = book;
    }
  }

  return {
    book: bestBook,
    score: maxScore,
    reason: `Combinação ideal com seu perfil "${dna.profileTitle}" e preferência pelo gênero ${bestBook.category}.`,
  };
}

export function filterAndSearchBooks(books, filters = {}) {
  return (books || [])
    .filter((book) => {
      if (filters.searchTerm && filters.searchTerm.trim() !== '') {
        const term = filters.searchTerm.toLowerCase().trim();
        const matchTitle = book.title.toLowerCase().includes(term);
        const matchAuthor = book.authorName.toLowerCase().includes(term);
        const matchCategory = book.category.toLowerCase().includes(term);
        const matchIsbn = book.isbn.toLowerCase().includes(term);
        const matchTags = (book.tags || []).some((tag) => tag.toLowerCase().includes(term));
        const matchSynopsis = book.synopsis.toLowerCase().includes(term);

        if (!matchTitle && !matchAuthor && !matchCategory && !matchIsbn && !matchTags && !matchSynopsis) {
          return false;
        }
      }

      if (filters.category && filters.category !== 'all' && filters.category !== 'Todas') {
        if (book.category !== filters.category) return false;
      }

      if (filters.availability === 'available' && book.availableCopies <= 0) {
        return false;
      }
      if (filters.availability === 'reserved' && book.availableCopies > 0) {
        return false;
      }

      if (filters.minRating && book.rating < filters.minRating) {
        return false;
      }

      return true;
    })
    .sort((a, b) => {
      switch (filters.sortBy) {
        case 'rating':
          return b.rating - a.rating;
        case 'title_asc':
          return a.title.localeCompare(b.title, 'pt-BR');
        case 'year_desc':
          return b.publishedYear - a.publishedYear;
        case 'pages_desc':
          return b.pages - a.pages;
        case 'popularity':
        default:
          return b.rating * b.reviewCount - a.rating * a.reviewCount;
      }
    });
}

export function getPersonalizedRecommendations(books, userProfile = null, activeLoans = [], completedLoans = []) {
  const dna = userProfile ? userProfile.readingDna : null;
  const borrowedBookIds = new Set([
    ...activeLoans.map((l) => l.bookId),
    ...completedLoans.map((l) => l.bookId),
  ]);

  const unreadBooks = books.filter((b) => !borrowedBookIds.has(b.id));
  const pool = unreadBooks.length >= 3 ? unreadBooks : books;

  const dnaRecommendations = pool
    .map((book) => ({
      book,
      score: calculateDnaMatchScore(book, dna),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  let becauseYouRead = null;
  const lastLoan = activeLoans[0] || completedLoans[0];
  if (lastLoan) {
    const sourceBook = books.find((b) => b.id === lastLoan.bookId);
    if (sourceBook) {
      const related = books
        .filter(
          (b) =>
            b.id !== sourceBook.id &&
            (b.category === sourceBook.category ||
              b.authorName === sourceBook.authorName ||
              (b.tags || []).some((t) => (sourceBook.tags || []).includes(t)))
        )
        .slice(0, 4);

      if (related.length > 0) {
        becauseYouRead = {
          basedOnTitle: sourceBook.title,
          recommendations: related,
        };
      }
    }
  }

  const trendingBooks = [...books]
    .sort((a, b) => b.rating * b.reviewCount - a.rating * a.reviewCount)
    .slice(0, 4);

  return {
    dnaRecommendations,
    becauseYouRead,
    trendingBooks,
  };
}

export function processReturnBook(loanId, loans, reservations, books) {
  const targetLoan = loans.find((l) => l.id === loanId);
  if (!targetLoan || targetLoan.status === 'completed') {
    return {
      updatedLoans: loans,
      updatedReservations: reservations,
      updatedBooks: books,
      promotedReservation: null,
    };
  }

  const now = new Date().toISOString();
  const updatedLoans = loans.map((l) =>
    l.id === loanId
      ? { ...l, status: 'completed', returnedAt: now, currentPage: l.totalPages }
      : l
  );

  const waitingReservations = reservations
    .filter((r) => r.bookId === targetLoan.bookId && r.status === 'waiting')
    .sort((a, b) => a.queuePosition - b.queuePosition);

  let promotedReservation = null;
  let updatedReservations = [...reservations];
  let incrementCopies = 1;

  if (waitingReservations.length > 0) {
    const nextInQueue = waitingReservations[0];
    promotedReservation = {
      ...nextInQueue,
      status: 'ready_for_loan',
      notifiedAt: now,
    };

    updatedReservations = reservations.map((r) => {
      if (r.id === nextInQueue.id) return promotedReservation;
      if (r.bookId === targetLoan.bookId && r.status === 'waiting') {
        return { ...r, queuePosition: Math.max(1, r.queuePosition - 1) };
      }
      return r;
    });

    incrementCopies = 0;
  }

  const updatedBooks = books.map((b) => {
    if (b.id === targetLoan.bookId) {
      return {
        ...b,
        availableCopies: Math.min(b.totalCopies, b.availableCopies + incrementCopies),
      };
    }
    return b;
  });

  return {
    updatedLoans,
    updatedReservations,
    updatedBooks,
    promotedReservation,
  };
}

export function calculateLibraryAnalytics(books, loans, reviews, users, reservations = []) {
  const totalBooks = books.length;
  const totalCopies = books.reduce((acc, b) => acc + (Number(b.totalCopies) || 0), 0);
  const totalAvailableCopies = books.reduce((acc, b) => acc + (Number(b.availableCopies) || 0), 0);
  const activeLoansCount = loans.filter((l) => l.status === 'active').length;
  const completedLoansCount = loans.filter((l) => l.status === 'completed').length;
  const activeReservationsCount = reservations.filter(
    (r) => r.status === 'waiting' || r.status === 'ready_for_loan'
  ).length;

  const catMap = {};
  for (const b of books) {
    catMap[b.category] = (catMap[b.category] || 0) + 1;
  }
  const categoryDistribution = Object.entries(catMap).map(([category, count]) => ({
    category,
    count,
  }));

  const loanCountByBook = {};
  for (const l of loans) {
    loanCountByBook[l.bookId] = (loanCountByBook[l.bookId] || 0) + 1;
  }

  const mostReadBooks = books
    .map((b) => ({
      bookId: b.id,
      title: b.title,
      loanCount: loanCountByBook[b.id] || 0,
      rating: b.rating,
    }))
    .sort((a, b) => b.loanCount - a.loanCount)
    .slice(0, 5);

  return {
    totalBooks,
    totalCopies,
    totalAvailableCopies,
    activeLoansCount,
    completedLoansCount,
    activeReservationsCount,
    totalReaders: users.filter((u) => u.role === 'reader').length,
    categoryDistribution,
    mostReadBooks,
  };
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
