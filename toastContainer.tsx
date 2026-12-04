import React from 'react';
import { useLibrary } from '../context/LibraryContext';
import { BookOpen, Bell, CheckCircle2, BookmarkCheck, Sparkles, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { activePushToasts, dismissToast } = useLibrary();

  if (activePushToasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {activePushToasts.map(toast => {
        let icon = <Bell className="w-5 h-5 text-amber-500" />;
        let borderColor = 'border-amber-200 dark:border-amber-800';

        if (toast.type === 'loan') {
          icon = <BookOpen className="w-5 h-5 text-emerald-500" />;
          borderColor = 'border-emerald-200';
        } else if (toast.type === 'reservation') {
          icon = <BookmarkCheck className="w-5 h-5 text-sky-500" />;
          borderColor = 'border-sky-200';
        } else if (toast.type === 'release') {
          icon = <Sparkles className="w-5 h-5 text-indigo-500" />;
          borderColor = 'border-indigo-200';
        } else if (toast.type === 'system') {
          icon = <CheckCircle2 className="w-5 h-5 text-stone-500" />;
          borderColor = 'border-stone-200';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto bg-white/95 backdrop-blur-md shadow-xl rounded-xl p-3.5 border ${borderColor} flex items-start gap-3 transition-all duration-300 transform translate-y-0`}
          >
            <div className="mt-0.5 shrink-0 bg-stone-50 p-2 rounded-lg border border-stone-100">
              {icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">Notificação Push</span>
                <button
                  onClick={() => dismissToast(toast.id)}
                  className="text-stone-400 hover:text-stone-600 p-0.5 rounded transition-colors"
                  aria-label="Fechar notificação"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <h4 className="text-sm font-bold text-stone-900 leading-tight mt-0.5">{toast.title}</h4>
              <p className="text-xs text-stone-600 mt-1 line-clamp-2 leading-relaxed">{toast.body}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
