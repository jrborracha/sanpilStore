const mysql = require('mysql2');

const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Super123',
    database: 'shopdb',
    port: 3006 // A porta padrão do MySQL é 3306, mas você pode especificar outra se necessário});

connection.connect()

connection.query('SELECT * FROM produtos', function (error, results, fields) {
    if (error) {
        console.error('Erro ao conectar:', error);
    } else {
        console.log('Produtos encontrados:', results);
    }
    connection.end();
}) 