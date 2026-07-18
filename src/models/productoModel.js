// Conexión a la base de datos.
const connection = require('../../db');

exports.all = async () => {
    const query = `
        SELECT id, nombre, precio, stock, categoria
        FROM productos
        ORDER BY nombre
    `;

    try {
        const [results] = await connection.query(query);
        return results;
    } catch (error) {
        throw error;
    }
};

exports.find = async (ID) => {
    const query = `
        SELECT id, nombre, precio, stock, categoria
        FROM productos
        WHERE id = ?
    `;

    try {
        const [results] = await connection.query(query, [ID]);
        return (results.length === 1) ? results[0] : null;
    } catch (error) {
        throw error;
    }
};

exports.create = async ({ nombre, precio, stock, categoria }) => {
    const query = `
        INSERT INTO productos (nombre, precio, stock, categoria)
        VALUES (?, ?, ?, ?)
    `;

    try {
        await connection.query(query, [nombre, precio, stock, categoria]);
    } catch (error) {
        throw error;
    }
};

exports.update = async ({ ID, nombre, precio, stock, categoria }) => {
    const query = `
        UPDATE productos
        SET
            nombre = ?,
            precio = ?,
            stock = ?,
            categoria = ?
        WHERE id = ?
    `;

    try {
        const [result] = await connection.query(query, [nombre, precio, stock, categoria, ID]);
        return result;
    } catch (error) {
        throw error;
    }
};

exports.delete = async (ID) => {
    const query = `
        DELETE
        FROM productos
        WHERE id = ?
    `;

    try {
        const [result] = await connection.query(query, [ID]);
        return result;
    } catch (error) {
        throw error;
    }
};
