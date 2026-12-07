from voz import escuchar, hablar
from comandos import ejecutar_comando

def iniciar_cortana():
    hablar("Sistemas en línea. Di Cortana seguido de tu instrucción.")
    activo = True

    while activo:
        texto = escuchar()
        if 'cortana' in texto:
            orden = texto.replace('cortana', '').strip()
            if orden:
                activo = ejecutar_comando(orden)
            else:
                hablar("¿En qué te puedo ayudar?")

if __name__ == "__main__":
    iniciar_cortana()