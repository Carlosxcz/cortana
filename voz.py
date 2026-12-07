import speech_recognition as sr
import pyttsx3

engine = pyttsx3.init()
engine.setProperty('rate', 165)

voces = engine.getProperty('voices')
for voz in voces:
    if 'spanish' in voz.name.lower() or 'sabina' in voz.name.lower() or 'helena' in voz.name.lower():
        engine.setProperty('voice', voz.id)
        break

def hablar(texto):
    print(f"Cortana: {texto}")
    engine.say(texto)
    engine.runAndWait()

def escuchar():
    reconocedor = sr.Recognizer()
    with sr.Microphone() as fuente:
        reconocedor.adjust_for_ambient_noise(fuente, duration=0.5)
        print("Escuchando...")
        try:
            audio = reconocedor.listen(fuente, timeout=5, phrase_time_limit=8)
            comando = reconocedor.recognize_google(audio, language='es-MX')
            print(f"Tú: {comando}")
            return comando.lower()
        except (sr.WaitTimeoutError, sr.UnknownValueError):
            return ""
        except sr.RequestError:
            hablar("No tengo conexión para procesar tu voz en este momento.")
            return ""