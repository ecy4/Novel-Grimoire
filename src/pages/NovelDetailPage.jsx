import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Compass,
  FileText,
  Loader2,
  Pencil,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { NOVEL_STATUS_STYLES } from '../lib/constants';
import Navbar from '../components/layout/Navbar';
import ChapterTracker from '../components/novel/ChapterTracker';
import CultivationTab from '../components/novel/CultivationTab';
import WorldTab from '../components/novel/WorldTab';
import CharactersTab from '../components/novel/CharactersTab';
import NotesTab from '../components/novel/NotesTab';
import NovelFormModal from '../components/library/NovelFormModal';

const TABS = [
  { id: 'cultivation', label: 'Reinos de Cultivo', icon: Sparkles },
  { id: 'world', label: 'El Mundo', icon: Compass },
  { id: 'characters', label: 'Personajes', icon: Users },
  { id: 'notes', label: 'Notas Libres', icon: FileText },
];

export default function NovelDetailPage() {
  const { id } = useParams();
  const [novel, setNovel] = useState(null);
  const [categories, setCategories] = useState([]);
  const [realms, setRealms] = useState([]);
  const [worldEntries, setWorldEntries] = useState([]);
  const [characters, setCharacters] = useState([]);
  const [notes, setNotes] = useState([]);

  const [activeTab, setActiveTab] = useState('cultivation');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingNovel, setSavingNovel] = useState(false);

  const loadNovelData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [
        novelRes,
        catRes,
        realmsRes,
        worldRes,
        charsRes,
        notesRes,
      ] = await Promise.all([
        supabase.from('novels').select('*').eq('id', id).single(),
        supabase
          .from('cultivation_categories')
          .select('*')
          .eq('novel_id', id)
          .order('order_index', { ascending: true }),
        supabase
          .from('cultivation_realms')
          .select('*')
          .eq('novel_id', id)
          .order('order_index', { ascending: true }),
        supabase
          .from('world_entries')
          .select('*')
          .eq('novel_id', id)
          .order('created_at', { ascending: false }),
        supabase
          .from('characters')
          .select('*')
          .eq('novel_id', id)
          .order('created_at', { ascending: false }),
        supabase
          .from('novel_notes')
          .select('*')
          .eq('novel_id', id)
          .order('created_at', { ascending: false }),
      ]);

      if (novelRes.error) throw novelRes.error;
      if (catRes.error) throw catRes.error;
      if (realmsRes.error) throw realmsRes.error;
      if (worldRes.error) throw worldRes.error;
      if (charsRes.error) throw charsRes.error;
      if (notesRes.error) throw notesRes.error;

      setNovel(novelRes.data);
      setCategories(catRes.data || []);
      setRealms(realmsRes.data || []);
      setWorldEntries(worldRes.data || []);
      setCharacters(charsRes.data || []);
      setNotes(notesRes.data || []);
    } catch (err) {
      setError(err.message || 'No se pudo cargar este cuaderno.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadNovelData();
  }, [loadNovelData]);

  const handleUpdateProgress = async ({ current_chapter, reading_note }) => {
    const { data, error: err } = await supabase
      .from('novels')
      .update({ current_chapter, reading_note })
      .eq('id', id)
      .select()
      .single();

    if (err) throw err;
    setNovel(data);
  };

  const handleSaveNovelMeta = async (payload) => {
    setSavingNovel(true);
    try {
      const { data, error: err } = await supabase
        .from('novels')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (err) throw err;
      setNovel(data);
      setEditModalOpen(false);
    } finally {
      setSavingNovel(false);
    }
  };

  const statusStyle = novel
    ? NOVEL_STATUS_STYLES[novel.status] || NOVEL_STATUS_STYLES.Leyendo
    : NOVEL_STATUS_STYLES.Leyendo;

  const tabCounts = {
    cultivation: realms.length,
    world: worldEntries.length,
    characters: characters.length,
    notes: notes.length,
  };

  return (
    <div className="min-h-screen bg-[#0f1115] text-zinc-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-amber-300 transition-colors mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a mi biblioteca</span>
        </Link>

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-zinc-500">
            <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
            <p className="text-sm">Abriendo cuaderno...</p>
          </div>
        ) : error || !novel ? (
          <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-300 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">No se pudo abrir la novela</p>
              <p className="text-xs text-red-300/80 mt-1">
                {error || 'El cuaderno no existe o no tienes permisos para verlo.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Cabecera del cuaderno */}
            <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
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

                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-50 tracking-tight leading-tight">
                  {novel.title}
                </h1>

                {novel.author && (
                  <p className="text-sm text-zinc-400">
                    por <span className="text-zinc-200">{novel.author}</span>
                  </p>
                )}

                {novel.synopsis && (
                  <p className="text-sm text-zinc-400 leading-relaxed max-w-3xl pt-1">
                    {novel.synopsis}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-300 bg-[#161920] hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 transition-colors shrink-0 self-start cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Editar datos</span>
              </button>
            </header>

            {/* Apartado GRANDE de Capítulo Actual (siempre visible arriba) */}
            <ChapterTracker
              novel={novel}
              onUpdateProgress={handleUpdateProgress}
            />

            {/* Navegación por pestañas */}
            <div className="border-b border-zinc-800/90 -mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
              <nav
                aria-label="Secciones del cuaderno"
                className="flex items-center gap-1 min-w-max whitespace-nowrap"
              >
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  const badgeCount = tabCounts[tab.id] ?? 0;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative inline-flex items-center gap-2 min-h-[44px] px-3.5 sm:px-4 py-3 text-sm font-medium shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'text-amber-300'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-md text-[11px] font-mono ${
                          active
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-zinc-800 text-zinc-500'
                        }`}
                      >
                        {badgeCount}
                      </span>
                      {active && (
                        <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-amber-400" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Contenido de la pestaña activa */}
            <section className="pt-1 pb-10">
              {activeTab === 'cultivation' && (
                <CultivationTab
                  novelId={novel.id}
                  categories={categories}
                  realms={realms}
                  onCategoriesChange={setCategories}
                  onRealmsChange={setRealms}
                />
              )}

              {activeTab === 'world' && (
                <WorldTab
                  novelId={novel.id}
                  entries={worldEntries}
                  onEntriesChange={setWorldEntries}
                />
              )}

              {activeTab === 'characters' && (
                <CharactersTab
                  novelId={novel.id}
                  characters={characters}
                  realms={realms}
                  onCharactersChange={setCharacters}
                />
              )}

              {activeTab === 'notes' && (
                <NotesTab
                  novelId={novel.id}
                  notes={notes}
                  onNotesChange={setNotes}
                />
              )}
            </section>
          </div>
        )}
      </main>

      <NovelFormModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSubmit={handleSaveNovelMeta}
        initialNovel={novel}
        saving={savingNovel}
      />
    </div>
  );
}
