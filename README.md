# Marcador de Balonmano — Bundle de NodeCG

## Instalación

1. Copia esta carpeta completa (`marcador-balonmano`) dentro de la carpeta `bundles/` de tu instalación de NodeCG.
   ```
   nodecg/
   └── bundles/
       └── marcador-balonmano/   <- esta carpeta
   ```
2. Entra a esa carpeta e instala las dependencias (aunque este bundle no usa librerías externas, es buena práctica):
   ```
   cd nodecg/bundles/marcador-balonmano
   npm install
   ```
3. Inicia (o reinicia) NodeCG:
   ```
   cd nodecg
   npm start
   ```
4. Abre el dashboard en `http://localhost:9090`. Verás el panel **"Panel de Control"** con todos los controles.

## Cómo agregarlo al stream (OBS / Streamlabs)

1. Agrega una fuente **"Navegador" (Browser Source)**.
2. URL: `http://localhost:9090/bundles/marcador-balonmano/graphics/index.html`
3. Ancho: `1920`, Alto: `1080`.
4. Marca "Actualizar navegador cuando la escena se active" (opcional).

El fondo es transparente, así que se superpondrá perfecto sobre tu escena.

## Uso del panel de control

- **Mostrar/ocultar marcador**: interruptor arriba de todo, con animación de entrada/salida.
- **Nombres**: escribe la abreviatura o nombre corto de cada equipo (ej: "CBM", "ELC").
- **Colores**: elige un color por equipo para el degradé de su franja. Opcionalmente puedes elegir también un segundo color (el lado oscuro del degradado); si no eliges ninguno, se calcula automáticamente una versión oscura del primer color. Hay un botón "Limpiar" para volver a ese cálculo automático. Son independientes por equipo, así que puedes usar los colores reales de cada club en cada partido.
- **Escudos**: subes una imagen (PNG con fondo transparente da mejor resultado) y se guarda automáticamente.
- **Puntos**: botones + / − para cada equipo.
- **Periodo**: menú desplegable (1st, 2nd, prórrogas, descanso, final). Puedes editar las opciones en `dashboard/panel.html` si tu competición usa otra nomenclatura.
- **Cronómetro**: cuenta hacia arriba de forma continua (reloj de partido), de 00:00 a 30:00 en el primer periodo y sigue de 30:00 a 60:00 en el segundo — el periodo es solo una etiqueta que eliges tú, el reloj no se reinicia solo al cambiarla. Iniciar, pausar y resetear a 00:00 desde el panel. El conteo corre en el servidor (`extension/index.js`), así que se mantiene sincronizado aunque cierres o recargues el dashboard o el graphic.
- **Modo flotante**: botón "🗗 Modo flotante" que abre una ventanita real, siempre por encima de las demás (como el picture-in-picture de un video), con lo esencial: marcador con +/− y cronómetro con iniciar/pausar. Útil para tenerla a la vista mientras trabajas en otra ventana. Solo funciona en Chrome o Edge relativamente recientes (usa la Document Picture-in-Picture API); en otros navegadores el botón queda deshabilitado con una aclaración. Como alternativa universal, una herramienta como *PowerToys → Always on Top* (Windows) te permite fijar cualquier ventana del navegador por encima de las demás.

## Si los botones no responden (nada se actualiza)

Si ves un cartel rojo de advertencia en el panel o en el graphic, significa que el navegador
no encontró el objeto `nodecg` — es decir, la página no se está sirviendo correctamente desde
el servidor de NodeCG. Revisa, en este orden:

1. **Reinicia NodeCG por completo** (Ctrl+C en la terminal donde corre, y vuelve a ejecutar `npm start`).
   Copiar archivos nuevos en `bundles/` no alcanza con solo refrescar el navegador.
2. Fíjate en la terminal donde corre NodeCG si aparece algún mensaje de error o advertencia
   mencionando `marcador-balonmano` al iniciar (por ejemplo, "incompatible" o "failed to load").
3. Confirma que estás entrando por `http://localhost:9090` (no abriendo el archivo `.html`
   directamente con doble clic, ni un puerto distinto).
4. Abre la consola del navegador (F12 → pestaña "Console") y fíjate si hay errores en rojo.
   Si el error es distinto a "nodecg is not defined", copia el mensaje para diagnosticarlo puntualmente.

## Personalización rápida

- **Posición del marcador en pantalla**: edita `top` en `.marcador` dentro de `graphics/index.css`.
- **Tamaño de fuentes / franjas**: ajusta `.nombre`, `.score`, `.centro` en el mismo archivo.
- **Opciones de periodo**: edita las `<option>` en `dashboard/panel.html`.
- **Duración por defecto del cronómetro**: cambia el valor `default: 30` en `schemas/marcador.json` (campo `timer.minutes`).

## Estructura del bundle

```
marcador-balonmano/
├── package.json          # configuración del bundle para NodeCG
├── schemas/
│   └── marcador.json     # forma y valores por defecto del Replicant "marcador"
├── dashboard/
│   ├── panel.html         # panel de control
│   └── panel.js
├── graphics/
│   ├── index.html         # lo que se agrega en OBS
│   ├── index.css
│   └── index.js
└── extension/
    └── index.js           # lógica de servidor (cronómetro)
```
