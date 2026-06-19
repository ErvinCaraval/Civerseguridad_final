const jwt = require('jsonwebtoken');
const logger = require('../logger');
const crypto = require('crypto');

function verificarToken(req, res, next) {
    // Si no trae un traceId desde la ruta, lo generamos aquí
    if (!req.traceId) {
        req.traceId = crypto.randomUUID();
    }
    
    const traceId = req.traceId;
    const ipCliente = req.ip || req.socket?.remoteAddress;

    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Formato "Bearer TOKEN"

    if (!token) {
        logger.warn('Intento de acceso denegado: Token no proporcionado', {
            traceId,
            ip: ipCliente,
            endpoint: req.originalUrl,
            eventoSeguridad: 'acceso_no_autorizado'
        });
        return res.status(401).json({ exito: false, error: 'Acceso denegado. Token no proporcionado.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.usuario = decoded; // Guardamos los datos del usuario en la request
        next();
    } catch (error) {
        logger.warn('Intento de acceso denegado: Token inválido o expirado', {
            traceId,
            ip: ipCliente,
            endpoint: req.originalUrl,
            errorMsg: error.message,
            eventoSeguridad: 'acceso_no_autorizado'
        });
        return res.status(403).json({ exito: false, error: 'Token inválido o expirado.' });
    }
}

module.exports = verificarToken;
