# IA_MEMORY.md — Memoria del Proyecto Novel Grimoire

> Este archivo mantiene el contexto técnico, decisiones de arquitectura y estado de avance del proyecto. Leer antes de cada fase y actualizar al finalizar cada cambio relevante.

---

## 1. Visión General

**Novel Grimoire** es una aplicación web personal tipo cuaderno de notas / wiki (lorebook) para novelas (en especial cultivo, xianxia, wuxia y fantasía), donde cada novela es un cuaderno independiente con seguimiento rápido de capítulo actual, reinos de cultivo ordenados de menor a mayor, worldbuilding, personajes y notas libres.

- **Repositorio Git:** `https://github.com/ecy4/Novel-Grimoire.git`
- **Estética:** Dark Editorial / Cuaderno de Notas Moderno (`#0f1115`, tarjetas `#161920`, bordes sutiles, acentos ámbar/dorado, tipografía `Crimson Pro` + `Inter` + `JetBrains Mono`).

---

## 2. Stack Tecnológico

- **Frontend:** React + Vite + JavaScript/JSX
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react`
- **Enrutamiento:** `react-router-dom`
- **Backend / Persistencia:** Supabase (PostgreSQL + Supabase Auth + RLS)
- **Despliegue:** Vercel (`vercel.json` con rewrite SPA a `/index.html`)

---

## 3. Estructura de Carpetas Actual

```text
/
├── .env.example          # Variables de entorno públicas requeridas (sin secretos)
├── .gitignore            # Ignora node_modules, dist, .env y .env.local
├── IA_MEMORY.md          # Memoria del proyecto
├── README.md             # Documentación de instalación y uso
├── index.html            # Entrada HTML con fuentes editoriales
├── package.json          # Dependencias y scripts Vite
├── vercel.json           # Rewrites SPA excluyendo sw.js, manifest y assets PWA
├── vite.config.js        # Configuración Vite + React + Tailwind v4 + VitePWA
├── public/
│   ├── pwa-192x192.png   # Icono PWA 192x192
│   ├── pwa-512x512.png   # Icono PWA 512x512 (any maskable)
│   ├── apple-touch-icon.png # Icono iOS 180x180
│   └── pwa-icon.svg      # Favicon vectorial editorial
├── supabase/
│   └── schema.sql        # Esquema completo de tablas, índices, triggers y RLS
└── src/
    ├── index.css         # Tailwind v4 + tema Dark Editorial + animaciones
    ├── main.jsx          # Punto de entrada con BrowserRouter
    ├── App.jsx           # Rutas protegidas/públicas y validación de entorno
    ├── lib/
    │   ├── supabase.js   # Cliente Supabase + flag isSupabaseConfigured
    │   └── constants.js  # Estados de novela, estilos de badges y formateadores
    ├── context/
    │   └── AuthContext.jsx # Sesión de Supabase Auth (signIn, signUp, signOut)
    ├── components/
    │   ├── layout/
    │   │   └── Navbar.jsx         # Cabecera fija con marca, Instalar app, usuario y Logout
    │   ├── pwa/
    │   │   └── InstallAppButton.jsx # Botón discreto "Instalar app" (beforeinstallprompt)
    │   ├── ui/
    │   │   ├── Modal.jsx          # Modal reutilizable con cierre por Escape/backdrop
    │   │   └── ConfirmModal.jsx   # Modal de confirmación para acciones destructivas
    │   ├── library/
    │   │   ├── NovelCard.jsx      # Tarjeta editorial de cuaderno de novela
    │   │   └── NovelFormModal.jsx # Modal crear/editar novela
    │   └── novel/
    │       ├── ChapterTracker.jsx # Bloque grande de Capítulo Actual + nota rápida
    │       ├── CultivationTab.jsx # Categorías y Reinos de Cultivo (orden + CRUD)
    │       ├── WorldTab.jsx       # El Mundo (categorías personalizables + buscador)
    │       ├── CharactersTab.jsx  # Personajes (filtros rol/estado + reinos sugeridos)
    │       └── NotesTab.jsx       # Notas Libres / Glosario (etiquetas + buscador)
    └── pages/
        ├── AuthPage.jsx        # Login / Registro con Supabase Auth
        ├── LibraryPage.jsx     # Biblioteca con buscador, filtros por estado y CRUD
        └── NovelDetailPage.jsx # Vista del cuaderno con pestañas y ChapterTracker
```

---

## 4. Esquema de Base de Datos (Supabase)

Todas las tablas viven en `public`, tienen `ON DELETE CASCADE` desde `novels(id)` y `auth.users(id)`, índices en llaves foráneas/ordenamiento, y **RLS estricto** (`TO authenticated`, `(select auth.uid()) = user_id` en `SELECT`, `INSERT`, `UPDATE` con `USING` + `WITH CHECK`, y `DELETE`).

1. **`novels`**: `id`, `user_id`, `title`, `author`, `genre`, `status` (`Leyendo` | `En pausa` | `Terminada` | `Abandonada`), `current_chapter`, `reading_note`, `synopsis`, `updated_at` (con trigger automático), `created_at`.
2. **`cultivation_categories`**: `id`, `novel_id`, `user_id`, `name`, `order_index`, `created_at`.
3. **`cultivation_realms`**: `id`, `novel_id`, `category_id` (`ON DELETE SET NULL`), `user_id`, `name`, `sub_stages`, `description`, `order_index`, `created_at`.
4. **`world_entries`**: `id`, `novel_id`, `user_id`, `category`, `name`, `parent_location`, `description`, `created_at`.
5. **`characters`**: `id`, `novel_id`, `user_id`, `name`, `alias`, `role`, `cultivation_level`, `affiliation`, `status` (`Vivo` | `Muerto` | `Desaparecido` | `Desconocido`), `notes`, `created_at`.
6. **`novel_notes`**: `id`, `novel_id`, `user_id`, `title`, `tag`, `content`, `created_at`.

---

## 5. Decisiones Técnicas Clave

- **Tailwind CSS v4** con `@tailwindcss/vite` para configuración mínima y builds rápidos.
- **RLS optimizado:** Uso de `(select auth.uid()) = user_id` y `TO authenticated` siguiendo mejores prácticas de Postgres/Supabase.
- **`cultivation_realms.category_id` con `ON DELETE SET NULL`:** Evita pérdida accidental de reinos si el usuario borra una categoría; los reinos pasan a la vista "General / Sin categoría". Al borrar la novela sí se eliminan en cascada por `novel_id`.
- **Protección contra falta de `.env`:** `isSupabaseConfigured` evita pantallas blancas y muestra instrucciones claras si faltan `VITE_SUPABASE_URL` o `VITE_SUPABASE_ANON_KEY`.
- **Rutas protegidas y Code Splitting:** `ProtectedRoute` y `PublicOnlyRoute` centralizados en `src/App.jsx` con `React.lazy` + `Suspense` para optimizar el tamaño de los chunks iniciales.
- **Autocompletado contextual en Personajes:** El campo de reino de cultivo sugiere automáticamente los reinos definidos en esa novela mediante `<datalist>`, permitiendo además escribir subetapas libres.
- **Combobox de Ubicación padre en El Mundo:** `WorldTab.jsx` implementa un combobox con búsqueda y navegación por teclado que sugiere las demás entradas de `world_entries` de la novela actual (excluyendo la propia al editar), permitiendo además texto libre (ej. `Mundo Inmortal de la Lluvia → Nación Yue`) y renderizando `parent_location` como miga de pan en las tarjetas.
- **Importación en lote de Reinos de Cultivo:** `CultivationTab.jsx` añade el botón "Importar lista" por categoría y un toggle *Individual* / *Lista rápida* en el modal de creación de reinos, con parseo automático por `,`, `;` o `\n`, limpieza de espacios/puntos finales, vista previa editable en vivo (chips con orden numérico y botón `x`) e inserción masiva en un solo `insert` de Supabase respetando el `order_index` ascendente.
- **Soporte PWA instalable y Mobile-First:** Configurado `vite-plugin-pwa` (`registerType: 'autoUpdate'`, `display: 'standalone'`), iconos PNG/SVG en `public/`, `vercel.json` con negative lookahead para no interceptar `sw.js`, `manifest.webmanifest` ni assets estáticos, `InstallAppButton` en `Navbar`, `overflow-x: clip` global, botones táctiles ≥ 44px en `ChapterTracker`, pestañas con scroll horizontal oculto (`no-scrollbar`) y modales adaptados a `90dvh`.

---

## 6. Estado por Fases y Próximos Pasos

- [x] **Fase 1:** Estructura del proyecto, Tailwind CSS, React Router, `vercel.json`, `.gitignore`, `.env.example`, `supabase/schema.sql`, `IA_MEMORY.md` y `README.md`.
- [x] **Fase 2:** Cliente Supabase (`src/lib/supabase.js`), contexto de autenticación (`AuthContext`), pantallas de Login/Registro y Biblioteca de Novelas (CRUD completo + buscador + filtros por estado + modal de confirmación).
- [x] **Fase 3:** Vista de Novela con apartado grande de Capítulo Actual (`-1`, `+1`, `+5`, input directo, nota rápida y fecha de última lectura) + módulo de Reinos de Cultivo (categorías, reinos ordenados de menor a mayor y reordenamiento).
- [x] **Fase 4:** Módulos de El Mundo, Personajes y Notas Libres / Glosario con buscadores y filtros.
- [x] **Fase 5:** Pulido visual, favicon SVG editorial, code splitting de rutas, validación `npm run build`, actualización final de `README.md` y `IA_MEMORY.md`, y `push` final.

---

## 7. Registro de Errores Corregidos

- Ninguno; las 5 fases se completaron y compilaron sin errores. Se añadió *lazy loading* de rutas en Fase 5 para reducir el bundle inicial y eliminar advertencias de tamaño de chunk.
