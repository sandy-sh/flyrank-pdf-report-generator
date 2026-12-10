import { createTableBooks, seedTable, db } from './db.js';

createTableBooks();
seedTable();

const { count } = db.prepare('SELECT COUNT(*) AS count FROM books').get();
console.log(`SELECT COUNT(*) -> ${count} books`);
