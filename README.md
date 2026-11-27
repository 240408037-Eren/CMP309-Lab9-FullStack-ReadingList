# CMP309 Web Programming — Assignment 10: MongoDB & Mongoose Reading List

**Student:** Eren Ozan Yazar  
**Student ID:** 240408037  
**Course:** CMP309 Web Programming (Fall 2026)  
**Instructor:** Ali Daghighi  

---

## 1. Project Overview & Setup Instructions

This application extends the Reading List tracker from a server-memory store to MongoDB with Mongoose, running locally via Docker Compose (`mongo:8`). Books reference an `Author` document via `ObjectId` and embed `tags` directly.

### Prerequisites
- Docker Desktop (for `docker compose up -d`)
- Node.js (LTS) and npm

### 1. Start MongoDB
```bash
docker compose up -d
```

### 2. Configure & Seed the Server (`PORT=3000`)
```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```
Environment variables in `server/.env`:
- `PORT=3000`
- `CLIENT_ORIGIN=http://localhost:5173`
- `MONGODB_URI=mongodb://127.0.0.1:27017/readinglist`

### 3. Configure & Run the Client (`PORT=5173`)
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Environment variables in `client/.env`:
- `VITE_API_URL=http://localhost:3000`

---

## 2. Architecture & File Organization

```text
/
├─ compose.yaml                 # Local mongo:8 service on 127.0.0.1:27017 with named volume
├─ .gitignore                   # Ignores node_modules, dist, .env, .DS_Store
├─ README.md                    # Documentation, testing evidence, and reasoning answers
├─ server/
│  ├─ models/
│  │  ├─ toJSON.js              # Shared toJSON transform exposing id and hiding _id/__v
│  │  ├─ Author.js              # Author schema (name unique, optional born, timestamps)
│  │  └─ Book.js                # Book schema (author ref, rating validator, tags, unique index)
│  ├─ errors.js                 # Unified Mongoose error-to-HTTP translator (400 / 409)
│  ├─ seed.js                   # Idempotent seed script (5 authors, 10 books)
│  ├─ server.js                 # Express 5 app, connect-before-listen, authors/books/stats routes
│  ├─ .env.example              # Documented server environment template
│  └─ package.json              # ES modules + start, dev, seed scripts (--env-file=.env)
└─ client/
   ├─ src/
   │  ├─ api/
   │  │  ├─ request.js          # Shared fetch wrapper preserving 400 details and X-Total-Count
   │  │  ├─ books.js            # Book & stats API functions
   │  │  └─ authors.js          # Author API functions
   │  ├─ components/
   │  │  ├─ AuthorSection.jsx   # Add/list/delete authors and show 409 integrity errors
   │  │  ├─ BookControls.jsx    # Search, author, genre, tag, read, and sort controls
   │  │  ├─ BookForm.jsx        # Create/edit book form with author select, tags, and 400 details
   │  │  ├─ BookList.jsx        # Book cards with author name, tags, and X-Total-Count pagination
   │  │  └─ StatsPanel.jsx      # Reading statistics summary
   │  ├─ App.jsx                # Main state coordination and AbortController cleanup
   │  ├─ index.css              # Responsive layout and component styles
   │  └─ main.jsx               # React entry point
   ├─ .env.example              # Documented client environment template
   ├─ index.html                # Vite HTML entry
   └─ package.json              # React 18 + Vite configuration
```

---

## 3. Testing Evidence

### A. `curl --include` API Outputs

**1. `200` list with combined query parameters (`genre=fantasy&read=true&limit=2&page=1`) and `X-Total-Count`:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 3
Content-Type: application/json; charset=utf-8
Content-Length: 563
ETag: W/"233-vVPrcaCwW2c4L6RYRtLrffjq2bs"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"Dune","author":{"name":"Frank Herbert","id":"6b09889d6acd8ad80609fcd4"},"year":1965,"genre":"fantasy","read":true,"rating":5,"tags":["classic","sci-fi","epic"],"createdAt":"2026-11-27T13:41:49.381Z","updatedAt":"2026-11-27T13:41:49.381Z","id":"6b09889d6acd8ad80609fcd9"},{"title":"Dune Messiah","author":{"name":"Frank Herbert","id":"6b09889d6acd8ad80609fcd4"},"year":1969,"genre":"fantasy","read":true,"rating":4,"tags":["sci-fi","sequel"],"createdAt":"2026-11-27T13:41:49.381Z","updatedAt":"2026-11-27T13:41:49.381Z","id":"6b09889d6acd8ad80609fcda"}]
```

**2. `200` single book with populated author (`GET /api/books/6b09889d6acd8ad80609fcdc`):**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 292
ETag: W/"124-VMFo5IVA9RWr2JudxZt0ydbrFy4"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"The Left Hand of Darkness","author":{"name":"Ursula K. Le Guin","id":"6b09889d6acd8ad80609fcd5"},"year":1969,"genre":"fiction","read":false,"rating":null,"tags":["sci-fi"],"createdAt":"2026-11-27T13:41:49.381Z","updatedAt":"2026-11-27T13:41:49.381Z","id":"6b09889d6acd8ad80609fcdc"}
```

**3. `GET /api/stats` before creating a book:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 128
ETag: W/"80-Svnv2YSV74G3O4PAmdtBjOw+WNY"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":10,"read":6,"unread":4,"averageRating":4.7,"byGenre":{"non-fiction":1,"history":2,"fantasy":3,"fiction":3,"science":1}}
```

**4. `201` create book (`POST /api/books`) with `Location` header:**
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b0988a11535c4effe67ee50
Content-Type: application/json; charset=utf-8
Content-Length: 285
ETag: W/"11d-E4G8TfQLobZkezkgGm3f19l8mPw"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Children of Dune","author":{"name":"Frank Herbert","id":"6b09889d6acd8ad80609fcd4"},"year":1976,"genre":"fantasy","read":true,"rating":5,"tags":["sci-fi","classic"],"createdAt":"2026-11-27T13:41:53.286Z","updatedAt":"2026-11-27T13:41:53.286Z","id":"6b0988a11535c4effe67ee50"}
```

**5. `GET /api/stats` after creating the book:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 128
ETag: W/"80-I+I7JsvbjaGw6tTqwYku/Df/KbE"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":11,"read":7,"unread":4,"averageRating":4.7,"byGenre":{"non-fiction":1,"history":2,"fantasy":4,"fiction":3,"science":1}}
```

**6. `400` invalid body showing `details`:**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 90
ETag: W/"5a-y9O99FMZf3q+zTMbmcspdDUraFA"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Title is required","Year must be at least 1000"]}
```

**7. `400` rating sent for a book that is not read:**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 98
ETag: W/"62-oW2NajJiTrpuBnxyP/iDbgXrzZM"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating is only allowed when the book is marked as read"]}
```

**8. `400` malformed id (`GET /api/books/not-a-valid-id`):**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 30
ETag: W/"1e-fv+cMjjZML3ARte5RdQrI7kVR4w"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid _id format"}
```

**9. `404` well-formed id that does not exist (`GET /api/books/000000000000000000000000`):**
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

**10. `400` book with non-existent author id:**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 44
ETag: W/"2c-N91MBTBU4SWgKjOhc+ObZj6P4Rs"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Referenced author does not exist"}
```

**11. `409` duplicate book (case-insensitive title + same author):**
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 60
ETag: W/"3c-YJy0XpDp5agPe/8cl8QkvyagI8A"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with this title and author already exists"}
```

**12. `409` deleting an author who still has books:**
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 55
ETag: W/"37-D353Pe7P6Ls2vHxJ8x42via4/yc"
Date: Fri, 27 Nov 2026 13:41:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete an author who still has books"}
```

**13. `204` delete book followed by `404` on repeat:**
```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Fri, 27 Nov 2026 13:42:19 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Fri, 27 Nov 2026 13:42:19 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### B. `mongosh` Outputs (Inside Container)

```bash
docker compose exec mongo mongosh readinglist --quiet --eval "EJSON.stringify(db.books.findOne(), null, 2)"
```
```json
{
  "_id": { "$oid": "6b09889d6acd8ad80609fcd9" },
  "title": "Dune",
  "author": { "$oid": "6b09889d6acd8ad80609fcd4" },
  "year": 1965,
  "genre": "fantasy",
  "read": true,
  "rating": 5,
  "tags": ["classic", "sci-fi", "epic"],
  "__v": 0,
  "createdAt": { "$date": "2026-11-27T13:41:49.381Z" },
  "updatedAt": { "$date": "2026-11-27T13:41:49.381Z" }
}
```
Notice `author` is stored in MongoDB as a raw `ObjectId` reference (`$oid`), while `populate('author', 'name')` resolves it to `{ id, name }` in API JSON responses.

```bash
docker compose exec mongo mongosh readinglist --quiet --eval "EJSON.stringify(db.authors.findOne(), null, 2)"
```
```json
{
  "_id": { "$oid": "6b09889d6acd8ad80609fcd4" },
  "name": "Frank Herbert",
  "born": 1920,
  "__v": 0,
  "createdAt": { "$date": "2026-11-27T13:41:49.364Z" },
  "updatedAt": { "$date": "2026-11-27T13:41:49.364Z" }
}
```

```bash
docker compose exec mongo mongosh readinglist --quiet --eval "JSON.stringify(db.books.getIndexes(), null, 2)"
```
```json
[
  { "v": 2, "key": { "_id": 1 }, "name": "_id_" },
  {
    "v": 2,
    "key": { "title": 1, "author": 1 },
    "name": "title_1_author_1",
    "unique": true,
    "collation": {
      "locale": "en",
      "caseLevel": false,
      "caseFirst": "off",
      "strength": 2,
      "numericOrdering": false,
      "alternate": "non-ignorable",
      "maxVariable": "punct",
      "normalization": false,
      "backwards": false,
      "version": "57.1"
    }
  }
]
```
The compound unique index `title_1_author_1` uses `collation` with `strength: 2` so duplicate `(title, author)` pairs are rejected case-insensitively at the database level.

---

## 4. Reasoning Questions

1. **Persistence:**  
   Restarting the Express server and running `docker compose down` followed by `docker compose up -d` kept all `10` seeded books intact because `compose.yaml` mounts the named volume `mongo_data:/data/db` outside the container's writable layer. Running `docker compose down -v` followed by `docker compose up -d` removed `assignment_9_mongo_data` and brought up an empty database with `0` books.

2. **`unique`:**  
   Inserting a duplicate book returned `MongoServerError` with `code: 11000` (`E11000 duplicate key error`). In Mongoose, `unique: true` is a schema index definition rather than a validator, so MongoDB itself rejects duplicates at write time; `server/errors.js` checks `err.code === 11000` and translates it to `409 Conflict` with `{ error: "..." }`.

3. **Update validators:**  
   Running `Book.findByIdAndUpdate(id, { year: 2099 })` with no options succeeded and saved `year: 2099`, whereas passing `{ runValidators: true }` threw `ValidationError: Validation failed: year: Year cannot be in the future`. Even with `runValidators: true`, `findByIdAndUpdate` only sees the update payload rather than the full document (`this.read`), so `PATCH` and `PUT` use `findById` → mutate fields → `save()` to validate the `rating` vs `read` rule against the whole document.

4. **Not found vs invalid:**  
   A malformed id (such as `not-a-valid-id`) is not a 24-character hex `ObjectId`, so Mongoose throws a `CastError` and the API answers `400 Bad Request`. A well-formed 24-hex id that matches no document (`000000000000000000000000`) queries MongoDB cleanly and returns `null`, so the route answers `404 Not Found`.

5. **Embedding vs referencing:**  
   `tags` are embedded as a small bounded array (`<= 5` strings) because tags have no independent attributes and are always loaded with the book. `author` is referenced by `ObjectId` because authors have their own resource (`name`, `born`, unique constraint) and multiple books share one author; if tags later needed descriptions or global renaming across books, moving `Tag` to its own referenced collection would make sense.

6. **Integrity and `populate`:**  
   If the `Book.exists({ author })` check were removed and a referenced author were deleted, `Book.findById(...).populate('author', 'name')` would return `author: null` on the orphaned book. When fetching a list of 10 books with `populate('author', 'name')`, Mongoose sends **2 queries**: one `find` on `books` and one batched `$in` query on `authors` for the distinct author ids.

7. **Secrets and configuration:**  
   Only `server/.env` (ignored by `.gitignore`) holds the active `MONGODB_URI`, while `server/.env.example` and `compose.yaml` are committed with safe local defaults/placeholders. A classmate or hosted deployment can point to another MongoDB instance by editing `server/.env` (or setting `MONGODB_URI` in the environment) without changing any source file.

**Note on sorting by `rating`:** When sorting `GET /api/books?sort=rating&order=asc`, books without a rating (`rating: null`) appear **first** (`null` sorts before numbers `1..5` in MongoDB BSON type/value comparison); with `order=desc`, rated books (`5..1`) appear first and `null` ratings appear last.

---

## 5. Self-Study Notes

- **Case-insensitive unique index:** Applied a compound index `bookSchema.index({ title: 1, author: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } })` so titles differing only by case (e.g., `"Dune"` vs `"dune"`) trigger `11000` for the same author.
- **Aggregation pipeline (`$group` / `$facet`):** Implemented `GET /api/stats` using `Book.aggregate` with `$facet` (`$group` for totals/average rating and `$group` by `$genre`) so statistics are computed inside MongoDB rather than loading all documents into Node.js memory.
- **`isValidObjectId` vs `isObjectIdOrHexString`:** Used `mongoose.isObjectIdOrHexString(authorId)` in `verifyAuthorExists` because `isValidObjectId(12)` returns `true` for arbitrary 12-byte strings/numbers, whereas `isObjectIdOrHexString` strictly requires a 24-hex string or `ObjectId` instance.
- **`lean()` and `toJSON`:** Kept standard Mongoose documents (not `.lean()`) in routes so `toJSONTransform` always converts `_id` to `id` and strips `_id`/`__v`.

---

## 6. Technical Challenges Faced & Solutions

1. **Cross-Origin `X-Total-Count` Header Visibility:**  
   *Problem:* The React client could not read `X-Total-Count` from `fetchBooks` responses across `localhost:5173` → `localhost:3000`.  
   *Solution:* Added `exposedHeaders: ['X-Total-Count', 'Location']` to the `cors({ origin: CLIENT_ORIGIN })` configuration in `server/server.js`.
2. **Whole-Document Validation on Partial Updates:**  
   *Problem:* Updating only `rating` or only `read` via `PATCH` needs to know the other field's current value in the database.  
   *Solution:* Replaced direct update queries with `findById`, mutating only the provided fields, and calling `await book.save()` so the custom `rating` validator always sees the full document state.
