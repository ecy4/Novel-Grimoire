import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  Loader2,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { NOVEL_STATUSES } from '../lib/constants';
import Navbar from '../components/layout/Navbar';
import NovelCard from '../components/library/NovelCard';
import NovelFormModal from '../components/library/NovelFormModal';
import ConfirmModal from '../components/ui/ConfirmModal';

export default function LibraryPage() {
  const { user } = useAuth();
  const [novels, setNovels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todas');

  // Modales CRUD
  const [formOpen, setFormOpen] = useState(false);
  const [editingNovel, setEditingNovel] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deletingNovel, setDeletingNovel] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchNovels = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const { data, error: fetchError } = await supabase
        .from('novels')
        .select('*')
        .order('updated_at', { ascending: false });

      if (fetchError) throw fetchError;
      setNovels(data || []);
    } catch (err) {
      setError(err.message || 'Error al cargar tu biblioteca.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNovels();
  }, [fetchNovels]);

  const statusCounts = useMemo(() => {
    const counts = { Todas: novels.length };
    for (const status of NOVEL_STATUSES) counts[status] = 0;
    for (const novel of novels) {
      if (counts[novel.status] !== undefined) {
        counts[novel.status] += 1;
      }
    }
    return counts;
  }, [novels]);

  const filteredNovels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return novels.filter((novel) => {
      const matchesStatus =
        statusFilter === 'Todas' || novel.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        novel.title?.toLowerCase().includes(q) ||
        novel.author?.toLowerCase().includes(q) ||
        novel.genre?.toLowerCase().includes(q)
      );
    });
  }, [novels, searchQuery, statusFilter]);

  const handleOpenCreate = () => {
    setEditingNovel(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (novel) => {
    setEditingNovel(novel);
    setFormOpen(true);
  };

  const handleSaveNovel = async (payload) => {
    setSaving(true);
    try {
      if (editingNovel) {
        const { data, error: updateError } = await supabase
          .from('novels')
          .update(payload)
          .eq('id', editingNovel.id)
          .select()
          .single();

        if (updateError) throw updateError;
        setNovels((prev) =>
          prev
            .map((item) => (item.id === data.id ? data : item))
            .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        );
      } else {
        const { data, error: insertError } = await supabase
          .from('novels')
          .insert([{ ...payload, user_id: user.id }])
          .select()
          .single();

        if (insertError) throw insertError;
        setNovels((prev) => [data, ...prev]);
      }

      setFormOpen(false);
      setEditingNovel(null);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingNovel) return;
    setDeleting(true);
    try {
      const { error: deleteError } = await supabase
        .from('novels')
        .delete()
        .eq('id', deletingNovel.id);

      if (deleteError) throw deleteError;
      setNovels((prev) => prev.filter((item) => item.id !== deletingNovel.id));
      setDeletingNovel(null);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la novela.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f1115] text-zinc-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Encabezado de biblioteca */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-amber-400/80 font-medium mb-1">
              Estantería Personal
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-50 tracking-tight">
              Mi Biblioteca de Novelas
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              {novels.length === 0
                ? 'Crea tu primer cuaderno para llevar registro de reinos, personajes y capítulos.'
                : `${novels.length} ${novels.length === 1 ? 'cuaderno guardado' : 'cuadernos guardados'} en tu grimorio.`}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm shadow-lg shadow-amber-950/30 transition-colors shrink-0 w-full sm:w-auto cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Nueva novela</span>
          </button>
        </div>

        {/* Buscador y filtros */}
        <div className="bg-[#161920] border border-zinc-800/90 rounded-2xl p-4 mb-7 space-y-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, autor o género..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['Todas', ...NOVEL_STATUSES].map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : 'bg-[#0f1115] text-zinc-400 border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  <span>{status}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                      active
                        ? 'bg-amber-500/20 text-amber-200'
                        : 'bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {statusCounts[status] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-start gap-2.5 p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Contenido principal */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-zinc-500 gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
            <p className="text-sm">Cargando tu biblioteca...</p>
          </div>
        ) : novels.length === 0 ? (
          <div className="py-20 px-6 text-center bg-[#161920]/60 border border-dashed border-zinc-800 rounded-2xl">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 mb-4">
              <BookMarked className="w-7 h-7" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-zinc-100">
              Tu estantería está vacía
            </h2>
            <p className="text-sm text-zinc-400 max-w-md mx-auto mt-1.5 mb-6">
              Agrega tu primera novela para registrar tu capítulo actual, los reinos de cultivo de menor a mayor, el mundo y los personajes.
            </p>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Crear mi primer cuaderno</span>
            </button>
          </div>
        ) : filteredNovels.length === 0 ? (
          <div className="py-16 px-6 text-center bg-[#161920]/50 border border-zinc-800/80 rounded-2xl">
            <BookOpen className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
            <h2 className="font-serif text-xl font-semibold text-zinc-200">
              No se encontraron novelas
            </h2>
            <p className="text-sm text-zinc-400 mt-1 mb-4">
              Prueba limpiando el buscador o cambiando el filtro de estado.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('Todas');
              }}
              className="px-4 py-2 rounded-xl text-xs font-medium text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-colors cursor-pointer"
            >
              Mostrar todas las novelas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredNovels.map((novel) => (
              <NovelCard
                key={novel.id}
                novel={novel}
                onEdit={handleOpenEdit}
                onDelete={setDeletingNovel}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modal Crear / Editar Novela */}
      <NovelFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingNovel(null);
        }}
        onSubmit={handleSaveNovel}
        initialNovel={editingNovel}
        saving={saving}
      />

      {/* Modal Confirmar Eliminación */}
      <ConfirmModal
        isOpen={Boolean(deletingNovel)}
        onClose={() => setDeletingNovel(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Eliminar cuaderno de novela"
        description={`¿Seguro que deseas eliminar "${deletingNovel?.title || ''}"? Se borrarán permanentemente todos sus reinos de cultivo, entradas del mundo, personajes y notas asociadas.`}
        confirmLabel="Sí, eliminar novela"
      />
    </div>
  );
}
