import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canBorrowBook,
  verifyAdminPassword,
  filterHistoryByPeriod,
  calculateHistoryStats,
  processReturnBook,
  filterAndSearchBooks,
  calculateDnaMatchScore,
} from './logic.js';

test('verifyAdminPassword accepts admin123 and rejects wrong passcodes', () => {
  assert.equal(verifyAdminPassword('admin123'), true);
  assert.equal(verifyAdminPassword('wrong'), false);
  assert.equal(verifyAdminPassword(''), false);
});

test('canBorrowBook enforces strict 1 active loan per reader', () => {
  const loans = [
    { id: 'l1', bookId: 'book-1', bookTitle: 'Dom Casmurro', userId: 'user-ana', status: 'active' },
    { id: 'l2', bookId: 'book-10', bookTitle: 'A Hora da Estrela', userId: 'user-ana', status: 'completed' },
  ];

  // Blocked on second book
  const resSecond = canBorrowBook(loans, 'user-ana', 'book-16');
  assert.equal(resSecond.allowed, false);
  assert.equal(resSecond.activeLoan.id, 'l1');

  // Allowed for user with only completed loans
  const resCarlos = canBorrowBook(loans, 'user-carlos', 'book-16');
  assert.equal(resCarlos.allowed, true);
  assert.equal(resCarlos.activeLoan, null);
});

test('filterHistoryByPeriod filters strictly to last 90 days (3 months) and 30 days', () => {
  const refDate = new Date('2026-12-04T12:00:00.000Z');
  const loans = [
    { id: 'h1', status: 'completed', returnedAt: '2026-11-25T10:00:00.000Z', totalPages: 120 }, // 9 days ago
    { id: 'h2', status: 'completed', returnedAt: '2026-10-10T10:00:00.000Z', totalPages: 200 }, // 55 days ago
    { id: 'h3', status: 'completed', returnedAt: '2026-09-12T10:00:00.000Z', totalPages: 180 }, // 83 days ago
    { id: 'h4', status: 'completed', returnedAt: '2026-06-05T10:00:00.000Z', totalPages: 304 }, // > 180 days ago
    { id: 'h5', status: 'active', borrowedAt: '2026-12-01T10:00:00.000Z', totalPages: 256 }, // active excluded
  ];

  const last3Months = filterHistoryByPeriod(loans, '3months', refDate);
  assert.deepEqual(last3Months.map((l) => l.id), ['h1', 'h2', 'h3']);

  const lastMonth = filterHistoryByPeriod(loans, 'month', refDate);
  assert.deepEqual(lastMonth.map((l) => l.id), ['h1']);

  const all = filterHistoryByPeriod(loans, 'all', refDate);
  assert.deepEqual(all.map((l) => l.id), ['h1', 'h2', 'h3', 'h4']);

  const stats = calculateHistoryStats(last3Months, '3months');
  assert.equal(stats.totalBooks, 3);
  assert.equal(stats.totalPages, 500);
});

test('processReturnBook frees book and allows reader to borrow again', () => {
  const loans = [
    { id: 'l1', bookId: 'b1', bookTitle: 'O Alquimista', userId: 'u1', status: 'active', currentPage: 50, totalPages: 208 },
  ];
  const books = [{ id: 'b1', title: 'O Alquimista', totalCopies: 2, availableCopies: 1 }];
  const reservations = [];

  const result = processReturnBook('l1', loans, reservations, books);
  assert.equal(result.updatedLoans[0].status, 'completed');
  assert.equal(result.updatedBooks[0].availableCopies, 2);

  // Now user can borrow another book!
  const check = canBorrowBook(result.updatedLoans, 'u1', 'b2');
  assert.equal(check.allowed, true);
});

test('filterAndSearchBooks & DNA score work cleanly', () => {
  const books = [
    {
      id: 'b1',
      title: 'O Alquimista',
      authorName: 'Paulo Coelho',
      category: 'Desenvolvimento Pessoal',
      isbn: '9788584391400',
      publishedYear: 1988,
      pages: 208,
      synopsis: 'Jornada espiritual pelo deserto.',
      availableCopies: 2,
      tags: ['jornada', 'sabedoria'],
      rating: 4.8,
      reviewCount: 50,
    },
    {
      id: 'b2',
      title: '1984',
      authorName: 'George Orwell',
      category: 'Ficção Científica',
      isbn: '9788535914849',
      publishedYear: 1949,
      pages: 336,
      synopsis: 'Distopia clássica.',
      availableCopies: 0,
      tags: ['distopia'],
      rating: 4.9,
      reviewCount: 90,
    },
  ];

  const found = filterAndSearchBooks(books, { searchTerm: 'alquimista' });
  assert.equal(found.length, 1);
  assert.equal(found[0].id, 'b1');

  const score = calculateDnaMatchScore(books[0], {
    favoriteGenres: ['Desenvolvimento Pessoal'],
    preferredLength: 'medio',
    favoriteThemes: ['sabedoria'],
    preferredMood: 'inspirador',
  });
  assert.ok(score >= 85);
});
