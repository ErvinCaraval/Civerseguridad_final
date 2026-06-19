/**
 * Servidor Express: Archivo Principal
 * 
 * Propósito: Inicializar la aplicación, middlewares y rutas.
 * Patrón: Clean Architecture.
 * 
 * Autor: Ervin Caravali Ibarra Camilo Urrea 
 */

require('dotenv').config();
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const logger = require('./logger');

const authRoutes = require('./routes/auth');
const resolverRoutes = require('./routes/resolver');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares Globales
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/resolver', resolverRoutes); // Contiene / y /ejemplos

// Ruta Frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Inicialización
app.listen(PORT, () => {
    logger.info(`Servidor iniciado y escuchando en el puerto ${PORT}`, { puerto: PORT, evento: 'inicio_servidor' });
});

// Manejo de errores globales no capturados
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Rechazo no manejado (unhandledRejection)', {
        reason: reason instanceof Error ? reason.message : reason,
        stack: reason instanceof Error ? reason.stack : undefined,
        eventoSeguridad: 'fallo_critico_no_capturado'
    });
});
