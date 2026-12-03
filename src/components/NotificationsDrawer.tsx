import React, { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { 
  X, 
  Bell, 
  Sparkles, 
  BookOpen, 
  Bookmark, 
  CheckCheck, 
  Trash2, 
  ToggleLeft, 
  ToggleRight 
} from 'lucide-react';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({ isOpen, onClose }) => {
  const { 
    currentUser, 
    notifications, 
    markNotificationAsRead, 
    clearNotifications, 
    pushEnabled, 
    togglePushNotifications 
  } = useLibrary();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  if (!isOpen) return null;

  const userNotifications = notifications.filter(
    n => !currentUser || n.userId === currentUser.id
  );

  const displayed = filter === 'unread' 
    ? userNotifications.filter(n => !n.isRead) 
    : userNotifications;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-stone-900/60 backdrop-blur-sm flex justify-end animate-in fade-in duration-200">
      <div 
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-stone-200 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-sm z-10">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-600" />
            <h3 className="font-serif font-bold text-lg text-stone-900">Central de Notificações</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            aria-label="Fechar notificações"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 flex-1">
          {/* Push Status Banner */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-stone-900 block">Notificações Push no Navegador</span>
              <span className="text-[11px] text-stone-600 block mt-0.5">
                {pushEnabled ? 'Ativas: avisando sobre reservas e novos lançamentos.' : 'Desativadas no momento.'}
              </span>
            </div>

            <button
              onClick={togglePushNotifications}
              className="p-1 text-amber-800 hover:text-amber-950 transition-transform cursor-pointer"
              title={pushEnabled ? "Desativar Push" : "Ativar Push"}
            >
              {pushEnabled ? (
                <ToggleRight className="w-8 h-8 text-amber-600" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-stone-400" />
              )}
            </button>
          </div>

          {/* Filter options */}
          <div className="flex items-center justify-between border-b border-stone-100 pb-2">
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  filter === 'all' ? 'bg-stone-900 text-white' : 'text-stone-500 hover:bg-stone-100'
                }`}
              >
                Todas ({userNotifications.length})
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  filter === 'unread' ? 'bg-stone-900 text-white' : 'text-stone-500 hover:bg-stone-100'
                }`}
              >
                Não Lidas ({userNotifications.filter(n => !n.isRead).length})
              </button>
            </div>

            {userNotifications.length > 0 && (
              <button
                onClick={clearNotifications}
                className="text-[11px] text-stone-400 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Limpar
              </button>
            )}
          </div>

          {/* Notification List */}
          {displayed.length === 0 ? (
            <div className="text-center py-12 text-stone-400">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-xs">Você não tem notificações nesta categoria.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayed.map(n => {
                let icon = <Bell className="w-4 h-4 text-amber-600" />;
                if (n.type === 'loan') icon = <BookOpen className="w-4 h-4 text-emerald-600" />;
                if (n.type === 'reservation') icon = <Bookmark className="w-4 h-4 text-sky-600" />;
                if (n.type === 'release') icon = <Sparkles className="w-4 h-4 text-indigo-600" />;

                return (
                  <div
                    key={n.id}
                    onClick={() => markNotificationAsRead(n.id)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      n.isRead 
                        ? 'bg-stone-50/70 border-stone-200/70 opacity-70' 
                        : 'bg-white border-amber-300 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 p-2 rounded-xl bg-stone-100 shrink-0">
                        {icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-bold text-stone-900 truncate">{n.title}</h4>
                          <span className="text-[10px] text-stone-400 shrink-0">
                            {new Date(n.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <p className="text-xs text-stone-600 mt-1 leading-relaxed">{n.message}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-stone-200 bg-stone-50 text-center">
          <p className="text-[11px] text-stone-400">
            Avisos de leitura, disponibilidade de reservas e novos lançamentos no acervo.
          </p>
        </div>
      </div>
    </div>
  );
};
