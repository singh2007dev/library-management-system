const db = require("../db");

const getAllBooks = (title,limit, offset, callback) => {

    if (title) {
        db.query(
            "SELECT * FROM books WHERE title LIKE ? ORDER BY id ASC LIMIT ? OFFSET ?",
            [`%${title}%`, limit, offset],callback);

    } else {
        db.query(
            "SELECT * FROM books ORDER BY id ASC LIMIT ? OFFSET ?",
            [limit, offset],callback);
    }
};

const getTotalBooks = (title, callback) => {
    if (title) {
        db.query(
            "SELECT COUNT(*) AS total, COALESCE(SUM(available_copies), 0) AS totalAvailableCopies FROM books WHERE title LIKE ?",
            [`%${title}%`],
            callback
        );
    } else {
        db.query(
            "SELECT COUNT(*) AS total, COALESCE(SUM(available_copies), 0) AS totalAvailableCopies FROM books",
            callback
        );
    }
};

const getBook = (id, callback) => {

    db.query(`select * from books where id =?`, [id], callback)
}

const createBook = (title, author, category, available_copies, callback) => {

    db.query(`insert into books (title,author,category,available_copies)
        values (?,?,?,?)`,
        [title, author, category, available_copies], callback)
}

const updatingBook = (id, title, author, category, available_copies, callback) => {

    db.query(`UPDATE books
        set title=?,author=?,category=?,available_copies=?
        where id =?`,
        [title, author, category, available_copies, id], callback)
}

const deletingBook = (id, callback) => {

    db.query(`delete from books where id=?`, [id], callback)
}


module.exports = {
    getAllBooks, getBook, createBook, updatingBook, deletingBook, getTotalBooks
};
