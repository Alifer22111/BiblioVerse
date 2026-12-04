export type BookCategory = 
  | 'Ficção Científica'
  | 'Clássicos da Literatura'
  | 'Fantasia & Épico'
  | 'Filosofia & Sociedade'
  | 'Tecnologia & Inovação'
  | 'Desenvolvimento Pessoal'
  | 'Poesia & Contos'
  | 'Suspense & Mistério'
  | 'História & Biografias';

export interface Author {
  id: string;
  name: string;
  country: string;
  bio: string;
  avatarUrl: string;
  birthYear?: number;
}

export interface Review {
  id: string;
  bookId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  rating: number; // 1-5
  comment: string;
  createdAt: string;
  likes: number;
  isVerifiedReader: boolean;
  userLiked?: boolean;
}

export interface Book {
  id: string;
  title: string;
  authorId: string;
  authorName: string;
  category: BookCategory;
  isbn: string;
  publishedYear: number;
  pages: number;
  synopsis: string;
  coverUrl: string;
  totalCopies: number;
  availableCopies: number;
  tags: string[];
  sampleExcerpt: string; // digital preview text
  rating: number; // average rating
  reviewCount: number;
  featured?: boolean;
  isNewRelease?: boolean;
}

export interface Loan {
  id: string;
  bookId: string;
  bookTitle: string;
  bookCover: string;
  bookAuthor: string;
  userId: string;
  userName: string;
  borrowedAt: string;
  returnedAt?: string | null;
  status: 'active' | 'completed';
  currentPage: number;
  totalPages: number;
  personalNotes?: string;
  // Note: Sem prazo de devolução (no mandatory due date)
}

export interface Reservation {
  id: string;
  bookId: string;
  bookTitle: string;
  bookCover: string;
  userId: string;
  userName: string;
  userEmail: string;
  reservedAt: string;
  status: 'waiting' | 'ready_for_loan' | 'fulfilled' | 'cancelled';
  queuePosition: number;
  notifiedAt?: string;
}

export interface ReadingDNA {
  favoriteGenres: BookCategory[];
  readingPace: 'rapido' | 'moderado' | 'reflexivo';
  preferredLength: 'curto' | 'medio' | 'longo' | 'qualquer';
  favoriteThemes: string[];
  preferredMood: 'inspirador' | 'profundo' | 'intrigante' | 'aventura' | 'conhecimento';
  profileTitle: string; // e.g., "Explorador Filosófico", "Viajante de Mundos Fantásticos"
  completedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: 'reader' | 'admin';
  bio?: string;
  favoriteBookIds: string[];
  readingDna?: ReadingDNA;
  joinedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'loan' | 'reservation' | 'release' | 'reading_reminder' | 'system';
  createdAt: string;
  isRead: boolean;
  actionUrl?: string;
}

export interface EmailNotification {
  id: string;
  toEmail: string;
  toName: string;
  subject: string;
  previewText: string;
  bodyHtml: string;
  sentAt: string;
  type: 'loan_confirmation' | 'reservation_ready' | 'new_release' | 'welcome';
}

export interface LibraryStats {
  totalBooks: number;
  totalCopies: number;
  totalAvailableCopies: number;
  activeLoansCount: number;
  completedLoansCount: number;
  activeReservationsCount: number;
  totalReaders: number;
  categoryDistribution: { category: string; count: number }[];
  mostReadBooks: { bookId: string; title: string; loanCount: number; rating: number }[];
  mostActiveReaders: { userId: string; name: string; completedCount: number }[];
}
