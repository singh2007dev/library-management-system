const { getAllissued_books, getAllissued_booksid, addingIssued_books, returningBook,getTotalIssuedBooks } =
    require("../models/issuedBooksModel")

const parsePagination = (query) => {
    const parse = (value, fallback, max) => {
        if (value === undefined) return fallback;
        if (!/^\d+$/.test(String(value))) return null;
        const number = Number(value);
        return Number.isSafeInteger(number) && number >= 1 && number <= max ? number : null;
    };
    const page = parse(query.page, 1, 1000000);
    const limit = parse(query.limit, 10, 100);
    return page && limit ? { page, limit } : null;
};

const getIssued_books = (req, res, next) => {

    const pagination = parsePagination(req.query);
    if (!pagination) return next(Object.assign(new Error("Page must be 1–1000000 and limit must be 1–100"), { status: 400 }));
    const { page, limit } = pagination;

    const offset = (page - 1) * limit;

    getAllissued_books(limit, offset, (err, results) => {

        if (err) {
            return next(err);
        }

        getTotalIssuedBooks((err, totalResult) => {
        if (err) return next(err);

        const totalIssuedBooks = totalResult[0].total;
        const totalPages = Math.ceil(totalIssuedBooks / limit);

        res.status(200).json({
            success: true,
            message: "Issued books fetched successfully",
            data: results,
            currentPage: page,
            totalIssuedBooks,
            totalActiveIssuedBooks: totalResult[0].totalActiveIssuedBooks,
            totalPages
        });
    });
    })
}

const getIssued_booksid = (req, res, next) => {

    const id = Number(req.params.id)

    getAllissued_booksid(id, (err, results) => {

        if (err) {
            return next(err);
        }

        if (results.length === 0) {
            const error = new Error("Issued book not found");
            error.status = 404;
            return next(error)
        }

        res.status(200).json({
            success: true,
            message: "Issued book fetched successfully",
            data: results[0]
        });
    })
}

const addIssued_books = (req, res, next) => {

    const { book_id, member_id, issue_date } = req.body

    addingIssued_books(book_id, member_id, issue_date, (err, results) => {

        if (err) {
            return next(err);
        }
        res.status(201).json({
            success: true,
            message: "Issued book added successfully"
        })

    })
}

const returnBook = (req, res, next) => {

    const { id } = req.params;

    returningBook(id, (err, results) => {

        if (err) {
            return next(err);
        }

        res.status(200).json({
            success: true,
            message: "Book returned successfully"
        });

    });
}


module.exports = { getIssued_books, getIssued_booksid, addIssued_books, returnBook }
