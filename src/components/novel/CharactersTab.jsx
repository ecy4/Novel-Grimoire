import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Pencil,
  Plus,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
  CHARACTER_STATUSES,
  CHARACTER_STATUS_STYLES,
  DEFAULT_CHARACTER_ROLES,
} from '../../lib/constants';
import Modal from '../ui/Modal';
import ConfirmModal from '../ui/ConfirmModal';

const EMPTY_FORM = {
  name: '',
  alias: '',
  role: 'Secundario',
  cultivation_level: '',
  affiliation: '',
  status: 'Vivo',
  notes: '',
};

export default function CharactersTab({
  novelId,
  characters,
  realms,
  onCharactersChange,
}) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('Todos');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  const [modalOpen, setModalOpen] = useState(false);
  const [editingChar, setEditingChar] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deletingChar, setDeletingChar] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const allRoles = useMemo(() => {
    const set = new Set(DEFAULT_CHARACTER_ROLES);
    for (const c of characters) {
      if (c.role?.trim()) set.add(c.role.trim());
    }
    return Array.from(set);
  }, [characters]);

  const realmSuggestions = useMemo(() => {
    return [...realms]
      .sort((a, b) => a.order_index - b.order_index)
      .map((r) => r.name);
  }, [realms]);

  const filteredCharacters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return characters.filter((c) => {
      if (roleFilter !== 'Todos' && c.role !== roleFilter) return false;
      if (statusFilter !== 'Todos' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name?.toLowerCase().includes(q) ||
        c.alias?.toLowerCase().includes(q) ||
        c.affiliation?.toLowerCase().includes(q) ||
        c.cultivation_level?.toLowerCase().includes(q) ||
        c.notes?.toLowerCase().includes(q)
      );
    });
  }, [characters, searchQuery, roleFilter, statusFilter]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openCreate = () => {
    setError('');
    setEditingChar(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (character) => {
    setError('');
    setEditingChar(character);
    setForm({
      name: character.name || '',
      alias: character.alias || '',
      role: character.role || 'Secundario',
      cultivation_level: character.cultivation_level || '',
      affiliation: character.affiliation || '',
      status: character.status || 'Vivo',
      notes: character.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;

    setSaving(true);
    setError('');

    const payload = {
      name: trimmedName,
      alias: form.alias.trim(),
      role: form.role.trim() || 'Secundario',
      cultivation_level: form.cultivation_level.trim(),
      affiliation: form.affiliation.trim(),
      status: form.status,
      notes: form.notes.trim(),
    };

    try {
      if (editingChar) {
        const { data, error: err } = await supabase
          .from('characters')
          .update(payload)
          .eq('id', editingChar.id)
          .select()
          .single();
        if (err) throw err;
        onCharactersChange((prev) =>
          prev.map((item) => (item.id === data.id ? data : item))
        );
      } else {
        const { data, error: err } = await supabase
          .from('characters')
          .insert([{ ...payload, novel_id: novelId, user_id: user.id }])
          .select()
          .single();
        if (err) throw err;
        onCharactersChange((prev) => [data, ...prev]);
      }
      setModalOpen(false);
      setEditingChar(null);
    } catch (err) {
      setError(err.message || 'No se pudo guardar el personaje.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingChar) return;
    setDeleting(true);
    setError('');
    try {
      const { error: err } = await supabase
        .from('characters')
        .delete()
        .eq('id', deletingChar.id);
      if (err) throw err;
      onCharactersChange((prev) =>
        prev.filter((item) => item.id !== deletingChar.id)
      );
      setDeletingChar(null);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el personaje.');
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
            <Users className="w-5 h-5 text-amber-400" />
            <span>Personajes</span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Lleva registro de protagonistas, aliados, maestros, enemigos, sus alias y su reino de cultivo actual.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Nuevo personaje</span>
        </button>
      </div>

      {/* Buscador y filtros */}
      {characters.length > 0 && (
        <div className="bg-[#161920] border border-zinc-800/90 rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="relative sm:col-span-6">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, alias, secta o reino..."
                className="w-full pl-10 pr-9 py-2 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="sm:col-span-3">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filtrar por rol"
                className="w-full px-3 py-2 rounded-xl bg-[#0f1115] border border-zinc-800 text-xs sm:text-sm text-zinc-200 focus:outline-none focus:border-amber-500/60"
              >
                <option value="Todos" className="bg-[#161920]">
                  Todos los roles
                </option>
                {allRoles.map((role) => (
                  <option key={role} value={role} className="bg-[#161920]">
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por estado"
                className="w-full px-3 py-2 rounded-xl bg-[#0f1115] border border-zinc-800 text-xs sm:text-sm text-zinc-200 focus:outline-none focus:border-amber-500/60"
              >
                <option value="Todos" className="bg-[#161920]">
                  Todos los estados
                </option>
                {CHARACTER_STATUSES.map((st) => (
                  <option key={st} value={st} className="bg-[#161920]">
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Lista de personajes */}
      {characters.length === 0 ? (
        <div className="py-16 px-6 text-center bg-[#161920]/60 border border-dashed border-zinc-800 rounded-2xl">
          <Users className="w-9 h-9 text-amber-400/70 mx-auto mb-3" />
          <h3 className="font-serif text-xl font-semibold text-zinc-100">
            Aún no has registrado personajes
          </h3>
          <p className="text-sm text-zinc-400 max-w-md mx-auto mt-1 mb-6">
            Guarda nombres, títulos, afiliaciones y el nivel de cultivo de los personajes clave para recordarlos al instante.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Agregar primer personaje</span>
          </button>
        </div>
      ) : filteredCharacters.length === 0 ? (
        <div className="py-12 px-6 text-center bg-[#161920]/50 border border-zinc-800/80 rounded-2xl">
          <p className="text-sm text-zinc-400">
            No se encontraron personajes con esos filtros.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCharacters.map((c) => {
            const stStyle =
              CHARACTER_STATUS_STYLES[c.status] ||
              CHARACTER_STATUS_STYLES.Desconocido;
            const expanded = expandedIds.has(c.id);
            const hasLongNotes = (c.notes?.length || 0) > 150;

            return (
              <article
                key={c.id}
                className="group bg-[#161920] hover:bg-[#1a1e27] border border-zinc-800/90 hover:border-amber-500/30 rounded-2xl p-5 transition-colors flex flex-col justify-between"
              >
                <div>
                  {/* Badges superiores + acciones */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${stStyle.badge}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${stStyle.dot}`}
                        />
                        {c.status}
                      </span>
                      {c.role && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-zinc-800/90 text-zinc-300 border border-zinc-700/70">
                          {c.role}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        title="Editar personaje"
                        className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-amber-300 hover:bg-zinc-800 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingChar(c)}
                        title="Eliminar personaje"
                        className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Nombre y alias */}
                  <h3 className="font-serif text-xl font-semibold text-zinc-50 leading-snug">
                    {c.name}
                  </h3>
                  {c.alias && (
                    <p className="text-xs text-amber-300/80 italic mt-0.5">
                      «{c.alias}»
                    </p>
                  )}

                  {/* Metadatos: cultivo y afiliación */}
                  {(c.cultivation_level || c.affiliation) && (
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {c.cultivation_level && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-[#0f1115] border border-amber-500/25 text-amber-300">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span>{c.cultivation_level}</span>
                        </span>
                      )}
                      {c.affiliation && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-[#0f1115] border border-zinc-800 text-zinc-300">
                          <Shield className="w-3 h-3 text-zinc-400 shrink-0" />
                          <span>{c.affiliation}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Notas */}
                  {c.notes && (
                    <div className="mt-3.5 pt-3 border-t border-zinc-800/70">
                      <p
                        className={`text-sm text-zinc-400 leading-relaxed whitespace-pre-line ${
                          !expanded && hasLongNotes ? 'line-clamp-3' : ''
                        }`}
                      >
                        {c.notes}
                      </p>
                      {hasLongNotes && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(c.id)}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-amber-400/90 hover:text-amber-300 cursor-pointer"
                        >
                          {expanded ? (
                            <>
                              <span>Ver menos</span>
                              <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              <span>Leer completo</span>
                              <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Crear/Editar Personaje */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingChar ? 'Editar personaje' : 'Nuevo personaje'}
        subtitle="El campo de reino de cultivo sugiere los reinos que ya creaste en esta novela."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="char-name"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Nombre *
              </label>
              <input
                id="char-name"
                type="text"
                required
                autoFocus
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Ej. Fang Yuan, Wang Lin"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
              />
            </div>

            <div>
              <label
                htmlFor="char-alias"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Alias / Títulos (opcional)
              </label>
              <input
                id="char-alias"
                type="text"
                value={form.alias}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, alias: e.target.value }))
                }
                placeholder="Ej. Gran Amor Inmortal Venerable"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="char-role"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Rol / Relación
              </label>
              <input
                id="char-role"
                type="text"
                list="char-roles-list"
                value={form.role}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, role: e.target.value }))
                }
                placeholder="Protagonista, Aliado, Enemigo..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
              />
              <datalist id="char-roles-list">
                {allRoles.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="char-status"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Estado
              </label>
              <select
                id="char-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60"
              >
                {CHARACTER_STATUSES.map((st) => (
                  <option key={st} value={st} className="bg-[#161920]">
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="char-cultivation"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Reino de cultivo actual
              </label>
              <input
                id="char-cultivation"
                type="text"
                list="novel-realms-list"
                value={form.cultivation_level}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    cultivation_level: e.target.value,
                  }))
                }
                placeholder="Ej. Núcleo Dorado (Pico)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
              />
              <datalist id="novel-realms-list">
                {realmSuggestions.map((realmName) => (
                  <option key={realmName} value={realmName} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="char-affiliation"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Afiliación / Secta
              </label>
              <input
                id="char-affiliation"
                type="text"
                value={form.affiliation}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, affiliation: e.target.value }))
                }
                placeholder="Ej. Clan Gu Yue, Secta Heng Yue"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="char-notes"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Notas / Historia / Apariencia
            </label>
            <textarea
              id="char-notes"
              rows={4}
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              placeholder="Personalidad, habilidades clave, relación con el protagonista, eventos importantes..."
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
              {editingChar ? 'Guardar cambios' : 'Agregar personaje'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deletingChar)}
        onClose={() => setDeletingChar(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Eliminar personaje"
        description={`¿Seguro que deseas eliminar a "${deletingChar?.name || ''}"?`}
        confirmLabel="Eliminar"
      />
    </div>
  );
}
