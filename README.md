# Novel Grimoire

**Novel Grimoire** es un cuaderno de notas y lorebook personal para lectores de novelas (especialmente xianxia, wuxia, cultivo y fantasía). Cada novela funciona como un cuaderno independiente guardado de forma segura en **Supabase**, con estética *Dark Editorial* y diseño responsive para PC y celular.

---

## Funcionalidades

- **Autenticación privada con Supabase Auth:** Registro e inicio de sesión con correo y contraseña; tus notas están protegidas con **Row Level Security (RLS)**.
- **Biblioteca de Novelas:** Tarjetas editoriales con título, autor, género, estado (*Leyendo*, *En pausa*, *Terminada*, *Abandonada*), capítulo actual destacado, buscador, filtros por estado y modal de confirmación antes de eliminar.
- **Panel grande de Capítulo Actual:** Siempre visible en la parte superior de cada novela, con controles `-1`, `+1`, `+5`, entrada numérica directa, indicador de guardado automático, nota rápida de dónde quedaste y fecha/hora de última lectura.
- **Reinos de Cultivo (de menor a mayor):** Categorías/planos personalizables, reinos con subniveles y descripción, indicador de rango progresivo y reordenamiento sencillo con flechas arriba/abajo.
- **El Mundo (Worldbuilding):** Entradas organizadas por categoría (*Cielos / Planos*, *Continentes / Reinos*, *Ciudades / Regiones*, *Sectas / Clanes*, *Lugares Prohibidos*, *Otros* o categorías personalizadas), ubicación padre y buscador interno.
- **Personajes:** Ficha expandible con nombre, alias, rol, reino de cultivo actual (con autocompletado basado en los reinos creados en la novela), afiliación, estado (*Vivo*, *Muerto*, *Desaparecido*, *Desconocido*) y notas, con buscador y filtros.
- **Notas Libres / Glosario:** Espacio flexible para técnicas marciales, tesoros, píldoras, líneas de tiempo o teorías, con etiquetas filtrables y buscador.

---

## Stack Tecnológico

- **Frontend:** React + Vite + JavaScript (JSX)
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react`
- **Enrutamiento:** `react-router-dom` (con *lazy loading* de rutas)
- **Base de datos y Auth:** Supabase (PostgreSQL + Supabase Auth + RLS)
- **Despliegue:** Vercel (`vercel.json` incluido para rewrites SPA hacia `/index.html`)

---

## Instalación Local

1. **Clona el repositorio:**
   ```bash
   git clone https://github.com/ecy4/Novel-Grimoire.git
   cd Novel-Grimoire
   ```

2. **Instala las dependencias:**
   ```bash
   npm install
   ```

3. **Configura las variables de entorno:**
   Copia `.env.example` a `.env` y completa tus credenciales de Supabase:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-publica-anon
   ```
   > **Seguridad:** Nunca subas `.env` ni `.env.local` a Git (ya están en `.gitignore`).

4. **Ejecuta el servidor de desarrollo:**
   ```bash
   npm run dev
   ```

---

## Configuración de Base de Datos en Supabase

1. Crea o abre tu proyecto en [Supabase](https://supabase.com/).
2. Ve a **SQL Editor → New query**.
3. Copia todo el contenido de [`supabase/schema.sql`](./supabase/schema.sql) y ejecútalo (**Run**).
   - Esto crea las 6 tablas (`novels`, `cultivation_categories`, `cultivation_realms`, `world_entries`, `characters`, `novel_notes`), sus llaves foráneas con `ON DELETE CASCADE`, índices, trigger automático de `updated_at` y políticas estrictas de **RLS**.
4. Obtén tu `Project URL` y tu clave pública (`anon` / `publishable`) en **Project Settings → API** y colócalas en `.env`.

---

## Despliegue en Vercel

1. Importa el repositorio `ecy4/Novel-Grimoire` en [Vercel](https://vercel.com/).
2. En **Environment Variables**, agrega:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Haz clic en **Deploy**. El archivo [`vercel.json`](./vercel.json) ya incluye los rewrites hacia `/index.html` excluyendo `sw.js`, `manifest.webmanifest` y los archivos estáticos de la PWA para evitar errores 404.

---

## Instalar como App en tu Celular (PWA)

Novel Grimoire es una **Progressive Web App (PWA)** con actualizaciones automáticas:

- **Android (Chrome / Edge / Brave):** Abre la app en tu navegador y toca el botón **"Instalar app"** en la barra superior (o abre el menú `⋮` → *Instalar aplicación* / *Agregar a la pantalla principal*).
- **iPhone / iPad (Safari):** Abre la app en Safari, toca el botón **Compartir** y selecciona **Agregar a inicio**. Se abrirá en pantalla completa con su ícono editorial.

---

## Scripts Disponibles

- `npm run dev` — Inicia el servidor local de desarrollo con Vite.
- `npm run build` — Compila la aplicación optimizada para producción en `dist/`.
- `npm run preview` — Previsualiza el build de producción localmente.
