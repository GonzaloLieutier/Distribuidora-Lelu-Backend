const productoModel = require('../models/productoModel');

exports.index = async (req, res) => {
    try {
        const results = await productoModel.all();
        res.json({ success: true, results });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            message: 'Error al intentar recuperar los productos'
        });
    }
};

exports.show = async (req, res) => {
    const { ID } = req.params;

    try {
        const result = await productoModel.find(ID);

        if (result == null) {
            return res.status(404).json({
                success: false,
                message: 'El producto no existe'
            });
        }

        res.json({ success: true, result });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: 'Error al intentar recuperar el producto'
        });
    }
};

exports.store = async (req, res) => {
    if (!req.body) {
        return res.status(400).json({
            success: false,
            message: 'Petición incorrecta'
        });
    }

    const { nombre = null, precio = null, stock = null, categoria = null } = req.body;
    const errores = validarProducto({ nombre, precio, stock, categoria });

    if (errores.length > 0) {
        return res.status(400).json({
            success: false,
            message: 'Errores de validación',
            errors: errores
        });
    }

    try {
        await productoModel.create({ nombre, precio, stock, categoria });
        res.status(201).json({
            success: true,
            message: 'El producto se ha creado correctamente'
        });
    } catch (error) {
        console.log(error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe un producto con ese ID'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Error al intentar crear el producto'
        });
    }
};

exports.update = async (req, res) => {
    const { ID } = req.params;

    if (!req.body) {
        return res.status(400).json({
            success: false,
            message: 'Petición incorrecta'
        });
    }

    const { nombre = null, precio = null, stock = null, categoria = null } = req.body;
    const errores = validarProducto({ nombre, precio, stock, categoria });

    if (errores.length > 0) {
        return res.status(400).json({
            success: false,
            message: 'Errores de validación',
            errors: errores
        });
    }

    try {
        const result = await productoModel.update({ ID, nombre, precio, stock, categoria });

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'El producto no existe'
            });
        }

        res.json({
            success: true,
            message: 'El producto se ha modificado correctamente'
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: 'Error al intentar modificar el producto'
        });
    }
};

exports.destroy = async (req, res) => {
    const { ID } = req.params;

    try {
        const result = await productoModel.delete(ID);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'El producto no existe'
            });
        }

        res.json({
            success: true,
            message: 'El producto se ha eliminado correctamente'
        });
    } catch (error) {
        console.log(error);

        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                success: false,
                message: 'El producto no puede eliminarse porque pertenece a un pedido'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Error al intentar eliminar el producto'
        });
    }
};

const validarProducto = ({ id, nombre, precio, stock, categoria }, validarId = false) => {
    const errores = [];

    if (validarId && (!id || isNaN(id))) {
        errores.push('El ID es incorrecto');
    }

    if (!nombre || nombre.trim() === '') {
        errores.push('El nombre es incorrecto');
    }

    if (precio === null || precio === '' || isNaN(precio)) {
        errores.push('El precio es incorrecto');
    }

    if (stock === null || stock === '' || isNaN(stock)) {
        errores.push('El stock es incorrecto');
    }

    if (!categoria || categoria.trim() === '') {
        errores.push('La categoría es incorrecta');
    }

    return errores;
};
