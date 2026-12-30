import { Link } from 'react-router-dom';
import { BookOpen, LogOut, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import InstallAppButton from '../pwa/InstallAppButton';

export default function Navbar() {
  const { user, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-[#0f1115]/90 backdrop-blur-md border-b border-zinc-800/80 pt-[env(safe-area-inset-top)]">
      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2.5 sm:gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 min-w-0 group focus:outline-none"
        >
          <div className="w-9 h-9 shrink-0 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 group-hover:bg-amber-500/20 transition-colors">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="leading-tight min-w-0">
            <span className="font-serif text-lg sm:text-xl font-semibold text-zinc-50 tracking-tight block truncate">
              Novel Grimoire
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-zinc-500 hidden sm:block">
              Cuaderno de Novelas
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <InstallAppButton />

          {user && (
            <>
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#161920] border border-zinc-800/80 text-xs text-zinc-400">
                <User className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                <span className="max-w-[180px] truncate">{user.email}</span>
              </div>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 rounded-xl text-xs font-medium text-zinc-300 bg-[#161920] hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer"
                title="Cerrar sesión"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Salir</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
