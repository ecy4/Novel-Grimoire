import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Compass,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_WORLD_CATEGORIES } from '../../lib/constants';
import Modal from '../ui/Modal';
import ConfirmModal from '../ui/ConfirmModal';

const EMPTY_FORM = {
  name: '',
  category: DEFAULT_WORLD_CATEGORIES[0],
  parent_location: '',
  description: '',
};

export default function WorldTab({ novelId, entries, onEntriesChange }) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deletingEntry, setDeletingEntry] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  // Estado del combobox de Ubicación padre
  const [parentDropdownOpen, setParentDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const parentComboRef = useRef(null);

  useEffect(() => {
    if (!parentDropdownOpen) return;
    const handleClickOutside = (e) => {
      if (parentComboRef.current && !parentComboRef.current.contains(e.target)) {
        setParentDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [parentDropdownOpen]);

  // Entradas disponibles como ubicación padre (excluye la propia entrada al editar)
  const parentCandidates = useMemo(() => {
    const q = form.parent_location.trim().toLowerCase();
    return entries
      .filter((entry) => entry.id !== editingEntry?.id)
      .filter((entry) => {
        if (!q) return true;
        return (
          entry.name?.toLowerCase().includes(q) ||
          entry.category?.toLowerCase().includes(q) ||
          entry.parent_location?.toLowerCase().includes(q)
        );
      });
  }, [entries, editingEntry, form.parent_location]);

  // Combina categorías por defecto + cualquier categoría personalizada creada por el usuario
  const allCategories = useMemo(() => {
    const set = new Set(DEFAULT_WORLD_CATEGORIES);
    for (const entry of entries) {
      if (entry.category?.trim()) set.add(entry.category.trim());
    }
    return Array.from(set);
  }, [entries]);

  const categoryCounts = useMemo(() => {
    const counts = { Todas: entries.length };
    for (const cat of allCategories) counts[cat] = 0;
    for (const entry of entries) {
      const cat = entry.category?.trim() || 'Otros';
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [entries, allCategories]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      const matchesCat =
        categoryFilter === 'Todas' || entry.category === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        entry.name?.toLowerCase().includes(q) ||
        entry.parent_location?.toLowerCase().includes(q) ||
        entry.description?.toLowerCase().includes(q) ||
        entry.category?.toLowerCase().includes(q)
      );
    });
  }, [entries, searchQuery, categoryFilter]);

  const openCreate = () => {
    setError('');
    setEditingEntry(null);
    setParentDropdownOpen(false);
    setHighlightedIndex(-1);
    setForm({
      ...EMPTY_FORM,
      category:
        categoryFilter !== 'Todas'
          ? categoryFilter
          : DEFAULT_WORLD_CATEGORIES[0],
    });
    setModalOpen(true);
  };

  const openEdit = (entry) => {
    setError('');
    setEditingEntry(entry);
    setParentDropdownOpen(false);
    setHighlightedIndex(-1);
    setForm({
      name: entry.name || '',
      category: entry.category || 'Otros',
      parent_location: entry.parent_location || '',
      description: entry.description || '',
    });
    setModalOpen(true);
  };

  const selectParentSuggestion = (entry) => {
    setForm((prev) => ({ ...prev, parent_location: entry.name }));
    setParentDropdownOpen(false);
    setHighlightedIndex(-1);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const trimmedCategory = form.category.trim() || 'Otros';
    if (!trimmedName) return;

    setSaving(true);
    setError('');

    const payload = {
      name: trimmedName,
      category: trimmedCategory,
      parent_location: form.parent_location.trim(),
      description: form.description.trim(),
    };

    try {
      if (editingEntry) {
        const { data, error: err } = await supabase
          .from('world_entries')
          .update(payload)
          .eq('id', editingEntry.id)
          .select()
          .single();
        if (err) throw err;
        onEntriesChange((prev) =>
          prev.map((item) => (item.id === data.id ? data : item))
        );
      } else {
        const { data, error: err } = await supabase
          .from('world_entries')
          .insert([{ ...payload, novel_id: novelId, user_id: user.id }])
          .select()
          .single();
        if (err) throw err;
        onEntriesChange((prev) => [data, ...prev]);
      }
      setModalOpen(false);
      setEditingEntry(null);
    } catch (err) {
      setError(err.message || 'No se pudo guardar la entrada del mundo.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingEntry) return;
    setDeleting(true);
    setError('');
    try {
      const { error: err } = await supabase
        .from('world_entries')
        .delete()
        .eq('id', deletingEntry.id);
      if (err) throw err;
      onEntriesChange((prev) =>
        prev.filter((item) => item.id !== deletingEntry.id)
      );
      setDeletingEntry(null);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la entrada.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-zinc-50 flex items-center gap-2">
            <Compass className="w-5 h-5 text-amber-400" />
            <span>El Mundo (Worldbuilding)</span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Registra cielos, continentes, sectas, clanes y lugares prohibidos con su jerarquía geográfica.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Nueva entrada</span>
        </button>
      </div>

      {/* Buscador y filtros */}
      {entries.length > 0 && (
        <div className="bg-[#161920] border border-zinc-800/90 rounded-2xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar lugar, secta, ubicación padre o descripción..."
              className="w-full pl-10 pr-10 py-2 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['Todas', ...allCategories].map((cat) => {
              const count = categoryCounts[cat] ?? 0;
              if (cat !== 'Todas' && count === 0 && !DEFAULT_WORLD_CATEGORIES.includes(cat)) {
                return null;
              }
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : 'bg-[#0f1115] text-zinc-400 border-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="text-[10px] font-mono opacity-75">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Lista de entradas */}
      {entries.length === 0 ? (
        <div className="py-16 px-6 text-center bg-[#161920]/60 border border-dashed border-zinc-800 rounded-2xl">
          <Compass className="w-9 h-9 text-amber-400/70 mx-auto mb-3" />
          <h3 className="font-serif text-xl font-semibold text-zinc-100">
            Aún no has mapeado este mundo
          </h3>
          <p className="text-sm text-zinc-400 max-w-md mx-auto mt-1 mb-6">
            Agrega continentes, reinos, sectas, clanes o zonas prohibidas para nunca perder el hilo de la geografía.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Agregar primera entrada</span>
          </button>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="py-12 px-6 text-center bg-[#161920]/50 border border-zinc-800/80 rounded-2xl">
          <p className="text-sm text-zinc-400">
            No hay entradas del mundo que coincidan con tu búsqueda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map((entry) => (
            <article
              key={entry.id}
              className="group bg-[#161920] hover:bg-[#1a1e27] border border-zinc-800/90 hover:border-amber-500/30 rounded-2xl p-5 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/25">
                    {entry.category || 'Otros'}
                  </span>
                  <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => openEdit(entry)}
                      title="Editar entrada"
                      className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-amber-300 hover:bg-zinc-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingEntry(entry)}
                      title="Eliminar entrada"
                      className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-serif text-xl font-semibold text-zinc-50 leading-snug">
                  {entry.name}
                </h3>

                {entry.parent_location && (
                  <div className="mt-2 inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0f1115] border border-zinc-800/90 text-xs text-zinc-300">
                    <MapPin className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                    {entry.parent_location
                      .split(/\s*(?:->|→)\s*/)
                      .filter(Boolean)
                      .map((segment, idx, arr) => (
                        <span
                          key={`${segment}-${idx}`}
                          className="inline-flex items-center gap-1"
                        >
                          <span
                            className={
                              idx === arr.length - 1
                                ? 'text-zinc-200 font-medium'
                                : 'text-zinc-400'
                            }
                          >
                            {segment}
                          </span>
                          {idx < arr.length - 1 && (
                            <ChevronRight className="w-3 h-3 text-zinc-600 shrink-0" />
                          )}
                        </span>
                      ))}
                  </div>
                )}

                {entry.description && (
                  <p className="mt-3 text-sm text-zinc-300/90 leading-relaxed whitespace-pre-line">
                    {entry.description}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Crear/Editar */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEntry ? 'Editar entrada del mundo' : 'Nueva entrada del mundo'}
        subtitle="Puedes elegir una categoría sugerida o escribir una personalizada."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="world-name"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Nombre *
            </label>
            <input
              id="world-name"
              type="text"
              required
              autoFocus
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Ej. Secta de la Espada Celestial, Continente del Este..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="world-category"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Categoría *
              </label>
              <input
                id="world-category"
                type="text"
                list="world-categories-list"
                required
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
                placeholder="Elige o escribe una categoría"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
              />
              <datalist id="world-categories-list">
                {allCategories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div ref={parentComboRef} className="relative">
              <label
                htmlFor="world-parent"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Ubicación padre (opcional)
              </label>
              <div className="relative">
                <input
                  id="world-parent"
                  type="text"
                  role="combobox"
                  aria-expanded={parentDropdownOpen}
                  aria-autocomplete="list"
                  aria-controls="world-parent-listbox"
                  autoComplete="off"
                  value={form.parent_location}
                  onFocus={() => {
                    setParentDropdownOpen(true);
                    setHighlightedIndex(-1);
                  }}
                  onChange={(e) => {
                    setForm((prev) => ({
                      ...prev,
                      parent_location: e.target.value,
                    }));
                    setParentDropdownOpen(true);
                    setHighlightedIndex(-1);
                  }}
                  onKeyDown={(e) => {
                    if (!parentDropdownOpen && e.key === 'ArrowDown') {
                      setParentDropdownOpen(true);
                      return;
                    }
                    if (!parentDropdownOpen) return;

                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setHighlightedIndex((prev) =>
                        prev < parentCandidates.length - 1 ? prev + 1 : 0
                      );
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setHighlightedIndex((prev) =>
                        prev > 0 ? prev - 1 : parentCandidates.length - 1
                      );
                    } else if (
                      e.key === 'Enter' &&
                      highlightedIndex >= 0 &&
                      parentCandidates[highlightedIndex]
                    ) {
                      e.preventDefault();
                      selectParentSuggestion(parentCandidates[highlightedIndex]);
                    } else if (e.key === 'Escape') {
                      e.stopPropagation();
                      setParentDropdownOpen(false);
                    }
                  }}
                  placeholder="Elige una entrada o escribe libremente..."
                  className="w-full pl-3.5 pr-14 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
                />

                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                  {form.parent_location && (
                    <button
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({ ...prev, parent_location: '' }));
                        setHighlightedIndex(-1);
                      }}
                      aria-label="Limpiar ubicación padre"
                      className="p-1 rounded-md text-zinc-500 hover:text-zinc-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setParentDropdownOpen((prev) => !prev)}
                    aria-label="Mostrar ubicaciones existentes"
                    className="p-1 rounded-md text-zinc-500 hover:text-zinc-200 cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        parentDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              {parentDropdownOpen && (
                <div
                  id="world-parent-listbox"
                  role="listbox"
                  className="absolute z-30 mt-1.5 w-full max-h-52 overflow-y-auto rounded-xl bg-[#161920] border border-zinc-700/90 shadow-2xl py-1"
                >
                  {parentCandidates.length > 0 ? (
                    parentCandidates.map((candidate, idx) => {
                      const active = idx === highlightedIndex;
                      return (
                        <button
                          key={candidate.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectParentSuggestion(candidate);
                          }}
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-500/15 text-amber-200'
                              : 'text-zinc-200 hover:bg-zinc-800/80'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {candidate.name}
                            </p>
                            {candidate.parent_location && (
                              <p className="text-[11px] text-zinc-500 truncate">
                                en {candidate.parent_location}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-medium bg-zinc-800 text-zinc-400 border border-zinc-700/60">
                            {candidate.category || 'Otros'}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-zinc-400">
                      {form.parent_location.trim() ? (
                        <span>
                          Se guardará como texto libre:{' '}
                          <strong className="text-amber-300">
                            “{form.parent_location.trim()}”
                          </strong>
                        </span>
                      ) : (
                        <span>
                          Aún no hay otras entradas en El Mundo. Puedes escribir
                          una ruta libre (ej.{' '}
                          <span className="text-zinc-300">
                            Mundo Inmortal → Nación Yue
                          </span>
                          ).
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="world-desc"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Descripción detallada
            </label>
            <textarea
              id="world-desc"
              rows={4}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Historia, recursos espirituales, reglas del lugar, figuras importantes..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 bg-zinc-800/70 hover:bg-zinc-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingEntry ? 'Guardar cambios' : 'Agregar entrada'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deletingEntry)}
        onClose={() => setDeletingEntry(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Eliminar entrada del mundo"
        description={`¿Seguro que deseas eliminar "${deletingEntry?.name || ''}"?`}
        confirmLabel="Eliminar"
      />
    </div>
  );
}
