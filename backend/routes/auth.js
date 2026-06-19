const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const logger = require('../logger');
const crypto = require('crypto');

const router = express.Router();

router.post('/registro', async (req, res) => {
    const traceId = crypto.randomUUID();
    const ipCliente = req.ip || req.socket?.remoteAddress;
    const { nombre, email, password } = req.body;

    try {
        // Verificar si el usuario ya existe
        const usuarioExistente = await db.query('SELECT * FROM usuarios WHERE email = $1', [email]);
        
        if (usuarioExistente.rows.length > 0) {
            logger.warn('Intento de registro fallido: Email ya existe', {
                traceId,
                ip: ipCliente,
                email_intentado: email,
                eventoSeguridad: 'registro_fallido'
            });
            return res.status(400).json({ exito: false, error: 'El email ya está registrado.' });
        }

        // Hashear la contraseña
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // Guardar el nuevo usuario
        const nuevoUsuario = await db.query(
            'INSERT INTO usuarios (nombre, email, password_hash) VALUES ($1, $2, $3) RETURNING id, nombre, email',
            [nombre, email, passwordHash]
        );

        logger.info('Usuario registrado exitosamente', {
            traceId,
            ip: ipCliente,
            usuario_id: nuevoUsuario.rows[0].id,
            eventoSeguridad: 'registro_exitoso'
        });

        res.status(201).json({ exito: true, mensaje: 'Usuario registrado correctamente.' });
    } catch (error) {
        logger.error('Error interno durante el registro', {
            traceId,
            ip: ipCliente,
            mensaje: error.message,
            stack: error.stack,
            eventoSeguridad: 'error_sistema'
        });
        res.status(500).json({ exito: false, error: 'Error interno del servidor.' });
    }
});

router.post('/login', async (req, res) => {
    const traceId = crypto.randomUUID();
    const ipCliente = req.ip || req.socket?.remoteAddress;
    const { email, password } = req.body;

    try {
        // Buscar el usuario
        const result = await db.query('SELECT * FROM usuarios WHERE email = $1', [email]);
        const usuario = result.rows[0];

        if (!usuario) {
            // Escenario de Seguridad: Intento de acceso fallido (usuario no encontrado)
            logger.warn('Intento de login fallido: Usuario no encontrado', {
                traceId,
                ip: ipCliente,
                email_intentado: email,
                eventoSeguridad: 'ataque_fuerza_bruta_potencial'
            });
            return res.status(400).json({ exito: false, error: 'Credenciales inválidas.' });
        }

        // Validar contraseña
        const passwordValida = await bcrypt.compare(password, usuario.password_hash);
        
        if (!passwordValida) {
            // Escenario de Seguridad: Intento de acceso fallido (contraseña incorrecta)
            logger.warn('Intento de login fallido: Contraseña incorrecta', {
                traceId,
                ip: ipCliente,
                email_intentado: email,
                usuario_id: usuario.id,
                eventoSeguridad: 'ataque_fuerza_bruta_potencial'
            });
            return res.status(400).json({ exito: false, error: 'Credenciales inválidas.' });
        }

        // Generar Token JWT
        const token = jwt.sign(
            { id: usuario.id, nombre: usuario.nombre, email: usuario.email },
            process.env.JWT_SECRET,
            { expiresIn: '12h' } // El token expira en 12 horas
        );

        logger.info('Login exitoso', {
            traceId,
            ip: ipCliente,
            usuario_id: usuario.id,
            eventoSeguridad: 'login_exitoso'
        });

        res.json({
            exito: true,
            token,
            usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email }
        });
    } catch (error) {
        logger.error('Error interno durante el login', {
            traceId,
            ip: ipCliente,
            mensaje: error.message,
            stack: error.stack,
            eventoSeguridad: 'error_sistema'
        });
        res.status(500).json({ exito: false, error: 'Error interno del servidor.' });
    }
});

module.exports = router;
