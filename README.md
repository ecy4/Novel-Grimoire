# Novel Grimoire

**Novel Grimoire** es un cuaderno de notas y lorebook personal para lectores de novelas (especialmente xianxia, wuxia, cultivo y fantasía). Cada novela funciona como un cuaderno independiente guardado de forma segura en **Supabase**, accesible desde PC o celular.

---

## Funcionalidades

- **Autenticación privada con Supabase Auth:** Registro e inicio de sesión con correo y contraseña; tus notas están protegidas con Row Level Security (RLS).
- **Biblioteca de Novelas:** Tarjetas con título, autor, género, estado (*Leyendo*, *En pausa*, *Terminada*, *Abandonada*), capítulo actual destacado y búsqueda/filtros.
- **Seguimiento rápido de Capítulo Actual:** Bloque destacado en la parte superior de cada novela con controles `-1`, `+1`, `+5`, entrada numérica directa y nota rápida de dónde quedaste.
- **Reinos de Cultivo (de menor a mayor):** Categorías/planos personalizables, reinos con subniveles y descripción, y reordenamiento sencillo con flechas.
- **El Mundo (Worldbuilding):** Entradas organizadas por categoría (*Cielos / Planos*, *Continentes / Reinos*, *Ciudades / Regiones*, *Sectas / Clanes*, *Lugares Prohibidos*, *Otros*), ubicación padre y buscador interno.
- **Personajes:** Ficha completa con nombre, alias, rol, reino de cultivo, afiliación, estado y notas, con buscador y filtros.
- **Notas Libres / Glosario:** Espacio flexible para técnicas marciales, tesoros, píldoras, líneas de tiempo o teorías.

---

## Stack Tecnológico

- **Frontend:** React + Vite + JavaScript (JSX)
- **Estilos:** Tailwind CSS + `lucide-react`
- **Enrutamiento:** `react-router-dom`
- **Base de datos y Auth:** Supabase (PostgreSQL + Auth + RLS)
- **Despliegue:** Vercel (`vercel.json` incluido para rutas SPA)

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
   Copia `.env.example` a `.env` y coloca tus credenciales de Supabase:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-publica-anon
   ```
   > **Nota de seguridad:** Nunca subas tu archivo `.env` a Git. Ya está excluido en `.gitignore`.

4. **Ejecuta el servidor de desarrollo:**
   ```bash
   npm run dev
   ```

---

## Configuración de Base de Datos en Supabase

1. Crea un proyecto nuevo en [Supabase](https://supabase.com/).
2. En el menú lateral izquierdo, ve a **SQL Editor** y haz clic en **New query**.
3. Copia todo el contenido del archivo [`supabase/schema.sql`](./supabase/schema.sql) y pégalo en el editor.
4. Haz clic en **Run** para crear las 6 tablas (`novels`, `cultivation_categories`, `cultivation_realms`, `world_entries`, `characters`, `novel_notes`), sus índices, el trigger de `updated_at` y todas las políticas de **Row Level Security (RLS)**.
5. Ve a **Project Settings → API** para copiar tu `Project URL` y tu clave pública (`anon` / `publishable`) en tu archivo `.env`.

---

## Scripts Disponibles

- `npm run dev` — Inicia el servidor local de desarrollo con Vite.
- `npm run build` — Compila la aplicación para producción en `dist/`.
- `npm run preview` — Previsualiza el build de producción localmente.
