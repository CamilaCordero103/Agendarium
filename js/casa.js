// Agendarium · Tareas de la casa anotadas antes de que existieran las etiquetas.
// Las nuevas son tareas normales con la etiqueta 🏠 Casa (js/tareas.js); aquí solo se muestran
// las antiguas, en la ventana del día donde quedaron.
function renderizarTareasCasaModal() {
    const ul = document.getElementById('lista-tareas-casa-modal');
    if (!ul || !diaSeleccionadoClave) return;
    ul.innerHTML = "";

    const datos = Almacen.leerJSON(diaSeleccionadoClave) || {};
    const tareasCasa = datos.tareasCasa || [];

    document.getElementById('campo-casa-modal').classList.toggle('oculto', !tareasCasa.length);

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
        });

        li.appendChild(divIzq);
        li.appendChild(btnDel);
        ul.appendChild(li);
    });
}
