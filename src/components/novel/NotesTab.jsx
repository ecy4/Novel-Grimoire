import { useMemo, useState } from 'react';
import {
  Clock,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { SUGGESTED_NOTE_TAGS, formatShortDate } from '../../lib/constants';
import Modal from '../ui/Modal';
import ConfirmModal from '../ui/ConfirmModal';

const EMPTY_FORM = {
  title: '',
  tag: '',
  content: '',
};

export default function NotesTab({ novelId, notes, onNotesChange }) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('Todas');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deletingNote, setDeletingNote] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const usedTags = useMemo(() => {
    const set = new Set();
    for (const n of notes) {
      if (n.tag?.trim()) set.add(n.tag.trim());
    }
    return Array.from(set);
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      if (tagFilter !== 'Todas' && (note.tag?.trim() || '') !== tagFilter) {
        return false;
      }
      if (!q) return true;
      return (
        note.title?.toLowerCase().includes(q) ||
        note.tag?.toLowerCase().includes(q) ||
        note.content?.toLowerCase().includes(q)
      );
    });
  }, [notes, searchQuery, tagFilter]);

  const openCreate = () => {
    setError('');
    setEditingNote(null);
    setForm({
      ...EMPTY_FORM,
      tag: tagFilter !== 'Todas' ? tagFilter : '',
    });
    setModalOpen(true);
  };

  const openEdit = (note) => {
    setError('');
    setEditingNote(note);
    setForm({
      title: note.title || '',
      tag: note.tag || '',
      content: note.content || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) return;

    setSaving(true);
    setError('');

    const payload = {
      title: trimmedTitle,
      tag: form.tag.trim(),
      content: form.content.trim(),
    };

    try {
      if (editingNote) {
        const { data, error: err } = await supabase
          .from('novel_notes')
          .update(payload)
          .eq('id', editingNote.id)
          .select()
          .single();
        if (err) throw err;
        onNotesChange((prev) =>
          prev.map((item) => (item.id === data.id ? data : item))
        );
      } else {
        const { data, error: err } = await supabase
          .from('novel_notes')
          .insert([{ ...payload, novel_id: novelId, user_id: user.id }])
          .select()
          .single();
        if (err) throw err;
        onNotesChange((prev) => [data, ...prev]);
      }
      setModalOpen(false);
      setEditingNote(null);
    } catch (err) {
      setError(err.message || 'No se pudo guardar la nota.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingNote) return;
    setDeleting(true);
    setError('');
    try {
      const { error: err } = await supabase
        .from('novel_notes')
        .delete()
        .eq('id', deletingNote.id);
      if (err) throw err;
      onNotesChange((prev) =>
        prev.filter((item) => item.id !== deletingNote.id)
      );
      setDeletingNote(null);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la nota.');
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
            <FileText className="w-5 h-5 text-amber-400" />
            <span>Notas Libres / Glosario</span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Guarda técnicas marciales, tesoros, píldoras, líneas de tiempo o teorías sueltas.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Nueva nota</span>
        </button>
      </div>

      {/* Buscador y filtros */}
      {notes.length > 0 && (
        <div className="bg-[#161920] border border-zinc-800/90 rounded-2xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, etiqueta o contenido..."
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

          {usedTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {['Todas', ...usedTags].map((tag) => {
                const active = tagFilter === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTagFilter(tag)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                        : 'bg-[#0f1115] text-zinc-400 border-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {tag !== 'Todas' && <Tag className="w-3 h-3 opacity-75" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Lista de notas */}
      {notes.length === 0 ? (
        <div className="py-16 px-6 text-center bg-[#161920]/60 border border-dashed border-zinc-800 rounded-2xl">
          <FileText className="w-9 h-9 text-amber-400/70 mx-auto mb-3" />
          <h3 className="font-serif text-xl font-semibold text-zinc-100">
            Aún no has creado notas libres
          </h3>
          <p className="text-sm text-zinc-400 max-w-md mx-auto mt-1 mb-6">
            Anota tesoros legendarios, técnicas secretas, recetas de alquimia o tus teorías sobre el final.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Escribir primera nota</span>
          </button>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="py-12 px-6 text-center bg-[#161920]/50 border border-zinc-800/80 rounded-2xl">
          <p className="text-sm text-zinc-400">
            No hay notas que coincidan con tu búsqueda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="group bg-[#161920] hover:bg-[#1a1e27] border border-zinc-800/90 hover:border-amber-500/30 rounded-2xl p-5 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div>
                    {note.tag ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/25">
                        <Tag className="w-2.5 h-2.5" />
                        {note.tag}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-zinc-800 text-zinc-400 border border-zinc-700/60">
                        Nota
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      title="Editar nota"
                      className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-amber-300 hover:bg-zinc-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingNote(note)}
                      title="Eliminar nota"
                      className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-serif text-xl font-semibold text-zinc-50 leading-snug">
                  {note.title}
                </h3>

                {note.content && (
                  <p className="mt-2.5 text-sm text-zinc-300/90 leading-relaxed whitespace-pre-line">
                    {note.content}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800/70 flex items-center gap-1.5 text-[11px] text-zinc-500">
                <Clock className="w-3 h-3" />
                <span>Creada el {formatShortDate(note.created_at)}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Crear/Editar Nota */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingNote ? 'Editar nota' : 'Nueva nota libre'}
        subtitle="Tesoros, técnicas marciales, píldoras, glosario o teorías."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="note-title"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Título *
            </label>
            <input
              id="note-title"
              type="text"
              required
              autoFocus
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Ej. Espada del Trueno Nueve Cielos, Teoría sobre el Maestro..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div>
            <label
              htmlFor="note-tag"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Etiqueta (opcional)
            </label>
            <input
              id="note-tag"
              type="text"
              list="note-tags-list"
              value={form.tag}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, tag: e.target.value }))
              }
              placeholder="Ej. Técnica Marcial, Tesoro, Píldora, Teoría"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
            />
            <datalist id="note-tags-list">
              {Array.from(new Set([...SUGGESTED_NOTE_TAGS, ...usedTags])).map(
                (t) => (
                  <option key={t} value={t} />
                )
              )}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="note-content"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Contenido
            </label>
            <textarea
              id="note-content"
              rows={5}
              value={form.content}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, content: e.target.value }))
              }
              placeholder="Escribe todos los detalles que quieras recordar..."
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
              {editingNote ? 'Guardar cambios' : 'Guardar nota'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deletingNote)}
        onClose={() => setDeletingNote(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Eliminar nota"
        description={`¿Seguro que deseas eliminar "${deletingNote?.title || ''}"?`}
        confirmLabel="Eliminar"
      />
    </div>
  );
}
