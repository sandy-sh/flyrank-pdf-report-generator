import { createTableBooks, seedTable, db, createTableReports } from './db.js';

createTableBooks();
createTableReports();
seedTable();

const { count } = db.prepare('SELECT COUNT(*) AS count FROM books').get();
console.log(`SELECT COUNT(*) -> ${count} books`);
