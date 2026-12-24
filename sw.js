// ==========================================
// SERVICE WORKER: permite usar Agendarium sin internet e instalarla como app.
// ==========================================
// Estrategia:
// - Archivos propios (HTML, CSS, JS): primero intenta traer la versión nueva de internet,
//   pidiéndole al navegador que no use su copia temporal (evita mezclar archivos viejos y nuevos)
//   (así siempre ves lo último que publiques en GitHub Pages) y si no hay conexión usa la guardada.
// - Fuentes y librerías externas (Google Fonts, html2canvas): usa la guardada al instante
//   y la actualiza en segundo plano.
// - El clima (Open-Meteo) nunca se guarda aquí: la app maneja su propio caché.

const VERSION = 'agendarium-v19';
const ARCHIVOS_APP = [
    './',
    './index.html',
    './style.css',
    './js/storage.js',
    './js/ui.js',
    './js/base.js',
    './js/calendario.js',
    './js/tareas.js',
    './js/notas.js',
    './js/habitos.js',
    './js/hoy.js',
    './js/semana.js',
    './js/ano.js',
    './js/casa.js',
    './js/respaldo.js',
    './js/agua.js',
    './js/temporizador.js',
    './js/bienestar.js',
    './js/scrapbook.js',
    './js/billetera.js',
    './js/despensa.js',
    './js/arranque.js',
    './js/billetera-extra.js',
    './js/cuadernos.js',
    './js/cuadernos-hoy.js',
    './js/dia-cozy.js',
    './js/mi-espacio.js',
    './js/rincon.js',
    './js/ciclo.js',
    './js/rutinas.js',
    './js/rachas.js',
    './js/mascota.js',
    './js/buscar.js',
    './js/nube.js',
    './js/eventos-anuales.js',
    './js/modulos.js',
    './js/recordatorios.js',
    './js/cuidados.js',
    './js/guia.js',
    './js/tema.js',
    './js/clima.js',
    './js/extras.js',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(VERSION).then(cache => cache.addAll(ARCHIVOS_APP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(claves => Promise.all(claves.filter(c => c !== VERSION).map(c => caches.delete(c))))
            .then(() => self.clients.claim())
    );
});

function esExternoCacheable(url) {
    return url.hostname === 'fonts.googleapis.com'
        || url.hostname === 'fonts.gstatic.com'
        || url.hostname === 'cdnjs.cloudflare.com';
}

self.addEventListener('fetch', (event) => {
    const peticion = event.request;
    if (peticion.method !== 'GET') return;
    const url = new URL(peticion.url);

    // Archivos propios: red primero, caché si no hay conexión.
    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(peticion.mode === 'navigate' ? peticion.url : peticion, { cache: 'no-cache' })
                .then(resp => {
                    if (resp && resp.ok) {
                        const copia = resp.clone();
                        caches.open(VERSION).then(cache => cache.put(peticion, copia));
                    }
                    return resp;
                })
                .catch(() => caches.match(peticion, { ignoreSearch: true })
                    .then(r => r || (peticion.mode === 'navigate' ? caches.match('./index.html') : undefined)))
        );
        return;
    }

    // Fuentes y librerías: caché primero, actualizando en segundo plano.
    if (esExternoCacheable(url)) {
        event.respondWith(
            caches.open(VERSION).then(cache =>
                cache.match(peticion).then(guardada => {
                    const deRed = fetch(peticion).then(resp => {
                        if (resp && (resp.ok || resp.type === 'opaque')) cache.put(peticion, resp.clone());
                        return resp;
                    }).catch(() => guardada);
                    return guardada || deRed;
                })
            )
        );
    }
});

// Al tocar un aviso, se abre (o se trae al frente) Agendarium.
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ventanas => {
            const abierta = ventanas.find(v => v.url.startsWith(self.registration.scope));
            if (abierta) return abierta.focus();
            return self.clients.openWindow('./');
        })
    );
});
