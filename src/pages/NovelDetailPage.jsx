import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Navbar from '../components/layout/Navbar';

export default function NovelDetailPage() {
  const { id } = useParams();
  const [novel, setNovel] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase
      .from('novels')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        if (active) {
          setNovel(data || null);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen bg-[#0f1115] text-zinc-100 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-amber-300 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a mi biblioteca</span>
        </Link>

        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          </div>
        ) : !novel ? (
          <div className="p-8 rounded-2xl bg-[#161920] border border-zinc-800 text-center">
            <p className="text-zinc-300">No se encontró esta novela.</p>
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-[#161920] border border-zinc-800">
            <div className="flex items-center gap-3 mb-3">
              <BookOpen className="w-5 h-5 text-amber-400" />
              <span className="text-xs uppercase tracking-widest text-amber-400/80">
                Cuaderno listo para Fase 3
              </span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-zinc-50">
              {novel.title}
            </h1>
            <p className="text-sm text-zinc-400 mt-2">
              Capítulo actual: <strong className="font-mono text-amber-400">{novel.current_chapter}</strong>.
              En la Fase 3 se activará el panel grande de Capítulo Actual y las pestañas de Reinos de Cultivo, El Mundo, Personajes y Notas Libres.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
