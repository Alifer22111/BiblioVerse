import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  Book,
  Author,
  UserProfile,
  Loan,
  Reservation,
  Review,
  NotificationItem,
  EmailNotification,
  ReadingDNA,
} from '../types/library';
import {
  INITIAL_BOOKS,
  INITIAL_AUTHORS,
  INITIAL_USERS,
  INITIAL_LOANS,
  INITIAL_RESERVATIONS,
  INITIAL_REVIEWS,
  INITIAL_NOTIFICATIONS,
  INITIAL_EMAILS,
} from '../data/seedData';
import { processReturnBook } from '../utils/libraryLogic';

interface PushToast {
  id: string;
  title: string;
  body: string;
  type: 'loan' | 'reservation' | 'release' | 'reading_reminder' | 'system';
}

interface LibraryContextType {
  currentUser: UserProfile | null;
  users: UserProfile[];
  books: Book[];
  authors: Author[];
  loans: Loan[];
  reservations: Reservation[];
  reviews: Review[];
  notifications: NotificationItem[];
  sentEmails: EmailNotification[];
  pushEnabled: boolean;
  activePushToasts: PushToast[];
  // Actions
  login: (email: string) => boolean;
  register: (name: string, email: string, bio?: string) => UserProfile;
  logout: () => void;
  switchUser: (userId: string) => void;
  borrowBook: (bookId: string) => { success: boolean; message: string };
  returnBook: (loanId: string) => void;
  updateReadingProgress: (loanId: string, page: number, notes?: string) => void;
  reserveBook: (bookId: string) => { success: boolean; message: string };
  cancelReservation: (reservationId: string) => void;
  claimReservedLoan: (reservationId: string) => void;
  addReview: (bookId: string, rating: number, comment: string) => void;
  toggleLikeReview: (reviewId: string) => void;
  toggleFavoriteBook: (bookId: string) => void;
  saveSelfAssessment: (dna: ReadingDNA) => void;
  // Admin actions
  addBook: (book: Omit<Book, 'id' | 'rating' | 'reviewCount'>) => Book;
  updateBook: (bookId: string, updates: Partial<Book>) => void;
  deleteBook: (bookId: string) => void;
  addAuthor: (author: Omit<Author, 'id'>) => Author;
  // Notification & push actions
  togglePushNotifications: () => void;
  dismissToast: (id: string) => void;
  markNotificationAsRead: (id: string) => void;
  clearNotifications: () => void;
}

const LibraryContext = createContext<LibraryContextType | undefined>(undefined);

export const LibraryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Clear legacy cache keys from older versions so authentic covers upgrade seamlessly
  try {
    ['books_v1', 'books_v2', 'books_v3', 'books_v4', 'books_v5', 'loans_v5', 'reservations_v5', 'biblioverse_books_v4', 'biblioverse_books_v5', 'biblioverse_books_v3'].forEach(k => {
      localStorage.removeItem(k);
      localStorage.removeItem(`biblioverse_${k}`);
    });
  } catch {}

  // Safe local storage load helper
  const loadStored = <T,>(key: string, fallback: T): T => {
    try {
      const stored = localStorage.getItem(`biblioverse_${key}`);
      return stored ? JSON.parse(stored) : fallback;
    } catch {
      return fallback;
    }
  };

  const [users, setUsers] = useState<UserProfile[]>(() => loadStored('users_v3', INITIAL_USERS));
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const stored = loadStored<UserProfile | null>('currentUser_v3', null);
    if (stored) return stored;
    return INITIAL_USERS[0] || null;
  });

  const [books, setBooks] = useState<Book[]>(() => {
    const stored = loadStored<Book[]>('books_v7', []);
    if (stored && stored.length >= INITIAL_BOOKS.length) {
      return stored;
    }
    return INITIAL_BOOKS;
  });

  const [authors, setAuthors] = useState<Author[]>(() => {
    const stored = loadStored<Author[]>('authors_v7', []);
    if (stored && stored.length >= INITIAL_AUTHORS.length) {
      return stored;
    }
    return INITIAL_AUTHORS;
  });

  const [loans, setLoans] = useState<Loan[]>(() => loadStored('loans_v7', INITIAL_LOANS));
  const [reservations, setReservations] = useState<Reservation[]>(() => loadStored('reservations_v7', INITIAL_RESERVATIONS));
  const [reviews, setReviews] = useState<Review[]>(() => loadStored('reviews_v3', INITIAL_REVIEWS));
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => loadStored('notifications_v3', INITIAL_NOTIFICATIONS));
  const [sentEmails, setSentEmails] = useState<EmailNotification[]>(() => loadStored('sentEmails_v3', INITIAL_EMAILS));
  const [pushEnabled, setPushEnabled] = useState<boolean>(() => loadStored('pushEnabled_v3', true));
  const [activePushToasts, setActivePushToasts] = useState<PushToast[]>([]);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('biblioverse_users_v3', JSON.stringify(users));
  }, [users]);
  useEffect(() => {
    localStorage.setItem('biblioverse_currentUser_v3', JSON.stringify(currentUser));
  }, [currentUser]);
  useEffect(() => {
    localStorage.setItem('biblioverse_books_v7', JSON.stringify(books));
  }, [books]);
  useEffect(() => {
    localStorage.setItem('biblioverse_authors_v7', JSON.stringify(authors));
  }, [authors]);
  useEffect(() => {
    localStorage.setItem('biblioverse_loans_v7', JSON.stringify(loans));
  }, [loans]);
  useEffect(() => {
    localStorage.setItem('biblioverse_reservations_v7', JSON.stringify(reservations));
  }, [reservations]);
  useEffect(() => {
    localStorage.setItem('biblioverse_reviews_v3', JSON.stringify(reviews));
  }, [reviews]);
  useEffect(() => {
    localStorage.setItem('biblioverse_notifications_v3', JSON.stringify(notifications));
  }, [notifications]);
  useEffect(() => {
    localStorage.setItem('biblioverse_sentEmails_v3', JSON.stringify(sentEmails));
  }, [sentEmails]);
  useEffect(() => {
    localStorage.setItem('biblioverse_pushEnabled_v3', JSON.stringify(pushEnabled));
  }, [pushEnabled]);

  const triggerPush = (title: string, body: string, type: PushToast['type']) => {
    if (!pushEnabled) return;
    const toast: PushToast = {
      id: `toast-${Date.now()}-${Math.random()}`,
      title,
      body,
      type,
    };
    setActivePushToasts(prev => [toast, ...prev.slice(0, 3)]);

    // Auto dismiss after 6 seconds
    setTimeout(() => {
      setActivePushToasts(prev => prev.filter(t => t.id !== toast.id));
    }, 6000);
  };

  const dismissToast = (id: string) => {
    setActivePushToasts(prev => prev.filter(t => t.id !== id));
  };

  const togglePushNotifications = () => {
    const next = !pushEnabled;
    setPushEnabled(next);
    if (next) {
      triggerPush(
        '🔔 Notificações Ativadas',
        'Você receberá avisos sobre disponibilidade de reservas, novos lançamentos e leituras!',
        'system'
      );
    }
  };

  // Auth
  const login = (email: string): boolean => {
    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (found) {
      setCurrentUser(found);
      triggerPush('Bem-vindo(a) de volta!', `Sessão iniciada como ${found.name}`, 'system');
      return true;
    }
    return false;
  };

  const register = (name: string, email: string, bio?: string): UserProfile => {
    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      name,
      email,
      avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200`,
      role: 'reader',
      bio: bio || 'Novo leitor apaixonado por literatura na BiblioVerse.',
      favoriteBookIds: [],
      joinedAt: new Date().toISOString(),
    };

    setUsers(prev => [newUser, ...prev]);
    setCurrentUser(newUser);

    // Welcome email simulation
    const welcomeEmail: EmailNotification = {
      id: `email-${Date.now()}`,
      toEmail: newUser.email,
      toName: newUser.name,
      subject: '🌟 Bem-vindo(a) à BiblioVerse!',
      previewText: 'Seu cadastro foi realizado com sucesso.',
      bodyHtml: `
        <div style="font-family: sans-serif; color: #1c1917; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff;">
          <h2 style="color: #d97706;">BiblioVerse — Bem-vindo(a)!</h2>
          <p>Olá, <strong>${newUser.name}</strong>!</p>
          <p>É uma honra receber você na nossa Biblioteca Virtual. Aqui você encontra um acervo vivo, sem prazos de devolução forçados e com recomendações personalizadas sob medida.</p>
          <p>Para calibrar suas recomendações e descobrir o melhor livro para você, faça a <strong>Autoavaliação do Leitor (DNA Literário)</strong> na sua área de perfil.</p>
          <p style="margin-top: 24px; color: #78716c; font-size: 13px;">Equipe BiblioVerse.</p>
        </div>
      `,
      sentAt: new Date().toISOString(),
      type: 'welcome',
    };
    setSentEmails(prev => [welcomeEmail, ...prev]);

    triggerPush('Cadastro Realizado!', `Bem-vindo(a) à BiblioVerse, ${newUser.name}!`, 'system');
    return newUser;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const switchUser = (userId: string) => {
    const target = users.find(u => u.id === userId);
    if (target) {
      setCurrentUser(target);
      triggerPush('Perfil Alternado', `Agora navegando como ${target.name}`, 'system');
    }
  };

  // Borrow Book
  const borrowBook = (bookId: string): { success: boolean; message: string } => {
    if (!currentUser) {
      return { success: false, message: 'Você precisa estar logado para realizar um empréstimo.' };
    }

    const targetBook = books.find(b => b.id === bookId);
    if (!targetBook) {
      return { success: false, message: 'Livro não encontrado.' };
    }

    if (targetBook.availableCopies <= 0) {
      return { success: false, message: 'Todos os exemplares estão emprestados no momento. Você pode reservar este título!' };
    }

    // Check if user already has an active loan for this book
    const alreadyLoaned = loans.some(l => l.bookId === bookId && l.userId === currentUser.id && l.status === 'active');
    if (alreadyLoaned) {
      return { success: false, message: 'Você já possui um empréstimo ativo deste livro na sua estante.' };
    }

    const newLoan: Loan = {
      id: `loan-${Date.now()}`,
      bookId: targetBook.id,
      bookTitle: targetBook.title,
      bookCover: targetBook.coverUrl,
      bookAuthor: targetBook.authorName,
      userId: currentUser.id,
      userName: currentUser.name,
      borrowedAt: new Date().toISOString(),
      status: 'active',
      currentPage: 0,
      totalPages: targetBook.pages,
    };

    // Update book copy
    setBooks(prev => prev.map(b => b.id === bookId ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b));
    setLoans(prev => [newLoan, ...prev]);

    // Notification
    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: currentUser.id,
      title: 'Empréstimo Concluído',
      message: `Você pegou "${targetBook.title}" emprestado. Lembre-se: sem prazo rígido de devolução, aproveite no seu ritmo!`,
      type: 'loan',
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    setNotifications(prev => [notif, ...prev]);

    // Email
    const email: EmailNotification = {
      id: `email-${Date.now()}`,
      toEmail: currentUser.email,
      toName: currentUser.name,
      subject: `📖 Empréstimo Confirmado: ${targetBook.title}`,
      previewText: `Você retirou ${targetBook.title} por ${targetBook.authorName}.`,
      bodyHtml: `
        <div style="font-family: sans-serif; color: #1c1917; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff;">
          <h2 style="color: #d97706;">BiblioVerse — Empréstimo Concluído</h2>
          <p>Olá, <strong>${currentUser.name}</strong>!</p>
          <p>Seu empréstimo digital foi realizado com sucesso:</p>
          <div style="background: #fafaf9; border-left: 4px solid #d97706; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
            <h3 style="margin: 0 0 4px 0;">${targetBook.title}</h3>
            <p style="margin: 0; color: #57534e;">${targetBook.authorName} • ${targetBook.pages} páginas</p>
          </div>
          <p>Lembre-se: na BiblioVerse você não precisa correr contra o tempo. O empréstimo é sem prazo de devolução obrigatório. Quando terminar, basta clicar em "Devolver" para liberar para outro leitor.</p>
          <p style="margin-top: 24px; color: #78716c; font-size: 13px;">Boa leitura!</p>
        </div>
      `,
      sentAt: new Date().toISOString(),
      type: 'loan_confirmation',
    };
    setSentEmails(prev => [email, ...prev]);

    triggerPush('Empréstimo Realizado!', `"${targetBook.title}" agora está na sua estante.`, 'loan');

    return { success: true, message: `Empréstimo de "${targetBook.title}" realizado com sucesso!` };
  };

  // Return Book
  const returnBook = (loanId: string) => {
    const { updatedLoans, updatedReservations, updatedBooks, promotedReservation } = processReturnBook(
      loanId,
      loans,
      reservations,
      books
    );

    setLoans(updatedLoans);
    setReservations(updatedReservations);
    setBooks(updatedBooks);

    const loan = loans.find(l => l.id === loanId);
    triggerPush('Livro Devolvido', `Agradecemos por devolver "${loan?.bookTitle || 'o exemplar'}".`, 'system');

    // If someone was promoted from the reservation queue
    if (promotedReservation) {
      const reserver = users.find(u => u.id === promotedReservation.userId);
      const reserverEmail = reserver?.email || promotedReservation.userEmail;
      const reserverName = reserver?.name || promotedReservation.userName;

      // In-app notification for the reserver
      const notif: NotificationItem = {
        id: `notif-${Date.now()}-res`,
        userId: promotedReservation.userId,
        title: '🎉 Título Reservado Disponível!',
        message: `O livro "${promotedReservation.bookTitle}" foi devolvido e agora está pronto para você emprestar!`,
        type: 'reservation',
        createdAt: new Date().toISOString(),
        isRead: false,
      };
      setNotifications(prev => [notif, ...prev]);

      // Priority Email to the reserver
      const email: EmailNotification = {
        id: `email-${Date.now()}-res`,
        toEmail: reserverEmail,
        toName: reserverName,
        subject: `🎉 Seu livro reservado está disponível: ${promotedReservation.bookTitle}`,
        previewText: 'Um exemplar acaba de ser devolvido e reservado para você!',
        bodyHtml: `
          <div style="font-family: sans-serif; color: #1c1917; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff;">
            <h2 style="color: #0284c7;">BiblioVerse — Notificação de Reserva Liberada</h2>
            <p>Olá, <strong>${reserverName}</strong>!</p>
            <p>Temos ótimas notícias: o livro que você aguardava foi devolvido por outro leitor!</p>
            <div style="background: #f0f9ff; border-left: 4px solid #0284c7; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
              <h3 style="margin: 0 0 4px 0;">${promotedReservation.bookTitle}</h3>
              <p style="margin: 0; color: #0369a1;">Status: Disponível para você retirar!</p>
            </div>
            <p>Acesse seu perfil ou catálogo na BiblioVerse para confirmar seu empréstimo imediato.</p>
            <p style="margin-top: 24px; color: #78716c; font-size: 13px;">Equipe BiblioVerse.</p>
          </div>
        `,
        sentAt: new Date().toISOString(),
        type: 'reservation_ready',
      };
      setSentEmails(prev => [email, ...prev]);

      // Push notification
      triggerPush(
        'Reserva Liberada!',
        `"${promotedReservation.bookTitle}" está pronto para você emprestar!`,
        'reservation'
      );
    }
  };

  // Update Reading Progress
  const updateReadingProgress = (loanId: string, page: number, notes?: string) => {
    setLoans(prev => prev.map(l => {
      if (l.id === loanId) {
        const isCompleted = page >= l.totalPages;
        return {
          ...l,
          currentPage: Math.min(l.totalPages, Math.max(0, page)),
          status: isCompleted ? 'completed' : l.status,
          returnedAt: isCompleted ? new Date().toISOString() : l.returnedAt,
          personalNotes: notes !== undefined ? notes : l.personalNotes,
        };
      }
      return l;
    }));
  };

  // Reserve Book
  const reserveBook = (bookId: string): { success: boolean; message: string } => {
    if (!currentUser) {
      return { success: false, message: 'Você precisa estar logado para reservar um livro.' };
    }

    const targetBook = books.find(b => b.id === bookId);
    if (!targetBook) {
      return { success: false, message: 'Livro não encontrado.' };
    }

    // Check if user already has this reservation
    const existing = reservations.find(r => r.bookId === bookId && r.userId === currentUser.id && (r.status === 'waiting' || r.status === 'ready_for_loan'));
    if (existing) {
      return { success: false, message: `Você já está na fila de reserva deste título (${existing.queuePosition}º lugar).` };
    }

    const currentQueue = reservations.filter(r => r.bookId === bookId && r.status === 'waiting').length;
    const newPosition = currentQueue + 1;

    const newRes: Reservation = {
      id: `res-${Date.now()}`,
      bookId: targetBook.id,
      bookTitle: targetBook.title,
      bookCover: targetBook.coverUrl,
      userId: currentUser.id,
      userName: currentUser.name,
      userEmail: currentUser.email,
      reservedAt: new Date().toISOString(),
      status: 'waiting',
      queuePosition: newPosition,
    };

    setReservations(prev => [...prev, newRes]);

    // Confirmation Email
    const email: EmailNotification = {
      id: `email-${Date.now()}`,
      toEmail: currentUser.email,
      toName: currentUser.name,
      subject: `⏳ Reserva Confirmada: ${targetBook.title}`,
      previewText: `Você está na fila de espera para ${targetBook.title}.`,
      bodyHtml: `
        <div style="font-family: sans-serif; color: #1c1917; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff;">
          <h2 style="color: #0284c7;">BiblioVerse — Confirmação de Reserva</h2>
          <p>Olá, <strong>${currentUser.name}</strong>!</p>
          <p>Sua reserva para o título <strong>"${targetBook.title}"</strong> foi registrada.</p>
          <p>Sua posição atual na fila de espera: <strong>${newPosition}º lugar</strong>.</p>
          <p>Assim que um exemplar for devolvido por outro leitor, enviaremos um e-mail prioritário para que você realize o empréstimo.</p>
        </div>
      `,
      sentAt: new Date().toISOString(),
      type: 'welcome',
    };
    setSentEmails(prev => [email, ...prev]);

    triggerPush('Reserva Confirmada', `Você está na ${newPosition}ª posição para "${targetBook.title}".`, 'reservation');

    return { success: true, message: `Reserva realizada! Você está na posição ${newPosition} da fila de espera.` };
  };

  const cancelReservation = (reservationId: string) => {
    const res = reservations.find(r => r.id === reservationId);
    if (!res) return;

    setReservations(prev => {
      const remaining = prev.filter(r => r.id !== reservationId);
      // Re-index waiting positions for this book
      return remaining.map(r => {
        if (r.bookId === res.bookId && r.status === 'waiting' && r.queuePosition > res.queuePosition) {
          return { ...r, queuePosition: r.queuePosition - 1 };
        }
        return r;
      });
    });

    triggerPush('Reserva Cancelada', `Sua reserva de "${res.bookTitle}" foi cancelada.`, 'system');
  };

  const claimReservedLoan = (reservationId: string) => {
    const res = reservations.find(r => r.id === reservationId);
    if (!res || !currentUser) return;

    const book = books.find(b => b.id === res.bookId);
    if (!book) return;

    // Fulfill reservation
    setReservations(prev => prev.map(r => r.id === reservationId ? { ...r, status: 'fulfilled' as const } : r));

    // Create loan
    const newLoan: Loan = {
      id: `loan-${Date.now()}`,
      bookId: book.id,
      bookTitle: book.title,
      bookCover: book.coverUrl,
      bookAuthor: book.authorName,
      userId: currentUser.id,
      userName: currentUser.name,
      borrowedAt: new Date().toISOString(),
      status: 'active',
      currentPage: 0,
      totalPages: book.pages,
    };
    setLoans(prev => [newLoan, ...prev]);

    triggerPush('Empréstimo da Reserva Ativado!', `"${book.title}" agora está ativo na sua estante.`, 'loan');
  };

  // Reviews
  const addReview = (bookId: string, rating: number, comment: string) => {
    if (!currentUser) return;

    const isVerified = loans.some(l => l.bookId === bookId && l.userId === currentUser.id);

    const newRev: Review = {
      id: `rev-${Date.now()}`,
      bookId,
      userId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatarUrl,
      rating,
      comment,
      createdAt: new Date().toISOString(),
      likes: 0,
      isVerifiedReader: isVerified,
    };

    setReviews(prev => [newRev, ...prev]);

    // Recalculate book rating
    const currentReviews = [...reviews.filter(r => r.bookId === bookId), newRev];
    const avg = currentReviews.reduce((sum, r) => sum + r.rating, 0) / currentReviews.length;

    setBooks(prev => prev.map(b => {
      if (b.id === bookId) {
        return {
          ...b,
          rating: Number(avg.toFixed(1)),
          reviewCount: b.reviewCount + 1,
        };
      }
      return b;
    }));

    triggerPush('Avaliação Publicada', 'Sua resenha foi compartilhada com a comunidade!', 'system');
  };

  const toggleLikeReview = (reviewId: string) => {
    setReviews(prev => prev.map(r => {
      if (r.id === reviewId) {
        const liked = !r.userLiked;
        return {
          ...r,
          userLiked: liked,
          likes: liked ? r.likes + 1 : Math.max(0, r.likes - 1),
        };
      }
      return r;
    }));
  };

  const toggleFavoriteBook = (bookId: string) => {
    if (!currentUser) return;
    const isFav = currentUser.favoriteBookIds.includes(bookId);
    const updated = isFav
      ? currentUser.favoriteBookIds.filter(id => id !== bookId)
      : [...currentUser.favoriteBookIds, bookId];

    const updatedUser = { ...currentUser, favoriteBookIds: updated };
    setCurrentUser(updatedUser);
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));

    triggerPush(
      isFav ? 'Removido dos Favoritos' : 'Adicionado aos Favoritos',
      isFav ? 'Livro removido da sua lista de desejos.' : 'Livro salvo na sua lista de desejos.',
      'system'
    );
  };

  // Self Assessment / Reading DNA
  const saveSelfAssessment = (dna: ReadingDNA) => {
    if (!currentUser) return;
    const updatedUser: UserProfile = {
      ...currentUser,
      readingDna: dna,
    };
    setCurrentUser(updatedUser);
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));

    triggerPush(
      'DNA Literário Atualizado!',
      `Seu perfil "${dna.profileTitle}" calibrou seu feed de recomendações personalizadas.`,
      'system'
    );
  };

  // Admin Actions
  const addBook = (bookData: Omit<Book, 'id' | 'rating' | 'reviewCount'>): Book => {
    const newBook: Book = {
      ...bookData,
      id: `book-${Date.now()}`,
      rating: 5.0,
      reviewCount: 1,
      isNewRelease: true,
    };

    setBooks(prev => [newBook, ...prev]);

    // Push notification to all readers
    triggerPush(
      '📢 Novo Lançamento no Acervo!',
      `"${newBook.title}" por ${newBook.authorName} acaba de chegar à BiblioVerse.`,
      'release'
    );

    // Email notification simulation for lovers of this category
    const lovers = users.filter(u => u.readingDna?.favoriteGenres.includes(newBook.category));
    lovers.forEach(lover => {
      const email: EmailNotification = {
        id: `email-${Date.now()}-${lover.id}`,
        toEmail: lover.email,
        toName: lover.name,
        subject: `✨ Novo Livro no seu Gênero Favorito: ${newBook.title}`,
        previewText: `Chegou na BiblioVerse uma nova obra em ${newBook.category}!`,
        bodyHtml: `
          <div style="font-family: sans-serif; color: #1c1917; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff;">
            <h2 style="color: #059669;">BiblioVerse — Novo Lançamento Recomendado</h2>
            <p>Olá, <strong>${lover.name}</strong>!</p>
            <p>Baseado no seu DNA Literário e gosto por <strong>${newBook.category}</strong>, achamos que você vai adorar esta novidade recém-adicionada ao nosso acervo:</p>
            <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
              <h3 style="margin: 0 0 4px 0;">${newBook.title}</h3>
              <p style="margin: 0; color: #047857;">${newBook.authorName} • ${newBook.pages} páginas</p>
              <p style="margin: 8px 0 0 0; color: #374151; font-size: 14px;">${newBook.synopsis.slice(0, 180)}...</p>
            </div>
            <p>Garanta já o seu exemplar enquanto há cópias disponíveis!</p>
          </div>
        `,
        sentAt: new Date().toISOString(),
        type: 'new_release',
      };
      setSentEmails(prev => [email, ...prev]);
    });

    return newBook;
  };

  const updateBook = (bookId: string, updates: Partial<Book>) => {
    setBooks(prev => prev.map(b => b.id === bookId ? { ...b, ...updates } : b));
    triggerPush('Acervo Atualizado', 'As informações do livro foram salvas com sucesso.', 'system');
  };

  const deleteBook = (bookId: string) => {
    setBooks(prev => prev.filter(b => b.id !== bookId));
    triggerPush('Livro Removido', 'O livro foi retirado do catálogo da biblioteca.', 'system');
  };

  const addAuthor = (authorData: Omit<Author, 'id'>): Author => {
    const newAuthor: Author = {
      ...authorData,
      id: `auth-${Date.now()}`,
    };
    setAuthors(prev => [...prev, newAuthor]);
    triggerPush('Novo Autor Registrado', `${newAuthor.name} foi adicionado(a) ao catálogo.`, 'system');
    return newAuthor;
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <LibraryContext.Provider
      value={{
        currentUser,
        users,
        books,
        authors,
        loans,
        reservations,
        reviews,
        notifications,
        sentEmails,
        pushEnabled,
        activePushToasts,
        login,
        register,
        logout,
        switchUser,
        borrowBook,
        returnBook,
        updateReadingProgress,
        reserveBook,
        cancelReservation,
        claimReservedLoan,
        addReview,
        toggleLikeReview,
        toggleFavoriteBook,
        saveSelfAssessment,
        addBook,
        updateBook,
        deleteBook,
        addAuthor,
        togglePushNotifications,
        dismissToast,
        markNotificationAsRead,
        clearNotifications,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return context;
};
