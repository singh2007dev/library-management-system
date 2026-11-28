const { validationResult } = require("express-validator");

const validate = (req, res, next) => {

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        const details = errors.array();
        const message = [...new Set(details.map((error) => error.msg))].join(" ");
        return res.status(400).json({
            success: false,
            message,
            errors: details
        });
    }

    next();
};

module.exports = validate;
