const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Crear directorio de logs si no existe
const logDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir);
}

// Formato personalizado para el log
const logFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    winston.format.errors({ stack: true }), // Capturar el stack trace si se pasa un error
    winston.format.json() // Estructurar todo el output como JSON
);

const logger = winston.createLogger({
    level: 'info',
    format: logFormat,
    defaultMeta: { service: 'riego-optimo-api' },
    transports: [
        // Transporte 1: Archivo dedicado para auditoría/seguridad
        new winston.transports.File({ 
            filename: path.join(logDir, 'seguridad.log'),
            level: 'info' // Guardamos todo en el archivo
        }),
        // Transporte 2: Salida por consola (Legible para humanos)
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.printf(({ timestamp, level, message, ...meta }) => {
                    // Formatear el meta-objeto JSON de forma indentada para que no se vea feo
                    const metaString = Object.keys(meta).length ? '\n' + JSON.stringify(meta, null, 2) : '';
                    return `${timestamp} [${level}]: ${message} ${metaString}`;
                })
            )
        })
    ],
});

module.exports = logger;
