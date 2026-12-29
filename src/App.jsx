import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AlertTriangle, BookOpen, Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { isSupabaseConfigured } from './lib/supabase';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const NovelDetailPage = lazy(() => import('./pages/NovelDetailPage'));

function FullScreenLoader() {
  return (
    <div className="min-h-screen bg-[#0f1115] text-zinc-100 flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
      <p className="text-xs uppercase tracking-widest text-zinc-500">
        Abriendo grimorio...
      </p>
    </div>
  );
}

function MissingEnvScreen() {
  return (
    <div className="min-h-screen bg-[#0f1115] text-zinc-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-[#161920] border border-amber-500/30 rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-zinc-50">
              Faltan variables de Supabase
            </h1>
            <p className="text-xs text-amber-400/80">Configuración requerida</p>
          </div>
        </div>
        <p className="text-sm text-zinc-300 leading-relaxed mb-4">
          Crea un archivo <code className="text-amber-300 bg-zinc-900 px-1.5 py-0.5 rounded">.env</code> en la raíz del proyecto (o configura las variables en Vercel) con:
        </p>
        <pre className="p-3.5 rounded-xl bg-[#0f1115] border border-zinc-800 text-xs font-mono text-zinc-300 overflow-x-auto">
{`VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-publica`}
        </pre>
        <div className="mt-5 flex items-center gap-2 text-xs text-zinc-500">
          <BookOpen className="w-4 h-4 text-amber-500/70" />
          <span>Reinicia el servidor de Vite después de guardar tu .env</span>
        </div>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Routes>
        <Route
          path="/auth"
          element={
            <PublicOnlyRoute>
              <AuthPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <LibraryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/novel/:id"
          element={
            <ProtectedRoute>
              <NovelDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  if (!isSupabaseConfigured) {
    return <MissingEnvScreen />;
  }

  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
