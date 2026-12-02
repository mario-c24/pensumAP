# Centro Académico: auditoría y arquitectura (Fase 1)

## Estado de la versión 1 (respaldo: centro-academico-v1-respaldo.zip)
| Parte | Estado |
|---|---|
| Motor (`engine.js`): grafo de prerrequisitos, estados, desbloqueo, plan, proyección, completar cuatrimestre, índice, asistente por reglas | Funciona. 18 pruebas automáticas. Se conserva. |
| Interfaz (`app.js`): 9 vistas, mapa SVG, asistente | Probada con un DOM simulado; no probada en una ventana real de Electron. |
| Proceso principal (`main.js`): guardado, exportación | No probado en Windows. |
| Instalador `.exe` | Sin compilar (el entorno de desarrollo no tiene Internet). |

## Valores fijos que impedían que fuera universal
| Hallazgo | Acción |
|---|---|
| Pensum IIN y récord cargados automáticamente en `main.js` | **Corregido (Fase 2):** arranque en blanco; datos movidos a `datos_recuperables/`. |
| 12 cuatrimestres fijos en Mi pensum, Progreso y mapa | **Corregido (Fase 2):** se calcula del pensum. |
| Un solo `estado.json` global | **Corregido (Fase 2 y 3):** un espacio por perfil y un estado por pensum; migración automática del formato anterior. |
| Escala de notas A=4…D=1 fija | Pendiente, Fase 5 (configurable por perfil). |
| Código de materia `AAA 000` en el buscador y el asistente | Pendiente, Fase 5. |
| Se asume que todo prerrequisito exige aprobar; sin correquisitos ni equivalencias | Pendiente, Fase 5. |
| Campo `requiere_bachillerato` y nombres `cuatrimestre`/`creditos` propios del pensum IIN | Pendiente, Fases 3 y 4 (esquema de pensum universal). |

## Módulos
```
main.js, preload.js    Electron: ventana y puente seguro (lista cerrada de canales)
src/almacen.js         Perfiles, varios pensums por perfil, escritura atómica, copias, documentos validados, registro de cambios
src/pensum.js          Operaciones puras sobre un pensum: validar, editar, períodos, exportar CSV, comparar
src/importador.js      Lectura de récords de notas, comparación con el pensum y aplicación de los cambios confirmados
tools/construir-web.js Genera la vista previa en un solo HTML (mismo código; almacenamiento en memoria guardado en el navegador)
engine.js              Motor académico (sin dependencias; se generalizará en la Fase 5)
app.js, index.html, style.css   Interfaz
datos_recuperables/    Datos de la versión 1, solo cargables por decisión del usuario
test.js, test/         Pruebas del motor, del almacén y de la interfaz
```

## Disposición de los datos del usuario
```
datos/indice.json                      perfiles y perfil activo
datos/perfiles/<id>/perfil.json        nombre, universidad, carrera, pensum...
datos/perfiles/<id>/config.json        configuración de planificación del perfil
datos/perfiles/<id>/pensums/<pn>/pensum.json   cada pensum del perfil (varios por perfil)
datos/perfiles/<id>/pensums/<pn>/estado.json   estados y notas de ese pensum (independientes entre pensums)
datos/perfiles/<id>/equivalencias.json         equivalencias confirmadas o rechazadas entre pensums
datos/perfiles/<id>/documentos/<cat>/  documentos originales
datos/perfiles/<id>/cambios.log        registro de modificaciones
datos/respaldos/<id>/<fecha>/          copias (se conservan las últimas 15)
datos/papelera/                        perfiles eliminados (recuperables)
```
Cada archivo JSON se escribe en uno temporal, se sincroniza y se renombra; la versión anterior queda como `.bak` y se usa si el archivo principal se corrompe.

## Plan por fases
1. Auditoría y arquitectura: hecha.
2. Sistema en blanco y perfiles: hecha (crear, editar, duplicar, archivar, eliminar, selector, aislamiento).
3. Administrador de pensums: hecha (varios por perfil, crear/editar/duplicar/exportar/eliminar, validación, períodos, comparación y equivalencias propuestas). Los formatos de importación llegan en la fase 4.
4. Importación con pantalla de revisión. Hecha para récords de notas en PDF, CSV y TXT (formato GraduaWeb de UCATECI). Pendiente: pensums en PDF, Excel, imágenes con OCR y otros formatos de récord.
5. Motor universal (reglas configurables, correquisitos, equivalencias, recomendaciones con costos y consecuencias).
6. Asistente (arquitectura para modelo local opcional).
7. Guías interactivas por módulo.
8. Rediseño glassmorphism, barra lateral contraíble, notificaciones.
9. Pruebas finales, optimización y compilación.
