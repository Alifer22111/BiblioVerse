import React, { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { BookCategory, ReadingDNA, Book } from '../types/library';
import { INITIAL_CATEGORIES } from '../data/seedData';
import { getBestBookMatch } from '../utils/libraryLogic';
import { 
  X, 
  Sparkles, 
  Check, 
  ArrowRight, 
  ArrowLeft, 
  BookOpen, 
  Zap, 
  Compass, 
  Bookmark, 
  Award 
} from 'lucide-react';

interface SelfAssessmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectBook: (book: Book) => void;
}

export const SelfAssessmentModal: React.FC<SelfAssessmentModalProps> = ({
  isOpen,
  onClose,
  onSelectBook,
}) => {
  const { currentUser, saveSelfAssessment, books, borrowBook } = useLibrary();

  const [step, setStep] = useState<number>(1);
  const [selectedGenres, setSelectedGenres] = useState<BookCategory[]>(
    currentUser?.readingDna?.favoriteGenres || ['Clássicos da Literatura', 'Ficção Científica']
  );
  const [readingPace, setReadingPace] = useState<'rapido' | 'moderado' | 'reflexivo'>(
    currentUser?.readingDna?.readingPace || 'moderado'
  );
  const [preferredLength, setPreferredLength] = useState<'curto' | 'medio' | 'longo' | 'qualquer'>(
    currentUser?.readingDna?.preferredLength || 'medio'
  );
  const [preferredMood, setPreferredMood] = useState<'profundo' | 'inspirador' | 'intrigante' | 'aventura' | 'conhecimento'>(
    currentUser?.readingDna?.preferredMood || 'profundo'
  );
  const [favoriteThemes, setFavoriteThemes] = useState<string[]>(
    currentUser?.readingDna?.favoriteThemes || ['sociedade', 'filosofia']
  );

  const [quizCompleted, setQuizCompleted] = useState<boolean>(false);
  const [calculatedBestMatch, setCalculatedBestMatch] = useState<{ book: Book; score: number; reason: string } | null>(null);

  if (!isOpen) return null;

  const toggleGenre = (genre: BookCategory) => {
    setSelectedGenres(prev => 
      prev.includes(genre) ? prev.filter(g => g !== genre) : [...prev, genre]
    );
  };

  const toggleTheme = (theme: string) => {
    setFavoriteThemes(prev => 
      prev.includes(theme) ? prev.filter(t => t !== theme) : [...prev, theme]
    );
  };

  const handleFinish = () => {
    // Generate profile title
    let profileTitle = 'Leitor Eclético e Curioso';
    if (selectedGenres.includes('Ficção Científica') && selectedGenres.includes('Tecnologia & Inovação')) {
      profileTitle = 'Visionário do Futuro & IA';
    } else if (selectedGenres.includes('Clássicos da Literatura') && preferredMood === 'profundo') {
      profileTitle = 'Explorador da Alma Humana & Clássicos';
    } else if (selectedGenres.includes('Fantasia & Épico') || preferredMood === 'aventura') {
      profileTitle = 'Viajante de Mundos Épicos & Mágicos';
    } else if (selectedGenres.includes('Desenvolvimento Pessoal') || preferredMood === 'conhecimento') {
      profileTitle = 'Arquiteto de Hábitos & Evolução';
    } else if (selectedGenres.includes('Filosofia & Sociedade')) {
      profileTitle = 'Pensador Crítico & Humanista';
    }

    const dnaData: ReadingDNA = {
      favoriteGenres: selectedGenres.length ? selectedGenres : ['Clássicos da Literatura'],
      readingPace,
      preferredLength,
      preferredMood,
      favoriteThemes: favoriteThemes.length ? favoriteThemes : ['sociedade'],
      profileTitle,
      completedAt: new Date().toISOString(),
    };

    saveSelfAssessment(dnaData);

    const match = getBestBookMatch(books, dnaData);
    setCalculatedBestMatch(match);
    setQuizCompleted(true);
  };

  const allAvailableThemes = [
    'sociedade', 'psicologia', 'ia', 'espaço', 'filosofia', 'ciúme', 'distopia', 
    'antropologia', 'magia', 'aventura', 'evolução', 'ancestralidade', 'hábitos', 'resistência'
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-stone-100 flex items-center justify-between bg-gradient-to-r from-amber-500/10 via-stone-50 to-amber-500/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-600 flex items-center justify-center text-white shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-stone-900 leading-tight">
                {quizCompleted ? 'Seu DNA Literário & Melhor Livro' : 'Autoavaliação Pessoal de Leitura'}
              </h3>
              <p className="text-xs text-stone-500">
                {quizCompleted ? 'Classificação exclusiva gerada pelo seu perfil' : `Passo ${step} de 5 — Calibrando recomendações`}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            aria-label="Fechar autoavaliação"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        {!quizCompleted && (
          <div className="w-full bg-stone-100 h-1.5">
            <div 
              className="bg-amber-600 h-1.5 transition-all duration-300"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>
        )}

        {/* Modal Content */}
        <div className="p-6 sm:p-8">
          {!quizCompleted ? (
            <div>
              {/* STEP 1: Gêneros */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-serif text-xl font-bold text-stone-900">
                      Quais gêneros mais despertam seu interesse?
                    </h4>
                    <p className="text-xs text-stone-500 mt-1">
                      Selecione um ou mais gêneros para direcionar seu feed.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                    {INITIAL_CATEGORIES.map(cat => {
                      const isSelected = selectedGenres.includes(cat.name);
                      return (
                        <button
                          key={cat.name}
                          type="button"
                          onClick={() => toggleGenre(cat.name)}
                          className={`p-3 rounded-2xl border text-left flex items-start justify-between transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-amber-50/80 border-amber-500 text-amber-950 shadow-sm'
                              : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                          }`}
                        >
                          <div>
                            <span className="text-xs font-bold block">{cat.name}</span>
                            <span className="text-[11px] text-stone-500 mt-0.5 line-clamp-1">{cat.description}</span>
                          </div>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0 ml-2">
                              <Check className="w-3 h-3" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 2: Ritmo de Leitura */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-serif text-xl font-bold text-stone-900">
                      Qual é o seu ritmo habitual de leitura?
                    </h4>
                    <p className="text-xs text-stone-500 mt-1">
                      Lembre-se: na BiblioVerse você não tem prazo de devolução obrigatório.
                    </p>
                  </div>

                  <div className="space-y-3 pt-2">
                    {[
                      {
                        id: 'rapido',
                        title: 'Leitor Voraz (Rápido)',
                        desc: 'Devoro capítulos em sequência e gosto de terminar livros em poucos dias.',
                      },
                      {
                        id: 'moderado',
                        title: 'Leitor Constante (Moderado)',
                        desc: 'Leio diariamente alguns capítulos, mantendo consistência agradável.',
                      },
                      {
                        id: 'reflexivo',
                        title: 'Leitor Reflexivo (Degustador)',
                        desc: 'Leio devagar, anotando trechos, pausando para digerir ideias e conceitos.',
                      },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReadingPace(opt.id as any)}
                        className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          readingPace === opt.id
                            ? 'bg-amber-50/80 border-amber-500 text-amber-950 shadow-sm'
                            : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <div>
                          <span className="text-sm font-bold block">{opt.title}</span>
                          <span className="text-xs text-stone-500 mt-0.5">{opt.desc}</span>
                        </div>
                        {readingPace === opt.id && (
                          <div className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0 ml-3">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 3: Extensão de Livro */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-serif text-xl font-bold text-stone-900">
                      Que tamanho de livro você prefere encarar agora?
                    </h4>
                    <p className="text-xs text-stone-500 mt-1">
                      Ajustamos a seleção de acordo com o tempo que deseja dedicar.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    {[
                      { id: 'curto', label: 'Curto e Intenso', detail: 'Até 200 páginas' },
                      { id: 'medio', label: 'Extensão Padrão', detail: '200 a 400 páginas' },
                      { id: 'longo', label: 'Tijolo / Obra Épica', detail: 'Mais de 400 páginas' },
                      { id: 'qualquer', label: 'Qualquer Extensão', detail: 'O que importa é a história' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPreferredLength(opt.id as any)}
                        className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                          preferredLength === opt.id
                            ? 'bg-amber-50/80 border-amber-500 text-amber-950 shadow-sm'
                            : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <span className="text-sm font-bold">{opt.label}</span>
                        <span className="text-xs text-stone-500 mt-1">{opt.detail}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 4: Clima & Atmosfera */}
              {step === 4 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-serif text-xl font-bold text-stone-900">
                      Qual atmosfera você busca na sua próxima leitura?
                    </h4>
                    <p className="text-xs text-stone-500 mt-1">
                      Isso refina o tom emocional e filosófico do seu livro ideal.
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    {[
                      { id: 'profundo', title: 'Profundo & Existencial', desc: 'Narrativas que questionam a realidade, o ser humano e as relações.' },
                      { id: 'inspirador', title: 'Inspirador & Transformador', desc: 'Histórias e reflexões que revigoram a coragem e a mentalidade.' },
                      { id: 'intrigante', title: 'Intrigante & Misterioso', desc: 'Tramas inteligentes, distopias, investigações e reviravoltas.' },
                      { id: 'aventura', title: 'Aventura & Mundos Novos', desc: 'Imersão em cenários grandiosos, viagens espaciais ou reinos mágicos.' },
                      { id: 'conhecimento', title: 'Conhecimento & Clareza', desc: 'História, tecnologia, ensaios práticos e fatos reveladores.' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPreferredMood(opt.id as any)}
                        className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          preferredMood === opt.id
                            ? 'bg-amber-50/80 border-amber-500 text-amber-950 shadow-sm'
                            : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <div>
                          <span className="text-xs sm:text-sm font-bold block">{opt.title}</span>
                          <span className="text-xs text-stone-500 mt-0.5">{opt.desc}</span>
                        </div>
                        {preferredMood === opt.id && (
                          <div className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0 ml-3">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 5: Temas Chave */}
              {step === 5 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-serif text-xl font-bold text-stone-900">
                      Escolha os temas que mais despertam sua curiosidade:
                    </h4>
                    <p className="text-xs text-stone-500 mt-1">
                      Selecione quantos desejar para a pontuação final de afinidade.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {allAvailableThemes.map(theme => {
                      const isSelected = favoriteThemes.includes(theme);
                      return (
                        <button
                          key={theme}
                          type="button"
                          onClick={() => toggleTheme(theme)}
                          className={`text-xs px-3.5 py-2 rounded-xl font-medium transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-amber-600 text-white font-bold shadow-sm'
                              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                          }`}
                        >
                          #{theme}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Navigation controls */}
              <div className="mt-8 pt-5 border-t border-stone-100 flex items-center justify-between">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep(step - 1)}
                    className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Voltar
                  </button>
                ) : (
                  <div />
                )}

                {step < 5 ? (
                  <button
                    type="button"
                    onClick={() => setStep(step + 1)}
                    className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
                  >
                    Próximo Passo
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinish}
                    className="px-6 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    Gerar Meu DNA Literário
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Results Screen */
            <div className="space-y-6 animate-in zoom-in-95 duration-300">
              <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center">
                <span className="text-xs uppercase tracking-widest text-amber-800 font-bold">
                  Perfil de Leitor Classificado
                </span>
                <h4 className="font-serif text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1">
                  {currentUser?.readingDna?.profileTitle || 'Explorador da Literatura'}
                </h4>
                <p className="text-xs text-stone-600 mt-1.5 max-w-md mx-auto">
                  Seu DNA Literário foi gravado no seu perfil e agora personaliza em tempo real todo o seu catálogo e feed de recomendações.
                </p>
              </div>

              {/* Top 1 Match Reveal */}
              {calculatedBestMatch && (
                <div className="p-5 rounded-3xl bg-stone-900 text-white shadow-xl border border-stone-800 flex flex-col sm:flex-row gap-5 items-center">
                  <img
                    src={calculatedBestMatch.book.coverUrl}
                    alt={calculatedBestMatch.book.title}
                    className="w-32 h-44 object-cover rounded-2xl shadow-lg border border-white/10 shrink-0"
                  />
                  <div className="flex-1 text-center sm:text-left">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-amber-950 text-xs font-black mb-2">
                      <Award className="w-3.5 h-3.5" />
                      {calculatedBestMatch.score}% Afinidade — O Melhor Livro Para Você
                    </div>
                    <h5 className="font-serif text-xl sm:text-2xl font-bold text-white">
                      {calculatedBestMatch.book.title}
                    </h5>
                    <p className="text-xs text-stone-300 font-medium mt-0.5">
                      por {calculatedBestMatch.book.authorName} • {calculatedBestMatch.book.category}
                    </p>
                    <p className="text-xs text-amber-200/90 mt-2 italic leading-relaxed">
                      "{calculatedBestMatch.reason}"
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start">
                      {calculatedBestMatch.book.availableCopies > 0 ? (
                        <button
                          onClick={() => {
                            borrowBook(calculatedBestMatch.book.id);
                            onClose();
                          }}
                          className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Emprestar Imediatamente (Sem Prazo)
                        </button>
                      ) : (
                        <span className="text-xs text-amber-300 font-medium">
                          Este título está com alta demanda. Você pode reservá-lo no catálogo!
                        </span>
                      )}

                      <button
                        onClick={() => {
                          onSelectBook(calculatedBestMatch.book);
                          onClose();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Ver Detalhes da Obra
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors cursor-pointer"
                >
                  Concluir e Explorar Recomendações
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
