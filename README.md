# PrestamosUTR Web

Versión web independiente de PrestamosUTR, construida con Expo Web y compartiendo las pantallas React Native de la aplicación móvil.

## Iniciar

```bash
npm install
npm run web
```

La aplicación inicia en el navegador usando Expo y Metro.

## Conexión con la API

1. Copia `.env.example` como `.env.local` dentro de `web/`.
2. Configura `EXPO_PUBLIC_API_APP_TOKEN` con el token del proyecto B2 del JSON seed. No uses el token A2 del `.env` de la raíz.
3. Inicia Expo desde esta carpeta. El inicio de sesión usa las cuentas de la API; el registro crea un usuario `USER`.

La app requiere `EXPO_PUBLIC_API_URL` y `EXPO_PUBLIC_API_APP_TOKEN`. Expo incluye cualquier variable `EXPO_PUBLIC_*` en el bundle de cliente, así que el token del API será visible en la app compilada. Usa únicamente el token limitado a este proyecto; no pongas aquí contraseñas, claves de IA ni secretos privados. Para proteger el token frente a usuarios no confiables, la API necesita un proxy de servidor.

La sesión web se guarda en el almacenamiento local del navegador. Mantén `.env.local` fuera del control de versiones.

## Administración

Las cuentas `ADMIN` usan el panel para gestionar el inventario, recibir préstamos y administrar usuarios. Inventario, Recepción y Usuarios se muestran como secciones independientes. El formulario de material limita nombre y deporte a las opciones ya registradas en el inventario de la API. Desde Inventario pueden dar de baja material sin borrar sus registros: la baja establece la cantidad total en cero, conserva el historial y lo oculta del catálogo de préstamos. El material se puede reactivar editándolo y asignándole una cantidad positiva. No se permite dar de baja material con préstamos activos. Desde Usuarios pueden crear cuentas `USER`, cambiar roles y activar o desactivar cuentas; desactivar conserva el historial y no elimina permanentemente los datos. Si el correo o la matrícula ya están registrados, el formulario muestra el aviso en pantalla.
