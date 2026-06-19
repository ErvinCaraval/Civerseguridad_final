/**
 * Script Principal: app.js
 * (Refactorizado para Clean Architecture)
 */

window.tablones = [];
window.solucionActual = null;
window.salidaEsperadaActual = null;

window.obtenerTablones = function() {
    const tablonesExtraidos = [];
    const filas = document.querySelectorAll('#cuerpoTabla tr');

    filas.forEach((fila, index) => {
        const inputTs = fila.querySelector('input.ts');
        const inputTr = fila.querySelector('input.tr');
        const selectP = fila.querySelector('select.p');
        const inputRo = fila.querySelector('input.ro');

        if (!inputTs || !inputTr || !selectP || !inputRo) throw new Error(`Tablón ${index + 1}: Faltan campos en la fila`);

        const tablon = {
            ts: parseInt(inputTs.value, 10),
            tr: parseInt(inputTr.value, 10),
            p: parseInt(selectP.value, 10),
            ro: parseInt(inputRo.value, 10)
        };

        const val = validarTablon(tablon);
        if (!val.valido) throw new Error(`Tablón ${index + 1}: ${val.error}`);

        tablonesExtraidos.push(tablon);
    });

    return tablonesExtraidos;
};

function inicializar() {
    const token = localStorage.getItem('auth_token');
    if (!token) { window.location.href = '/auth.html'; return; }

    const userNameDisplay = document.getElementById('userNameDisplay');
    if (userNameDisplay) userNameDisplay.textContent = `Hola, ${localStorage.getItem('user_name') || 'Usuario'}`;

    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_name');
            window.location.href = '/auth.html';
        });
    }

    document.getElementById('btnAgregarTablon').addEventListener('click', () => agregarTablon());
    document.getElementById('btnLimpiar').addEventListener('click', limpiarTablones);
    document.getElementById('btnCargarEjemplo').addEventListener('click', cargarEjemplos);
    document.getElementById('btnCerrarModal').addEventListener('click', cerrarModal);
    
    const btnCerrarComp = document.getElementById('btnCerrarComparacion');
    if (btnCerrarComp) btnCerrarComp.addEventListener('click', cerrarComparacion);
    
    document.getElementById('btnEjecutar').addEventListener('click', resolverProblema);
    document.getElementById('btnDescargar').addEventListener('click', descargarSolucion);
    
    document.getElementById('inputArchivo').addEventListener('change', (e) => {
        if (e.target.files.length > 0) cargarArchivo();
    });

    window.addEventListener('click', (e) => {
        if (e.target === document.getElementById('modalEjemplo')) cerrarModal();
        if (e.target === document.getElementById('modalComparacion')) cerrarComparacion();
    });

    const uploadArea = document.getElementById('uploadArea');
    if (uploadArea) {
        uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.classList.add('dragover'); });
        uploadArea.addEventListener('dragleave', () => { uploadArea.classList.remove('dragover'); });
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                document.getElementById('inputArchivo').files = files;
                cargarArchivo();
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', inicializar);
