# AULA INTELIGENTE — Interfaz web

Esta versión pública contiene únicamente la interfaz estática de AULA INTELIGENTE.

- Sitio: https://angelmaltos03-alt.github.io/aula-inteligente-web/
- Motor de procesamiento: servicio Node.js independiente en Render.
- La página utiliza el motor para importar Excel, leer PDF/Word, OCR y evaluar trabajos. El servidor requiere contraseña docente.
- No subir aquí trabajos de alumnos, listas de asistencia, datos personales, contraseñas, variables de entorno ni código del servidor.
- La interfaz no guarda las sesiones académicas en almacenamiento persistente del navegador.

## Publicación

GitHub Actions publica el archivo index.html automáticamente al actualizar main. El workflow está en .github/workflows/deploy-pages.yml.

En GitHub, ve a Settings → Pages y selecciona GitHub Actions como fuente de publicación.

El repositorio es público y el HTML/JavaScript de esta interfaz también será público. El secreto del motor Render no forma parte de este repositorio.
