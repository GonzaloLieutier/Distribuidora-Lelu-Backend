// Conexión a la base de datos.
const connection = require('../../db');

const mapPedidoRows = (rows) => {
    const pedidos = new Map();

    rows.forEach((row) => {
        if (!pedidos.has(row.id)) {
            pedidos.set(row.id, {
                id: row.id,
                clienteId: row.cliente_id,
                clienteNombre: row.cliente_nombre,
                estado: row.estado,
                fecha: row.fecha,
                total: Number(row.total),
                items: []
            });
        }

        if (row.producto_id !== null) {
            pedidos.get(row.id).items.push({
                id: row.producto_id,
                nombre: row.nombre_producto,
                precio: Number(row.precio_unitario),
                cantidad: row.cantidad
            });
        }
    });

    return Array.from(pedidos.values());
};

const selectPedidos = async (where = '', params = [], db = connection) => {
    const query = `
        SELECT
            p.id,
            p.cliente_id,
            u.nombre AS cliente_nombre,
            p.estado,
            p.fecha,
            p.total,
            pi.producto_id,
            pi.nombre_producto,
            pi.precio_unitario,
            pi.cantidad
        FROM pedidos p
        INNER JOIN usuarios u ON u.id = p.cliente_id
        LEFT JOIN pedido_items pi ON pi.pedido_id = p.id
        ${where}
        ORDER BY p.fecha DESC, p.id DESC, pi.id ASC
    `;

    const [rows] = await db.query(query, params);
    return mapPedidoRows(rows);
};

exports.all = async (clienteId = null) => {
    if (clienteId !== null) {
        return selectPedidos('WHERE p.cliente_id = ?', [clienteId]);
    }

    return selectPedidos();
};

exports.find = async (ID, db = connection) => {
    const pedidos = await selectPedidos('WHERE p.id = ?', [ID], db);
    return (pedidos.length === 1) ? pedidos[0] : null;
};

exports.create = async ({ clienteId, items }) => {
    const db = await connection.getConnection();

    try {
        await db.beginTransaction();

        const ids = items.map((item) => item.id);
        const placeholders = ids.map(() => '?').join(', ');
        const [productos] = await db.query(`
            SELECT id, nombre, precio, stock
            FROM productos
            WHERE id IN (${placeholders})
            FOR UPDATE
        `, ids);

        const productosPorId = new Map(productos.map((producto) => [producto.id, producto]));
        let total = 0;

        for (const item of items) {
            const producto = productosPorId.get(item.id);

            if (!producto) {
                const error = new Error(`El producto ${item.id} no existe`);
                error.code = 'PRODUCT_NOT_FOUND';
                throw error;
            }

            if (producto.stock < item.cantidad) {
                const error = new Error(`Stock insuficiente para ${producto.nombre}`);
                error.code = 'INSUFFICIENT_STOCK';
                throw error;
            }

            total += Number(producto.precio) * item.cantidad;
        }

        const [pedidoResult] = await db.query(`
            INSERT INTO pedidos (cliente_id, estado, total)
            VALUES (?, 'PENDIENTE', ?)
        `, [clienteId, total]);

        for (const item of items) {
            const producto = productosPorId.get(item.id);

            await db.query(`
                INSERT INTO pedido_items
                    (pedido_id, producto_id, nombre_producto, precio_unitario, cantidad)
                VALUES (?, ?, ?, ?, ?)
            `, [pedidoResult.insertId, producto.id, producto.nombre, producto.precio, item.cantidad]);

            await db.query(`
                UPDATE productos
                SET stock = stock - ?
                WHERE id = ?
            `, [item.cantidad, producto.id]);
        }

        await db.commit();
        return await exports.find(pedidoResult.insertId);
    } catch (error) {
        await db.rollback();
        throw error;
    } finally {
        db.release();
    }
};

exports.updateStatus = async ({ ID, estado }) => {
    const query = `
        UPDATE pedidos
        SET estado = ?
        WHERE id = ?
    `;
    const [result] = await connection.query(query, [estado, ID]);
    return result;
};

exports.delete = async (ID) => {
    const db = await connection.getConnection();

    try {
        await db.beginTransaction();

        const [pedidos] = await db.query(`
            SELECT id, estado
            FROM pedidos
            WHERE id = ?
            FOR UPDATE
        `, [ID]);

        if (pedidos.length === 0) {
            await db.rollback();
            return null;
        }

        if (pedidos[0].estado === 'LISTO') {
            const error = new Error('Los pedidos listos no pueden cancelarse');
            error.code = 'ORDER_READY';
            throw error;
        }

        const [items] = await db.query(`
            SELECT producto_id, cantidad
            FROM pedido_items
            WHERE pedido_id = ?
            FOR UPDATE
        `, [ID]);

        for (const item of items) {
            await db.query(`
                UPDATE productos
                SET stock = stock + ?
                WHERE id = ?
            `, [item.cantidad, item.producto_id]);
        }

        await db.query('DELETE FROM pedido_items WHERE pedido_id = ?', [ID]);
        await db.query('DELETE FROM pedidos WHERE id = ?', [ID]);
        await db.commit();

        return { affectedRows: 1 };
    } catch (error) {
        await db.rollback();
        throw error;
    } finally {
        db.release();
    }
};
