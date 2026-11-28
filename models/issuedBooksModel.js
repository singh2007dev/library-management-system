const db = require("../db");

const businessError = (message, status) => Object.assign(new Error(message), { status });

const getAllissued_books = (limit, offset, callback) => {
    db.query(`SELECT issued_books.id, books.title, members.name,
        issued_books.issue_date, issued_books.return_date, issued_books.status
        FROM issued_books
        INNER JOIN members ON issued_books.member_id = members.id
        INNER JOIN books ON issued_books.book_id = books.id
        ORDER BY issued_books.id DESC LIMIT ? OFFSET ?`, [limit, offset], callback);
};

const getTotalIssuedBooks = (callback) => {
    db.query(`SELECT COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'issued' THEN 1 ELSE 0 END), 0) AS totalActiveIssuedBooks
        FROM issued_books`, callback);
};

const getAllissued_booksid = (id, callback) => {
    db.query(`SELECT issued_books.id, books.title, members.name,
        issued_books.issue_date, issued_books.return_date
        FROM issued_books
        INNER JOIN members ON issued_books.member_id = members.id
        INNER JOIN books ON issued_books.book_id = books.id
        WHERE issued_books.id = ?`, [id], callback);
};

// Run each inventory mutation on one pinned connection. The callback is invoked
// only after commit/rollback cleanup has completed.
const runTransaction = (work, callback) => {
    db.getConnection((acquireError, connection) => {
        if (acquireError) return callback(acquireError);

        connection.beginTransaction((beginError) => {
            if (beginError) {
                connection.release();
                return callback(beginError);
            }

            let finished = false;
            const finish = (error, result) => {
                if (finished) return;
                finished = true;

                const complete = (finalError, discardConnection = false) => {
                    if (discardConnection) connection.destroy();
                    else connection.release();
                    callback(finalError || error, finalError ? undefined : result);
                };

                const rollback = (originalError) => connection.rollback((rollbackError) => {
                    complete(rollbackError || originalError, Boolean(rollbackError));
                });

                if (error) return rollback(error);
                connection.commit((commitError) => {
                    if (!commitError) return complete(null);
                    rollback(commitError);
                });
            };

            try {
                work(connection, finish);
            } catch (error) {
                finish(error);
            }
        });
    });
};

const addingIssued_books = (book_id, member_id, issue_date, callback) => {
    runTransaction((connection, finish) => {
        connection.query(
            "SELECT available_copies FROM books WHERE id = ? FOR UPDATE",
            [book_id],
            (readError, books) => {
                if (readError) return finish(readError);
                if (!books.length) return finish(businessError("Book not found", 404));
                if (books[0].available_copies <= 0) {
                    return finish(businessError("No copies available", 409));
                }

                connection.query(
                    "UPDATE books SET available_copies = available_copies - 1 WHERE id = ? AND available_copies > 0",
                    [book_id],
                    (updateError, updateResult) => {
                        if (updateError) return finish(updateError);
                        if (updateResult.affectedRows !== 1) {
                            return finish(businessError("No copies available", 409));
                        }

                        connection.query(
                            "INSERT INTO issued_books (book_id, member_id, issue_date, return_date, status) VALUES (?, ?, ?, NULL, 'issued')",
                            [book_id, member_id, issue_date],
                            (insertError, insertResult) => {
                                if (insertError) {
                                    if (insertError.code === "ER_NO_REFERENCED_ROW_2") {
                                        return finish(businessError("Member not found", 404));
                                    }
                                    return finish(insertError);
                                }
                                if (insertResult.affectedRows !== 1) {
                                    return finish(new Error("Book issue record was not created"));
                                }
                                finish(null, { message: "Book issued successfully" });
                            }
                        );
                    }
                );
            }
        );
    }, callback);
};

const returningBook = (id, callback) => {
    runTransaction((connection, finish) => {
        connection.query(
            "SELECT id, book_id, status FROM issued_books WHERE id = ? FOR UPDATE",
            [id],
            (readError, loans) => {
                if (readError) return finish(readError);
                if (!loans.length) return finish(businessError("Issued book not found", 404));
                const loan = loans[0];
                if (loan.status !== "issued") {
                    return finish(businessError("Book already returned", 409));
                }

                connection.query(
                    "UPDATE issued_books SET status = 'returned', return_date = CURDATE() WHERE id = ? AND status = 'issued'",
                    [id],
                    (loanError, loanResult) => {
                        if (loanError) return finish(loanError);
                        if (loanResult.affectedRows !== 1) {
                            return finish(businessError("Book already returned", 409));
                        }

                        connection.query(
                            "UPDATE books SET available_copies = available_copies + 1 WHERE id = ?",
                            [loan.book_id],
                            (bookError, bookResult) => {
                                if (bookError) return finish(bookError);
                                if (bookResult.affectedRows !== 1) {
                                    return finish(businessError("Book not found", 404));
                                }
                                finish(null, { message: "Book returned successfully" });
                            }
                        );
                    }
                );
            }
        );
    }, callback);
};

module.exports = {
    getAllissued_books, getAllissued_booksid, addingIssued_books,
    returningBook, getTotalIssuedBooks
};
