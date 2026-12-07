const micBtn = document.getElementById("mic-btn");
const statusText = document.getElementById("status-text");
const userTranscript = document.getElementById("user-transcript");
const aiResponse = document.getElementById("ai-response");
const coreVisualizer = document.getElementById("core-visualizer");

const API_BASE_URL = "";
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

let manosLibresActivo = false;
let estaHablando = false;
let saludoRealizado = false;
let recognition = null;

const SALUDO_INICIAL = "Hola, sistemas en línea. Di Oye Cortana seguida de tu pregunta.";

function actualizarEtiquetaBoton() {
    const span = micBtn.querySelector("span");
    if (!span) return;
    span.textContent = manosLibresActivo ? "ACTIVO" : "MANOS LIBRES";
}

async function intentarSaludoInicial() {
    if (saludoRealizado) return;
    saludoRealizado = true;
    aiResponse.textContent = `Cortana: ${SALUDO_INICIAL}`;
    await hablar(SALUDO_INICIAL, false);
}

window.addEventListener("DOMContentLoaded", () => {
    // Intenta saludar al abrir; si el navegador bloquea autoplay, se activará al primer clic
    intentarSaludoInicial().catch(() => {
        saludoRealizado = false;
    });
});

document.addEventListener("click", () => {
    if (!saludoRealizado) {
        intentarSaludoInicial().catch(() => {});
    }
}, { once: true });

if (!SpeechRecognition) {
    statusText.textContent = "Tu navegador no soporta reconocimiento de voz. Usa Chrome o Edge.";
    micBtn.disabled = true;
} else {
    recognition = new SpeechRecognition();
    recognition.lang = "es-MX";
    recognition.continuous = true;
    recognition.interimResults = false;

    micBtn.addEventListener("click", () => {
        if (!manosLibresActivo) {
            manosLibresActivo = true;
            actualizarEtiquetaBoton();
            if (!saludoRealizado) {
                intentarSaludoInicial();
            }
            iniciarEscucha();
        } else {
            manosLibresActivo = false;
            actualizarEtiquetaBoton();
            try {
                recognition.stop();
            } catch (_) {}
            coreVisualizer.classList.remove("listening");
            statusText.textContent = "Modo manos libres pausado.";
        }
    });

    recognition.onstart = () => {
        if (!estaHablando && manosLibresActivo) {
            statusText.textContent = 'Escuchando palabra clave: di "Oye Cortana"...';
            coreVisualizer.classList.add("listening");
        }
    };

    recognition.onresult = async (event) => {
        if (estaHablando) return;

        const ultimoIndice = event.results.length - 1;
        const transcripcion = event.results[ultimoIndice][0].transcript.trim();
        const normalizado = transcripcion.toLowerCase();

        userTranscript.textContent = `Tú: ${transcripcion}`;

        const patronActivacion = /\b(oye\s+cortana|hola\s+cortana|cortana)\b/i;
        const coincidencia = normalizado.match(patronActivacion);

        if (!coincidencia) {
            return; // Ignora frases que no incluyen la palabra de activación
        }

        const indicePalabra = coincidencia.index + coincidencia[0].length;
        const instruccion = normalizado.slice(indicePalabra).replace(/^[,.\s]+/, "").trim();

        coreVisualizer.classList.remove("listening");

        if (!instruccion) {
            const acuse = "Te escucho.";
            aiResponse.textContent = `Cortana: ${acuse}`;
            await hablar(acuse, true);
            return;
        }

        statusText.textContent = "Procesando respuesta...";
        await enviarACortana(instruccion);
    };

    recognition.onerror = (event) => {
        if (event.error === "not-allowed") {
            manosLibresActivo = false;
            actualizarEtiquetaBoton();
            coreVisualizer.classList.remove("listening");
            statusText.textContent = "Permiso de micrófono denegado en el navegador.";
        }
    };

    recognition.onend = () => {
        coreVisualizer.classList.remove("listening");
        if (manosLibresActivo && !estaHablando) {
            setTimeout(() => {
                if (manosLibresActivo && !estaHablando) {
                    iniciarEscucha();
                }
            }, 250);
        }
    };
}

function iniciarEscucha() {
    if (!recognition || !manosLibresActivo || estaHablando) return;
    try {
        recognition.start();
    } catch (_) {
        // Evita error si ya estaba iniciada
    }
}

async function enviarACortana(mensaje) {
    try {
        const res = await fetch(`${API_BASE_URL}/api/preguntar`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mensaje })
        });
        const data = await res.json();
        aiResponse.textContent = `Cortana: ${data.respuesta}`;
        await hablar(data.respuesta, manosLibresActivo);
    } catch (error) {
        statusText.textContent = "Error de conexión con el servidor.";
        if (manosLibresActivo) iniciarEscucha();
    }
}

async function hablar(texto, reanudarEscuchaAlTerminar = true) {
    estaHablando = true;
    coreVisualizer.classList.remove("listening");
    coreVisualizer.classList.add("speaking");
    statusText.textContent = "Cortana hablando...";

    if (recognition) {
        try {
            recognition.stop();
        } catch (_) {}
    }

    try {
        const res = await fetch(`${API_BASE_URL}/api/voz`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ texto })
        });
        const blob = await res.blob();
        const audioUrl = URL.createObjectURL(blob);
        const audio = new Audio(audioUrl);

        await new Promise((resolve) => {
            audio.onended = () => {
                URL.revokeObjectURL(audioUrl);
                resolve();
            };
            audio.onerror = () => {
                URL.revokeObjectURL(audioUrl);
                resolve();
            };
            audio.play().catch(() => resolve());
        });
    } catch (_) {
        // Si falla el audio, continúa sin bloquear el flujo
    } finally {
        estaHablando = false;
        coreVisualizer.classList.remove("speaking");
        if (manosLibresActivo && reanudarEscuchaAlTerminar) {
            statusText.textContent = 'Escuchando palabra clave: di "Oye Cortana"...';
            iniciarEscucha();
        } else if (!manosLibresActivo) {
            statusText.textContent = 'Presiona MANOS LIBRES para iniciar y decir "Oye Cortana".';
        }
    }
}