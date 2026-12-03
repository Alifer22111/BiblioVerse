import React, { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { 
  X, 
  User, 
  LogIn, 
  UserPlus, 
  Sparkles, 
  Check, 
  ShieldCheck 
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { users, currentUser, switchUser, register, login } = useLibrary();

  const [mode, setMode] = useState<'demo' | 'register' | 'login'>('demo');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    register(name.trim(), email.trim(), bio.trim());
    onClose();
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim()) return;

    const ok = login(loginEmail.trim());
    if (ok) {
      onClose();
    } else {
      setErrorMsg('Nenhuma conta encontrada com este e-mail. Crie um cadastro ou use uma conta de demonstração.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-auto p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
          <div>
            <h3 className="font-serif font-bold text-xl text-stone-900">
              {mode === 'demo' ? 'Escolha um Perfil Demo' : mode === 'register' ? 'Criar Novo Cadastro' : 'Entrar na BiblioVerse'}
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Acesse sua estante personalizada e histórico de leitura
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
            aria-label="Fechar autenticação"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-3 gap-1 bg-stone-100 p-1 rounded-2xl mb-6 text-xs font-semibold">
          <button
            onClick={() => { setMode('demo'); setErrorMsg(''); }}
            className={`py-2 rounded-xl transition-all cursor-pointer ${
              mode === 'demo' ? 'bg-white shadow text-stone-900 font-bold' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Demo Rápido
          </button>
          <button
            onClick={() => { setMode('register'); setErrorMsg(''); }}
            className={`py-2 rounded-xl transition-all cursor-pointer ${
              mode === 'register' ? 'bg-white shadow text-stone-900 font-bold' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Cadastrar
          </button>
          <button
            onClick={() => { setMode('login'); setErrorMsg(''); }}
            className={`py-2 rounded-xl transition-all cursor-pointer ${
              mode === 'login' ? 'bg-white shadow text-stone-900 font-bold' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Entrar
          </button>
        </div>

        {/* TAB 1: DEMO USERS */}
        {mode === 'demo' && (
          <div className="space-y-3">
            <p className="text-xs text-stone-500 mb-2">
              Selecione qualquer perfil pré-configurado para testar empréstimos, reservas e o painel de administração com 1 clique:
            </p>

            {users.map(u => {
              const isCurrent = currentUser?.id === u.id;

              return (
                <button
                  key={u.id}
                  onClick={() => {
                    switchUser(u.id);
                    onClose();
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                    isCurrent 
                      ? 'bg-amber-50/80 border-amber-500 ring-2 ring-amber-500/20' 
                      : 'bg-white border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <img
                    src={u.avatarUrl}
                    alt={u.name}
                    className="w-11 h-11 rounded-full object-cover ring-2 ring-stone-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs sm:text-sm font-bold text-stone-900 truncate">{u.name}</span>
                      {u.role === 'admin' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-900 text-white shrink-0">
                          Admin
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 shrink-0">
                          Leitor
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-stone-500 block truncate">{u.bio || u.email}</span>
                  </div>
                  {isCurrent && (
                    <div className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* TAB 2: REGISTER */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Seu Nome Completo</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Mariana Silveira"
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-stone-200 outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase mb-1">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mariana@exemplo.com"
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-stone-200 outline-none focus:border-amber-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Bio / Interesses de Leitura (opcional)</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ex: Amante de romances épicos e poesias modernas..."
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-stone-200 outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              Concluir Cadastro e Iniciar Leitura
            </button>
          </form>
        )}

        {/* TAB 3: LOGIN */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase mb-1">E-mail Cadastrado</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => { setLoginEmail(e.target.value); setErrorMsg(''); }}
                placeholder="ana.leitora@biblioverse.com"
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-stone-200 outline-none focus:border-amber-500 font-mono text-xs"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              Acessar Minha Conta
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
