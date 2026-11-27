import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

async function seed() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.init()]);

  await Book.deleteMany({});
  await Author.deleteMany({});

  const authors = await Author.insertMany([
    { name: 'Frank Herbert', born: 1920 },
    { name: 'Ursula K. Le Guin', born: 1929 },
    { name: 'Yuval Noah Harari', born: 1976 },
    { name: 'Martin Kleppmann', born: 1982 },
    { name: 'George Orwell', born: 1903 },
  ]);

  const byName = Object.fromEntries(authors.map((a) => [a.name, a._id]));

  const books = await Book.insertMany([
    {
      title: 'Dune',
      author: byName['Frank Herbert'],
      year: 1965,
      genre: 'fantasy',
      read: true,
      rating: 5,
      tags: ['classic', 'sci-fi', 'epic'],
    },
    {
      title: 'Dune Messiah',
      author: byName['Frank Herbert'],
      year: 1969,
      genre: 'fantasy',
      read: true,
      rating: 4,
      tags: ['sci-fi', 'sequel'],
    },
    {
      title: 'A Wizard of Earthsea',
      author: byName['Ursula K. Le Guin'],
      year: 1968,
      genre: 'fantasy',
      read: true,
      rating: 5,
      tags: ['classic', 'magic'],
    },
    {
      title: 'The Left Hand of Darkness',
      author: byName['Ursula K. Le Guin'],
      year: 1969,
      genre: 'fiction',
      read: false,
      rating: null,
      tags: ['sci-fi'],
    },
    {
      title: 'Sapiens',
      author: byName['Yuval Noah Harari'],
      year: 2011,
      genre: 'history',
      read: true,
      rating: 4,
      tags: ['anthropology', 'history'],
    },
    {
      title: 'Homo Deus',
      author: byName['Yuval Noah Harari'],
      year: 2015,
      genre: 'non-fiction',
      read: false,
      rating: null,
      tags: ['future'],
    },
    {
      title: 'Designing Data-Intensive Applications',
      author: byName['Martin Kleppmann'],
      year: 2017,
      genre: 'science',
      read: true,
      rating: 5,
      tags: ['distributed', 'databases', 'systems'],
    },
    {
      title: '1984',
      author: byName['George Orwell'],
      year: 1949,
      genre: 'fiction',
      read: true,
      rating: 5,
      tags: ['classic', 'dystopia'],
    },
    {
      title: 'Animal Farm',
      author: byName['George Orwell'],
      year: 1945,
      genre: 'fiction',
      read: false,
      rating: null,
      tags: ['satire', 'classic'],
    },
    {
      title: 'Homage to Catalonia',
      author: byName['George Orwell'],
      year: 1938,
      genre: 'history',
      read: false,
      rating: null,
      tags: [],
    },
  ]);

  console.log(`Seeded ${authors.length} authors and ${books.length} books.`);
}

try {
  await seed();
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
