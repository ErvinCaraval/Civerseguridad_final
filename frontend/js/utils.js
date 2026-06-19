const DEBUG = false;

function debugLog(mensaje, datos = '') {
    if (DEBUG) console.log(`[DEBUG] ${mensaje}`, datos);
}

function validarTablon(tablon) {
    if (tablon.ts === undefined || tablon.ts === '') return { valido: false, error: 'TS (Tiempo de Supervivencia) es requerido' };
    if (tablon.tr === undefined || tablon.tr === '') return { valido: false, error: 'TR (Tiempo de Regado) es requerido' };
    if (tablon.p === undefined || tablon.p === '') return { valido: false, error: 'P (Prioridad) es requerida' };
    if (tablon.ro === undefined || tablon.ro === '') return { valido: false, error: 'RO (Riego Óptimo) es requerido' };

    const ts = parseInt(tablon.ts, 10);
    const tr = parseInt(tablon.tr, 10);
    const p = parseInt(tablon.p, 10);
    const ro = parseInt(tablon.ro, 10);

    if (isNaN(ts) || ts <= 0) return { valido: false, error: 'TS debe ser un número positivo' };
    if (isNaN(tr) || tr <= 0) return { valido: false, error: 'TR debe ser un número positivo' };
    if (isNaN(p) || p < 1 || p > 4) return { valido: false, error: 'P debe ser un número entre 1 y 4' };
    if (isNaN(ro) || ro < 0 || ro > ts - tr) return { valido: false, error: `RO debe estar entre 0 y ${ts - tr}` };

    return { valido: true };
}

function calcularTiempos(tablones, permutacion) {
    const tiempos = Array(tablones.length).fill(null).map(() => ({}));
    let tiempoActual = 0;

    for (let i = 0; i < permutacion.length; i++) {
        const idx = permutacion[i];
        const tablon = tablones[idx];

        tiempos[idx].inicio = tiempoActual;
        tiempos[idx].fin = tiempoActual + tablon.tr;
        tiempos[idx].orden = i + 1;
        tiempos[idx].costo = calcularCostoTablon(tablon, tiempoActual);

        tiempoActual += tablon.tr;
    }
    return tiempos;
}

function calcularCostoTablon(tablon, tiempoInicio) {
    const tiempoFin = tiempoInicio + tablon.tr;
    if (tiempoInicio === tablon.ro) return tablon.ts - tiempoFin;
    if (tablon.ts - tablon.tr >= tiempoInicio) return 2 * (tablon.ts - tiempoFin);
    return 2 * tablon.p * (tiempoFin - tablon.ts);
}

function obtenerNombreAlgoritmo(codigo) {
    const nombres = { 'FB': 'Fuerza Bruta', 'V': 'Algoritmo Voraz', 'PD': 'Programación Dinámica' };
    return nombres[codigo] || codigo;
}
