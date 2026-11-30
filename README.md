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
