# Instrucciones para agentes

- `src/core`: lógica pura, sin React ni DOM, con pruebas. `src/lib`: motor de pintura, guardado y herramientas. `src/components` y `src/screens`: interfaz.
- El motor (`src/lib/engine.ts`) no conoce React: recibe `settings` y avisa con `events`.
- La edad del perfil cambia el orden y la herramienta inicial. Nunca bloquea colores, herramientas ni láminas.
- Ningún dato sale del dispositivo: sin analítica, anuncios, cuentas ni recursos de terceros.
- Solo dibujos propios o con licencia. Nada de personajes conocidos.
- No cambies el trazado ni el `id` de una lámina publicada: hay dibujos guardados pintados encima. Las nuevas van en `src/core/sheets-fest.ts` o en un archivo nuevo.
- Si cambia el formato guardado en IndexedDB, sube `VERSION` en `src/lib/store.ts` y migra. No borres dibujos.
- `sw.js` se genera al compilar a partir de `sw.template.js`. No lo edites en `dist`.
- Antes de subir: `npm run test:run && npm run build && npm run lint && npm run e2e`.
- No despliegues ni publiques sin confirmación, y nunca pidas claves por el chat.
