function mostrarCargando(mensaje = 'Procesando...') {
    const overlay = document.getElementById('loadingOverlay');
    overlay.querySelector('span').textContent = mensaje;
    overlay.style.display = 'flex';
}

function ocultarCargando() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

function mostrarError(mensaje) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast error';
    toast.innerHTML = `<i class="ph-fill ph-warning-circle toast-icon" style="font-size: 24px;"></i><span class="toast-message">${mensaje}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

function ocultarError() {}

function agregarTablon(datosPredefinidos = null) {
    const cuerpoTabla = document.getElementById('cuerpoTabla');
    const numTablon = cuerpoTabla.children.length + 1;
    const fila = document.createElement('tr');
    
    fila.innerHTML = `
        <td class="numero-tablon">${numTablon}</td>
        <td><input type="number" class="ts" min="1" value="${datosPredefinidos?.ts || 5}" required></td>
        <td><input type="number" class="tr" min="1" value="${datosPredefinidos?.tr || 2}" required></td>
        <td>
            <select class="p" required>
                <option value="">-</option>
                <option value="1" ${datosPredefinidos?.p === 1 ? 'selected' : ''}>1</option>
                <option value="2" ${datosPredefinidos?.p === 2 ? 'selected' : ''}>2</option>
                <option value="3" ${datosPredefinidos?.p === 3 ? 'selected' : ''}>3</option>
                <option value="4" ${datosPredefinidos?.p === 4 ? 'selected' : ''}>4</option>
            </select>
        </td>
        <td><input type="number" class="ro" min="0" value="${datosPredefinidos?.ro || 0}" required></td>
        <td><button class="btn-delete" onclick="eliminarTablon(this)"><i class="ph ph-trash" style="font-size: 18px;"></i></button></td>
    `;

    const inputTs = fila.querySelector('.ts');
    const inputTr = fila.querySelector('.tr');
    const inputRo = fila.querySelector('.ro');

    function actualizarMaxRo() {
        const ts = parseInt(inputTs.value, 10) || 0;
        const tr = parseInt(inputTr.value, 10) || 0;
        const maxRo = Math.max(0, ts - tr);
        inputRo.max = maxRo;
        if ((parseInt(inputRo.value, 10) || 0) > maxRo) inputRo.value = maxRo;
    }

    inputTs.addEventListener('change', actualizarMaxRo);
    inputTr.addEventListener('change', actualizarMaxRo);
    fila.addEventListener('input', () => window.salidaEsperadaActual = null);

    cuerpoTabla.appendChild(fila);
    actualizarNumerosTablones();
}

function eliminarTablon(boton) {
    boton.closest('tr').remove();
    actualizarNumerosTablones();
}

function actualizarNumerosTablones() {
    const filas = document.querySelectorAll('#cuerpoTabla tr');
    filas.forEach((fila, index) => { fila.querySelector('.numero-tablon').textContent = index + 1; });
    
    const contador = document.getElementById('tableCount');
    if (contador) contador.textContent = `${filas.length} tablón${filas.length === 1 ? '' : 'es'}`;
    
    const emptyState = document.getElementById('emptyState');
    if (emptyState) emptyState.style.display = filas.length === 0 ? 'flex' : 'none';
}

function cargarFinca(tablonesNuevos) {
    document.getElementById('cuerpoTabla').innerHTML = '';
    tablonesNuevos.forEach(t => agregarTablon(t));
}

function limpiarTablones() {
    const cuerpo = document.getElementById('cuerpoTabla');
    if (cuerpo) cuerpo.innerHTML = '';
    actualizarNumerosTablones();
    
    const seccionResultados = document.getElementById('seccionResultados');
    if (seccionResultados) {
        seccionResultados.classList.remove('active');
        document.getElementById('secuenciaRiego').innerHTML = '';
        document.getElementById('cuerpoAnalisis').innerHTML = '';
    }
    
    window.solucionActual = null;
    window.salidaEsperadaActual = null;
    window.tablones = [];
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function mostrarResultados(datos, tablones) {
    const seccion = document.getElementById('seccionResultados');
    document.getElementById('valorCosto').textContent = datos.costo;
    document.getElementById('valorAlgoritmo').textContent = obtenerNombreAlgoritmo(datos.algoritmo);
    document.getElementById('valorTiempo').textContent = `${datos.tiempoEjecucion}ms`;

    const secuencia = document.getElementById('secuenciaRiego');
    secuencia.innerHTML = '';
    datos.permutacion.forEach((idx, posicion) => {
        const paso = document.createElement('div');
        paso.className = 'paso-riego';
        paso.textContent = `T${idx}`;
        secuencia.appendChild(paso);
        if (posicion < datos.permutacion.length - 1) {
            const flecha = document.createElement('div');
            flecha.className = 'flecha-riego';
            flecha.textContent = '→';
            secuencia.appendChild(flecha);
        }
    });

    const tiempos = calcularTiempos(tablones, datos.permutacion);
    mostrarAnalisisTiempos(tablones, datos.permutacion, tiempos, datos.costo);

    seccion.classList.add('active');
    seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function mostrarAnalisisTiempos(tablones, permutacion, tiempos, costoTotal) {
    const cuerpoAnalisis = document.getElementById('cuerpoAnalisis');
    cuerpoAnalisis.innerHTML = '';
    let costoAcumulado = 0;

    permutacion.forEach(idx => {
        const tiempo = tiempos[idx];
        costoAcumulado += tiempo.costo;
        const fila = document.createElement('tr');
        fila.innerHTML = `<td>${tiempo.orden}</td><td>T${idx}</td><td>${tiempo.inicio}</td><td>${tiempo.fin}</td><td>${tiempo.costo}</td>`;
        cuerpoAnalisis.appendChild(fila);
    });

    const filaTotal = document.createElement('tr');
    filaTotal.className = 'total-row';
    filaTotal.innerHTML = `<td colspan="4" style="text-align: right;">COSTO TOTAL:</td><td>${costoTotal}</td>`;
    cuerpoAnalisis.appendChild(filaTotal);
}

function mostrarComparacion(obtenida, esperada) {
    const esIgual = obtenida.costo === esperada.costo && JSON.stringify(obtenida.permutacion) === JSON.stringify(esperada.permutacion);
    let html = `
        <div class="comparacion-grid">
            <div class="comp-columna">
                <h4 style="color: var(--primary);"><i class="ph-fill ph-check-circle"></i> Salida Obtenida</h4>
                <div class="comp-dato"><strong>Costo:</strong> ${obtenida.costo}</div>
                <div class="comp-dato"><strong>Permutación:</strong><br>[${obtenida.permutacion.join(', ')}]</div>
            </div>
            <div class="comp-columna">
                <h4 style="color: var(--secondary);"><i class="ph-fill ph-target"></i> Salida Esperada</h4>
                <div class="comp-dato"><strong>Costo:</strong> ${esperada.costo}</div>
                <div class="comp-dato"><strong>Permutación:</strong><br>[${esperada.permutacion.join(', ')}]</div>
            </div>
        </div>
    `;
    if (esIgual) {
        html += `<div class="comp-resultado exito" style="color: var(--success); margin-top: var(--space-md); text-align: center; font-weight: 600;"><i class="ph-fill ph-check-circle"></i> ¡Los resultados coinciden exactamente!</div>`;
    } else {
        html += `<div class="comp-resultado error" style="color: var(--danger); margin-top: var(--space-md); text-align: center; font-weight: 600;"><i class="ph-fill ph-warning-circle"></i> Hay diferencias en los resultados.</div>`;
    }
    document.getElementById('cuerpoComparacion').innerHTML = html;
    document.getElementById('modalComparacion').style.display = 'flex';
}

function cerrarComparacion() { document.getElementById('modalComparacion').style.display = 'none'; }
function abrirModal() { document.getElementById('modalEjemplo').style.display = 'flex'; }
function cerrarModal() { document.getElementById('modalEjemplo').style.display = 'none'; }
