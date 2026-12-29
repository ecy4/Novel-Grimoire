import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '../ui/Modal';
import { NOVEL_STATUSES } from '../../lib/constants';

const INITIAL_FORM = {
  title: '',
  author: '',
  genre: '',
  status: 'Leyendo',
  current_chapter: 0,
  synopsis: '',
};

export default function NovelFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialNovel = null,
  saving = false,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');

  const isEditing = Boolean(initialNovel);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialNovel) {
      setForm({
        title: initialNovel.title || '',
        author: initialNovel.author || '',
        genre: initialNovel.genre || '',
        status: initialNovel.status || 'Leyendo',
        current_chapter: initialNovel.current_chapter ?? 0,
        synopsis: initialNovel.synopsis || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [isOpen, initialNovel]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      setError('El título de la novela es obligatorio.');
      return;
    }

    const chapterNum = Math.max(0, Number.parseInt(form.current_chapter, 10) || 0);

    try {
      await onSubmit({
        title: trimmedTitle,
        author: form.author.trim(),
        genre: form.genre.trim(),
        status: form.status,
        current_chapter: chapterNum,
        synopsis: form.synopsis.trim(),
      });
    } catch (err) {
      setError(err.message || 'No se pudo guardar la novela.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Editar cuaderno de novela' : 'Nuevo cuaderno de novela'}
      subtitle={
        isEditing
          ? 'Actualiza los datos generales de esta novela.'
          : 'Crea un cuaderno independiente para seguir capítulos, reinos y personajes.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-sm">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="novel-title"
            className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
          >
            Título de la novela *
          </label>
          <input
            id="novel-title"
            type="text"
            required
            autoFocus
            value={form.title}
            onChange={handleChange('title')}
            placeholder="Ej. Reverend Insanity, Renegade Immortal..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="novel-author"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Autor (opcional)
            </label>
            <input
              id="novel-author"
              type="text"
              value={form.author}
              onChange={handleChange('author')}
              placeholder="Ej. Er Gen, Gu Zhen Ren"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40"
            />
          </div>

          <div>
            <label
              htmlFor="novel-genre"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Género / Etiqueta
            </label>
            <input
              id="novel-genre"
              type="text"
              value={form.genre}
              onChange={handleChange('genre')}
              placeholder="Ej. Xianxia, Wuxia, Fantasía"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="novel-status"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Estado de lectura
            </label>
            <select
              id="novel-status"
              value={form.status}
              onChange={handleChange('status')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40"
            >
              {NOVEL_STATUSES.map((st) => (
                <option key={st} value={st} className="bg-[#161920]">
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="novel-chapter"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Capítulo actual
            </label>
            <input
              id="novel-chapter"
              type="number"
              min="0"
              step="1"
              value={form.current_chapter}
              onChange={handleChange('current_chapter')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm font-mono text-amber-300 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="novel-synopsis"
            className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
          >
            Sinopsis / Premisa (opcional)
          </label>
          <textarea
            id="novel-synopsis"
            rows={3}
            value={form.synopsis}
            onChange={handleChange('synopsis')}
            placeholder="Breve resumen de la trama o por qué te llamó la atención..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40 resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 bg-zinc-800/70 hover:bg-zinc-800 border border-zinc-700/70 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEditing ? 'Guardar cambios' : 'Crear cuaderno'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
