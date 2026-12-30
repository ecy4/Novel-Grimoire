import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Loader2,
  Minus,
  Plus,
  Save,
  StickyNote,
} from 'lucide-react';
import { formatDateTime } from '../../lib/constants';

export default function ChapterTracker({ novel, onUpdateProgress }) {
  const [chapterInput, setChapterInput] = useState(
    String(novel.current_chapter ?? 0)
  );
  const [note, setNote] = useState(novel.reading_note || '');
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const savedTimeoutRef = useRef(null);

  useEffect(() => {
    setChapterInput(String(novel.current_chapter ?? 0));
    setNote(novel.reading_note || '');
  }, [novel.id, novel.current_chapter, novel.reading_note]);

  useEffect(() => {
    return () => {
      if (savedTimeoutRef.current) clearTimeout(savedTimeoutRef.current);
    };
  }, []);

  const persist = async (nextChapter, nextNote) => {
    const safeChapter = Math.max(0, Number.parseInt(nextChapter, 10) || 0);
    setSaveState('saving');
    setErrorMsg('');

    try {
      await onUpdateProgress({
        current_chapter: safeChapter,
        reading_note: nextNote,
      });
      setSaveState('saved');
      if (savedTimeoutRef.current) clearTimeout(savedTimeoutRef.current);
      savedTimeoutRef.current = setTimeout(() => {
        setSaveState('idle');
      }, 2200);
    } catch (err) {
      setSaveState('error');
      setErrorMsg(err.message || 'Error al guardar progreso.');
    }
  };

  const handleDelta = (delta) => {
    const current = Math.max(0, Number.parseInt(chapterInput, 10) || 0);
    const next = Math.max(0, current + delta);
    setChapterInput(String(next));
    persist(next, note);
  };

  const handleChapterCommit = () => {
    const parsed = Math.max(0, Number.parseInt(chapterInput, 10) || 0);
    setChapterInput(String(parsed));
    if (parsed !== (novel.current_chapter ?? 0)) {
      persist(parsed, note);
    }
  };

  const handleNoteCommit = () => {
    if (note !== (novel.reading_note || '')) {
      persist(chapterInput, note);
    }
  };

  const hasUnsavedNote = note !== (novel.reading_note || '');

  return (
    <section
      aria-label="Seguimiento de capítulo actual"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#191d26] via-[#161920] to-[#13161c] border border-amber-500/25 shadow-xl shadow-black/30 p-5 sm:p-7"
    >
      {/* Brillo ambiental sutil */}
      <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-amber-500/5 blur-3xl" />

      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Bloque grande del número de capítulo */}
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="w-13 h-13 sm:w-15 sm:h-15 rounded-2xl bg-amber-500/12 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Bookmark className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400/90">
                Capítulo Actual
              </span>
              {saveState === 'saving' && (
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/25">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Guardando...
                </span>
              )}
              {saveState === 'saved' && (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25">
                  <Check className="w-3 h-3" />
                  Guardado
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="font-mono text-4xl sm:text-6xl font-bold text-amber-400 tracking-tight leading-none">
                {Math.max(0, Number.parseInt(chapterInput, 10) || 0)}
              </span>
              <span className="text-xs sm:text-sm text-zinc-500 font-medium">
                cap.
              </span>
            </div>
          </div>
        </div>

        {/* Controles rápidos e input numérico directo */}
        <div className="grid grid-cols-4 sm:flex sm:flex-wrap sm:items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => handleDelta(-1)}
            disabled={saveState === 'saving' || (Number.parseInt(chapterInput, 10) || 0) <= 0}
            className="inline-flex items-center justify-center gap-1 min-h-[44px] h-12 sm:h-11 px-3 sm:px-3.5 rounded-xl bg-[#0f1115] hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 font-mono text-sm font-semibold transition-colors disabled:opacity-40 cursor-pointer"
            title="Retroceder 1 capítulo"
          >
            <Minus className="w-3.5 h-3.5" />
            <span>1</span>
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleChapterCommit();
            }}
            className="flex items-center w-full sm:w-auto"
          >
            <label htmlFor="direct-chapter-input" className="sr-only">
              Número de capítulo exacto
            </label>
            <input
              id="direct-chapter-input"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={chapterInput}
              onChange={(e) => setChapterInput(e.target.value)}
              onBlur={handleChapterCommit}
              className="w-full sm:w-28 min-h-[44px] h-12 sm:h-11 px-2 sm:px-3 rounded-xl bg-[#0f1115] border border-amber-500/35 text-center font-mono text-base font-bold text-amber-300 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50"
            />
          </form>

          <button
            type="button"
            onClick={() => handleDelta(1)}
            disabled={saveState === 'saving'}
            className="inline-flex items-center justify-center gap-1 min-h-[44px] h-12 sm:h-11 px-3 sm:px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-mono text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer shadow-md shadow-amber-950/30"
            title="Avanzar 1 capítulo"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>1</span>
          </button>

          <button
            type="button"
            onClick={() => handleDelta(5)}
            disabled={saveState === 'saving'}
            className="inline-flex items-center justify-center gap-1 min-h-[44px] h-12 sm:h-11 px-3 sm:px-4 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-mono text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
            title="Avanzar 5 capítulos"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>5</span>
          </button>
        </div>
      </div>

      {/* Nota rápida de dónde quedé + última lectura */}
      <div className="relative mt-5 pt-5 border-t border-zinc-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
          <label
            htmlFor="reading-note-input"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400"
          >
            <StickyNote className="w-3.5 h-3.5 text-amber-400/80" />
            <span>Nota rápida de dónde quedé</span>
          </label>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
            <Clock className="w-3 h-3" />
            Última lectura: {formatDateTime(novel.updated_at)}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="reading-note-input"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={handleNoteCommit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleNoteCommit();
              }
            }}
            placeholder="Ej. Arco del torneo de la secta, justo antes de entrar al reino secreto..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0f1115]/90 border border-zinc-800 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/30"
          />
          {hasUnsavedNote && (
            <button
              type="button"
              onClick={handleNoteCommit}
              disabled={saveState === 'saving'}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar nota</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <p className="mt-2 text-xs text-red-400">{errorMsg}</p>
        )}
      </div>
    </section>
  );
}
