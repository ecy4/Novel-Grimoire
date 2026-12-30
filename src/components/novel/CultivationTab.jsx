import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FolderPlus,
  Layers,
  ListPlus,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import Modal from '../ui/Modal';
import ConfirmModal from '../ui/ConfirmModal';

function parseRealmList(rawText) {
  if (!rawText) return [];
  return rawText
    .split(/[,;\n]+/)
    .map((item) => item.trim().replace(/\.+$/, '').trim())
    .filter(Boolean);
}

export default function CultivationTab({
  novelId,
  categories,
  realms,
  onCategoriesChange,
  onRealmsChange,
}) {
  const { user } = useAuth();

  // Estados de modales de Categoría
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catName, setCatName] = useState('');
  const [savingCat, setSavingCat] = useState(false);
  const [deletingCat, setDeletingCat] = useState(null);

  // Estados de modales de Reino (Individual / Lista rápida)
  const [realmModalOpen, setRealmModalOpen] = useState(false);
  const [realmModalMode, setRealmModalMode] = useState('single'); // 'single' | 'bulk'
  const [editingRealm, setEditingRealm] = useState(null);
  const [realmForm, setRealmForm] = useState({
    name: '',
    category_id: '',
    sub_stages: '',
    description: '',
  });
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkItems, setBulkItems] = useState([]);
  const [bulkSubStages, setBulkSubStages] = useState('');
  const [savingRealm, setSavingRealm] = useState(false);
  const [deletingRealm, setDeletingRealm] = useState(null);

  const [busyDelete, setBusyDelete] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [error, setError] = useState('');

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order_index - b.order_index),
    [categories]
  );

  const realmsByCategory = useMemo(() => {
    const map = new Map();
    map.set('uncategorized', []);
    for (const cat of sortedCategories) {
      map.set(cat.id, []);
    }
    const sorted = [...realms].sort((a, b) => a.order_index - b.order_index);
    for (const r of sorted) {
      const key = r.category_id && map.has(r.category_id) ? r.category_id : 'uncategorized';
      map.get(key).push(r);
    }
    return map;
  }, [sortedCategories, realms]);

  // Calcular rango numérico progresivo (de menor a mayor a través de todo el sistema)
  const globalRankMap = useMemo(() => {
    const ranks = new Map();
    let counter = 1;
    for (const r of realmsByCategory.get('uncategorized') || []) {
      ranks.set(r.id, counter++);
    }
    for (const cat of sortedCategories) {
      for (const r of realmsByCategory.get(cat.id) || []) {
        ranks.set(r.id, counter++);
      }
    }
    return ranks;
  }, [sortedCategories, realmsByCategory]);

  // --- CRUD Categorías ---
  const openCreateCategory = () => {
    setError('');
    setEditingCat(null);
    setCatName('');
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setError('');
    setEditingCat(cat);
    setCatName(cat.name);
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) return;
    setSavingCat(true);
    setError('');

    try {
      if (editingCat) {
        const { data, error: err } = await supabase
          .from('cultivation_categories')
          .update({ name: trimmed })
          .eq('id', editingCat.id)
          .select()
          .single();
        if (err) throw err;
        onCategoriesChange((prev) =>
          prev.map((c) => (c.id === data.id ? data : c))
        );
      } else {
        const nextOrder =
          sortedCategories.length > 0
            ? sortedCategories[sortedCategories.length - 1].order_index + 1
            : 0;
        const { data, error: err } = await supabase
          .from('cultivation_categories')
          .insert([
            {
              novel_id: novelId,
              user_id: user.id,
              name: trimmed,
              order_index: nextOrder,
            },
          ])
          .select()
          .single();
        if (err) throw err;
        onCategoriesChange((prev) => [...prev, data]);
      }
      setCatModalOpen(false);
      setEditingCat(null);
    } catch (err) {
      setError(err.message || 'No se pudo guardar la categoría.');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deletingCat) return;
    setBusyDelete(true);
    setError('');
    try {
      const { error: err } = await supabase
        .from('cultivation_categories')
        .delete()
        .eq('id', deletingCat.id);
      if (err) throw err;
      onCategoriesChange((prev) => prev.filter((c) => c.id !== deletingCat.id));
      // En BD category_id hace ON DELETE SET NULL; reflejamos localmente
      onRealmsChange((prev) =>
        prev.map((r) =>
          r.category_id === deletingCat.id ? { ...r, category_id: null } : r
        )
      );
      setDeletingCat(null);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la categoría.');
    } finally {
      setBusyDelete(false);
    }
  };

  const handleMoveCategory = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sortedCategories.length) return;
    setReordering(true);
    setError('');

    const reordered = [...sortedCategories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const updatedList = reordered.map((cat, idx) => ({
      ...cat,
      order_index: idx,
    }));

    const previous = categories;
    onCategoriesChange(updatedList);

    try {
      const results = await Promise.all(
        updatedList.map((cat) =>
          supabase
            .from('cultivation_categories')
            .update({ order_index: cat.order_index })
            .eq('id', cat.id)
        )
      );
      const firstErr = results.find((r) => r.error)?.error;
      if (firstErr) throw firstErr;
    } catch (err) {
      onCategoriesChange(previous);
      setError(err.message || 'Error al reordenar categorías.');
    } finally {
      setReordering(false);
    }
  };

  // --- CRUD Reinos ---
  const openCreateRealm = (defaultCategoryId = '', mode = 'single') => {
    setError('');
    setEditingRealm(null);
    setRealmModalMode(mode);
    setRealmForm({
      name: '',
      category_id: defaultCategoryId || '',
      sub_stages: '',
      description: '',
    });
    setBulkRawText('');
    setBulkItems([]);
    setBulkSubStages('');
    setRealmModalOpen(true);
  };

  const openEditRealm = (realm) => {
    setError('');
    setEditingRealm(realm);
    setRealmModalMode('single');
    setRealmForm({
      name: realm.name || '',
      category_id: realm.category_id || '',
      sub_stages: realm.sub_stages || '',
      description: realm.description || '',
    });
    setRealmModalOpen(true);
  };

  const handleBulkTextChange = (value) => {
    setBulkRawText(value);
    setBulkItems(parseRealmList(value));
  };

  const handleRemoveBulkItem = (indexToRemove) => {
    const nextItems = bulkItems.filter((_, idx) => idx !== indexToRemove);
    setBulkItems(nextItems);
    const separator = bulkRawText.includes('\n') ? '\n' : ', ';
    setBulkRawText(nextItems.join(separator));
  };

  const handleBulkImportRealms = async (e) => {
    e.preventDefault();
    if (bulkItems.length === 0) return;

    setSavingRealm(true);
    setError('');

    const targetCategoryId = realmForm.category_id || null;
    const targetGroup =
      realmsByCategory.get(targetCategoryId || 'uncategorized') || [];
    const baseOrder =
      targetGroup.length > 0
        ? targetGroup[targetGroup.length - 1].order_index + 1
        : 0;
    const defaultSubStages = bulkSubStages.trim();

    const rows = bulkItems.map((name, idx) => ({
      novel_id: novelId,
      user_id: user.id,
      category_id: targetCategoryId,
      name,
      sub_stages: defaultSubStages,
      description: '',
      order_index: baseOrder + idx,
    }));

    try {
      const { data, error: err } = await supabase
        .from('cultivation_realms')
        .insert(rows)
        .select();

      if (err) throw err;
      onRealmsChange((prev) => [...prev, ...(data || [])]);
      setRealmModalOpen(false);
      setBulkRawText('');
      setBulkItems([]);
      setBulkSubStages('');
    } catch (err) {
      setError(err.message || 'No se pudieron importar los reinos.');
    } finally {
      setSavingRealm(false);
    }
  };

  const handleSaveRealm = async (e) => {
    e.preventDefault();
    const trimmedName = realmForm.name.trim();
    if (!trimmedName) return;
    setSavingRealm(true);
    setError('');

    const targetCategoryId = realmForm.category_id || null;

    try {
      if (editingRealm) {
        const categoryChanged =
          (editingRealm.category_id || null) !== targetCategoryId;
        let nextOrder = editingRealm.order_index;

        if (categoryChanged) {
          const targetGroup =
            realmsByCategory.get(targetCategoryId || 'uncategorized') || [];
          nextOrder =
            targetGroup.length > 0
              ? targetGroup[targetGroup.length - 1].order_index + 1
              : 0;
        }

        const { data, error: err } = await supabase
          .from('cultivation_realms')
          .update({
            name: trimmedName,
            category_id: targetCategoryId,
            sub_stages: realmForm.sub_stages.trim(),
            description: realmForm.description.trim(),
            order_index: nextOrder,
          })
          .eq('id', editingRealm.id)
          .select()
          .single();

        if (err) throw err;
        onRealmsChange((prev) =>
          prev.map((r) => (r.id === data.id ? data : r))
        );
      } else {
        const targetGroup =
          realmsByCategory.get(targetCategoryId || 'uncategorized') || [];
        const nextOrder =
          targetGroup.length > 0
            ? targetGroup[targetGroup.length - 1].order_index + 1
            : 0;

        const { data, error: err } = await supabase
          .from('cultivation_realms')
          .insert([
            {
              novel_id: novelId,
              user_id: user.id,
              category_id: targetCategoryId,
              name: trimmedName,
              sub_stages: realmForm.sub_stages.trim(),
              description: realmForm.description.trim(),
              order_index: nextOrder,
            },
          ])
          .select()
          .single();

        if (err) throw err;
        onRealmsChange((prev) => [...prev, data]);
      }

      setRealmModalOpen(false);
      setEditingRealm(null);
    } catch (err) {
      setError(err.message || 'No se pudo guardar el reino.');
    } finally {
      setSavingRealm(false);
    }
  };

  const handleDeleteRealm = async () => {
    if (!deletingRealm) return;
    setBusyDelete(true);
    setError('');
    try {
      const { error: err } = await supabase
        .from('cultivation_realms')
        .delete()
        .eq('id', deletingRealm.id);
      if (err) throw err;
      onRealmsChange((prev) => prev.filter((r) => r.id !== deletingRealm.id));
      setDeletingRealm(null);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el reino.');
    } finally {
      setBusyDelete(false);
    }
  };

  const handleMoveRealm = async (groupKey, index, direction) => {
    const group = realmsByCategory.get(groupKey) || [];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= group.length) return;

    setReordering(true);
    setError('');

    const reorderedGroup = [...group];
    const [moved] = reorderedGroup.splice(index, 1);
    reorderedGroup.splice(targetIndex, 0, moved);

    const updatedGroup = reorderedGroup.map((realm, idx) => ({
      ...realm,
      order_index: idx,
    }));

    const updatedMap = new Map(updatedGroup.map((r) => [r.id, r]));
    const previous = realms;
    onRealmsChange((prev) => prev.map((r) => updatedMap.get(r.id) || r));

    try {
      const results = await Promise.all(
        updatedGroup.map((r) =>
          supabase
            .from('cultivation_realms')
            .update({ order_index: r.order_index })
            .eq('id', r.id)
        )
      );
      const firstErr = results.find((r) => r.error)?.error;
      if (firstErr) throw firstErr;
    } catch (err) {
      onRealmsChange(previous);
      setError(err.message || 'Error al reordenar reinos.');
    } finally {
      setReordering(false);
    }
  };

  const uncategorizedRealms = realmsByCategory.get('uncategorized') || [];
  const isEmpty = sortedCategories.length === 0 && realms.length === 0;

  const renderRealmList = (groupRealms, groupKey) => {
    if (groupRealms.length === 0) {
      return (
        <div className="px-4 py-6 text-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl bg-[#0f1115]/40">
          Sin reinos en este plano todavía.
        </div>
      );
    }

    return (
      <ol className="relative space-y-3 before:content-[''] before:absolute before:left-[19px] before:top-4 before:bottom-4 before:w-px before:bg-gradient-to-b before:from-amber-500/40 before:via-amber-500/20 before:to-zinc-800">
        {groupRealms.map((realm, idx) => {
          const rank = globalRankMap.get(realm.id) ?? idx + 1;
          return (
            <li key={realm.id} className="relative pl-12">
              {/* Indicador de rango numérico */}
              <div
                className="absolute left-0 top-3.5 w-10 h-10 rounded-xl bg-[#0f1115] border border-amber-500/35 flex flex-col items-center justify-center shadow-sm"
                title={`Rango ${rank} (de menor a mayor)`}
              >
                <span className="font-mono text-xs font-bold text-amber-400 leading-none">
                  {rank}
                </span>
              </div>

              <div className="group bg-[#161920] hover:bg-[#1a1e27] border border-zinc-800/90 hover:border-amber-500/30 rounded-xl p-4 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-serif text-lg sm:text-xl font-semibold text-zinc-100 leading-snug">
                        {realm.name}
                      </h4>
                      {realm.sub_stages && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/25">
                          {realm.sub_stages}
                        </span>
                      )}
                    </div>

                    {realm.description && (
                      <p className="mt-2 text-sm text-zinc-400 leading-relaxed whitespace-pre-line">
                        {realm.description}
                      </p>
                    )}
                  </div>

                  {/* Controles de orden y edición */}
                  <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => handleMoveRealm(groupKey, idx, -1)}
                      disabled={idx === 0 || reordering}
                      title="Subir (rango menor)"
                      aria-label={`Subir ${realm.name}`}
                      className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveRealm(groupKey, idx, 1)}
                      disabled={idx === groupRealms.length - 1 || reordering}
                      title="Bajar (rango mayor)"
                      aria-label={`Bajar ${realm.name}`}
                      className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <div className="w-px h-4 bg-zinc-800 mx-0.5" />
                    <button
                      type="button"
                      onClick={() => openEditRealm(realm)}
                      title="Editar reino"
                      aria-label={`Editar ${realm.name}`}
                      className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-amber-300 hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingRealm(realm)}
                      title="Eliminar reino"
                      aria-label={`Eliminar ${realm.name}`}
                      className="p-2 sm:p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    );
  };

  return (
    <div className="space-y-6">
      {/* Cabecera de pestaña */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-zinc-50 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span>Reinos de Cultivo</span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Ordenados estrictamente de menor a mayor poder. Organízalos por planos o categorías si la novela los divide.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateCategory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-200 bg-[#161920] hover:bg-zinc-800 border border-zinc-700/80 transition-colors cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 text-amber-400" />
            <span>Nueva categoría</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateRealm(sortedCategories[0]?.id || '')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Nuevo reino</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-sm">
          {error}
        </div>
      )}

      {isEmpty ? (
        <div className="py-16 px-6 text-center bg-[#161920]/60 border border-dashed border-zinc-800 rounded-2xl">
          <Layers className="w-9 h-9 text-amber-400/70 mx-auto mb-3" />
          <h3 className="font-serif text-xl font-semibold text-zinc-100">
            Aún no has agregado reinos de cultivo
          </h3>
          <p className="text-sm text-zinc-400 max-w-md mx-auto mt-1 mb-6">
            Puedes crear planos (ej. <em>Reinos Mortales</em>, <em>Reinos Inmortales</em>) o agregar reinos directamente en orden ascendente.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={openCreateCategory}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 transition-colors cursor-pointer"
            >
              <FolderPlus className="w-4 h-4 text-amber-400" />
              <span>Crear categoría / plano</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateRealm('')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Agregar primer reino</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-7">
          {/* Reinos generales (sin categoría) */}
          {uncategorizedRealms.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800/80">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">
                    {sortedCategories.length > 0
                      ? 'General / Sin categoría'
                      : 'Escala de Cultivo (Menor → Mayor)'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-zinc-800 text-zinc-400">
                    {uncategorizedRealms.length}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openCreateRealm('', 'bulk')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    <span>Importar lista</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCreateRealm('', 'single')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar reino</span>
                  </button>
                </div>
              </div>
              {renderRealmList(uncategorizedRealms, 'uncategorized')}
            </div>
          )}

          {/* Categorías / Planos personalizados */}
          {sortedCategories.map((cat, catIdx) => {
            const groupRealms = realmsByCategory.get(cat.id) || [];
            return (
              <div
                key={cat.id}
                className="rounded-2xl bg-[#12151b] border border-zinc-800/90 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/25 font-mono text-[11px] font-semibold text-amber-400">
                      Plano {catIdx + 1}
                    </span>
                    <h3 className="font-serif text-xl font-semibold text-zinc-100 truncate">
                      {cat.name}
                    </h3>
                    <span className="text-xs font-mono text-zinc-500">
                      ({groupRealms.length})
                    </span>
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => openCreateRealm(cat.id, 'bulk')}
                      title="Importar varios reinos de golpe"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-300 bg-zinc-800/70 hover:bg-zinc-800 hover:text-amber-300 border border-zinc-700/70 transition-colors cursor-pointer"
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                      <span>Importar lista</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateRealm(cat.id, 'single')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 transition-colors mr-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Reino</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveCategory(catIdx, -1)}
                      disabled={catIdx === 0 || reordering}
                      title="Subir categoría"
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveCategory(catIdx, 1)}
                      disabled={catIdx === sortedCategories.length - 1 || reordering}
                      title="Bajar categoría"
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      title="Renombrar categoría"
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-amber-300 hover:bg-zinc-800 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCat(cat)}
                      title="Eliminar categoría"
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {renderRealmList(groupRealms, cat.id)}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Categoría */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Editar categoría de cultivo' : 'Nueva categoría / plano'}
        subtitle="Ej. Reinos Mortales, Reinos Inmortales, Reinos Divinos..."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label
              htmlFor="cat-name"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Nombre de la categoría *
            </label>
            <input
              id="cat-name"
              type="text"
              required
              autoFocus
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Ej. Reinos Mortales"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 bg-zinc-800/70 hover:bg-zinc-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingCat}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
            >
              {savingCat && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingCat ? 'Guardar' : 'Crear categoría'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Reino (Individual / Lista rápida) */}
      <Modal
        isOpen={realmModalOpen}
        onClose={() => setRealmModalOpen(false)}
        title={
          editingRealm
            ? 'Editar reino de cultivo'
            : realmModalMode === 'bulk'
              ? 'Importar lista de reinos'
              : 'Nuevo reino de cultivo'
        }
        subtitle={
          editingRealm
            ? 'Actualiza los datos de este reino.'
            : realmModalMode === 'bulk'
              ? 'Pega una lista separada por comas, puntos y comas o saltos de línea para agregarlos en orden.'
              : 'Se añadirá al final del plano seleccionado (puedes reordenarlo con las flechas).'
        }
      >
        {!editingRealm && (
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#0f1115] border border-zinc-800/80 mb-5">
            <button
              type="button"
              onClick={() => setRealmModalMode('single')}
              className={`py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                realmModalMode === 'single'
                  ? 'bg-zinc-800 text-zinc-50 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Individual
            </button>
            <button
              type="button"
              onClick={() => setRealmModalMode('bulk')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                realmModalMode === 'bulk'
                  ? 'bg-zinc-800 text-amber-300 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <ListPlus className="w-3.5 h-3.5" />
              <span>Lista rápida</span>
            </button>
          </div>
        )}

        {realmModalMode === 'bulk' && !editingRealm ? (
          <form onSubmit={handleBulkImportRealms} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="bulk-realm-category"
                  className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
                >
                  Categoría / Plano destino
                </label>
                <select
                  id="bulk-realm-category"
                  value={realmForm.category_id}
                  onChange={(e) =>
                    setRealmForm((prev) => ({
                      ...prev,
                      category_id: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60"
                >
                  <option value="" className="bg-[#161920]">
                    General / Sin categoría
                  </option>
                  {sortedCategories.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-[#161920]">
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="bulk-realm-substages"
                  className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
                >
                  Subniveles por defecto (opcional)
                </label>
                <input
                  id="bulk-realm-substages"
                  type="text"
                  value={bulkSubStages}
                  onChange={(e) => setBulkSubStages(e.target.value)}
                  placeholder="Ej. Niveles 1-9 o Temprano, Medio, Tardío, Pico"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="bulk-realm-list"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Lista de reinos (de menor a mayor) *
              </label>
              <textarea
                id="bulk-realm-list"
                rows={4}
                autoFocus
                value={bulkRawText}
                onChange={(e) => handleBulkTextChange(e.target.value)}
                placeholder="Ej. Apertura de Venas, Espíritu Armonioso, Núcleo Dorado, Alma Naciente..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 resize-y"
              />
            </div>

            {/* Vista previa en vivo */}
            <div className="rounded-xl bg-[#0f1115] border border-zinc-800/90 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Vista previa ({bulkItems.length}{' '}
                  {bulkItems.length === 1 ? 'reino' : 'reinos'})
                </span>
                {(() => {
                  const existingCount = (
                    realmsByCategory.get(
                      realmForm.category_id || 'uncategorized'
                    ) || []
                  ).length;
                  return existingCount > 0 ? (
                    <span className="text-[11px] text-zinc-500">
                      Se añadirán tras los {existingCount} existentes
                    </span>
                  ) : null;
                })()}
              </div>

              {bulkItems.length === 0 ? (
                <p className="text-xs text-zinc-600 italic py-1">
                  Escribe o pega nombres separados por comas, puntos y comas o
                  saltos de línea para ver el orden aquí.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto pr-1">
                  {bulkItems.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-[#161920] border border-amber-500/25 text-xs text-zinc-100"
                    >
                      <span className="font-mono text-[11px] font-bold text-amber-400">
                        {idx + 1}.
                      </span>
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveBulkItem(idx)}
                        aria-label={`Quitar ${item}`}
                        className="p-0.5 rounded text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRealmModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 bg-zinc-800/70 hover:bg-zinc-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingRealm || bulkItems.length === 0}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
              >
                {savingRealm && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  Importar {bulkItems.length > 0 ? `(${bulkItems.length})` : ''}
                </span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSaveRealm} className="space-y-4">
          <div>
            <label
              htmlFor="realm-name"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Nombre del reino *
            </label>
            <input
              id="realm-name"
              type="text"
              required
              autoFocus
              value={realmForm.name}
              onChange={(e) =>
                setRealmForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Ej. Refinamiento de Qi, Establecimiento de Fundación..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="realm-category"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Categoría / Plano
              </label>
              <select
                id="realm-category"
                value={realmForm.category_id}
                onChange={(e) =>
                  setRealmForm((prev) => ({
                    ...prev,
                    category_id: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60"
              >
                <option value="" className="bg-[#161920]">
                  General / Sin categoría
                </option>
                {sortedCategories.map((cat) => (
                  <option key={cat.id} value={cat.id} className="bg-[#161920]">
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="realm-substages"
                className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
              >
                Subniveles / Etapas
              </label>
              <input
                id="realm-substages"
                type="text"
                value={realmForm.sub_stages}
                onChange={(e) =>
                  setRealmForm((prev) => ({
                    ...prev,
                    sub_stages: e.target.value,
                  }))
                }
                placeholder="Ej. Niveles 1 al 9 / Temprano, Medio, Pico"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="realm-desc"
              className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              Descripción / Características
            </label>
            <textarea
              id="realm-desc"
              rows={4}
              value={realmForm.description}
              onChange={(e) =>
                setRealmForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Habilidades, esperanza de vida, requisitos de avance, tribulaciones..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRealmModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 bg-zinc-800/70 hover:bg-zinc-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingRealm}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
            >
              {savingRealm && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingRealm ? 'Guardar cambios' : 'Agregar reino'}
            </button>
          </div>
        </form>
        )}
      </Modal>

      {/* Confirmar eliminación de categoría */}
      <ConfirmModal
        isOpen={Boolean(deletingCat)}
        onClose={() => setDeletingCat(null)}
        onConfirm={handleDeleteCategory}
        loading={busyDelete}
        title="Eliminar categoría"
        description={`¿Eliminar la categoría "${deletingCat?.name || ''}"? Los reinos que contenía no se borrarán; pasarán a "General / Sin categoría".`}
        confirmLabel="Eliminar categoría"
      />

      {/* Confirmar eliminación de reino */}
      <ConfirmModal
        isOpen={Boolean(deletingRealm)}
        onClose={() => setDeletingRealm(null)}
        onConfirm={handleDeleteRealm}
        loading={busyDelete}
        title="Eliminar reino de cultivo"
        description={`¿Seguro que deseas eliminar "${deletingRealm?.name || ''}"?`}
        confirmLabel="Eliminar reino"
      />
    </div>
  );
}
