import React, { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { EmailNotification } from '../types/library';
import { 
  X, 
  Mail, 
  Inbox, 
  Calendar, 
  Clock, 
  ChevronRight, 
  ShieldCheck, 
  Sparkles 
} from 'lucide-react';

interface EmailInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EmailInboxModal: React.FC<EmailInboxModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, sentEmails } = useLibrary();

  const userEmails = currentUser 
    ? sentEmails.filter(e => e.toEmail === currentUser.email)
    : sentEmails;

  const [selectedEmail, setSelectedEmail] = useState<EmailNotification | null>(
    userEmails[0] || null
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-white w-full max-w-4xl h-[85vh] rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-stone-200 flex items-center justify-between bg-stone-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-sm">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900 leading-tight">
                Notificações por E-mail da Biblioteca
              </h3>
              <p className="text-xs text-stone-500">
                Simulador de e-mails transacionais enviados para {currentUser?.email || 'todos os leitores'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200 transition-colors cursor-pointer"
            aria-label="Fechar caixa de e-mails"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Master-Detail Layout */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Email List Column */}
          <div className="w-full md:w-80 border-r border-stone-200 overflow-y-auto shrink-0 bg-stone-50/50">
            {userEmails.length === 0 ? (
              <div className="p-8 text-center text-stone-400 text-xs">
                Nenhum e-mail registrado ainda.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {userEmails.map(email => {
                  const isSelected = selectedEmail?.id === email.id;

                  return (
                    <button
                      key={email.id}
                      onClick={() => setSelectedEmail(email)}
                      className={`w-full text-left p-3.5 transition-colors cursor-pointer flex flex-col gap-1 ${
                        isSelected ? 'bg-amber-100/70 border-l-4 border-amber-600' : 'hover:bg-stone-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] text-stone-400">
                        <span className="font-medium text-stone-600 truncate">{email.toName}</span>
                        <span>{new Date(email.sentAt).toLocaleDateString('pt-BR')}</span>
                      </div>
                      <h4 className="text-xs font-bold text-stone-900 line-clamp-1">{email.subject}</h4>
                      <p className="text-[11px] text-stone-500 line-clamp-1">{email.previewText}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Email Content Canvas */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-white flex flex-col">
            {selectedEmail ? (
              <div className="max-w-2xl mx-auto w-full space-y-4">
                <div className="pb-4 border-b border-stone-200">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400">
                    Mensagem Transacional Oficial
                  </span>
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-900 mt-1">
                    {selectedEmail.subject}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-stone-500">
                    <span>De: <strong className="text-stone-700">BiblioVerse &lt;notificacoes@biblioverse.com&gt;</strong></span>
                    <span>•</span>
                    <span>Para: <strong className="text-stone-700">{selectedEmail.toEmail}</strong></span>
                    <span>•</span>
                    <span>{new Date(selectedEmail.sentAt).toLocaleString('pt-BR')}</span>
                  </div>
                </div>

                {/* Rendered HTML template */}
                <div 
                  className="prose prose-sm max-w-none pt-2"
                  dangerouslySetInnerHTML={{ __html: selectedEmail.bodyHtml }}
                />
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-stone-400 text-xs">
                Selecione uma mensagem da lista para visualizar.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
