import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Clock,
  Pencil,
  Tag,
  Trash2,
} from 'lucide-react';
import { NOVEL_STATUS_STYLES, formatShortDate } from '../../lib/constants';

export default function NovelCard({ novel, onEdit, onDelete }) {
  const navigate = useNavigate();
  const statusStyle =
    NOVEL_STATUS_STYLES[novel.status] || NOVEL_STATUS_STYLES.Leyendo;

  const handleOpen = () => {
    navigate(`/novel/${novel.id}`);
  };

  return (
    <article
      onClick={handleOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen();
        }
      }}
      className="group relative flex flex-col justify-between bg-[#161920] hover:bg-[#1a1e27] border border-zinc-800/90 hover:border-amber-500/40 rounded-2xl p-5 transition-all duration-200 cursor-pointer shadow-lg shadow-black/20"
    >
      <div>
        {/* Fila superior: estado, género y acciones */}
        <div className="flex items-start justify-between gap-2 mb-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusStyle.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
              {novel.status}
            </span>

            {novel.genre && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-zinc-800/80 text-zinc-300 border border-zinc-700/60">
                <Tag className="w-2.5 h-2.5 text-zinc-400" />
                {novel.genre}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(novel);
              }}
              aria-label={`Editar ${novel.title}`}
              title="Editar novela"
              className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-amber-300 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(novel);
              }}
              aria-label={`Eliminar ${novel.title}`}
              title="Eliminar novela"
              className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        </div>

        {/* Título y autor */}
        <h3 className="font-serif text-2xl font-semibold text-zinc-50 group-hover:text-amber-200 transition-colors leading-snug line-clamp-2">
          {novel.title}
        </h3>
        {novel.author ? (
          <p className="text-xs text-zinc-400 mt-1 truncate">
            por <span className="text-zinc-300">{novel.author}</span>
          </p>
        ) : (
          <p className="text-xs text-zinc-600 mt-1">Sin autor registrado</p>
        )}

        {/* Capítulo actual destacado */}
        <div className="mt-4 p-3 rounded-xl bg-[#0f1115] border border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Bookmark className="w-3.5 h-3.5 text-amber-400" />
            <span>Capítulo actual</span>
          </div>
          <span className="font-mono text-lg font-bold text-amber-400 tracking-tight">
            Cap. {novel.current_chapter ?? 0}
          </span>
        </div>

        {/* Nota rápida o sinopsis */}
        {(novel.reading_note || novel.synopsis) && (
          <p className="mt-3 text-xs text-zinc-400 leading-relaxed line-clamp-2 italic">
            “{novel.reading_note || novel.synopsis}”
          </p>
        )}
      </div>

      {/* Pie de tarjeta */}
      <div className="mt-5 pt-3.5 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="w-3 h-3" />
          {formatShortDate(novel.updated_at)}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-amber-400/80 group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all">
          Abrir cuaderno
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </article>
  );
}
