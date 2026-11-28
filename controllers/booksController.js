const { getAllBooks, getBook, createBook, updatingBook, deletingBook, getTotalBooks } =
    require("../models/booksModel");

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

const getBooks = (req, res, next) => {

    const title=req.query.title

    const pagination = parsePagination(req.query);
    if (!pagination) return next(Object.assign(new Error("Page must be 1–1000000 and limit must be 1–100"), { status: 400 }));
    const { page, limit } = pagination;

    const offset = (page - 1) * limit;

    getAllBooks(title,limit, offset,(err, results) => {

        if (err) {
            return next(err);
        }

         getTotalBooks(title, (err, totalResult) => {
            if (err) {
                return next(err);
            }

            const totalBooks = totalResult[0].total;
            const totalPages = Math.ceil(totalBooks / limit);

            res.status(200).json({
                success: true,
                message: "Books fetched successfully",
                data: results,
                currentPage: page,
                totalBooks,
                totalAvailableCopies: totalResult[0].totalAvailableCopies,
                totalPages
            });
        });
    });
};

const getBooksId = (req, res, next) => {

    const id = Number(req.params.id)

    getBook(id, (err, results) => {

        if (err) {
            return next(err);
        }

        if (results.length === 0) {
            const error = new Error("Book not found");
            error.status = 404;
            return next(error);
        }

        res.status(200).json({
            success: true,
            message: "Book fetched successfully",
            data: results[0]
        });
    })
}

const addBook = (req, res, next) => {

    const { title, author, category, available_copies } = req.body

    createBook(title, author, category, available_copies, (err, results) => {

        if (err) {
            return next(err);
        }
        
        res.status(201).json({ 
            success: true,
            message: "Book added successfully" });
    })
}

const updateBook = (req, res, next) => {

    const id = Number(req.params.id)
    const { title, author, category, available_copies } = req.body

    updatingBook(id, title, author, category, available_copies, (err, results) => {

        if (err) {
            return next(err);
        }

        if (results.affectedRows === 0) {
            const error = new Error("Book not found");
            error.status = 404;
            return next(error);
        }

        res.status(200).json({
            success: true,
            message: "Book updated successfully" });
    })
}

const deleteBook = (req, res, next) => {

    const id = Number(req.params.id)

    deletingBook(id, (err, results) => {
  if (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(400).json({
        success: false,
        message: "This book cannot be deleted because it has been issued before.",
      });
    }

    return next(err);
  }

  if (results.affectedRows === 0) {
    return res.status(404).json({
      success: false,
      message: "Book not found.",
    });
  }

  res.status(200).json({
    success: true,
    message: "Book deleted successfully.",
  });
});
}

module.exports = {
    getBooks, getBooksId, addBook, updateBook, deleteBook
};
