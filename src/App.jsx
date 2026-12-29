import { Routes, Route, Navigate } from 'react-router-dom';
import { BookOpen, Sparkles } from 'lucide-react';

function SetupPlaceholder() {
  return (
    <div className="min-h-screen bg-[#0f1115] text-zinc-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-[#161920] border border-zinc-800/80 rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-zinc-50">
              Novel Grimoire
            </h1>
            <p className="text-xs uppercase tracking-widest text-amber-400/80 font-medium">
              Fase 1 · Base del Proyecto Lista
            </p>
          </div>
        </div>

        <p className="text-sm text-zinc-400 leading-relaxed mb-6">
          La estructura inicial de React, Vite, Tailwind CSS y React Router está configurada.
          Ejecuta el script <code className="text-amber-300 bg-zinc-900 px-1.5 py-0.5 rounded">supabase/schema.sql</code> en
          tu proyecto de Supabase para continuar con la Fase 2 (Autenticación y Biblioteca).
        </p>

        <div className="flex items-center gap-2 text-xs text-zinc-500 border-t border-zinc-800/80 pt-4">
          <Sparkles className="w-4 h-4 text-amber-500/70" />
          <span>Dark Editorial · Cuaderno de Notas de Novelas</span>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<SetupPlaceholder />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
