const fs = require('fs');
const path = require('path');
const logger = require('../logger');
const crypto = require('crypto');
const { validarFinca, serializarFinca, parsearSolucion } = require('../utils/fincaUtils');
const { ejecutarPython } = require('../services/pythonService');

const TEMP_DIR = path.resolve(__dirname, '..', 'temp');
if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
}

async function resolverProblema(req, res) {
    const traceId = req.traceId || crypto.randomUUID();
    const ipCliente = req.ip || req.socket?.remoteAddress;
    const userAgent = req.get('User-Agent') || 'Desconocido';
    const { algoritmo, finca } = req.body;
    let archivoEntrada, archivoSalida;

    logger.info('Petición recibida en /resolver', { 
        traceId, 
        ip: ipCliente, 
        userAgent,
        algoritmo, 
        num_tablones: finca?.tablones?.length,
        evento: 'inicio_peticion'
    });

    try {
        if (!['FB', 'V', 'PD'].includes(algoritmo)) {
            logger.warn('Validación fallida: Algoritmo inválido', {
                traceId, ip: ipCliente, algoritmo_recibido: algoritmo, eventoSeguridad: 'validacion_entrada'
            });
            return res.status(400).json({ exito: false, error: `Algoritmo inválido: ${algoritmo}` });
        }

        const validacion = validarFinca(finca);
        if (!validacion.valido) {
            logger.warn('Validación fallida: Finca inválida', {
                traceId, ip: ipCliente, error_validacion: validacion.error, eventoSeguridad: 'validacion_entrada'
            });
            return res.status(400).json({ exito: false, error: validacion.error });
        }

        const timestamp = Date.now();
        archivoEntrada = path.resolve(TEMP_DIR, `entrada_${timestamp}.txt`);
        archivoSalida = path.resolve(TEMP_DIR, `salida_${timestamp}.txt`);

        fs.writeFileSync(archivoEntrada, serializarFinca(finca));

        const inicio = Date.now();
        await ejecutarPython(algoritmo, archivoEntrada, archivoSalida, traceId);
        const tiempoEjecucion = Date.now() - inicio;

        const contenidoSalida = fs.readFileSync(archivoSalida, 'utf8');
        const { costo, permutacion } = parsearSolucion(contenidoSalida);

        logger.info('Petición completada exitosamente', {
            traceId, tiempoEjecucionMs: tiempoEjecucion, costoCalculado: costo, evento: 'fin_peticion_exito'
        });

        res.json({ exito: true, costo, permutacion, tiempoEjecucion, algoritmo });

    } catch (error) {
        logger.error('Excepción durante la ejecución en /resolver', {
            traceId, ip: ipCliente, mensaje: error.message, stack: error.stack, eventoSeguridad: 'error_sistema'
        });
        res.status(500).json({ exito: false, error: error.message });
    } finally {
        if (archivoEntrada && fs.existsSync(archivoEntrada)) fs.unlinkSync(archivoEntrada);
        if (archivoSalida && fs.existsSync(archivoSalida)) fs.unlinkSync(archivoSalida);
    }
}

async function cargarEjemplos(req, res) {
    const EJEMPLOS_DIR = path.resolve(__dirname, '..', '..', 'data', 'ejemplos');
    const OUTPUT_DIR = path.resolve(__dirname, '..', '..', 'data', 'output');
    const ejemplos = {};

    try {
        if (!fs.existsSync(EJEMPLOS_DIR)) return res.json({});
        const archivos = fs.readdirSync(EJEMPLOS_DIR).filter(f => f.endsWith('.txt'));
        archivos.sort((a, b) => (parseInt(a.replace(/\D/g, '')) || 0) - (parseInt(b.replace(/\D/g, '')) || 0));

        archivos.forEach(archivo => {
            const contenido = fs.readFileSync(path.join(EJEMPLOS_DIR, archivo), 'utf8');
            const lineas = contenido.trim().split('\n');
            const n = parseInt(lineas[0]);
            const tablones = [];
            for (let i = 1; i <= n; i++) {
                if (!lineas[i]) continue;
                const [ts, tr, p, ro] = lineas[i].split(',').map(Number);
                tablones.push({ ts, tr, p, ro });
            }

            const baseId = archivo.replace('.txt', '').replace('_in', '');
            const nombre = baseId.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
            let salidaEsperada = null;
            const outputArchivo = path.join(OUTPUT_DIR, `${baseId}_out.txt`);
            if (fs.existsSync(outputArchivo)) {
                try { salidaEsperada = parsearSolucion(fs.readFileSync(outputArchivo, 'utf8')); } catch (e) {}
            }
            ejemplos[archivo.replace('.txt', '')] = { nombre, tablones, salidaEsperada };
        });
        res.json(ejemplos);
    } catch (error) {
        res.status(500).json({ error: 'Error al cargar ejemplos' });
    }
}

module.exports = { resolverProblema, cargarEjemplos };
