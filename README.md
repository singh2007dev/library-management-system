# BookSphere Backend

BookSphere Backend provides the REST API for managing a library’s books, members, and issue/return records. It also handles registration, login, JWT authentication, and role-based authorization for the BookSphere frontend.

## Demo

**Frontend demo:** [Unverified hosted application](https://library-management-frontend-teh2.onrender.com/) — availability has not been confirmed. The frontend requires this API and a reachable database to show live records.

Create an account through the frontend for normal-user access. Public registration assigns the `user` role; administrator access must be provisioned separately.

## Features and permissions

- Registration and login, bcrypt password hashing, and one-hour JWTs.
- Role checks enforced by the API.
- Book and member listing, search, pagination, and CRUD operations.
- Issue and return operations that update loan and book-copy records in a transaction.
- Dashboard totals and paginated issue records.
- Input validation, centralized error responses, Helmet security headers, CORS, and rate limiting.

| Role | Permissions |
| --- | --- |
| `user` | Read books, members, and issued-book records. |
| `admin` | User access plus create, update, and delete books and members; issue and return books. |

Registration creates a regular `user`. The backend does not accept a role from the public registration request.

## Technology

- Node.js and Express 5
- TiDB Cloud using the MySQL-compatible `mysql2` driver
- JSON Web Tokens (`jsonwebtoken`) and bcrypt
- `express-validator`
- Helmet, CORS, and `express-rate-limit`
- dotenv for local environment configuration

## Architecture and project structure

```text
HTTP request
    ↓
Express routes and validation
    ↓
Authentication / role middleware
    ↓
Controllers
    ↓
Models and mysql2 connection pool
    ↓
Existing MySQL-compatible database
```

```text
backend/
├── controllers/    # Request handling and API responses
├── middleware/     # Authentication, authorization, validation, errors, limits
├── models/         # SQL queries and issue/return transactions
├── routes/         # API route definitions and input rules
├── app.js          # Environment validation, Express setup, and server entry point
├── db.js           # mysql2 pool and TLS configuration
├── package.json
└── README.md
```

## Database configuration

The application connects to an **existing TiDB Cloud or other compatible MySQL database**. It does not create tables or run migrations on startup.

The following are the columns referenced by the current models and queries. They document code usage, not a complete schema or database constraints:

| Table | Columns referenced by the code |
| --- | --- |
| `books` | `id`, `title`, `author`, `category`, `available_copies` |
| `members` | `id`, `name`, `email`, `phone` |
| `users` | `id`, `name`, `email`, `password`, `role` |
| `issued_books` | `id`, `book_id`, `member_id`, `issue_date`, `return_date`, `status` |

The password value stored in `users.password` is a bcrypt hash. The models use the IDs to look up and relate records; issue/return operations expect those related records to exist.

**A database initialization script is not included in either repository.** Before starting, provision or select a compatible database with the required tables and columns. Obtain host, port, username, database name, TLS requirements, and any trusted CA certificate from your database provider. Do not point this application at a database whose schema has not been checked.

TLS is enabled by default with certificate verification. For TiDB Cloud, keep TLS enabled and provide the provider’s CA file through `DB_SSL_CA` if required by its connection instructions. `DB_SSL=false` disables TLS and should only be used for a trusted local database that does not support TLS.

## Environment variables

Create a `.env` file in the backend repository root. The values below are placeholders; replace them locally and never commit real credentials or secrets.

```env
PORT=5001
DB_HOST=your_database_host
DB_PORT=your_provider_port
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=your_database_name
JWT_SECRET=replace-with-a-random-secret-of-at-least-32-characters
CORS_ORIGINS=http://localhost:5173
DB_SSL=true
# Optional: absolute path to the provider's trusted CA certificate
DB_SSL_CA=/path/to/provider-ca.pem
```

| Variable | Required? | Default / constraint | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `5001` | HTTP port for the API. Hosting platforms may provide this value. |
| `DB_HOST` | Yes | — | Database host from the provider. |
| `DB_PORT` | No | MySQL driver default (`3306`) | Database port. Use the port specified by your provider; TiDB Cloud connection settings may differ from local MySQL. |
| `DB_USER` | Yes | — | Database user. |
| `DB_PASSWORD` | Yes | — | Database password. |
| `DB_NAME` | Yes | — | Existing database name. |
| `JWT_SECRET` | Yes | At least 32 characters | Secret used to sign and verify JWTs. Use a random private value; never reuse the example. |
| `CORS_ORIGINS` | No | Comma-separated list; defaults to the configured BookSphere Render frontend plus `http://localhost:5173` and `http://127.0.0.1:5173` | Allowed browser origins. Set this to the exact frontend origin(s) for your environment. |
| `DB_SSL` | No | Enabled unless the exact value `false` is supplied | Controls database TLS. Keep enabled for cloud databases. |
| `DB_SSL_CA` | No | No custom CA file | Optional path to a trusted CA certificate. When provided, startup checks that the file exists and the pool uses it for TLS verification. |

Startup fails if a required variable is missing, if `JWT_SECRET` is shorter than 32 characters, or if a configured CA path does not exist. Environment values are not printed in these validation errors.

## Run locally

### Prerequisites

- Node.js and npm
- An existing compatible database configured as described above
- The frontend repository for browser-based use

Clone and install the backend:

```bash
git clone https://github.com/singh2007dev/library-management-system.git
cd library-management-system
npm install
```

Create and fill in `.env`, then start the server:

```bash
npm start
```

The entry point is `app.js`. `npm start` runs `node app.js`. The default API origin is <http://localhost:5001>; routes are mounted under `/api/v1`. There is no separate development or test script in `package.json`.

In the frontend repository, set `VITE_API_BASE_URL=http://localhost:5001/api/v1` in `.env.local` and run `npm run dev`.

## API reference

All paths below are prefixed with `/api/v1`. JSON request bodies require `Content-Type: application/json`. Protected routes require `Authorization: Bearer <JWT>`; login tokens expire after one hour.

Unless stated otherwise, every field listed for a `POST` or `PUT` request is required. IDs in path parameters must be positive integers.

### Authentication

| Method and endpoint | Authentication | Purpose and required fields |
| --- | --- | --- |
| `POST /auth/register` | Public | Register with `name` (3–50 characters), valid `email`, and `password` (6–30 characters). The server assigns the `user` role. |
| `POST /auth/login` | Public | Login with `email` and `password`. |

Example registration request:

```bash
curl -X POST http://localhost:5001/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Taylor Reader","email":"reader@example.com","password":"replace-with-your-password"}'
```

Example login request:

```bash
curl -X POST http://localhost:5001/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"reader@example.com","password":"replace-with-your-password"}'
```

For protected examples, set `$TOKEN` in your local shell to the `data.token` value returned by your own login request. Do not paste a real token into this README.

Successful registration returns HTTP 201 with `success` and `message`. Login returns HTTP 200 with `success`, `message`, and `data` containing `token` and `user` (`id`, `name`, `email`, `role`). Invalid credentials return HTTP 401 with a generic message.

### Books

| Method and endpoint | Role | Purpose / request fields |
| --- | --- | --- |
| `GET /books` | `user`, `admin` | List/search books. Optional query parameters: `page`, `limit`, `title`. |
| `GET /books/:id` | `user`, `admin` | Fetch one book by positive integer ID. |
| `POST /books` | `admin` | Create with `title`, `author`, `category`, `available_copies`. |
| `PUT /books/:id` | `admin` | Replace those same fields for a book. |
| `DELETE /books/:id` | `admin` | Delete a book by ID. A book referenced by issue history cannot be deleted. |

Book validation requires a title of 3–100 characters, an author up to 50 characters, a category up to 50 characters, and a non-negative integer `available_copies`.

Example list request:

```bash
curl 'http://localhost:5001/api/v1/books?page=1&limit=10&title=history' \
  -H "Authorization: Bearer $TOKEN"
```

The list response contains `success`, `message`, `data`, `currentPage`, `totalBooks`, `totalAvailableCopies`, and `totalPages`. Item and detail fields follow the columns listed in the database section. Pagination defaults to page 1 and 10 records; `limit` is capped at 100.

### Members

| Method and endpoint | Role | Purpose / request fields |
| --- | --- | --- |
| `GET /members` | `user`, `admin` | List/search members. Optional query parameters: `page`, `limit`, `name`. |
| `GET /members/:id` | `user`, `admin` | Fetch one member by positive integer ID. |
| `POST /members` | `admin` | Create with `name`, `email`, `phone`. |
| `PUT /members/:id` | `admin` | Replace those same fields for a member. |
| `DELETE /members/:id` | `admin` | Delete a member by ID. |

Member validation requires a name of 3–50 letters/spaces, a valid email, and a 10-digit Indian mobile number beginning with 6–9. The list response contains `success`, `message`, `data`, `currentPage`, `totalMembers`, and `totalPages`. Pagination uses the same defaults and maximum as Books.

### Issued books

| Method and endpoint | Role | Purpose / request fields |
| --- | --- | --- |
| `GET /issued-books` | `user`, `admin` | List issue/return records. Optional query parameters: `page`, `limit`. |
| `GET /issued-books/:id` | `user`, `admin` | Fetch one issue record by positive integer ID. |
| `POST /issued-books` | `admin` | Issue a book with positive integer `book_id`, positive integer `member_id`, and a valid ISO-8601 `issue_date` (the frontend sends `YYYY-MM-DD`). |
| `PUT /issued-books/:id/return` | `admin` | Return an issued record. No request body is required. |

Example issue request:

```bash
curl -X POST http://localhost:5001/api/v1/issued-books \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"book_id":1,"member_id":1,"issue_date":"2026-11-28"}'
```

The list response contains `success`, `message`, `data`, `currentPage`, `totalIssuedBooks`, `totalActiveIssuedBooks`, and `totalPages`. List items include `id`, book `title`, member `name`, `issue_date`, `return_date`, and `status`. The detail response includes `id`, `title`, `name`, `issue_date`, and `return_date` as selected by the controller.

Pagination defaults to page 1 and 10 records, with a maximum `limit` of 100. Validation failures return HTTP 400. Authentication failures return 401, role failures 403, missing records 404, and issue/return conflicts may return 409.

## Security and deployment notes

- Never commit `.env` files or publish database credentials, JWT secrets, tokens, or reusable demo passwords.
- Keep database TLS enabled in cloud deployments and configure `DB_SSL_CA` when the provider requires a custom trusted CA.
- Set `CORS_ORIGINS` to the exact deployed frontend origin(s); do not use a wildcard for credentialed requests.
- The API uses Helmet, a general rate limiter (500 requests per 15 minutes), and a stricter login limiter (10 attempts per 15 minutes).
- Public registration cannot assign the `admin` role. Provision administrative access through a controlled database/admin process.
- The published demo URL above is unverified; no live login or database check was performed for this documentation update.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Start the API with `node app.js`. |

No backend test, lint, or development script is currently defined in `package.json`.

## Related project

- [BookSphere frontend repository](https://github.com/singh2007dev/library-management-frontend)
- [Author GitHub profile](https://github.com/singh2007dev)
