// ==========================================
// BILLETERA: PRESUPUESTOS, GASTOS POR CATEGORÍA Y MOVIMIENTOS FIJOS
// ==========================================
// - Presupuestos: un monto máximo al mes por categoría, con barra de avance.
// - Gráfico: en qué se fue la plata del mes, por categoría.
// - Movimientos fijos (recurrentes): se anotan solos cada mes el mismo día.
//   Cada movimiento generado tiene un id fijo ("rec-<fijo>-<AAAA-MM>"), así que
//   si se genera en el celular y en el notebook, al mezclar respaldos es el mismo
//   y no se duplica.

const CLAVE_PRESUPUESTOS = 'presupuestos_billetera';
const CLAVE_RECURRENTES = 'mis_recurrentes_billetera';
const CATEGORIAS_INGRESO = ['💰 Sueldo / Salario', '💼 Extra / Honorarios'];

let editandoPresupuestos = false;

function formatearPesos(n) {
    const v = Math.round(Number(n) || 0);
    return `${v < 0 ? '-' : ''}$${Math.abs(v).toLocaleString('es-CL')}`;
}

function categoriasDeGasto() {
    const select = document.getElementById('select-categoria-gasto');
    const desdeSelect = select ? [...select.options].map(o => o.value) : [];
    return desdeSelect.filter(c => !CATEGORIAS_INGRESO.includes(c));
}

function leerPresupuestos() {
    const p = Almacen.leerJSON(CLAVE_PRESUPUESTOS, {});
    return p && typeof p === 'object' && !Array.isArray(p) ? p : {};
}

function leerRecurrentes() {
    const r = Almacen.leerJSON(CLAVE_RECURRENTES, []);
    return Array.isArray(r) ? r : [];
}

function claveMes(fecha) {
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
}

// ---------- Movimientos fijos ----------

// Se llama desde registrarMovimiento() cuando está marcada "Repetir cada mes".
// Devuelve el id que debe usar el movimiento de este mes.
function crearMovimientoRecurrente(mov) {
    const lista = leerRecurrentes();
    const fecha = fechaDeClave(mov.fecha);
    const nuevo = {
        id: Date.now(),
        desc: mov.desc,
        monto: mov.monto,
        tipo: mov.tipo,
        cat: mov.cat,
        metodo: mov.metodo,
        dia: fecha.getDate(),
        desde: claveMes(fecha),
        activo: true,
        creado: Date.now()
    };
    lista.push(nuevo);
    Almacen.setItem(CLAVE_RECURRENTES, JSON.stringify(lista));
    mostrarToast(`🔁 "${mov.desc}" se anotará solo cada mes, el día ${nuevo.dia}.`, 4000);
    return `rec-${nuevo.id}-${nuevo.desde}`;
}

// Anota los movimientos fijos que tocan hasta hoy y aún no están.
function generarMovimientosRecurrentes() {
    const recurrentes = leerRecurrentes().filter(r => r && r.activo !== false);
    if (recurrentes.length === 0) return 0;

    const borrados = (Almacen.obtenerBorrados() || {})['mis_gastos_agenda'] || {};
    const idsExistentes = new Set(listaGastos.map(g => String(g.id)));
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    let agregados = 0;

    recurrentes.forEach(r => {
        const [a, m] = String(r.desde || claveMes(hoy)).split('-').map(Number);
        const cursor = new Date(a, (m || 1) - 1, 1);
        // Máximo 24 meses hacia atrás, por seguridad.
        let vueltas = 0;
        while (cursor <= hoy && vueltas < 24) {
            vueltas++;
            const ultimoDia = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
            const fecha = new Date(cursor.getFullYear(), cursor.getMonth(), Math.min(Number(r.dia) || 1, ultimoDia));
            const id = `rec-${r.id}-${claveMes(cursor)}`;
            if (fecha <= hoy && !idsExistentes.has(id) && !borrados[id]) {
                listaGastos.push({
                    id,
                    fecha: claveDeFecha(fecha),
                    monto: Number(r.monto) || 0,
                    desc: r.desc,
                    cat: r.cat || '📦 Otros',
                    metodo: r.metodo || '',
                    tipo: r.tipo === 'ingreso' ? 'ingreso' : 'gasto',
                    recurrenteId: r.id
                });
                idsExistentes.add(id);
                agregados++;
            }
            cursor.setMonth(cursor.getMonth() + 1);
        }
    });

    if (agregados > 0) Almacen.setItem('mis_gastos_agenda', JSON.stringify(listaGastos));
    return agregados;
}

function dibujarRecurrentes() {
    const ul = document.getElementById('lista-recurrentes-billetera');
    if (!ul) return;
    ul.innerHTML = '';
    const lista = leerRecurrentes();

    if (lista.length === 0) {
        const li = document.createElement('li');
        li.className = 'texto-vacio';
        li.textContent = 'Aún no tienes movimientos fijos.';
        ul.appendChild(li);
        return;
    }

    lista.sort((a, b) => (a.dia || 0) - (b.dia || 0)).forEach(r => {
        const li = document.createElement('li');
        li.className = 'item-recurrente' + (r.activo === false ? ' pausado' : '');

        const info = document.createElement('div');
        info.className = 'info-recurrente';
        const titulo = document.createElement('span');
        titulo.className = 'titulo-recurrente';
        titulo.textContent = r.desc;
        const detalle = document.createElement('span');
        detalle.className = 'detalle-recurrente';
        detalle.textContent = `Día ${r.dia} de cada mes · ${r.cat || ''}${r.activo === false ? ' · ⏸️ En pausa' : ''}`;
        info.append(titulo, detalle);

        const monto = document.createElement('span');
        monto.className = 'monto-recurrente ' + (r.tipo === 'ingreso' ? 'ingreso' : 'gasto');
        monto.textContent = `${r.tipo === 'ingreso' ? '+' : '-'}${formatearPesos(r.monto)}`;

        const acciones = document.createElement('div');
        acciones.className = 'acciones-recurrente';

        const btnPausa = document.createElement('button');
        btnPausa.type = 'button';
        btnPausa.className = 'btn-pill-mini';
        btnPausa.textContent = r.activo === false ? '▶️ Reanudar' : '⏸️ Pausar';
        btnPausa.addEventListener('click', () => {
            const todos = leerRecurrentes();
            const item = todos.find(x => x.id === r.id);
            if (!item) return;
            item.activo = item.activo === false;
            // Al reanudar se parte desde este mes (no se rellenan los meses en pausa).
            if (item.activo) item.desde = claveMes(new Date());
            Almacen.setItem(CLAVE_RECURRENTES, JSON.stringify(todos));
            renderizarBilletera();
        });

        const btnEditar = document.createElement('button');
        btnEditar.type = 'button';
        btnEditar.className = 'btn-pill-mini';
        btnEditar.textContent = '✏️';
        btnEditar.title = 'Cambiar monto';
        btnEditar.setAttribute('aria-label', `Cambiar monto de ${r.desc}`);
        btnEditar.addEventListener('click', async () => {
            const nuevo = await Dialogo.pedir({ titulo: `✏️ Nuevo monto para "${r.desc}"`, mensaje: 'Se usará desde el próximo mes.', valor: r.monto, tipo: 'number' });
            if (nuevo === null) return;
            const valor = Number(String(nuevo).replace(/[^0-9]/g, ''));
            if (!valor) return;
            const todos = leerRecurrentes();
            const item = todos.find(x => x.id === r.id);
            if (!item) return;
            item.monto = valor;
            Almacen.setItem(CLAVE_RECURRENTES, JSON.stringify(todos));
            renderizarBilletera();
        });

        const btnBorrar = document.createElement('button');
        btnBorrar.type = 'button';
        btnBorrar.className = 'btn-pill-mini peligro';
        btnBorrar.textContent = '×';
        btnBorrar.title = 'Dejar de repetir';
        btnBorrar.setAttribute('aria-label', `Dejar de repetir ${r.desc}`);
        btnBorrar.addEventListener('click', async () => {
            const seguro = await Dialogo.confirmar({ titulo: `¿Dejar de anotar "${r.desc}" cada mes?`, mensaje: 'Los movimientos que ya se anotaron se quedan en tu historial.', aceptar: 'Dejar de repetir', peligro: true });
            if (!seguro) return;
            const todos = leerRecurrentes().filter(x => x.id !== r.id);
            Almacen.setItem(CLAVE_RECURRENTES, JSON.stringify(todos));
            Almacen.registrarBorrado(CLAVE_RECURRENTES, r.id);
            renderizarBilletera();
        });

        acciones.append(btnPausa, btnEditar, btnBorrar);
        li.append(info, monto, acciones);
        ul.appendChild(li);
    });
}

// ---------- Gastos por categoría y presupuestos ----------

function dibujarGraficoCategorias() {
    const cont = document.getElementById('grafico-categorias-billetera');
    const resumen = document.getElementById('resumen-categorias-billetera');
    const btn = document.getElementById('btn-editar-presupuestos');
    if (!cont) return;
    cont.innerHTML = '';
    if (btn) btn.textContent = editandoPresupuestos ? '💾 Guardar' : '🎯 Presupuestos';

    const prefijo = claveMes(fechaBilleteraActual);
    const gastosMes = listaGastos.filter(g => g.tipo !== 'ingreso' && String(g.fecha).startsWith(prefijo));
    const porCategoria = {};
    gastosMes.forEach(g => { porCategoria[g.cat] = (porCategoria[g.cat] || 0) + (Number(g.monto) || 0); });
    const total = Object.values(porCategoria).reduce((a, b) => a + b, 0);
    const presupuestos = leerPresupuestos();

    // Modo edición: un campo por categoría.
    if (editandoPresupuestos) {
        if (resumen) resumen.textContent = 'Escribe cuánto quieres gastar como máximo al mes en cada categoría. Déjalo vacío si no quieres límite.';
        categoriasDeGasto().forEach(cat => {
            const fila = document.createElement('label');
            fila.className = 'fila-editar-presupuesto';
            const nombre = document.createElement('span');
            nombre.textContent = cat;
            const input = document.createElement('input');
            input.type = 'number';
            input.min = '0';
            input.inputMode = 'numeric';
            input.className = 'input-estetico input-presupuesto';
            input.placeholder = 'Sin límite';
            input.dataset.cat = cat;
            if (presupuestos[cat]) input.value = presupuestos[cat];
            fila.append(nombre, input);
            cont.appendChild(fila);
        });
        return;
    }

    const categorias = new Set([...Object.keys(porCategoria), ...Object.keys(presupuestos).filter(c => presupuestos[c] > 0)]);
    if (categorias.size === 0) {
        if (resumen) resumen.textContent = '';
        const vacio = document.createElement('p');
        vacio.className = 'texto-vacio';
        vacio.textContent = 'Sin gastos este mes. Puedes ponerte presupuestos con 🎯.';
        cont.appendChild(vacio);
        return;
    }

    const ordenadas = [...categorias].sort((a, b) => (porCategoria[b] || 0) - (porCategoria[a] || 0));
    if (resumen) {
        const mayor = ordenadas[0];
        resumen.textContent = total > 0
            ? `Gastaste ${formatearPesos(total)} este mes. Lo que más pesa: ${mayor} (${Math.round((porCategoria[mayor] || 0) / total * 100)}%).`
            : 'Aún no hay gastos este mes.';
    }

    const maximo = Math.max(...ordenadas.map(c => porCategoria[c] || 0), 1);
    ordenadas.forEach(cat => {
        const gastado = porCategoria[cat] || 0;
        const limite = Number(presupuestos[cat]) || 0;

        const fila = document.createElement('div');
        fila.className = 'fila-categoria-billetera';

        const cabecera = document.createElement('div');
        cabecera.className = 'cabecera-fila-categoria';
        const nombre = document.createElement('span');
        nombre.className = 'nombre-categoria';
        nombre.textContent = cat;
        const montos = document.createElement('span');
        montos.className = 'montos-categoria';
        montos.textContent = limite ? `${formatearPesos(gastado)} de ${formatearPesos(limite)}` : formatearPesos(gastado);
        cabecera.append(nombre, montos);

        const pista = document.createElement('div');
        pista.className = 'pista-categoria';
        const barra = document.createElement('div');
        barra.className = 'barra-categoria';

        if (limite) {
            const pct = gastado / limite;
            barra.style.width = `${Math.min(100, pct * 100)}%`;
            barra.classList.add(pct > 1 ? 'excedido' : pct >= 0.8 ? 'alerta' : 'ok');
            if (pct > 1) montos.textContent += ` · te pasaste ${formatearPesos(gastado - limite)}`;
            else montos.textContent += ` · quedan ${formatearPesos(limite - gastado)}`;
        } else {
            barra.style.width = `${(gastado / maximo) * 100}%`;
            barra.classList.add('neutra');
        }

        pista.appendChild(barra);
        fila.append(cabecera, pista);
        cont.appendChild(fila);
    });
}

const btnEditarPresupuestos = document.getElementById('btn-editar-presupuestos');
if (btnEditarPresupuestos) {
    btnEditarPresupuestos.addEventListener('click', () => {
        if (editandoPresupuestos) {
            const nuevos = {};
            document.querySelectorAll('.input-presupuesto').forEach(input => {
                const valor = Number(input.value);
                if (valor > 0) nuevos[input.dataset.cat] = valor;
            });
            Almacen.setItem(CLAVE_PRESUPUESTOS, JSON.stringify(nuevos));
            mostrarToast('🎯 Presupuestos guardados');
        }
        editandoPresupuestos = !editandoPresupuestos;
        dibujarGraficoCategorias();
    });
}

// ---------- Conexión con la billetera ----------
// Se envuelve renderizarBilletera para que dibuje también lo nuevo.
const renderizarBilleteraBase = renderizarBilletera;
renderizarBilletera = function () {
    generarMovimientosRecurrentes();
    renderizarBilleteraBase();
    dibujarGraficoCategorias();
    dibujarRecurrentes();
};

renderizarBilletera();
