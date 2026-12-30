# Publicar la web

La web es el Worker `app-lucia` de Cloudflare, solo con archivos estáticos: https://app-lucia.fcomasa85.workers.dev

Cada `git push` a `main` debería publicarla, pero el del 30 de diciembre de 2026 no lanzó ninguna compilación. Si pasa, en Cloudflare: app-lucia, Deployments, Build, «Retry build» (compila lo último de `main`). Cloudflare no espera a que la CI termine en verde: pasa antes las pruebas en local. La app instalada enseña la versión nueva la segunda vez que se abre, y conserva perfiles y dibujos.

Para instalarla: en iPad, Safari, Compartir, «Añadir a pantalla de inicio». En Android, Chrome, menú, «Instalar aplicación». Hay que abrirla una vez con conexión.

La dirección es pública para quien la conozca. Los dibujos y perfiles no se suben.
