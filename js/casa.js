// Agendarium · Tareas de la casa (Hoy y ventana del día).
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 14. CHECKLIST TAREAS DE LA CASA (HOY + MODAL)
// ==========================================
function renderizarTareasCasaHoy() {
    const ul = document.getElementById('lista-tareas-casa-hoy');
    if (!ul) return;
    ul.innerHTML = "";

    const claveHoy = obtenerClaveHoy();
    const datos = Almacen.leerJSON(claveHoy) || {};
    const tareasCasa = datos.tareasCasa || [];

    if (tareasCasa.length === 0) {
        ul.innerHTML = "<li><i class='texto-vacio-mini'>Sin tareas de casa</i></li>";
        return;
    }

    tareasCasa.forEach((item, index) => {
        const li = document.createElement('li');
        li.classList.add('mini-item-hoy');
        if (item.completada) li.classList.add('completada');

        const divIzq = document.createElement('div');
        divIzq.classList.add('flex-centrado-gap-6');

        const check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = !!item.completada;
        check.addEventListener('change', () => {
            item.completada = check.checked;
            datos.tareasCasa = tareasCasa;
            Almacen.setItem(claveHoy, JSON.stringify(datos));
            renderizarTareasCasaHoy();
        });

        const span = document.createElement('span');
        span.textContent = item.texto;

        divIzq.appendChild(check);
        divIzq.appendChild(span);

        const btnDel = document.createElement('button');
        btnDel.classList.add('btn-del-mini');
        btnDel.innerHTML = '&times;';
        btnDel.addEventListener('click', () => {
            tareasCasa.splice(index, 1);
            datos.tareasCasa = tareasCasa;
            Almacen.setItem(claveHoy, JSON.stringify(datos));
            renderizarTareasCasaHoy();
        });

        li.appendChild(divIzq);
        li.appendChild(btnDel);
        ul.appendChild(li);
    });
}

function agregarTareaCasaHoy() {
    const input = document.getElementById('input-tarea-casa-hoy');
    if (!input) return;
    const txt = input.value.trim();
    if (txt === "") return;

    const claveHoy = obtenerClaveHoy();
    const datos = Almacen.leerJSON(claveHoy) || {};
    const tareasCasa = datos.tareasCasa || [];

    tareasCasa.push({ texto: txt, completada: false });
    datos.tareasCasa = tareasCasa;
    Almacen.setItem(claveHoy, JSON.stringify(datos));

    input.value = "";
    renderizarTareasCasaHoy();
}

const btnAddCasaHoy = document.getElementById('btn-add-tarea-casa-hoy');
const inputCasaHoy = document.getElementById('input-tarea-casa-hoy');

if (btnAddCasaHoy) btnAddCasaHoy.addEventListener('click', agregarTareaCasaHoy);
if (inputCasaHoy) {
    inputCasaHoy.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            agregarTareaCasaHoy();
        }
    });
}

function renderizarTareasCasaModal() {
    const ul = document.getElementById('lista-tareas-casa-modal');
    if (!ul || !diaSeleccionadoClave) return;
    ul.innerHTML = "";

    const datos = Almacen.leerJSON(diaSeleccionadoClave) || {};
    const tareasCasa = datos.tareasCasa || [];

    if (tareasCasa.length === 0) {
        ul.innerHTML = "<li><i class='texto-vacio-mini'>Sin tareas de casa</i></li>";
        return;
    }

    tareasCasa.forEach((item, index) => {
        const li = document.createElement('li');
        li.classList.add('mini-item-hoy');
        if (item.completada) li.classList.add('completada');

        const divIzq = document.createElement('div');
        divIzq.classList.add('flex-centrado-gap-6');

        const check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = !!item.completada;
        check.addEventListener('change', () => {
            item.completada = check.checked;
            datos.tareasCasa = tareasCasa;
            Almacen.setItem(diaSeleccionadoClave, JSON.stringify(datos));
            renderizarTareasCasaModal();
            if (diaSeleccionadoClave === obtenerClaveHoy()) renderizarTareasCasaHoy();
        });

        const span = document.createElement('span');
        span.textContent = item.texto;

        divIzq.appendChild(check);
        divIzq.appendChild(span);

        const btnDel = document.createElement('button');
        btnDel.classList.add('btn-del-mini');
        btnDel.innerHTML = '&times;';
        btnDel.addEventListener('click', () => {
            tareasCasa.splice(index, 1);
            datos.tareasCasa = tareasCasa;
            Almacen.setItem(diaSeleccionadoClave, JSON.stringify(datos));
            renderizarTareasCasaModal();
            if (diaSeleccionadoClave === obtenerClaveHoy()) renderizarTareasCasaHoy();
        });

        li.appendChild(divIzq);
        li.appendChild(btnDel);
        ul.appendChild(li);
    });
}

function agregarTareaCasaModal() {
    const input = document.getElementById('input-tarea-casa-modal');
    if (!input || !diaSeleccionadoClave) return;
    const txt = input.value.trim();
    if (txt === "") return;

    const datos = Almacen.leerJSON(diaSeleccionadoClave) || {};
    const tareasCasa = datos.tareasCasa || [];

    tareasCasa.push({ texto: txt, completada: false });
    datos.tareasCasa = tareasCasa;
    Almacen.setItem(diaSeleccionadoClave, JSON.stringify(datos));

    input.value = "";
    renderizarTareasCasaModal();
    if (diaSeleccionadoClave === obtenerClaveHoy()) renderizarTareasCasaHoy();
}

const btnAddCasaModal = document.getElementById('btn-add-tarea-casa-modal');
const inputCasaModal = document.getElementById('input-tarea-casa-modal');

if (btnAddCasaModal) btnAddCasaModal.addEventListener('click', agregarTareaCasaModal);
if (inputCasaModal) {
    inputCasaModal.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            agregarTareaCasaModal();
        }
    });
}
