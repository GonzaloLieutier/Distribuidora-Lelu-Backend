const usuarioModel = require('../models/usuarioModel');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.index = async (req, res) => {
    try {
        const results = await usuarioModel.all();
        res.json({ success: true, results });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: 'Error al intentar recuperar los usuarios'
        });
    }
};

exports.show = async (req, res) => {
    const { ID } = req.params;

    try {
        const result = await usuarioModel.find(ID);

        if (result == null) {
            return res.status(404).json({
                success: false,
                message: 'El usuario no existe'
            });
        }

        res.json({ success: true, result });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: 'Error al intentar recuperar el usuario'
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

    const { username = null, password = null, nombre = null, role = null } = req.body;
    const errores = validarUsuario({ username, password, nombre, role }, true);

    if (errores.length > 0) {
        return res.status(400).json({
            success: false,
            message: 'Errores de validación',
            errors: errores
        });
    }

    try {
        await usuarioModel.create({ username, password, nombre, role });
        res.status(201).json({
            success: true,
            message: 'El usuario se ha creado correctamente'
        });
    } catch (error) {
        console.log(error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe un usuario con ese nombre'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Error al intentar crear el usuario'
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

    const { username = null, password = null, nombre = null, role = null } = req.body;
    const errores = validarUsuario({ username, nombre, role }, false);

    if (errores.length > 0) {
        return res.status(400).json({
            success: false,
            message: 'Errores de validación',
            errors: errores
        });
    }

    try {
        const result = await usuarioModel.update({ ID, username, password, nombre, role });

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'El usuario no existe'
            });
        }

        res.json({
            success: true,
            message: 'El usuario se ha modificado correctamente'
        });
    } catch (error) {
        console.log(error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe un usuario con ese nombre'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Error al intentar modificar el usuario'
        });
    }
};

exports.destroy = async (req, res) => {
    const { ID } = req.params;

    if (Number(ID) === req.user.id) {
        return res.status(409).json({
            success: false,
            message: 'No podés eliminar tu propio usuario'
        });
    }

    try {
        const result = await usuarioModel.delete(ID);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'El usuario no existe'
            });
        }

        res.json({
            success: true,
            message: 'El usuario se ha eliminado correctamente'
        });
    } catch (error) {
        console.log(error);

        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                success: false,
                message: 'El usuario no puede eliminarse porque tiene pedidos asociados'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Error al intentar eliminar el usuario'
        });
    }
};

exports.resetPassword = async (req, res) => {
    const { ID } = req.params;
    const { password = '1234' } = req.body || {};

    if (!password || password.trim() === '') {
        return res.status(400).json({
            success: false,
            message: 'La contraseña es incorrecta'
        });
    }

    try {
        const result = await usuarioModel.updatePassword({ ID, password });

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'El usuario no existe'
            });
        }

        res.json({
            success: true,
            message: 'La contraseña se ha restablecido correctamente'
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: 'Error al intentar restablecer la contraseña'
        });
    }
};

exports.login = async (req, res) => {
    if (!req.body) {
        return res.status(400).json({
            success: false,
            message: 'Petición incorrecta'
        });
    }

    const { username = null, password = null } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'Usuario y contraseña son obligatorios'
        });
    }

    try {
        const usuario = await usuarioModel.findByUsername(username);

        if (usuario == null) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas'
            });
        }

        const passwordOk = await bcrypt.compare(password, usuario.password);

        if (!passwordOk) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas'
            });
        }

        const payload = {
            id: usuario.id,
            username: usuario.username,
            nombre: usuario.nombre,
            role: usuario.role
        };

        const accessToken = jwt.sign(
            payload,
            process.env.JWT_ACCESS_TOKEN_SECRET,
            { expiresIn: '2h' }
        );

        res.json({
            success: true,
            message: 'Inicio de sesión exitoso',
            user: payload,
            accessToken
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: 'Error al intentar iniciar sesión'
        });
    }
};

const validarUsuario = ({ username, password, nombre, role }, validarPassword = false) => {
    const errores = [];
    const rolesPermitidos = ['ADMIN', 'VENDEDOR', 'CLIENTE'];

    if (!username || username.trim() === '') {
        errores.push('El usuario es incorrecto');
    }

    if (validarPassword && (!password || password.trim() === '')) {
        errores.push('La contraseña es incorrecta');
    }

    if (!nombre || nombre.trim() === '') {
        errores.push('El nombre es incorrecto');
    }

    if (!role || !rolesPermitidos.includes(role)) {
        errores.push('El rol es incorrecto');
    }

    return errores;
};
