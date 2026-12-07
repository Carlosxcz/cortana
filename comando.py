import datetime
import webbrowser
import pywhatkit
import wikipedia
from voz import hablar

wikipedia.set_lang("es")

def ejecutar_comando(orden):
    if 'reproduce' in orden:
        cancion = orden.replace('reproduce', '').strip()
        hablar(f"Reproduciendo {cancion} en YouTube.")
        pywhatkit.playonyt(cancion)

    elif 'hora' in orden:
        hora = datetime.datetime.now().strftime('%I:%M %p')
        hablar(f"Son las {hora}.")

    elif 'busca en google' in orden:
        busqueda = orden.replace('busca en google', '').strip()
        hablar(f"Buscando {busqueda}.")
        webbrowser.open(f"https://www.google.com/search?q={busqueda}")

    elif 'qué es' in orden or 'quién es' in orden:
        termino = orden.replace('qué es', '').replace('quién es', '').strip()
        try:
            resumen = wikipedia.summary(termino, sentences=2)
            hablar(resumen)
        except Exception:
            hablar("No encontré información clara sobre eso.")

    elif 'apágate' in orden or 'descansa' in orden:
        hablar("Desactivando sistemas. Hasta luego.")
        return False

    else:
        hablar("No reconozco ese comando todavía.")
    
    return True