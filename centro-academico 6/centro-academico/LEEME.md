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

## Versión 2 (en evolución)
La app arranca en blanco. Crea un perfil en "Perfiles académicos". Los datos de Ingeniería Industrial (UCATECI) quedan como "Datos recuperables": solo se cargan si tú lo decides. Ver `docs/ARQUITECTURA.md`.
`npm test` ejecuta las pruebas del motor, del almacenamiento y de la interfaz.

## Administrar pensums
Mi pensum > Administrar pensums: crear un pensum vacío, editar asignaturas (código, nombre, créditos, período, prerrequisitos), agregar o quitar períodos, duplicar, exportar (JSON y CSV), eliminar y comparar dos pensums para proponer equivalencias.

## Importar el récord de notas
Documentos > Importar récord de notas (arrastrar y soltar o elegir archivo). Se guarda el original, se muestra una revisión y solo al aplicar se marcan las materias con su nota y período. Las diferencias con lo ya registrado nunca se aplican solas.
Requiere `npm install` (descarga `pdfjs-dist` para leer PDF).

## Vista previa en un solo HTML
`npm run web` genera `vista-previa.html`: se abre con doble clic, sin instalar nada.

## Privacidad
`datos_recuperables/` y `test/fixtures/` contienen datos académicos reales de la versión 1. Si subes el proyecto a GitHub, usa un repositorio **privado**.
