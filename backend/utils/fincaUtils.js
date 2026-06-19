function validarFinca(finca) {
    if (!finca || !Array.isArray(finca.tablones) || finca.tablones.length === 0) {
        return { valido: false, error: 'La finca debe contener al menos un tablón' };
    }

    for (let i = 0; i < finca.tablones.length; i++) {
        const t = finca.tablones[i];

        if (t.ts === undefined || t.tr === undefined || t.p === undefined || t.ro === undefined) {
            return { valido: false, error: `Tablón ${i}: faltan campos (ts, tr, p, ro requeridos)` };
        }

        if (!Number.isInteger(t.ts) || !Number.isInteger(t.tr) || !Number.isInteger(t.p) || !Number.isInteger(t.ro)) {
            return { valido: false, error: `Tablón ${i}: todos los valores deben ser enteros` };
        }

        if (t.ts <= 0 || t.tr <= 0 || t.p <= 0 || t.ro < 0) {
            return { valido: false, error: `Tablón ${i}: ts, tr, p deben ser positivos y ro >= 0` };
        }
    }

    return { valido: true };
}

function serializarFinca(finca) {
    let contenido = `${finca.tablones.length}\n`;
    for (const tablon of finca.tablones) {
        contenido += `${tablon.ts},${tablon.tr},${tablon.p},${tablon.ro}\n`;
    }
    return contenido;
}

function parsearSolucion(contenido) {
    const lineas = contenido.trim().split('\n');

    if (lineas.length < 1) {
        throw new Error('Archivo de salida vacío');
    }

    const costo = parseInt(lineas[0], 10);
    if (isNaN(costo)) {
        throw new Error('Costo no es un número válido');
    }

    const permutacion = [];
    for (let i = 1; i < lineas.length; i++) {
        const idx = parseInt(lineas[i], 10);
        if (isNaN(idx)) {
            throw new Error(`Índice de permutación no es válido: ${lineas[i]}`);
        }
        permutacion.push(idx);
    }

    return { costo, permutacion };
}

module.exports = {
    validarFinca,
    serializarFinca,
    parsearSolucion
};
