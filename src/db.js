import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dbPath = fileURLToPath(new URL('../report.db', import.meta.url));
const booksPath = new URL('../books.json', import.meta.url);

const RATING_MAP = {
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    Five: 5,
};

const db = new DatabaseSync(dbPath);

function createTableBooks() {
    const createTableSQL = `
        CREATE TABLE IF NOT EXISTS books(
            id INTEGER PRIMARY KEY,
            title TEXT NOT NULL,
            price REAL NOT NULL,
            rating INTEGER NOT NULL,
            url TEXT NOT NULL
        )
    `;

    db.exec(createTableSQL);
}

function seedTable() {
    const books = JSON.parse(readFileSync(booksPath, 'utf8'));
    const insertQuery = db.prepare(
        'INSERT INTO books (title, price, rating, url) VALUES (?, ?, ?, ?)'
    );

    db.exec('BEGIN');
    try {
        
        db.exec('DELETE FROM books');
        for (const book of books) {
            const rating = RATING_MAP[book.rating_text];
            if (rating === undefined) {
                throw new Error(`Unexpected rating_text "${book.rating_text}" for "${book.title}"`);
            }
            insertQuery.run(book.title, book.price_gbp, rating, book.product_url);
        }
        db.exec('COMMIT');
        console.log(`Seeded ${books.length} books successfully`);
    } catch (err) {
        db.exec('ROLLBACK');
        console.error('Error seeding books data:', err.message);
        throw err;
    }
}

function getReportData() {
    const summaryQuery = `SELECT COUNT(*) AS total_books, AVG(price) AS average_price from books`;
    const topBooksQuery = `SELECT * FROM books ORDER BY price DESC LIMIT 5`;
    const ratingQuery = `SELECT rating, COUNT(*) AS total FROM books GROUP BY rating`;
    const allBooksQuery = `SELECT * FROM books`;

    const summary = db.prepare(summaryQuery).get();
    const topBooks = db.prepare(topBooksQuery).all();
    const ratingDistribution = db.prepare(ratingQuery).all();
    const allBooks = db.prepare(allBooksQuery).all();
    
    return {
        ...summary,
        topBooks,
        ratingDistribution,
        allBooks
    };
}

//console.log(JSON.stringify(getReportData(), null, 2));

export {
    createTableBooks,
    seedTable,
    getReportData,
    db
};