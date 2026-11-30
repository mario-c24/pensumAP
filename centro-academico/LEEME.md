# Centro Académico (Ingeniería Industrial, UCATECI)

## Generar el instalador (una sola vez, en Windows)
1. Instala Node.js LTS: https://nodejs.org
2. Descomprime esta carpeta y haz doble clic en `construir.bat` (necesita Internet solo en este paso).
3. Al terminar se abre la carpeta `dist`: ejecuta `Centro Academico Setup 1.0.0.exe`.
La aplicación instalada funciona sin Internet.

Alternativa sin instalar nada: sube la carpeta a un repositorio de GitHub y ejecuta la acción "Construir instalador".

## Datos
Se guardan en `%APPDATA%\centro-academico\datos` (estado.json, documentos, backups).
Se hace una copia automática al abrir la app (últimas 10).

## Desarrollo
`npm install`, `npm test` (pruebas del motor), `npm start`.

## Registro académico
La primera vez que abres la app se carga tu récord de GraduaWeb (29/11/2026). Para volver a cargarlo: Configuración > Cargar registro de GraduaWeb.
En Mi pensum, cada cuatrimestre tiene el botón "Marcar cuatrimestre completo como aprobado".

## Mapa y asistente
- Prerrequisitos: mapa interactivo de las 124 materias; haz clic en una para ver en rojo lo que debes aprobar antes y en azul lo que desbloquea.
- Asistente: responde con tus datos reales, sin Internet (qué falta, qué puedes seleccionar, por qué una materia está bloqueada, qué priorizar, plan del próximo año).
