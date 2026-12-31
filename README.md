# yearin

Tus objetivos del año en una cuadrícula que se llena. Web instalable, en castellano, que funciona sin conexión y sin cuenta. Con cuenta, los datos se copian entre dispositivos.

## Reglas

| Tema | Regla |
|---|---|
| Tipos | **Hábito** (veces al día, o días por semana o por mes) y **meta** (una cifra, como 600 km). |
| Vista del año | Meses, semanas o días. Un objetivo no se ve por debajo de la unidad en la que se mide; las metas se ven por meses. |
| Semanas | Siempre 52, de lunes a domingo. Los días sueltos de principio de año se suman a la primera: en 2027 va del 1 al 10 de enero. |
| Apuntar | Hoy, ayer y cualquier día del periodo en curso. En una meta, hoy y ayer. |
| Reserva | Empieza en 3. Suma 2 al mes y 1 más por cada hábito diario con el mes entero limpio. Tope de 5. |
| Restablecer | Un día cuesta 1, con un máximo de 2 seguidos. Una semana cuesta 2. Un mes no se restablece. |
| Plazo | Un día, hasta el siguiente, o dos si el siguiente está cumplido. Una semana, durante la siguiente. |
| Celda restablecida | Conserva la racha, pero no cuenta como cumplida. |
| Cambiar la frecuencia | Vale desde el periodo siguiente. El historial no cambia. |

Todas están en `src/motor.js`, con sus pruebas en `tests/motor.test.js`.

## Logo

La palabra «yearin» con el dibujo de Inter 760 y la «y» acabada en flecha, siempre en un solo color. La «y» sola, en `papel` sobre `rojo-500`, es el icono de la app. En la app es `src/Logo.jsx`; para usarlo fuera, `public/logo.svg`. Si cambia la dirección de la web, actualiza `og:url` y `og:image` en `index.html`.

## Año de prueba

`/yearin/prueba` abre la app con datos inventados y una barra para mover la fecha. No toca los datos de la persona ni su cuenta. Está en `src/prueba.js`.

## Desarrollo

```sh
npm install
npm run dev     # http://localhost:5173/yearin/
npm test        # reglas, sincronización y permisos de la base de datos
npm run build
```

| Carpeta | Contenido |
|---|---|
| `src/motor.js` | Rachas, periodos y restablecimientos, sin interfaz |
| `src/almacen.js`, `src/sincronia.js`, `src/cuenta.js` | Datos en el dispositivo, copia y cuenta |
| `src/pantallas` | Alta, inicio, detalle y ajustes |
| `src/sistema` | Componentes y tokens del sistema de diseño yearin |
| `supabase/migrations` | Tablas y permisos |

## Dirección

La app vive en `miguelbzs.com/yearin/`. La ruta y la carpeta base están en `wrangler.jsonc` (`routes`, `base_path`) y en `vite.config.js` (`base`); en el código se usa siempre `import.meta.env.BASE_URL`. La dirección antigua, `yearin.miguelbourod.workers.dev`, lleva a la nueva con los datos de ese navegador (`mudanza/worker.js` los envía y `src/mudanza.js` los recoge).

## Publicar

**Cloudflare.** En Workers y Pages, crea una aplicación importando este repositorio. La orden de publicación es `npx wrangler deploy`, que también construye la web; la de construcción puede quedar vacía. No hace falta añadir variables: la conexión con Supabase está en `.env`. Cada envío a `main` publica una versión nueva.

**Supabase.** El proyecto y las tablas ya existen. Falta, en Authentication:

1. En URL Configuration, poner `https://miguelbzs.com/yearin/app` como Site URL y en Redirect URLs (hoy abre la app igual que `/yearin/`; quedará para la app cuando haya pantalla de bienvenida).
2. En Sign In / Providers, Email: desactivar *Confirm email*, o configurar un servidor de correo propio. El correo de prueba de Supabase envía muy pocos mensajes por hora.
3. Subir a 8 la longitud mínima de la contraseña.

`.env` contiene solo valores públicos. Nunca añadas ahí la clave secreta de Supabase.

## Licencias de terceros

Inter (OFL) y Lucide (ISC), en `licencias/`.
