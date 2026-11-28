require("dotenv").config();
const express = require("express")

const helmet = require("helmet");
const cors = require("cors");

const app = express();

const requiredEnvironment = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME", "JWT_SECRET"];
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]);
if (missingEnvironment.length) {
    throw new Error(`Missing required environment variables: ${missingEnvironment.join(", ")}`);
}
if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long");
}
if (process.env.DB_SSL_CA && !require("fs").existsSync(process.env.DB_SSL_CA)) {
    throw new Error("DB_SSL_CA must point to a readable CA certificate file");
}

const db = require("./db");

const { limiter } = require("./middleware/rateLimiter")

app.use(helmet());

const allowedOrigins = (process.env.CORS_ORIGINS || "https://library-management-frontend-teh2.onrender.com,http://localhost:5173,http://127.0.0.1:5173")
    .split(",").map((origin) => origin.trim()).filter(Boolean);
app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

app.use(limiter);

app.use(express.json());

const errorHandler = require("./middleware/errorHandler")

const bookRoutes = require("./routes/booksRoutes");
const membersRoutes = require("./routes/membersRoutes")
const issuedBooksRoutes = require("./routes/issuedBooksRoutes")
const authRoutes = require("./routes/authRoutes");

app.use("/api/v1/auth",authRoutes)
app.use("/api/v1/books",bookRoutes)
app.use("/api/v1/members",membersRoutes)
app.use("/api/v1/issued-books",issuedBooksRoutes)

app.use(errorHandler)

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

const shutdown = () => {
    db.end(() => process.exit(0));
};
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
