const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { findUserByEmail, createUser } = require("../models/userModel");
const DUMMY_PASSWORD_HASH = "$2b$10$wa9DK/f5p6pAijD4nyNHheXM26ymx9BgTMcmaUgtG.yCfVswZzoI.";

const registerUser = (req, res, next) => {
    const { name, email, password } = req.body;

    findUserByEmail(email, (findError, results) => {
        if (findError) return next(findError);
        if (results.length > 0) {
            const error = new Error("Email already exists");
            error.status = 409;
            return next(error);
        }

        bcrypt.hash(password, 10)
            .then((hashedPassword) => {
                createUser(name, email, hashedPassword, (createError) => {
                    if (createError) {
                        if (createError.code === "ER_DUP_ENTRY") {
                            const error = new Error("Email already exists");
                            error.status = 409;
                            return next(error);
                        }
                        return next(createError);
                    }
                    return res.status(201).json({
                        success: true,
                        message: "User registered successfully"
                    });
                });
            })
            .catch(next);
    });
};

const loginUser = (req, res, next) => {
    const { email, password } = req.body;

    findUserByEmail(email, (findError, results) => {
        if (findError) return next(findError);
        if (results.length === 0) {
            return bcrypt.compare(password, DUMMY_PASSWORD_HASH)
                .then(() => res.status(401).json({
                    success: false,
                    message: "Invalid email or password"
                }))
                .catch(next);
        }

        bcrypt.compare(password, results[0].password)
            .then((isMatch) => {
                if (!isMatch) {
                    return res.status(401).json({
                        success: false,
                        message: "Invalid email or password"
                    });
                }

                const token = jwt.sign(
                    { id: results[0].id, role: results[0].role },
                    process.env.JWT_SECRET,
                    { expiresIn: "1h" }
                );

                return res.status(200).json({
                    success: true,
                    message: "You are successfully logged in",
                    data: {
                        token,
                        user: {
                            id: results[0].id,
                            name: results[0].name,
                            email: results[0].email,
                            role: results[0].role
                        }
                    }
                });
            })
            .catch(next);
    });
};

module.exports = { registerUser, loginUser };
