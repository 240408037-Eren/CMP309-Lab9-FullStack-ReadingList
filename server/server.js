import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';
import { handleDbError } from './errors.js';

async function verifyAuthorExists(authorId) {
  if (!mongoose.isObjectIdOrHexString(authorId)) {
    return 'Invalid author id format';
  }
  const exists = await Author.exists({ _id: authorId });
  if (!exists) {
    return 'Referenced author does not exist';
  }
  return null;
}

const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

// Restrict CORS strictly to the configured client origin
app.use(cors({ origin: CLIENT_ORIGIN, exposedHeaders: ['X-Total-Count', 'Location'] }));

// Parse incoming JSON payloads
app.use(express.json());

// Basic health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Deliberate async error to verify 500 error middleware
app.get('/api/crash', async () => {
  throw new Error('Simulated unexpected async failure');
});

// GET /api/authors - all authors sorted by name
app.get('/api/authors', async (_req, res) => {
  const authors = await Author.find().sort({ name: 1 });
  return res.json(authors);
});

// GET /api/authors/:id - single author
app.get('/api/authors/:id', async (req, res) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    return res.json(author);
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// POST /api/authors - create an author
app.post('/api/authors', async (req, res) => {
  try {
    const body = { ...(req.body || {}) };
    delete body.id;
    delete body._id;
    const created = await Author.create(body);
    return res.status(201).location(`/api/authors/${created.id}`).json(created);
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// PATCH /api/authors/:id - partially update an author
app.patch('/api/authors/:id', async (req, res) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    const body = req.body || {};
    if (Object.hasOwn(body, 'name')) author.name = body.name;
    if (Object.hasOwn(body, 'born')) author.born = body.born;
    await author.save();
    return res.json(author);
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// DELETE /api/authors/:id - delete an author only if they have no books
app.delete('/api/authors/:id', async (req, res) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    if (await Book.exists({ author: author._id })) {
      return res.status(409).json({ error: 'Cannot delete an author who still has books' });
    }
    await author.deleteOne();
    return res.status(204).send();
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// GET /api/books/:id - single book with populated author
app.get('/api/books/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id).populate('author', 'name');
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    return res.json(book);
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// POST /api/books - create a book from a complete body
app.post('/api/books', async (req, res) => {
  try {
    const body = { ...(req.body || {}) };
    delete body.id;
    delete body._id;

    if (body.author !== undefined) {
      const authorErr = await verifyAuthorExists(body.author);
      if (authorErr) {
        return res.status(400).json({ error: authorErr });
      }
    }

    const created = await Book.create(body);
    await created.populate('author', 'name');
    return res.status(201).location(`/api/books/${created.id}`).json(created);
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// PUT /api/books/:id - replace a book with a complete body (omitted optionals reset to defaults)
app.put('/api/books/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const body = req.body || {};
    if (body.author !== undefined) {
      const authorErr = await verifyAuthorExists(body.author);
      if (authorErr) {
        return res.status(400).json({ error: authorErr });
      }
    }

    book.title = body.title;
    book.author = body.author;
    book.year = body.year;
    book.genre = Object.hasOwn(body, 'genre') ? body.genre : 'other';
    book.read = Object.hasOwn(body, 'read') ? body.read : false;
    book.rating = Object.hasOwn(body, 'rating') ? body.rating : null;
    book.tags = Object.hasOwn(body, 'tags') ? body.tags : [];

    await book.save();
    await book.populate('author', 'name');
    return res.json(book);
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// PATCH /api/books/:id - partially update a book using find -> change -> save()
app.patch('/api/books/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const body = req.body || {};
    if (Object.hasOwn(body, 'author') && body.author !== undefined) {
      const authorErr = await verifyAuthorExists(body.author);
      if (authorErr) {
        return res.status(400).json({ error: authorErr });
      }
      book.author = body.author;
    }

    const patchable = ['title', 'year', 'genre', 'read', 'rating', 'tags'];
    for (const field of patchable) {
      if (Object.hasOwn(body, field)) {
        book[field] = body[field];
      }
    }

    await book.save();
    await book.populate('author', 'name');
    return res.json(book);
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// DELETE /api/books/:id - remove a book
app.delete('/api/books/:id', async (req, res) => {
  try {
    const deleted = await Book.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Book not found' });
    }
    return res.status(204).send();
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// Express 5 compliant 404 fallback for unmatched /api routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error-handling middleware (handles malformed JSON 400 and unexpected 500)
app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON in request body' });
  }
  console.error('Unhandled server error:', err);
  return res.status(500).json({ error: 'Something went wrong' });
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([Author.init(), Book.init()]);
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT} (allowing origin: ${CLIENT_ORIGIN})`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

start();
