const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    // Keep diagnostics server-side while avoiding raw SQL, driver details, and
    // stack traces in API responses.
    const redact = (value) => {
        let output = String(value || "");
        [process.env.DB_PASSWORD, process.env.JWT_SECRET].filter(Boolean).forEach((secret) => {
            output = output.split(secret).join("[REDACTED]");
        });
        return output;
    };
    const diagnostic = {
        method: req.method,
        path: req.path,
        status: err.status || 500,
        code: err.code,
        message: redact(err.message)
    };
    console.error("Request failed:", diagnostic);

    const knownStatuses = [400, 401, 404, 409];
    const statusCode = knownStatuses.includes(err.status) ? err.status : 500;
    const safeMessage = statusCode === 500
        ? "Internal Server Error"
        : (err.publicMessage || err.message || "Request failed");

    res.status(statusCode).json({
        success: false,
        message: safeMessage
    });
};

module.exports = errorHandler;
