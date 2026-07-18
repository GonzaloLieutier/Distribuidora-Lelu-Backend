const pedidoModel = require('../models/pedidoModel');

const rolesGestion = ['ADMIN', 'VENDEDOR'];
const transiciones = {
    PENDIENTE: 'PREPARACION',
    PREPARACION: 'LISTO'
};

const puedeGestionar = (user) => rolesGestion.includes(user.role);
const puedeAcceder = (user, pedido) => puedeGestionar(user) || pedido.clienteId === user.id;

exports.index = async (req, res) => {
    try {
        const clienteId = req.user.role === 'CLIENTE' ? req.user.id : null;
        const results = await pedidoModel.all(clienteId);
        res.json({ success: true, results });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: 'Error al intentar recuperar los pedidos'
        });
    }
};

exports.show = async (req, res) => {
    const { ID } = req.params;

    try {
        const result = await pedidoModel.find(ID);

        if (result == null) {
            return res.status(404).json({ success: false, message: 'El pedido no existe' });
        }

        if (!puedeAcceder(req.user, result)) {
            return res.status(403).json({
                success: false,
                message: 'No tenés permisos para consultar este pedido'
            });
        }

        res.json({ success: true, result });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: 'Error al intentar recuperar el pedido'
        });
    }
};

exports.store = async (req, res) => {
    const items = req.body?.items;
    const errores = validarItems(items);

    if (errores.length > 0) {
        return res.status(400).json({
            success: false,
            message: 'Errores de validación',
            errors: errores
        });
    }

    const itemsAgrupados = agruparItems(items);

    try {
        const result = await pedidoModel.create({
            clienteId: req.user.id,
            items: itemsAgrupados
        });

        res.status(201).json({
            success: true,
            message: 'El pedido se ha creado correctamente',
            result
        });
    } catch (error) {
        console.log(error);

        if (error.code === 'PRODUCT_NOT_FOUND') {
            return res.status(404).json({ success: false, message: error.message });
        }

        if (error.code === 'INSUFFICIENT_STOCK') {
            return res.status(409).json({ success: false, message: error.message });
        }

        res.status(500).json({
            success: false,
            message: 'Error al intentar crear el pedido'
        });
    }
};

exports.updateStatus = async (req, res) => {
    const { ID } = req.params;
    const { estado = null } = req.body || {};

    if (!['PREPARACION', 'LISTO'].includes(estado)) {
        return res.status(400).json({
            success: false,
            message: 'El estado es incorrecto'
        });
    }

    try {
        const pedido = await pedidoModel.find(ID);

        if (pedido == null) {
            return res.status(404).json({ success: false, message: 'El pedido no existe' });
        }

        if (transiciones[pedido.estado] !== estado) {
            return res.status(409).json({
                success: false,
                message: `El pedido no puede pasar de ${pedido.estado} a ${estado}`
            });
        }

        await pedidoModel.updateStatus({ ID, estado });
        const result = await pedidoModel.find(ID);

        res.json({
            success: true,
            message: 'El estado del pedido se ha modificado correctamente',
            result
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: 'Error al intentar modificar el estado del pedido'
        });
    }
};

exports.destroy = async (req, res) => {
    const { ID } = req.params;

    try {
        const pedido = await pedidoModel.find(ID);

        if (pedido == null) {
            return res.status(404).json({ success: false, message: 'El pedido no existe' });
        }

        if (!puedeAcceder(req.user, pedido)) {
            return res.status(403).json({
                success: false,
                message: 'No tenés permisos para cancelar este pedido'
            });
        }

        await pedidoModel.delete(ID);
        res.json({
            success: true,
            message: 'El pedido se ha cancelado correctamente'
        });
    } catch (error) {
        console.log(error);

        if (error.code === 'ORDER_READY') {
            return res.status(409).json({ success: false, message: error.message });
        }

        res.status(500).json({
            success: false,
            message: 'Error al intentar cancelar el pedido'
        });
    }
};

const validarItems = (items) => {
    const errores = [];

    if (!Array.isArray(items) || items.length === 0) {
        errores.push('El pedido debe contener al menos un producto');
        return errores;
    }

    items.forEach((item, index) => {
        if (!Number.isInteger(Number(item?.id)) || Number(item.id) <= 0) {
            errores.push(`El producto de la posición ${index + 1} es incorrecto`);
        }

        if (!Number.isInteger(Number(item?.cantidad)) || Number(item.cantidad) <= 0) {
            errores.push(`La cantidad de la posición ${index + 1} es incorrecta`);
        }
    });

    return errores;
};

const agruparItems = (items) => {
    const agrupados = new Map();

    items.forEach((item) => {
        const id = Number(item.id);
        const cantidad = Number(item.cantidad);
        agrupados.set(id, (agrupados.get(id) || 0) + cantidad);
    });

    return Array.from(agrupados, ([id, cantidad]) => ({ id, cantidad }));
};
