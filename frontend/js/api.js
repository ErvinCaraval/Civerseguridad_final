async function resolverProblema() {
    ocultarError();
    try {
        const algoritmo = document.querySelector('input[name="algoritmo"]:checked');
        if (!algoritmo) { mostrarError('Por favor, seleccione un algoritmo'); return; }

        let tablones = [];
        try { tablones = window.obtenerTablones(); } 
        catch (error) { mostrarError(error.message); return; }

        if (tablones.length === 0) { mostrarError('Por favor, agregue al menos un tablón'); return; }
        if (tablones.length > 30) { mostrarError('Máximo 30 tablones permitidos para evitar timeout'); return; }

        mostrarCargando(`Ejecutando ${algoritmo.value}...`);
        const token = localStorage.getItem('auth_token');

        const respuesta = await fetch('/resolver', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ algoritmo: algoritmo.value, finca: { tablones } })
        });

        if (respuesta.status === 401 || respuesta.status === 403) {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_name');
            window.location.href = '/auth.html';
            return;
        }

        const datos = await respuesta.json();
        if (!datos.exito) {
            ocultarCargando();
            mostrarError(datos.error || 'Error desconocido');
            return;
        }

        window.solucionActual = datos;
        mostrarResultados(datos, tablones);
        ocultarCargando();
        
        if (window.salidaEsperadaActual) {
            mostrarComparacion(datos, window.salidaEsperadaActual);
        }
    } catch (error) {
        ocultarCargando();
        mostrarError(`Error: ${error.message}`);
    }
}

async function cargarEjemplos() {
    try {
        mostrarCargando('Obteniendo ejemplos...');
        const respuesta = await fetch('/resolver/ejemplos'); // Updated path
        const ejemplos = await respuesta.json();
        ocultarCargando();

        const listado = document.getElementById('listadoEjemplos');
        listado.innerHTML = '';
        const keys = Object.keys(ejemplos).sort((a, b) => (parseInt(a.replace(/\D/g, '')) || 0) - (parseInt(b.replace(/\D/g, '')) || 0));

        if (keys.length === 0) {
            listado.innerHTML = '<p class="empty-msg">No se encontraron archivos de ejemplo en data/ejemplos/</p>';
        } else {
            keys.forEach(key => {
                const datos = ejemplos[key];
                const card = document.createElement('div');
                card.className = 'opcion-ejemplo';
                card.innerHTML = `<div class="ejemplo-info"><h4>${datos.nombre}</h4><span>${datos.tablones.length} tablones</span></div><i class="ph-bold ph-caret-right" style="font-size: 20px; color: var(--text-muted);"></i>`;
                card.addEventListener('click', () => {
                    cargarFinca(datos.tablones);
                    window.salidaEsperadaActual = datos.salidaEsperada;
                    cerrarModal();
                });
                listado.appendChild(card);
            });
        }
        abrirModal();
    } catch (error) {
        ocultarCargando();
        mostrarError(`Error al cargar ejemplos: ${error.message}`);
    }
}

function cargarArchivo() {
    const inputArchivo = document.getElementById('inputArchivo');
    const archivo = inputArchivo.files[0];
    if (!archivo) { mostrarError('Por favor selecciona un archivo'); return; }
    if (!archivo.name.endsWith('.txt')) { mostrarError('El archivo debe tener extensión .txt'); return; }

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const lineas = e.target.result.trim().split('\n');
            if (lineas.length < 2) throw new Error('El archivo debe contener al menos 2 líneas');
            const n = parseInt(lineas[0].trim());
            if (isNaN(n) || n <= 0) throw new Error('El número de tablones debe ser un entero positivo');
            if (lineas.length - 1 !== n) throw new Error(`Se esperaban ${n} tablones pero hay ${lineas.length - 1} líneas de datos`);

            window.tablones = [];
            window.salidaEsperadaActual = null;
            document.getElementById('cuerpoTabla').innerHTML = '';

            for (let i = 1; i <= n; i++) {
                const partes = lineas[i].trim().split(',');
                if (partes.length !== 4) throw new Error(`Línea ${i + 1}: formato inválido`);
                const [ts, tr, p, ro] = partes.map(x => parseInt(x.trim()));
                if ([ts, tr, p, ro].some(isNaN)) throw new Error(`Línea ${i + 1}: valores deben ser números`);
                agregarTablon({ ts, tr, p, ro });
            }
            inputArchivo.value = '';
        } catch (error) { mostrarError('Error al procesar archivo: ' + error.message); }
    };
    reader.onerror = () => mostrarError('Error al leer el archivo');
    reader.readAsText(archivo);
}

function descargarSolucion() {
    if (!window.solucionActual) { mostrarError('No hay solución para descargar'); return; }
    let contenido = `${window.solucionActual.costo}\n`;
    window.solucionActual.permutacion.forEach(idx => { contenido += `${idx}\n`; });
    const blob = new Blob([contenido], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `solucion_${window.solucionActual.algoritmo}.txt`;
    link.click();
    URL.revokeObjectURL(url);
}
