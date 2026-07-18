// Conexión a la base de datos.
const connection = require('../../db');
const bcrypt = require('bcrypt');

exports.all = async () => {
    const query = `
        SELECT id, username, '' AS password, role, nombre
        FROM usuarios
        ORDER BY username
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
        SELECT id, username, '' AS password, role, nombre
        FROM usuarios
        WHERE id = ?
    `;

    try {
        const [results] = await connection.query(query, [ID]);
        return (results.length === 1) ? results[0] : null;
    } catch (error) {
        throw error;
    }
};

exports.findByUsername = async (username) => {
    const query = `
        SELECT id, username, password, role, nombre
        FROM usuarios
        WHERE username = ?
    `;

    try {
        const [results] = await connection.query(query, [username]);
        return (results.length === 1) ? results[0] : null;
    } catch (error) {
        throw error;
    }
};

exports.create = async ({ username, password, nombre, role }) => {
    const passwordHash = await bcrypt.hash(password, 10);
    const id = await nextId();
    const query = `
        INSERT INTO usuarios (id, username, password, role, nombre)
        VALUES (?, ?, ?, ?, ?)
    `;

    try {
        await connection.query(query, [id, username, passwordHash, role, nombre]);
    } catch (error) {
        throw error;
    }
};

exports.update = async ({ ID, username, password, nombre, role }) => {
    try {
        if (password && password.trim() !== '') {
            const passwordHash = await bcrypt.hash(password, 10);
            const query = `
                UPDATE usuarios
                SET
                    username = ?,
                    password = ?,
                    role = ?,
                    nombre = ?
                WHERE id = ?
            `;
            const [result] = await connection.query(query, [username, passwordHash, role, nombre, ID]);
            return result;
        }

        const query = `
            UPDATE usuarios
            SET
                username = ?,
                role = ?,
                nombre = ?
            WHERE id = ?
        `;
        const [result] = await connection.query(query, [username, role, nombre, ID]);
        return result;
    } catch (error) {
        throw error;
    }
};

exports.updatePassword = async ({ ID, password }) => {
    const passwordHash = await bcrypt.hash(password, 10);
    const query = `
        UPDATE usuarios
        SET password = ?
        WHERE id = ?
    `;

    try {
        const [result] = await connection.query(query, [passwordHash, ID]);
        return result;
    } catch (error) {
        throw error;
    }
};

exports.delete = async (ID) => {
    const query = `
        DELETE
        FROM usuarios
        WHERE id = ?
    `;

    try {
        const [result] = await connection.query(query, [ID]);
        return result;
    } catch (error) {
        throw error;
    }
};

const nextId = async () => {
    const query = `
        SELECT COALESCE(MAX(id), 0) + 1 AS id
        FROM usuarios
    `;

    const [results] = await connection.query(query);
    return results[0].id;
};
