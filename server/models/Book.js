import mongoose from 'mongoose';
import { toJSONTransform } from './toJSON.js';

export const BOOK_GENRES = [
  'fiction',
  'non-fiction',
  'science',
  'history',
  'fantasy',
  'other',
];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minLength: [1, 'Title must be at least 1 character'],
      maxLength: [100, 'Title must be at most 100 characters'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Author',
      required: [true, 'Author is required'],
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1000, 'Year must be at least 1000'],
      max: [new Date().getFullYear(), 'Year cannot be in the future'],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be an integer',
      },
    },
    genre: {
      type: String,
      enum: {
        values: BOOK_GENRES,
        message: `Genre must be one of: ${BOOK_GENRES.join(', ')}`,
      },
      default: 'other',
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      validate: [
        {
          validator: (v) => v === null || v === undefined || (Number.isInteger(v) && v >= 1 && v <= 5),
          message: 'Rating must be an integer between 1 and 5, or null',
        },
        {
          validator: function (v) {
            if (v === null || v === undefined) return true;
            return this.read === true;
          },
          message: 'Rating is only allowed when the book is marked as read',
        },
      ],
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minLength: [1, 'Each tag must be at least 1 character'],
          maxLength: [20, 'Each tag must be at most 20 characters'],
        },
      ],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 5,
        message: 'A book can have at most 5 tags',
      },
    },
  },
  {
    timestamps: true,
    strict: true,
    toJSON: { transform: toJSONTransform },
  }
);

// Case-insensitive unique index on title per author
bookSchema.index(
  { title: 1, author: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

const Book = mongoose.model('Book', bookSchema);

export default Book;
