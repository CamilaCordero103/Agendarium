// Agendarium · Billetera: movimientos, saldo, edición y repetidos.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 20. BILLETERA & GASTOS (CON NAVEGACIÓN Y SALDO ACUMULADO)
// ==========================================
let listaGastos = Almacen.leerJSON('mis_gastos_agenda') || [];
let filtroGastoActual = 'todas';
let fechaBilleteraActual = new Date();

// Aviso del sistema (aparece aunque estés en otra pestaña), si diste permiso.
function notificarSistema(titulo, cuerpo) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const opciones = { body: cuerpo, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' };
    // En el celular (sobre todo Android) las notificaciones deben pasar por el service worker.
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready
            .then(reg => reg.showNotification(titulo, opciones))
            .catch(() => { try { new Notification(titulo, opciones); } catch (e) { /* sin aviso del sistema */ } });
        return;
    }
    try { new Notification(titulo, opciones); } catch (e) { /* algunos navegadores móviles no permiten notificaciones directas */ }
}

function guardarYRenderizarGastos() {
    Almacen.setItem('mis_gastos_agenda', JSON.stringify(listaGastos));
    renderizarBilletera();
}

const btnAgregarGasto = document.getElementById('btn-agregar-gasto');
let movimientoEnEdicion = null;

function editarMovimiento(g) {
    const selTipo = document.getElementById('select-tipo-movimiento');
    const selCat = document.getElementById('select-categoria-gasto');
    const selMet = document.getElementById('select-metodo-gasto');
    movimientoEnEdicion = g;
    if (selTipo) { selTipo.value = g.tipo === 'ingreso' ? 'ingreso' : 'gasto'; selTipo.dispatchEvent(new Event('change')); }
    const asegurarOpcion = (select, valor) => {
        if (!select || !valor) return;
        if (![...select.options].some(o => o.value === valor)) select.add(new Option(valor, valor));
        select.value = valor;
    };
    asegurarOpcion(selCat, g.cat);
    asegurarOpcion(selMet, g.metodo);
    document.getElementById('input-monto-gasto').value = g.monto;
    document.getElementById('input-desc-gasto').value = g.desc;
    const inpFecha = document.getElementById('input-fecha-gasto');
    if (inpFecha) inpFecha.value = g.fecha;

    const caja = document.querySelector('.caja-nuevo-gasto');
    caja.classList.add('editando');
    caja.querySelector('h3').textContent = '✏️ Editando movimiento';
    document.getElementById('btn-agregar-gasto').textContent = '💾 Guardar cambios';
    document.getElementById('btn-cancelar-edicion-gasto').classList.remove('oculto');
    caja.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => document.getElementById('input-monto-gasto').focus({ preventScroll: true }), 350);
}

function salirDeEdicionMovimiento() {
    movimientoEnEdicion = null;
    const caja = document.querySelector('.caja-nuevo-gasto');
    if (!caja) return;
    caja.classList.remove('editando');
    caja.querySelector('h3').textContent = 'Nuevo movimiento';
    document.getElementById('btn-agregar-gasto').textContent = '+ Registrar';
    document.getElementById('btn-cancelar-edicion-gasto').classList.add('oculto');
    document.getElementById('input-monto-gasto').value = '';
    document.getElementById('input-desc-gasto').value = '';
    const inpFecha = document.getElementById('input-fecha-gasto');
    if (inpFecha) inpFecha.value = '';
}

const btnCancelarEdicionGasto = document.getElementById('btn-cancelar-edicion-gasto');
if (btnCancelarEdicionGasto) btnCancelarEdicionGasto.addEventListener('click', salirDeEdicionMovimiento);

function registrarMovimiento() {
    const inpMonto = document.getElementById('input-monto-gasto');
    const inpDesc = document.getElementById('input-desc-gasto');
    const selCat = document.getElementById('select-categoria-gasto');
    const selMet = document.getElementById('select-metodo-gasto');
    const selTipo = document.getElementById('select-tipo-movimiento');

    if (!inpMonto || !inpDesc) return;
    const monto = parseFloat(inpMonto.value);
    const desc = inpDesc.value.trim();
    if (isNaN(monto) || monto <= 0 || desc === "") return;

    const inpFecha = document.getElementById('input-fecha-gasto');
    const fechaElegida = inpFecha && /^\d{4}-\d{2}-\d{2}$/.test(inpFecha.value) ? inpFecha.value : obtenerClaveHoy();

    if (movimientoEnEdicion) {
        const original = listaGastos.find(x => x.id === movimientoEnEdicion.id);
        if (original) {
            Object.assign(original, {
                fecha: fechaElegida,
                monto: monto,
                desc: desc,
                cat: selCat ? selCat.value : original.cat,
                metodo: selMet ? selMet.value : original.metodo,
                tipo: selTipo ? selTipo.value : original.tipo
            });
        }
        salirDeEdicionMovimiento();
        guardarYRenderizarGastos();
        mostrarToast('💾 Movimiento actualizado');
        return;
    }

    const movimiento = {
        id: Date.now(),
        fecha: fechaElegida,
        monto: monto,
        desc: desc,
        cat: selCat ? selCat.value : '📦 Otros',
        metodo: selMet ? selMet.value : '',
        tipo: selTipo ? selTipo.value : 'gasto'
    };

    // "Repetir cada mes": se guarda como movimiento fijo (ver billetera-extra.js).
    const checkRecurrente = document.getElementById('check-recurrente-gasto');
    if (checkRecurrente && checkRecurrente.checked && typeof crearMovimientoRecurrente === 'function') {
        movimiento.id = crearMovimientoRecurrente(movimiento);
        checkRecurrente.checked = false;
    }

    listaGastos.unshift(movimiento);

    inpMonto.value = "";
    inpDesc.value = "";
    guardarYRenderizarGastos();
}

if (btnAgregarGasto) btnAgregarGasto.addEventListener('click', registrarMovimiento);
['input-monto-gasto', 'input-desc-gasto'].forEach(id => {
    const input = document.getElementById(id);
    if (input) input.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            event.preventDefault();
            registrarMovimiento();
        }
    });
});

document.querySelectorAll('#pills-filtros-gastos .btn-filtro-semana').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('#pills-filtros-gastos .btn-filtro-semana').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        filtroGastoActual = btn.getAttribute('data-cat-gasto');
        renderizarBilletera();
    });
});

const btnBillMesAnt = document.getElementById('btn-billetera-mes-ant');
const btnBillMesSig = document.getElementById('btn-billetera-mes-sig');

if (btnBillMesAnt) {
    btnBillMesAnt.addEventListener('click', () => {
        moverMes(fechaBilleteraActual, -1);
        renderizarBilletera();
    });
}
if (btnBillMesSig) {
    btnBillMesSig.addEventListener('click', () => {
        moverMes(fechaBilleteraActual, 1);
        renderizarBilletera();
    });
}

// Corrige movimientos guardados por versiones antiguas o respaldos mezclados
// (montos como texto, sin fecha o sin tipo), que hacían que la billetera se rompiera.
function normalizarMovimiento(g) {
    if (!g || typeof g !== 'object') return null;
    let fecha = typeof g.fecha === 'string' && /^\d{4}-\d{2}-\d{2}/.test(g.fecha) ? g.fecha.slice(0, 10) : null;
    if (!fecha) {
        const f = new Date(Number(g.id));
        fecha = isNaN(f.getTime()) ? obtenerClaveHoy() : claveDeFecha(f);
    }
    const monto = Number(String(g.monto ?? 0).replace(/[^0-9.,-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')) || 0;
    return {
        ...g,
        id: g.id ?? Date.now() + Math.random(),
        fecha,
        monto: Math.abs(monto),
        tipo: g.tipo === 'ingreso' ? 'ingreso' : 'gasto',
        desc: g.desc || g.descripcion || 'Sin descripción',
        cat: g.cat || '📦 Otros',
        metodo: g.metodo || ''
    };
}

// "Huella" de un movimiento: fecha + tipo + monto + descripción (sin mayúsculas ni espacios extra).
function firmaMovimiento(g) {
    const m = normalizarMovimiento(g);
    if (!m) return null;
    const desc = String(m.desc || '').trim().toLowerCase().replace(/\s+/g, ' ');
    return `${m.fecha}|${m.tipo}|${m.monto}|${desc}`;
}

// Revisa la billetera buscando movimientos repetidos (por ejemplo, de importaciones antiguas)
// y, si la usuaria confirma, deja solo uno de cada grupo.
async function revisarMovimientosRepetidos() {
    const grupos = new Map();
    listaGastos.forEach(g => {
        const firma = firmaMovimiento(g);
        if (!firma) return;
        if (!grupos.has(firma)) grupos.set(firma, []);
        grupos.get(firma).push(g);
    });
    const repetidos = [...grupos.values()].filter(lista => lista.length > 1);
    if (repetidos.length === 0) {
        mostrarToast('✨ No encontré movimientos repetidos.');
        return;
    }

    const sobrantes = repetidos.reduce((total, lista) => total + lista.length - 1, 0);
    const detalle = repetidos.slice(0, 12).map(lista => {
        const g = lista[0];
        const signo = g.tipo === 'ingreso' ? '+' : '-';
        return `• ${formatearFechaCorta(fechaDeClave(g.fecha))} · ${g.desc} · ${signo}$${Number(g.monto).toLocaleString('es-CL')} (×${lista.length})`;
    }).join('\n');
    const extra = repetidos.length > 12 ? `\n…y ${repetidos.length - 12} grupo(s) más.` : '';
    const mensaje = `Misma fecha, tipo, monto y descripción:\n\n${detalle}${extra}\n\nSe quitarán ${sobrantes} copia(s). Si alguno de verdad ocurrió dos veces (por ejemplo, dos cafés iguales el mismo día), cancela y bórralos a mano.`;
    const seguro = await Dialogo.confirmar({
        titulo: `🔍 Encontré ${repetidos.length} movimiento(s) repetido(s)`,
        mensaje,
        aceptar: 'Dejar solo uno',
    });
    if (!seguro) return;

    const aQuitar = new Set();
    repetidos.forEach(lista => {
        // Se conserva el primero que se anotó (id más antiguo).
        const ordenados = [...lista].sort((a, b) => Number(a.id) - Number(b.id));
        ordenados.slice(1).forEach(g => aQuitar.add(g.id));
    });
    listaGastos = listaGastos.filter(g => !aQuitar.has(g.id));
    aQuitar.forEach(id => Almacen.registrarBorrado('mis_gastos_agenda', id));
    guardarYRenderizarGastos();
    mostrarToast(`🧹 Listo: quité ${aQuitar.size} copia(s) repetida(s).`, 4000);
}

const btnRevisarRepetidos = document.getElementById('btn-revisar-repetidos');
if (btnRevisarRepetidos) btnRevisarRepetidos.addEventListener('click', revisarMovimientosRepetidos);

function renderizarBilletera() {
    // Repara datos antiguos una sola vez si hace falta.
    const normalizados = listaGastos.map(normalizarMovimiento).filter(Boolean);
    if (JSON.stringify(normalizados) !== JSON.stringify(listaGastos)) {
        listaGastos = normalizados;
        Almacen.setItem('mis_gastos_agenda', JSON.stringify(listaGastos));
    }
    // Más recientes primero.
    listaGastos.sort((a, b) => b.fecha.localeCompare(a.fecha) || (Number(b.id) - Number(a.id)));

    const contenedor = document.getElementById('contenedor-historial-gastos');
    const elIngresos = document.getElementById('total-ingresos-mes');
    const elMes = document.getElementById('total-gastado-mes');
    const elSaldo = document.getElementById('saldo-actual');
    const lblMes = document.getElementById('label-mes-billetera');
    if (!contenedor) return;

    const anoSel = fechaBilleteraActual.getFullYear();
    const mesSel = fechaBilleteraActual.getMonth();
    const prefijoMesSel = `${anoSel}-${String(mesSel + 1).padStart(2, '0')}`;
    if (lblMes) lblMes.textContent = `${NOMBRES_MESES[mesSel]} ${anoSel}`;

    let totalIngresosMes = 0;
    let totalGastosMes = 0;
    let saldoHistoricoAcumulado = 0;

    // Calcula el total del mes y el balance acumulado
    listaGastos.forEach(g => {
        const esIngreso = g.tipo === 'ingreso';
        const mesGasto = g.fecha.slice(0, 7);

        if (mesGasto === prefijoMesSel) {
            if (esIngreso) totalIngresosMes += g.monto;
            else totalGastosMes += g.monto;
        }

        if (mesGasto <= prefijoMesSel) {
            if (esIngreso) saldoHistoricoAcumulado += g.monto;
            else saldoHistoricoAcumulado -= g.monto;
        }
    });

    if (elIngresos) elIngresos.textContent = `$${totalIngresosMes.toLocaleString('es-CL')}`;
    if (elMes) elMes.textContent = `$${totalGastosMes.toLocaleString('es-CL')}`;
    if (elSaldo) {
        elSaldo.textContent = `${saldoHistoricoAcumulado < 0 ? '-' : ''}$${Math.abs(saldoHistoricoAcumulado).toLocaleString('es-CL')}`;
        elSaldo.classList.toggle('saldo-negativo', saldoHistoricoAcumulado < 0);
    }

    contenedor.innerHTML = "";
    
    let filtrados = listaGastos.filter(g => g.fecha.startsWith(prefijoMesSel));
    if (filtroGastoActual !== 'todas') {
        filtrados = filtrados.filter(g => g.cat === filtroGastoActual);
    }

    if (filtrados.length === 0) {
        contenedor.innerHTML = `<p class="texto-vacio">Sin movimientos registrados en este mes.</p>`;
        return;
    }

    filtrados.forEach((g) => {
        const item = document.createElement('div');
        item.classList.add('item-gasto');
        const esIngreso = g.tipo === 'ingreso';
        if (esIngreso) item.classList.add('ingreso');

        const divIzq = document.createElement('div');
        divIzq.classList.add('gasto-info-izq');
        
        const divBadges = document.createElement('div');
        divBadges.classList.add('badges-gasto');
        
        const bCat = document.createElement('span');
        bCat.classList.add('badge-cat-gasto');
        bCat.textContent = g.cat;
        
        const bMet = document.createElement('span');
        bMet.classList.add('badge-metodo-gasto');
        bMet.textContent = g.metodo;

        divBadges.appendChild(bCat);
        divBadges.appendChild(bMet);

        const desc = document.createElement('span');
        desc.classList.add('desc-gasto');
        desc.textContent = g.desc;
        const fechaMov = document.createElement('span');
        fechaMov.classList.add('fecha-gasto');
        fechaMov.textContent = ` · ${formatearFechaCorta(fechaDeClave(g.fecha))}`;
        desc.appendChild(fechaMov);

        divIzq.appendChild(divBadges);
        divIzq.appendChild(desc);

        const divDer = document.createElement('div');
        divDer.classList.add('gasto-monto-der');
        divDer.textContent = `${esIngreso ? '+' : '-'}$${g.monto.toLocaleString('es-CL')}`;

        const btnEditar = document.createElement('button');
        btnEditar.type = 'button';
        btnEditar.classList.add('btn-editar-mini');
        btnEditar.textContent = '✏️';
        btnEditar.setAttribute('aria-label', `Editar movimiento ${g.desc}`);
        btnEditar.title = 'Editar';
        btnEditar.addEventListener('click', () => editarMovimiento(g));

        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.classList.add('btn-del-mini');
        btnDel.innerHTML = '&times;';
        btnDel.setAttribute('aria-label', `Borrar movimiento ${g.desc}`);
        btnDel.title = 'Borrar';
        btnDel.addEventListener('click', () => {
            listaGastos = listaGastos.filter(x => x.id !== g.id);
            Almacen.registrarBorrado('mis_gastos_agenda', g.id);
            guardarYRenderizarGastos();
            ofrecerDeshacer(`🗑️ Borraste "${recortarTexto(g.desc)}" (${esIngreso ? '+' : '-'}$${g.monto.toLocaleString('es-CL')})`, () => {
                quitarMarcaBorrado('mis_gastos_agenda', g.id);
                listaGastos.push(g);
                guardarYRenderizarGastos();
            });
        });

        divDer.append(btnEditar, btnDel);
        item.appendChild(divIzq);
        item.appendChild(divDer);
        contenedor.appendChild(item);
    });
}
