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
├── vercel.json           # Rewrites SPA para React Router en Vercel
├── vite.config.js        # Configuración Vite + React + Tailwind v4
├── supabase/
│   └── schema.sql        # Esquema completo de tablas, índices, triggers y RLS
└── src/
    ├── index.css         # Tailwind v4 + tema Dark Editorial
    ├── main.jsx          # Punto de entrada con BrowserRouter
    └── App.jsx           # Rutas base (placeholder de Fase 1)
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
- **Columna `genre` añadida a `novels`:** Soportar la etiqueta de género solicitada en las tarjetas de la Biblioteca.
- **Trigger `handle_updated_at`** definido con `SECURITY INVOKER` y `SET search_path = ''`.

---

## 6. Estado por Fases y Próximos Pasos

- [x] **Fase 1:** Estructura del proyecto, Tailwind CSS, React Router, `vercel.json`, `.gitignore`, `.env.example`, `supabase/schema.sql`, `IA_MEMORY.md` y `README.md`.
- [ ] **Fase 2:** Cliente Supabase (`src/lib/supabase.js`), contexto de autenticación (`AuthContext`), pantallas de Login/Registro y Biblioteca de Novelas (CRUD + buscador + filtro por estado).
- [ ] **Fase 3:** Vista de Novela con apartado grande de Capítulo Actual + módulo de Reinos de Cultivo (categorías, reinos ordenados de menor a mayor y reordenamiento).
- [ ] **Fase 4:** Módulos de El Mundo, Personajes y Notas Libres / Glosario con buscadores y filtros.
- [ ] **Fase 5:** Pulido visual, responsive, validación `npm run build` y actualización final de documentación.

---

## 7. Registro de Errores Corregidos

- Ninguno hasta el momento (Fase 1 completada limpiamente).
