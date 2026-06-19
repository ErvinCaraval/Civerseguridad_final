const { spawn } = require('child_process');
const path = require('path');
const os = require('os');
const fs = require('fs');
const logger = require('../logger');

function ejecutarPython(algoritmo, archivoEntrada, archivoSalida, traceId = 'N/A') {
    return new Promise((resolve, reject) => {
        const scriptPython = path.resolve(__dirname, '..', '..', 'python_algorithms', 'resolver_riego.py');
        const isWindows = os.platform() === 'win32';
        
        // Determinar comando de Python (Prioridad: Env -> Venv Local -> python3 global)
        const venvPath = isWindows
            ? path.resolve(__dirname, '..', '..', 'venv', 'Scripts', 'python.exe')
            : path.resolve(__dirname, '..', '..', 'venv', 'bin', 'python3');
            
        let pythonCmd = process.env.PYTHON_CMD;
        if (!pythonCmd) {
            pythonCmd = fs.existsSync(venvPath) ? venvPath : 'python3';
        }

        if (!fs.existsSync(scriptPython)) {
            return reject(new Error(`No se encontró el script Python: ${scriptPython}`));
        }

        logger.info('Ejecutando script Python', {
            traceId,
            algoritmo,
            archivoEntrada,
            archivoSalida,
            eventoSeguridad: 'ejecucion_proceso'
        });

        const pythonProcess = spawn(pythonCmd, ['-B', scriptPython, algoritmo, archivoEntrada, archivoSalida]);

        let stdout = '';
        let stderr = '';

        pythonProcess.stdout.on('data', (data) => { stdout += data.toString(); });
        pythonProcess.stderr.on('data', (data) => { stderr += data.toString(); });

        pythonProcess.on('close', (code) => {
            logger.info('Proceso Python finalizado', {
                traceId,
                codigoSalida: code,
                eventoSeguridad: 'fin_proceso'
            });

            if (stdout.trim()) {
                logger.info('Salida estándar de Python (stdout)', { traceId, stdout_length: stdout.length });
            }

            if (stderr.trim()) {
                logger.warn('Salida de error de Python (stderr)', { 
                    traceId,
                    stderr: stderr.substring(0, 500),
                    eventoSeguridad: 'alerta_ejecucion'
                });
            }

            if (code !== 0) {
                return reject(new Error(`Proceso Python finalizó con código ${code}\n${stderr}`));
            }

            if (!fs.existsSync(archivoSalida)) {
                return reject(new Error(`El algoritmo terminó pero no generó el archivo de salida:\n${archivoSalida}`));
            }

            resolve(stdout);
        });

        pythonProcess.on('error', (error) => {
            clearTimeout(timeout);
            reject(new Error(`Error al ejecutar Python: ${error.message}`));
        });

        const TIMEOUT_MS = 420000;
        const timeout = setTimeout(() => {
            pythonProcess.kill();
            reject(new Error(`Timeout: La ejecución excedió el límite de ${TIMEOUT_MS / 1000}s`));
        }, TIMEOUT_MS);

        pythonProcess.on('close', () => {
            if (timeout) clearTimeout(timeout);
        });
    });
}

module.exports = { ejecutarPython };
