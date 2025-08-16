const mysql = require('mysql2/promise');

const connection = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '123456', // Substitua pela sua senha do MySQL
    database: 'shopdb',
    port: 3306
});
module.exports = connection;

