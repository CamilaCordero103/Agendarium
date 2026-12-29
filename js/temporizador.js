// Agendarium · Temporizador (cuenta atrás).
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 17. TEMPORIZADOR COZY (SIN FRENO EN SEGUNDO PLANO)
// ==========================================
let segundosRestantesPomo = 600;
let timestampFinPomo = null;
let intervaloPomo = null;
let corriendoPomo = false;

function sonarCampanaCozy() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const notas = [523.25, 659.25, 783.99];
        notas.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            
            const tiempoInicio = ctx.currentTime + (idx * 0.15);
            gain.gain.setValueAtTime(0.12, tiempoInicio);
            gain.gain.exponentialRampToValueAtTime(0.0001, tiempoInicio + 0.8);
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(tiempoInicio);
            osc.stop(tiempoInicio + 0.8);
        });
    } catch (e) {
        console.error("Audio Context no disponible:", e);
    }
}

function formatearTiempoDisplay(segundos) {
    const hrs = Math.floor(segundos / 3600);
    const mins = Math.floor((segundos % 3600) / 60);
    const secs = segundos % 60;

    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');

    if (hrs > 0) {
        const hh = String(hrs).padStart(2, '0');
        return `${hh}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
}

function actualizarDisplayPomo() {
    const elTiempo = document.getElementById('pomo-display-tiempo');
    if (elTiempo) elTiempo.textContent = formatearTiempoDisplay(segundosRestantesPomo);
}

function tickPomo() {
    if (!corriendoPomo || !timestampFinPomo) return;

    const diff = Math.max(0, Math.round((timestampFinPomo - Date.now()) / 1000));
    segundosRestantesPomo = diff;
    actualizarDisplayPomo();

    if (segundosRestantesPomo <= 0) {
        pausarPomo();
        sonarCampanaCozy();

        const displayEl = document.getElementById('pomo-display-tiempo');
        if (typeof lanzarConfeti === 'function' && displayEl) {
            const rect = displayEl.getBoundingClientRect();
            lanzarConfeti(rect.left + 50, rect.top);
        }

        mostrarToast("⏱️ ¡Se acabó el tiempo!", 6000);
        notificarSistema("⏱️ Temporizador", "Se acabó el tiempo.");
        // Queda listo para volver a partir con el mismo tiempo.
        fijarCustomTiempoPomo();
    }
}

function iniciarPomo() {
    if (corriendoPomo) return;
    // La primera vez pide permiso para avisarte cuando termine aunque estés en otra pestaña.
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
    }
    corriendoPomo = true;
    timestampFinPomo = Date.now() + (segundosRestantesPomo * 1000);
    
    const btnStart = document.getElementById('btn-pomo-start');
    if (btnStart) btnStart.textContent = "⏸️ Pausar";
    bloquearInputsPomo(true);
    
    intervaloPomo = setInterval(tickPomo, 500);
}

function pausarPomo() {
    if (corriendoPomo && timestampFinPomo) {
        segundosRestantesPomo = Math.max(0, Math.round((timestampFinPomo - Date.now()) / 1000));
    }
    corriendoPomo = false;
    timestampFinPomo = null;
    if (intervaloPomo) {
        clearInterval(intervaloPomo);
        intervaloPomo = null;
    }
    const btnStart = document.getElementById('btn-pomo-start');
    if (btnStart) btnStart.textContent = "▶️ Iniciar";
    bloquearInputsPomo(false);
}

// Mientras corre no se cambia el tiempo.
function bloquearInputsPomo(si) {
    ['input-pomo-horas', 'input-pomo-minutos'].forEach(id => {
        const input = document.getElementById(id);
        if (input) input.disabled = si;
    });
}

document.addEventListener('visibilitychange', () => {
    if (!document.hidden && corriendoPomo && timestampFinPomo) {
        tickPomo();
    }
});

function resetearPomo() {
    pausarPomo();
    fijarCustomTiempoPomo();
}

function fijarCustomTiempoPomo() {
    const inputHs = document.getElementById('input-pomo-horas');
    const inputMin = document.getElementById('input-pomo-minutos');

    const hs = inputHs ? Math.max(0, parseInt(inputHs.value) || 0) : 0;
    const mins = inputMin ? Math.max(0, parseInt(inputMin.value) || 0) : 0;

    let total = (hs * 3600) + (mins * 60);
    if (total <= 0) total = 60;

    segundosRestantesPomo = total;
    actualizarDisplayPomo();
}

const btnStartPomo = document.getElementById('btn-pomo-start');
const btnResetPomo = document.getElementById('btn-pomo-reset');

if (btnStartPomo) {
    btnStartPomo.addEventListener('click', () => {
        if (corriendoPomo) pausarPomo();
        else iniciarPomo();
    });
}

if (btnResetPomo) btnResetPomo.addEventListener('click', resetearPomo);

['input-pomo-horas', 'input-pomo-minutos'].forEach(id => {
    const input = document.getElementById(id);
    if (input) input.addEventListener('input', fijarCustomTiempoPomo);
});
