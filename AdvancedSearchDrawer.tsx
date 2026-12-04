import React from 'react';
import { INITIAL_CATEGORIES } from '../data/seedData';
import { SearchFilters } from '../utils/libraryLogic';
import { 
  X, 
  Search, 
  RotateCcw, 
  SlidersHorizontal, 
  Sparkles, 
  Check, 
  Layers, 
  Calendar 
} from 'lucide-react';

interface AdvancedSearchDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: SearchFilters;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilters>>;
  matchingCount: number;
}

export const AdvancedSearchDrawer: React.FC<AdvancedSearchDrawerProps> = ({
  isOpen,
  onClose,
  filters,
  setFilters,
  matchingCount,
}) => {
  if (!isOpen) return null;

  const handleReset = () => {
    setFilters({
      searchTerm: '',
      category: 'all',
      availability: 'all',
      minRating: 0,
      sortBy: 'popularity',
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-stone-900/60 backdrop-blur-sm flex justify-end animate-in fade-in duration-200">
      <div 
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-stone-200 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-sm z-10">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-amber-600" />
            <h3 className="font-serif font-bold text-lg text-stone-900">Busca Avançada & Filtros</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            aria-label="Fechar busca avançada"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body Form */}
        <div className="p-6 space-y-6 flex-1">
          {/* Keyword Search */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Palavra-chave ou Termo
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Título, autor, sinopse, ISBN ou tag..."
                value={filters.searchTerm || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                className="w-full text-sm pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Gênero / Categoria
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setFilters(prev => ({ ...prev, category: 'all' }))}
                className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer ${
                  !filters.category || filters.category === 'all'
                    ? 'bg-amber-600 text-white font-bold'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                Todas
              </button>
              {INITIAL_CATEGORIES.map(cat => (
                <button
                  key={cat.name}
                  onClick={() => setFilters(prev => ({ ...prev, category: cat.name }))}
                  className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer ${
                    filters.category === cat.name
                      ? 'bg-amber-600 text-white font-bold'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Availability Status */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Disponibilidade de Empréstimo
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Todos', value: 'all' },
                { label: 'Disponíveis Já', value: 'available' },
                { label: 'Para Reserva', value: 'reserved' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setFilters(prev => ({ ...prev, availability: opt.value as any }))}
                  className={`py-2 px-2 text-xs rounded-xl font-medium border text-center transition-all cursor-pointer ${
                    (filters.availability || 'all') === opt.value
                      ? 'bg-stone-900 border-stone-900 text-white font-bold shadow-sm'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Min Rating */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Classificação Mínima
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'Todas', value: 0 },
                { label: '★ 4.0+', value: 4.0 },
                { label: '★ 4.5+', value: 4.5 },
                { label: '★ 4.8+', value: 4.8 },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setFilters(prev => ({ ...prev, minRating: opt.value }))}
                  className={`py-2 px-1 text-xs rounded-xl font-medium border text-center transition-all cursor-pointer ${
                    (filters.minRating || 0) === opt.value
                      ? 'bg-amber-500 border-amber-500 text-stone-950 font-bold'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Order / Sort by */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Ordenar Resultados Por
            </label>
            <select
              value={filters.sortBy || 'popularity'}
              onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value as any }))}
              className="w-full text-xs sm:text-sm bg-stone-50 p-3 rounded-xl border border-stone-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none cursor-pointer"
            >
              <option value="popularity">Mais Populares e Bem Avaliados</option>
              <option value="rating">Maior Nota da Comunidade</option>
              <option value="title_asc">Título em Ordem Alfabética (A-Z)</option>
              <option value="year_desc">Ano de Publicação (Mais Recentes)</option>
              <option value="pages_desc">Extensão da Leitura (Mais Páginas)</option>
            </select>
          </div>
        </div>

        {/* Drawer Bottom Actions */}
        <div className="p-5 border-t border-stone-200 bg-stone-50 sticky bottom-0 flex items-center gap-3">
          <button
            onClick={handleReset}
            className="p-3 rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-200 transition-colors flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer"
            title="Limpar todos os filtros"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Limpar
          </button>

          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Ver {matchingCount} {matchingCount === 1 ? 'Livro Encontrado' : 'Livros Encontrados'}
          </button>
        </div>
      </div>
    </div>
  );
};
