# Láminas para colorear (nombre provisional)

App de colorear para niños de 3 a 12 años. Todos los colores y herramientas son gratis, no hay anuncios ni cuentas y funciona sin conexión. Más adelante se venderán packs de dibujos por categoría, de compra única.

React 19, TypeScript y Vite, instalable como PWA. En producción solo hay dos dependencias: `react` y `react-dom`.

```
npm install
npm run dev        # desarrollo
npm run test:run   # pruebas de la lógica
npm run build      # tipos y compilación en dist/
npm run e2e        # la versión compilada, en un navegador real (necesita npm run build)
npm run lint
```

La primera vez, `npx playwright install chromium`. Para usar un Chrome ya instalado, define `CHROME_PATH`.

- [Tareas](docs/TASKS.md) · [Decisiones](docs/decisiones.md) · [Publicar](docs/publicar.md)
