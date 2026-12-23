// Agendarium · Despensa y lista de compras.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 21. DESPENSA VIVA & LISTA DE COMPRAS
// ==========================================
let listaCompras = Almacen.leerJSON('mis_compras_agenda', []);
let listaStock = Almacen.leerJSON('mi_stock_agenda', []);
let filtroPasilloCompras = 'todas';
let filtroPasilloStock = 'todas';

const PASILLOS_DESPENSA = ["🥬 Verdulería", "🥫 Almacén", "🥛 Lácteos", "🥩 Carnicería", "🧼 Limpieza", "💊 Farmacia", "🍞 Panadería", "🐾 Mascotas", "❄️ Congelados", "📌 Varios"];

function guardarYRenderizarCompras() {
    Almacen.setItem('mis_compras_agenda', JSON.stringify(listaCompras));
    renderizarCompras();
}

function guardarYRenderizarStock() {
    Almacen.setItem('mi_stock_agenda', JSON.stringify(listaStock));
    renderizarStock();
}

// Texto editable en el lugar: al salir del campo (o con Enter) guarda el nuevo nombre.
function hacerEditable(span, valorActual, alGuardar) {
    span.contentEditable = 'true';
    span.spellcheck = false;
    span.title = 'Haz clic para editar el nombre';
    span.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); span.blur(); }
        if (e.key === 'Escape') { span.textContent = valorActual; span.blur(); }
    });
    span.addEventListener('blur', () => {
        const nuevo = span.textContent.trim();
        if (nuevo && nuevo !== valorActual) alGuardar(nuevo);
        else span.textContent = valorActual;
    });
}

// Selector pequeño para cambiar la categoría (pasillo) de un elemento.
function crearSelectorPasillo(valorActual, alCambiar) {
    const sel = document.createElement('select');
    sel.classList.add('select-pasillo-mini');
    sel.setAttribute('aria-label', 'Cambiar categoría');
    const opciones = PASILLOS_DESPENSA.includes(valorActual) ? PASILLOS_DESPENSA : [...PASILLOS_DESPENSA, valorActual];
    opciones.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p;
        opt.textContent = p;
        sel.appendChild(opt);
    });
    sel.value = valorActual;
    sel.addEventListener('change', () => alCambiar(sel.value));
    return sel;
}

// Botones de filtro por categoría, solo con las categorías que tienen elementos.
function dibujarFiltrosPasillo(contenedorId, items, filtroActual, alElegir) {
    const cont = document.getElementById(contenedorId);
    if (!cont) return;
    cont.innerHTML = "";
    const presentes = PASILLOS_DESPENSA.filter(p => items.some(i => (i.pasillo || '📌 Varios') === p));
    items.forEach(i => {
        const p = i.pasillo || '📌 Varios';
        if (!presentes.includes(p)) presentes.push(p);
    });
    if (presentes.length < 2) { cont.classList.add('oculto'); return; }
    cont.classList.remove('oculto');

    const crear = (valor, texto) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.classList.add('btn-filtro-semana');
        if (filtroActual === valor) b.classList.add('activo');
        b.textContent = texto;
        b.addEventListener('click', () => alElegir(valor));
        cont.appendChild(b);
    };
    crear('todas', '🎛️ Todas');
    presentes.forEach(p => crear(p, p));
}

function agregarCompra() {
    const inpItem = document.getElementById('input-item-compra');
    const selPasillo = document.getElementById('select-pasillo-compra');
    if (!inpItem || !selPasillo) return;

    const txt = inpItem.value.trim();
    if (txt === "") return;

    const yaEsta = listaCompras.some(c => !c.comprado && c.item.trim().toLowerCase() === txt.toLowerCase());
    if (yaEsta) {
        mostrarToast(`"${txt}" ya está en la lista de compras.`);
        return;
    }

    listaCompras.push({ id: Date.now(), item: txt, pasillo: selPasillo.value, comprado: false });
    inpItem.value = "";
    guardarYRenderizarCompras();
}

const btnAddCompra = document.getElementById('btn-add-compra');
if (btnAddCompra) btnAddCompra.addEventListener('click', agregarCompra);
const inputItemCompra = document.getElementById('input-item-compra');
if (inputItemCompra) inputItemCompra.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); agregarCompra(); }
});

const btnLimpiarComprados = document.getElementById('btn-limpiar-comprados');
if (btnLimpiarComprados) {
    btnLimpiarComprados.addEventListener('click', () => {
        const quitados = listaCompras.filter(c => c.comprado);
        if (quitados.length === 0) return;
        quitados.forEach(c => Almacen.registrarBorrado('mis_compras_agenda', c.id));
        listaCompras = listaCompras.filter(c => !c.comprado);
        guardarYRenderizarCompras();
        ofrecerDeshacer(`🧹 Quitaste ${quitados.length} comprado(s) de la lista`, () => {
            quitados.forEach(c => quitarMarcaBorrado('mis_compras_agenda', c.id));
            listaCompras = listaCompras.concat(quitados);
            guardarYRenderizarCompras();
        });
    });
}

function renderizarCompras() {
    const contenedor = document.getElementById('contenedor-lista-compras');
    const badgeTot = document.getElementById('badge-total-compras');
    if (!contenedor) return;

    contenedor.innerHTML = "";
    const pendientes = listaCompras.filter(c => !c.comprado).length;
    if (badgeTot) badgeTot.textContent = `${pendientes} pendientes`;

    if (filtroPasilloCompras !== 'todas' && !listaCompras.some(c => (c.pasillo || '📌 Varios') === filtroPasilloCompras)) {
        filtroPasilloCompras = 'todas';
    }
    dibujarFiltrosPasillo('filtros-pasillo-compras', listaCompras, filtroPasilloCompras, (valor) => {
        filtroPasilloCompras = valor;
        renderizarCompras();
    });

    if (listaCompras.length === 0) {
        contenedor.innerHTML = `<p class="texto-vacio">Lista de compras vacía.</p>`;
        return;
    }

    const visibles = filtroPasilloCompras === 'todas'
        ? listaCompras
        : listaCompras.filter(c => (c.pasillo || '📌 Varios') === filtroPasilloCompras);

    const agrupadito = {};
    visibles.forEach(c => {
        const p = c.pasillo || '📌 Varios';
        if (!agrupadito[p]) agrupadito[p] = [];
        agrupadito[p].push(c);
    });

    Object.keys(agrupadito).forEach(pasillo => {
        const divGrp = document.createElement('div');
        divGrp.classList.add('grupo-pasillo');

        const titulo = document.createElement('span');
        titulo.classList.add('titulo-pasillo');
        titulo.textContent = pasillo;
        divGrp.appendChild(titulo);

        // Pendientes primero, compradas al final.
        agrupadito[pasillo].sort((a, b) => Number(a.comprado) - Number(b.comprado)).forEach(c => {
            const divItm = document.createElement('div');
            divItm.classList.add('item-compra');
            if (c.comprado) divItm.classList.add('comprado');

            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.checked = c.comprado;
            chk.setAttribute('aria-label', `Marcar ${c.item} como comprado`);
            chk.addEventListener('change', () => {
                c.comprado = chk.checked;
                if (chk.checked) Sonidos.pop();

                // Si se marca como comprado y existe en la Despensa, se marca como Lleno.
                if (c.comprado) {
                    const itemEnDespensa = listaStock.find(s => s.item.trim().toLowerCase() === c.item.trim().toLowerCase());
                    if (itemEnDespensa) {
                        itemEnDespensa.estado = 'lleno';
                        guardarYRenderizarStock();
                        mostrarToast(`✨ "${itemEnDespensa.item}" se reabasteció como Lleno en la Despensa`);
                    }
                }

                guardarYRenderizarCompras();
            });

            const txt = document.createElement('span');
            txt.classList.add('texto-item-compra');
            txt.textContent = c.item;
            hacerEditable(txt, c.item, (nuevo) => {
                c.item = nuevo;
                guardarYRenderizarCompras();
            });

            const selPasillo = crearSelectorPasillo(c.pasillo || '📌 Varios', (nuevo) => {
                c.pasillo = nuevo;
                guardarYRenderizarCompras();
            });

            const btnDel = document.createElement('button');
            btnDel.classList.add('btn-del-mini');
            btnDel.textContent = '×';
            btnDel.setAttribute('aria-label', `Quitar ${c.item}`);
            btnDel.addEventListener('click', () => {
                listaCompras = listaCompras.filter(x => x.id !== c.id);
                Almacen.registrarBorrado('mis_compras_agenda', c.id);
                guardarYRenderizarCompras();
                ofrecerDeshacer(`🗑️ Quitaste "${recortarTexto(c.item)}" de la lista`, () => {
                    quitarMarcaBorrado('mis_compras_agenda', c.id);
                    listaCompras.push(c);
                    guardarYRenderizarCompras();
                });
            });

            divItm.appendChild(chk);
            divItm.appendChild(txt);
            divItm.appendChild(selPasillo);
            divItm.appendChild(btnDel);
            divGrp.appendChild(divItm);
        });
        contenedor.appendChild(divGrp);
    });
}

const btnAddStock = document.getElementById('btn-add-item-despensa');
function agregarItemStock() {
    const inp = document.getElementById('input-item-despensa');
    const selPasillo = document.getElementById('select-pasillo-stock');
    if (!inp) return;
    const txt = inp.value.trim();
    if (txt === "") return;

    if (listaStock.some(s => s.item.trim().toLowerCase() === txt.toLowerCase())) {
        mostrarToast(`"${txt}" ya está en tu despensa.`);
        return;
    }

    listaStock.push({
        id: Date.now(),
        item: txt,
        estado: 'lleno',
        pasillo: selPasillo ? selPasillo.value : '📌 Varios'
    });
    inp.value = "";
    guardarYRenderizarStock();
}

if (btnAddStock) btnAddStock.addEventListener('click', agregarItemStock);
const inputItemDespensa = document.getElementById('input-item-despensa');
if (inputItemDespensa) inputItemDespensa.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        event.preventDefault();
        agregarItemStock();
    }
});

function renderizarStock() {
    const contenedor = document.getElementById('contenedor-stock-despensa');
    if (!contenedor) return;
    contenedor.innerHTML = "";

    if (filtroPasilloStock !== 'todas' && !listaStock.some(s => (s.pasillo || '📌 Varios') === filtroPasilloStock)) {
        filtroPasilloStock = 'todas';
    }
    dibujarFiltrosPasillo('filtros-pasillo-stock', listaStock, filtroPasilloStock, (valor) => {
        filtroPasilloStock = valor;
        renderizarStock();
    });

    if (listaStock.length === 0) {
        contenedor.innerHTML = `<p class="texto-vacio" style="grid-column: 1/-1;">Agrega tus insumos básicos de casa aquí.</p>`;
        return;
    }

    const visibles = filtroPasilloStock === 'todas'
        ? listaStock
        : listaStock.filter(s => (s.pasillo || '📌 Varios') === filtroPasilloStock);

    visibles.forEach(s => {
        const card = document.createElement('div');
        card.classList.add('item-stock', `estado-${s.estado || 'lleno'}`);

        const divSup = document.createElement('div');
        divSup.classList.add('cabecera-item-stock');

        const nombre = document.createElement('span');
        nombre.classList.add('nombre-stock');
        nombre.textContent = s.item;
        hacerEditable(nombre, s.item, (nuevo) => {
            s.item = nuevo;
            guardarYRenderizarStock();
        });

        const btnDel = document.createElement('button');
        btnDel.classList.add('btn-del-mini');
        btnDel.textContent = '×';
        btnDel.setAttribute('aria-label', `Quitar ${s.item} de la despensa`);
        btnDel.addEventListener('click', () => {
            listaStock = listaStock.filter(x => x.id !== s.id);
            Almacen.registrarBorrado('mi_stock_agenda', s.id);
            guardarYRenderizarStock();
            ofrecerDeshacer(`🗑️ Quitaste "${recortarTexto(s.item)}" de la despensa`, () => {
                quitarMarcaBorrado('mi_stock_agenda', s.id);
                listaStock.push(s);
                guardarYRenderizarStock();
            });
        });

        divSup.appendChild(nombre);
        divSup.appendChild(btnDel);

        const selPasillo = crearSelectorPasillo(s.pasillo || '📌 Varios', (nuevo) => {
            s.pasillo = nuevo;
            guardarYRenderizarStock();
        });

        const btnGrp = document.createElement('div');
        btnGrp.classList.add('botones-estado-stock');

        const crearBotonEstado = (estado, texto) => {
            const btn = document.createElement('button');
            btn.classList.add('btn-stock-estado', `btn-stock-${estado}`);
            if (s.estado === estado) btn.classList.add('activo');
            btn.textContent = texto;
            btn.addEventListener('click', () => {
                s.estado = estado;
                if (estado === 'agotado') {
                    const yaEsta = listaCompras.some(c => c.item.toLowerCase() === s.item.toLowerCase() && !c.comprado);
                    if (yaEsta) {
                        mostrarToast(`${s.item} ya está pendiente en la lista de compras.`);
                    } else {
                        listaCompras.push({
                            id: Date.now() + Math.random(),
                            item: s.item,
                            pasillo: s.pasillo || '📌 Varios',
                            comprado: false
                        });
                        guardarYRenderizarCompras();
                        mostrarToast(`${s.item} se agregó a la lista de compras.`);
                    }
                }
                guardarYRenderizarStock();
            });
            return btn;
        };

        btnGrp.appendChild(crearBotonEstado('lleno', 'Lleno'));
        btnGrp.appendChild(crearBotonEstado('medio', 'Medio'));
        btnGrp.appendChild(crearBotonEstado('agotado', 'Agotado'));

        card.appendChild(divSup);
        card.appendChild(selPasillo);
        card.appendChild(btnGrp);
        contenedor.appendChild(card);
    });
}

// ---------- 📤 Compartir la lista de compras ----------
// Arma un texto con lo que falta comprar (agrupado por pasillo) y lo envía con el menú
// "Compartir" del celular (WhatsApp, correo…). En el computador se copia al portapapeles.
function textoListaCompras() {
    const pendientes = listaCompras.filter(c => !c.comprado);
    const grupos = {};
    pendientes.forEach(c => {
        const p = c.pasillo || '📌 Varios';
        (grupos[p] = grupos[p] || []).push(c.item);
    });
    const hoy = new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long' });
    const partes = [`🛒 Lista de compras (${hoy})`];
    Object.keys(grupos).forEach(p => {
        partes.push('', p, ...grupos[p].map(i => `▫️ ${i}`));
    });
    partes.push('', '— Hecha con Agendarium 🌱');
    return { texto: partes.join('\n'), cantidad: pendientes.length };
}

async function compartirListaCompras() {
    const { texto, cantidad } = textoListaCompras();
    if (!cantidad) { mostrarToast('Tu lista está vacía: no hay nada pendiente por comprar 🛒'); return; }
    if (navigator.share) {
        try {
            await navigator.share({ title: 'Lista de compras', text: texto });
            return;
        } catch (e) {
            if (e && e.name === 'AbortError') return; // cerraste el menú
        }
    }
    try {
        await navigator.clipboard.writeText(texto);
        mostrarToast('📋 Lista copiada. Pégala en WhatsApp, un correo o donde quieras.', 4500);
    } catch (e) {
        Dialogo.avisar({ titulo: '🛒 Tu lista', mensaje: texto });
    }
}

const btnCompartirCompras = document.getElementById('btn-compartir-compras');
if (btnCompartirCompras) btnCompartirCompras.addEventListener('click', compartirListaCompras);
