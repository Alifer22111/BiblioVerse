import test from 'node:test';
import assert from 'node:assert/strict';
import { 
  calculateDnaMatchScore, 
  getBestBookMatch, 
  filterAndSearchBooks, 
  processReturnBook 
} from './libraryLogic.ts';
import type { Book, ReadingDNA, Loan, Reservation } from '../types/library.ts';

const mockBooks: Book[] = [
  {
    id: 'book-1',
    title: 'Duna',
    authorId: 'auth-1',
    authorName: 'Frank Herbert',
    category: 'Ficção Científica',
    isbn: '978-8576572008',
    publishedYear: 1965,
    pages: 680,
    synopsis: 'Uma jornada épica no deserto do planeta Arrakis sobre ecologia, império e poder.',
    coverUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f',
    totalCopies: 4,
    availableCopies: 2,
    tags: ['espaço', 'política', 'deserto', 'clássico'],
    sampleExcerpt: 'O começo é a época de se tomar os mais cuidadosos cuidados...',
    rating: 4.9,
    reviewCount: 38,
  },
  {
    id: 'book-2',
    title: 'Dom Casmurro',
    authorId: 'auth-2',
    authorName: 'Machado de Assis',
    category: 'Clássicos da Literatura',
    isbn: '978-8594318602',
    publishedYear: 1899,
    pages: 256,
    synopsis: 'Bento Santiago narra sua vida e seu amor por Capitu e a dúvida eterna sobre traição.',
    coverUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794',
    totalCopies: 3,
    availableCopies: 0,
    tags: ['brasil', 'psicologia', 'romance', 'dúvida'],
    sampleExcerpt: 'Uma noite destas, vindo da cidade para o Engenho Novo...',
    rating: 4.8,
    reviewCount: 52,
  },
  {
    id: 'book-3',
    title: 'O Pequeno Príncipe',
    authorId: 'auth-3',
    authorName: 'Antoine de Saint-Exupéry',
    category: 'Filosofia & Sociedade',
    isbn: '978-8522005239',
    publishedYear: 1943,
    pages: 96,
    synopsis: 'Uma lição poética sobre amor, afeto e a essência invisível aos olhos.',
    coverUrl: 'https://images.unsplash.com/photo-1532012164546-f432f2e3777f',
    totalCopies: 5,
    availableCopies: 5,
    tags: ['poesia', 'vida', 'afeto', 'curto'],
    sampleExcerpt: 'Peço perdão às crianças por dedicar este livro a uma pessoa grande...',
    rating: 4.7,
    reviewCount: 29,
  }
];

const mockDnaSciFi: ReadingDNA = {
  favoriteGenres: ['Ficção Científica'],
  readingPace: 'rapido',
  preferredLength: 'longo',
  favoriteThemes: ['espaço', 'império'],
  preferredMood: 'aventura',
  profileTitle: 'Explorador Espacial',
  completedAt: new Date().toISOString(),
};

test('calculateDnaMatchScore scores higher for matched genre and length', () => {
  const dunaScore = calculateDnaMatchScore(mockBooks[0], mockDnaSciFi);
  const casmurroScore = calculateDnaMatchScore(mockBooks[1], mockDnaSciFi);

  assert.ok(dunaScore > casmurroScore, `Duna score (${dunaScore}) should be higher than Dom Casmurro (${casmurroScore}) for SciFi fan`);
  assert.ok(dunaScore >= 80, `Expected high match score >= 80, got ${dunaScore}`);
});

test('getBestBookMatch picks Duna as top recommendation for SciFi DNA', () => {
  const match = getBestBookMatch(mockBooks, mockDnaSciFi);
  assert.ok(match !== null);
  assert.equal(match.book.id, 'book-1');
  assert.ok(match.score >= 80);
});

test('filterAndSearchBooks filters by search term and category accurately', () => {
  const byTerm = filterAndSearchBooks(mockBooks, { searchTerm: 'Capitu' });
  assert.equal(byTerm.length, 1);
  assert.equal(byTerm[0].title, 'Dom Casmurro');

  const byCat = filterAndSearchBooks(mockBooks, { category: 'Ficção Científica' });
  assert.equal(byCat.length, 1);
  assert.equal(byCat[0].title, 'Duna');

  const availableOnly = filterAndSearchBooks(mockBooks, { availability: 'available' });
  assert.equal(availableOnly.length, 2);
  assert.ok(availableOnly.every(b => b.availableCopies > 0));
});

test('processReturnBook marks loan complete, restores copy or promotes waiting reservation', () => {
  const loan: Loan = {
    id: 'loan-1',
    bookId: 'book-2',
    bookTitle: 'Dom Casmurro',
    bookCover: '',
    bookAuthor: 'Machado de Assis',
    userId: 'user-1',
    userName: 'Ana',
    borrowedAt: new Date().toISOString(),
    status: 'active',
    currentPage: 100,
    totalPages: 256,
  };

  const reservation: Reservation = {
    id: 'res-1',
    bookId: 'book-2',
    bookTitle: 'Dom Casmurro',
    bookCover: '',
    userId: 'user-2',
    userName: 'Carlos',
    userEmail: 'carlos@example.com',
    reservedAt: new Date().toISOString(),
    status: 'waiting',
    queuePosition: 1,
  };

  const result = processReturnBook('loan-1', [loan], [reservation], mockBooks);

  assert.equal(result.updatedLoans[0].status, 'completed');
  assert.ok(result.promotedReservation !== null);
  assert.equal(result.promotedReservation.status, 'ready_for_loan');
  assert.equal(result.promotedReservation.userId, 'user-2');
});
