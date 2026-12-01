# PrestamosUTR Web

Versión web independiente de PrestamosUTR, construida con Expo Web y compartiendo las pantallas React Native de la aplicación móvil.

## Iniciar

```bash
npm install
npm run web
```

La aplicación inicia en el navegador usando Expo y Metro.

## Publicar en Vercel

La carpeta `web/` está preparada para desplegarse como una aplicación web estática:

1. Sube este proyecto a un repositorio Git e impórtalo en Vercel.
2. Si subes el repositorio completo del workspace, configura **Root Directory** como `web`. Si `web/` es la raíz del repositorio, deja la raíz predeterminada.
3. Vercel usará `vercel.json` para ejecutar `npm run build`, publicar `dist` y redirigir las rutas de la aplicación y de la API.
4. En **Project Settings → Environment Variables**, agrega `EXPO_PUBLIC_API_APP_TOKEN` con el token limitado a este proyecto. Aplica al entorno Production (y también Preview si usarás previews) y vuelve a desplegar.

La URL de la API está configurada como proxy de Vercel hacia el servicio de Render; no hace falta definir `EXPO_PUBLIC_API_URL` en Vercel. El servicio de Render debe seguir activo.

`EXPO_PUBLIC_API_APP_TOKEN` se incorpora al bundle web y puede verse en el navegador; usa únicamente un token limitado a esta aplicación. Para no exponerlo a usuarios, se requiere un proxy de servidor que gestione la autenticación.

Este despliegue publica **solo la versión web**. La aplicación Android/iOS se compila y distribuye por separado.

## Conexión con la API

1. Copia `.env.example` como `.env.local` dentro de `web/`.
2. Configura `EXPO_PUBLIC_API_APP_TOKEN` con el token del proyecto B2 del JSON seed. No uses el token A2 del `.env` de la raíz.
3. Inicia Expo desde esta carpeta. El inicio de sesión usa las cuentas de la API; el registro crea un usuario `USER`.

La app requiere `EXPO_PUBLIC_API_URL` y `EXPO_PUBLIC_API_APP_TOKEN`. Expo incluye cualquier variable `EXPO_PUBLIC_*` en el bundle de cliente, así que el token del API será visible en la app compilada. Usa únicamente el token limitado a este proyecto; no pongas aquí contraseñas, claves de IA ni secretos privados. Para proteger el token frente a usuarios no confiables, la API necesita un proxy de servidor.

La sesión web se guarda en el almacenamiento local del navegador. Mantén `.env.local` fuera del control de versiones.

## Administración

Las cuentas `ADMIN` usan el panel para gestionar el inventario, recibir préstamos y administrar usuarios. Inventario, Recepción y Usuarios se muestran como secciones independientes. El formulario de material limita nombre y deporte a las opciones ya registradas en el inventario de la API. Desde Inventario pueden dar de baja material sin borrar sus registros: la baja establece la cantidad total en cero, conserva el historial y lo oculta del catálogo de préstamos. El material se puede reactivar editándolo y asignándole una cantidad positiva. No se permite dar de baja material con préstamos activos. Desde Usuarios pueden crear cuentas `USER`, cambiar roles y activar o desactivar cuentas; desactivar conserva el historial y no elimina permanentemente los datos. Si el correo o la matrícula ya están registrados, el formulario muestra el aviso en pantalla.
