# Decisiones

- **Sin cuentas ni servidor por ahora.** Perfiles y dibujos se guardan en IndexedDB. Así no se tratan datos de menores.
- **IndexedDB en vez de localStorage.** Los dibujos no caben en localStorage.
- **Capacitor en vez de TWA.** La TWA solo cubre Android.
- **Supabase, cuando haya packs.** En un proyecto nuevo, para el catálogo y para validar compras.
- **Identificador de las tiendas sin fijar.** No se puede cambiar después de publicar, así que espera al nombre definitivo.
- **El dominio se decide antes de tener usuarios.** Los dibujos guardados y la app instalada dependen de él.
- **El service worker ignora `Vary`.** Si no, los archivos guardados no se reconocen sin conexión y la app se queda en blanco.
