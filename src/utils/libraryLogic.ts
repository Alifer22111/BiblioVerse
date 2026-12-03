import type { Book, ReadingDNA, UserProfile, Loan, Reservation, Review, LibraryStats } from '../types/library.ts';

export interface SearchFilters {
  searchTerm?: string;
  category?: string;
  availability?: 'all' | 'available' | 'reserved';
  minRating?: number;
  yearMin?: number;
  yearMax?: number;
  sortBy?: 'popularity' | 'rating' | 'title_asc' | 'year_desc' | 'pages_desc';
}

/**
 * Calculates a match score (0-100) between a book and a user's Reading DNA
 */
export function calculateDnaMatchScore(book: Book, dna?: ReadingDNA): number {
  if (!dna) return 70; // baseline neutral score

  let score = 25; // base score

  // Genre match (up to 40 pts)
  if (dna.favoriteGenres && dna.favoriteGenres.length > 0) {
    if (dna.favoriteGenres.includes(book.category)) {
      score += 40;
    } else {
      // Partial category similarity
      const relatedGenres: Record<string, string[]> = {
        'Ficção Científica': ['Tecnologia & Inovação', 'Fantasia & Épico'],
        'Fantasia & Épico': ['Ficção Científica', 'Clássicos da Literatura'],
        'Filosofia & Sociedade': ['Desenvolvimento Pessoal', 'Clássicos da Literatura', 'História & Biografias'],
        'Clássicos da Literatura': ['Filosofia & Sociedade', 'Poesia & Contos'],
        'Tecnologia & Inovação': ['Ficção Científica', 'Desenvolvimento Pessoal'],
      };
      const related = relatedGenres[book.category] || [];
      if (dna.favoriteGenres.some(g => related.includes(g))) {
        score += 20;
      }
    }
  }

  // Length preference (up to 15 pts)
  if (dna.preferredLength) {
    if (dna.preferredLength === 'curto' && book.pages < 200) score += 15;
    else if (dna.preferredLength === 'medio' && book.pages >= 200 && book.pages <= 400) score += 15;
    else if (dna.preferredLength === 'longo' && book.pages > 400) score += 15;
    else if (dna.preferredLength === 'qualquer') score += 12;
    else score += 5;
  }

  // Mood & theme affinity (up to 15 pts)
  const bookText = `${book.title} ${book.synopsis} ${book.tags.join(' ')}`.toLowerCase();
  if (dna.favoriteThemes && dna.favoriteThemes.length > 0) {
    const matchedThemes = dna.favoriteThemes.filter(theme => 
      bookText.includes(theme.toLowerCase())
    );
    score += Math.min(15, matchedThemes.length * 6);
  }

  // Mood affinity (up to 10 pts)
  if (dna.preferredMood) {
    const moodKeywords: Record<string, string[]> = {
      profundo: ['filosofia', 'existência', 'reflexão', 'sociedade', 'humanidade', 'alma'],
      inspirador: ['superação', 'vida', 'crescimento', 'sabedoria', 'futuro'],
      aventura: ['jornada', 'viagem', 'batalha', 'fantasia', 'magia', 'espaço'],
      intrigante: ['mistério', 'segredo', 'enigma', 'distopia', 'crime', 'conspiração'],
      conhecimento: ['história', 'ciência', 'tecnologia', 'mente', 'evolução'],
    };
    const keywords = moodKeywords[dna.preferredMood] || [];
    if (keywords.some(kw => bookText.includes(kw))) {
      score += 10;
    }
  }

  return Math.min(99, Math.max(30, score));
}

/**
 * Finds the top book match for a user's DNA with a descriptive reason
 */
export function getBestBookMatch(books: Book[], dna?: ReadingDNA): { book: Book; score: number; reason: string } | null {
  if (!books.length) return null;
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

  const reasons = [
    `Combinação ideal com seu perfil "${dna.profileTitle}" e preferência pelo gênero ${bestBook.category}.`,
    `Atinge sua atmosfera predileta (${dna.preferredMood}) com extensão sob medida de ${bestBook.pages} páginas.`,
    `Forte aderência aos temas que você aprecia e alta recomendação entre leitores afins.`,
  ];

  return {
    book: bestBook,
    score: maxScore,
    reason: reasons[0],
  };
}

/**
 * Filter and sort books based on various user criteria
 */
export function filterAndSearchBooks(books: Book[], filters: SearchFilters): Book[] {
  return books.filter(book => {
    // Search text
    if (filters.searchTerm && filters.searchTerm.trim() !== '') {
      const term = filters.searchTerm.toLowerCase().trim();
      const matchTitle = book.title.toLowerCase().includes(term);
      const matchAuthor = book.authorName.toLowerCase().includes(term);
      const matchCategory = book.category.toLowerCase().includes(term);
      const matchIsbn = book.isbn.toLowerCase().includes(term);
      const matchTags = book.tags.some(tag => tag.toLowerCase().includes(term));
      const matchSynopsis = book.synopsis.toLowerCase().includes(term);

      if (!matchTitle && !matchAuthor && !matchCategory && !matchIsbn && !matchTags && !matchSynopsis) {
        return false;
      }
    }

    // Category
    if (filters.category && filters.category !== 'all' && filters.category !== 'Todas') {
      if (book.category !== filters.category) return false;
    }

    // Availability
    if (filters.availability === 'available' && book.availableCopies <= 0) {
      return false;
    }
    if (filters.availability === 'reserved' && book.availableCopies > 0) {
      return false;
    }

    // Rating
    if (filters.minRating && book.rating < filters.minRating) {
      return false;
    }

    // Year range
    if (filters.yearMin && book.publishedYear < filters.yearMin) {
      return false;
    }
    if (filters.yearMax && book.publishedYear > filters.yearMax) {
      return false;
    }

    return true;
  }).sort((a, b) => {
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
        return (b.rating * b.reviewCount) - (a.rating * a.reviewCount);
    }
  });
}

/**
 * Generates personalized recommendations for a user
 */
export function getPersonalizedRecommendations(
  books: Book[],
  userProfile?: UserProfile | null,
  activeLoans: Loan[] = [],
  completedLoans: Loan[] = []
): {
  dnaRecommendations: { book: Book; score: number }[];
  becauseYouRead: { basedOnTitle: string; recommendations: Book[] } | null;
  trendingBooks: Book[];
  newReleases: Book[];
} {
  const dna = userProfile?.readingDna;
  const borrowedBookIds = new Set([
    ...activeLoans.map(l => l.bookId),
    ...completedLoans.map(l => l.bookId)
  ]);

  const unreadBooks = books.filter(b => !borrowedBookIds.has(b.id));
  const pool = unreadBooks.length >= 3 ? unreadBooks : books;

  const dnaRecommendations = pool
    .map(book => ({
      book,
      score: calculateDnaMatchScore(book, dna),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  let becauseYouRead: { basedOnTitle: string; recommendations: Book[] } | null = null;
  const lastLoan = activeLoans[0] || completedLoans[0];
  if (lastLoan) {
    const sourceBook = books.find(b => b.id === lastLoan.bookId);
    if (sourceBook) {
      const related = books
        .filter(b => b.id !== sourceBook.id && (b.category === sourceBook.category || b.authorName === sourceBook.authorName || b.tags.some(t => sourceBook.tags.includes(t))))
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
    .sort((a, b) => (b.rating * b.reviewCount) - (a.rating * a.reviewCount))
    .slice(0, 4);

  const newReleases = books
    .filter(b => b.isNewRelease || b.publishedYear >= 2020)
    .slice(0, 4);

  return {
    dnaRecommendations,
    becauseYouRead,
    trendingBooks,
    newReleases: newReleases.length ? newReleases : books.slice(0, 4),
  };
}

/**
 * Handle returning a book (no strict deadline, volunteer return)
 * Updates available copies and notifies next reservation in queue
 */
export function processReturnBook(
  loanId: string,
  loans: Loan[],
  reservations: Reservation[],
  books: Book[]
): {
  updatedLoans: Loan[];
  updatedReservations: Reservation[];
  updatedBooks: Book[];
  promotedReservation: Reservation | null;
} {
  const targetLoan = loans.find(l => l.id === loanId);
  if (!targetLoan || targetLoan.status === 'completed') {
    return {
      updatedLoans: loans,
      updatedReservations: reservations,
      updatedBooks: books,
      promotedReservation: null,
    };
  }

  const now = new Date().toISOString();
  const updatedLoans = loans.map(l => 
    l.id === loanId ? { ...l, status: 'completed' as const, returnedAt: now, currentPage: l.totalPages } : l
  );

  const waitingReservations = reservations
    .filter(r => r.bookId === targetLoan.bookId && r.status === 'waiting')
    .sort((a, b) => a.queuePosition - b.queuePosition);

  let promotedReservation: Reservation | null = null;
  let updatedReservations = [...reservations];
  let incrementCopies = 1;

  if (waitingReservations.length > 0) {
    const nextInQueue = waitingReservations[0];
    promotedReservation = {
      ...nextInQueue,
      status: 'ready_for_loan',
      notifiedAt: now,
    };

    updatedReservations = reservations.map(r => {
      if (r.id === nextInQueue.id) {
        return promotedReservation!;
      }
      if (r.bookId === targetLoan.bookId && r.status === 'waiting') {
        return { ...r, queuePosition: Math.max(1, r.queuePosition - 1) };
      }
      return r;
    });

    incrementCopies = 0;
  }

  const updatedBooks = books.map(b => {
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

/**
 * Calculates analytics and stats for the admin dashboard
 */
export function calculateLibraryAnalytics(
  books: Book[],
  loans: Loan[],
  reviews: Review[],
  users: UserProfile[]
): LibraryStats {
  const totalBooks = books.length;
  const totalCopies = books.reduce((acc, b) => acc + b.totalCopies, 0);
  const totalAvailableCopies = books.reduce((acc, b) => acc + b.availableCopies, 0);
  const activeLoansCount = loans.filter(l => l.status === 'active').length;
  const completedLoansCount = loans.filter(l => l.status === 'completed').length;

  const catMap: Record<string, number> = {};
  for (const b of books) {
    catMap[b.category] = (catMap[b.category] || 0) + 1;
  }
  const categoryDistribution = Object.entries(catMap).map(([category, count]) => ({
    category,
    count,
  }));

  const loanCountByBook: Record<string, number> = {};
  for (const l of loans) {
    loanCountByBook[l.bookId] = (loanCountByBook[l.bookId] || 0) + 1;
  }

  const mostReadBooks = books
    .map(b => ({
      bookId: b.id,
      title: b.title,
      loanCount: loanCountByBook[b.id] || 0,
      rating: b.rating,
    }))
    .sort((a, b) => b.loanCount - a.loanCount)
    .slice(0, 5);

  const completedByUser: Record<string, number> = {};
  for (const l of loans) {
    if (l.status === 'completed') {
      completedByUser[l.userId] = (completedByUser[l.userId] || 0) + 1;
    }
  }

  const mostActiveReaders = users
    .map(u => ({
      userId: u.id,
      name: u.name,
      completedCount: completedByUser[u.id] || 0,
    }))
    .sort((a, b) => b.completedCount - a.completedCount)
    .slice(0, 5);

  return {
    totalBooks,
    totalCopies,
    totalAvailableCopies,
    activeLoansCount,
    completedLoansCount,
    activeReservationsCount: 0,
    totalReaders: users.filter(u => u.role === 'reader').length,
    categoryDistribution,
    mostReadBooks,
    mostActiveReaders,
  };
}
