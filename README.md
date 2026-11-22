# 📚 BookSphere – Backend

BookSphere Backend is a RESTful API for a library management system built using Node.js, Express.js, and MySQL.

It provides authentication, authorization, book management, member management, and book issuing and returning operations for the BookSphere frontend.

## ✨ Features

- 🔐 User registration and login
- 🔑 JWT-based authentication
- 🔒 Password hashing with bcrypt
- 🛡️ Role-based authorization
- 📚 Book CRUD operations
- 🔎 Book search and pagination
- 👥 Member management
- 📖 Book issuing and returning
- 🗄️ MySQL database integration
- 🔄 Database transactions
- 🛡️ Security middleware
- 🚦 Rate limiting
- 🌐 CORS configuration
- 🏗️ MVC architecture
- ⚠️ Centralized error handling

## 🛠️ Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MySQL
- **Database Driver:** mysql2
- **Authentication:** JSON Web Token (JWT)
- **Password Security:** bcrypt
- **Security:** Helmet
- **Middleware:** CORS, express-rate-limit

## 🏗️ Architecture

The backend follows an MVC-style architecture.

```text
Client Request
     ↓
Routes
     ↓
Middleware
     ↓
Controllers
     ↓
Models
     ↓
MySQL Database
```

## 📁 Project Structure

```text
├── controllers/
├── models/
├── routes/
├── middleware/
├── db.js
├── server.js
├── package.json
└── .env
```

## 🗄️ Database

BookSphere uses MySQL to store application data.

### Main Tables

- **books:** Stores information about books available in the library.
- **members:** Stores library member information.
- **issued_books:** Stores book issue and return records.
- **user:** Stores application users and their roles.

## 🔄 Book Issue & Return

The backend uses MySQL database transactions during book issuing to maintain consistency between issued-book records and available book copies.

Returning a book updates the issue status and restores the available copy.

These operations are protected by role-based authorization.

## 🔐 Authentication & Authorization

BookSphere uses JWT for authentication and bcrypt for password hashing.

Role-based authorization is implemented at the backend level. Protected endpoints verify user permissions before allowing administrative operations.

This ensures that admin-only operations cannot be accessed simply by bypassing frontend restrictions.

## 🛡️ Security

The backend includes:

- Password hashing with bcrypt
- JWT authentication
- Role-based authorization
- Helmet security headers
- CORS configuration
- Rate limiting
- Environment variables for sensitive credentials
- Centralized error handling

## ⚙️ Getting Started

### Prerequisites

- Node.js
- npm
- MySQL Server
- Git

### 1. Clone the repository

```bash
git clone https://github.com/singh2007dev/library-management-system.git
cd library-management-system
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
PORT=5000

DB_HOST=your_database_host
DB_PORT=3306
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=your_database_name

JWT_SECRET=your_jwt_secret
```

Replace the placeholder values with your local MySQL database credentials and a secure JWT secret.

### 4. Start the server

For development:

```bash
npm run dev
```

Or, if using the production start script:

```bash
npm start
```

The API will normally run at:

```text
http://localhost:5000
```

The frontend communicates with the backend through the `/api/v1` API routes.

## 🔗 Related Repository

**Frontend Repository:**  
https://github.com/singh2007dev/library-management-frontend

## 👨‍💻 Author

**Ishveer Singh**

- GitHub: https://github.com/singh2007dev

Built as a full-stack project to gain practical experience with Node.js, Express.js, REST APIs, authentication, authorization, MySQL, MVC architecture, and backend security.
