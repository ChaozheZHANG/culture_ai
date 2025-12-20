import React, { useState } from 'react';
import { generateAssessment } from '../services/aiService';
import { TokenContextType, AssessmentQuestion, Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { BrainCircuit, CheckCircle2, Loader2, Compass, MoveRight, ChevronRight, Trophy } from 'lucide-react';

interface Props {
  tokenContext: TokenContextType;
  lang: Language;
}

const Assessment: React.FC<Props> = ({ tokenContext, lang }) => {
  const t = TRANSLATIONS[lang];
  const [topic, setTopic] = useState('');
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [answers, setAnswers] = useState<{[key: number]: number}>({});
  const [score, setScore] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const startTest = async () => {
    if (!topic.trim()) return;
    if (!tokenContext.consumeTokens(40)) return;
    
    setIsLoading(true);
    setScore(null);
    setAnswers({});
    setQuestions([]);
    
    try {
      const data = await generateAssessment(`${topic} (Language: ${lang === 'zh' ? 'Chinese' : 'English'})`);
      setQuestions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const submitTest = () => {
    let correct = 0;
    questions.forEach(q => {
      if (answers[q.id] === q.correctIndex) correct++;
    });
    setScore(correct);
  };

  return (
    <div className="h-full bg-transparent p-10 overflow-y-auto custom-scrollbar">
       <div className="max-w-[1000px] mx-auto">
        <div className="flex items-center justify-between mb-16 animate-fade-in">
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <span className="h-px w-10 bg-bronze"></span>
                    <span className="text-[10px] font-bold text-bronze uppercase tracking-[0.5em]">Cognitive Evaluation</span>
                </div>
                <h2 className="text-6xl font-serif font-bold text-white tracking-tighter leading-none mb-4">
                    {t.assess.title}
                </h2>
                <p className="text-white/40 text-xl font-light tracking-wide">{lang === 'zh' ? '通过 AI 生成的语境化测评验证您的认知深度' : 'Verify depth of understanding via contextual AI evaluations'}</p>
            </div>
            <div className="w-20 h-20 bg-bronze/10 rounded-[2rem] border border-bronze/20 flex items-center justify-center text-bronze shadow-2xl">
                <BrainCircuit size={40} />
            </div>
        </div>

        <div className="glass-card p-10 rounded-[2.5rem] mb-12 border border-white/5 animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <label className="block text-[10px] font-bold text-bronze uppercase tracking-[0.4em] mb-4">Knowledge Domain</label>
            <div className="flex gap-6">
                <input 
                    type="text" 
                    value={topic}
                    onChange={e => setTopic(e.target.value)}
                    placeholder={lang === 'zh' ? "输入历史或文化主题 (如: 开平建筑)..." : "Topic (e.g., Heritage Architecture)..."}
                    className="flex-1 bg-white/[0.03] border border-white/10 rounded-2xl p-5 text-white focus:outline-none focus:border-bronze/50 transition-all font-light text-lg"
                />
                <button 
                    onClick={startTest}
                    disabled={isLoading || !topic}
                    className="h-16 bg-white text-black px-10 rounded-2xl font-bold hover:bg-bronze transition-all disabled:opacity-20 shadow-2xl flex items-center gap-3 tracking-widest uppercase text-xs"
                >
                    {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Compass size={20} />}
                    {t.assess.startBtn}
                </button>
            </div>
        </div>

        {questions.length > 0 && (
            <div className="space-y-10 pb-32 animate-fade-in" style={{ animationDelay: '0.3s' }}>
                {questions.map((q, idx) => (
                    <div key={q.id} className="glass-card p-10 rounded-[2.5rem] border border-white/5 transition-all group hover:border-bronze/10">
                        <div className="flex gap-6 mb-8">
                            <span className="text-3xl font-serif font-bold text-bronze/40 italic">{String(idx + 1).padStart(2, '0')}</span>
                            <h4 className="font-serif text-2xl text-white tracking-tight leading-tight pt-1">
                                {q.question}
                            </h4>
                        </div>
                        <div className="space-y-4 ml-12">
                            {q.options.map((opt, optIdx) => {
                                const isSelected = answers[q.id] === optIdx;
                                const isCorrect = score !== null && q.correctIndex === optIdx;
                                const isWrong = score !== null && isSelected && !isCorrect;

                                return (
                                    <label 
                                        key={optIdx} 
                                        className={`flex items-center p-6 rounded-2xl border cursor-pointer transition-all duration-300 relative overflow-hidden group/opt ${
                                            isSelected 
                                                ? 'bg-white/[0.05] border-bronze/40 shadow-inner' 
                                                : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/20'
                                        } ${isCorrect ? 'bg-emerald-900/20 border-emerald-500/50' : ''} ${isWrong ? 'bg-cinnabar/10 border-cinnabar/40' : ''}`}
                                    >
                                        <input 
                                            type="radio" 
                                            name={`q-${q.id}`} 
                                            className="hidden"
                                            checked={isSelected}
                                            onChange={() => score === null && setAnswers(prev => ({...prev, [q.id]: optIdx}))}
                                            disabled={score !== null}
                                        />
                                        <div className={`w-6 h-6 rounded-full border-2 mr-6 flex items-center justify-center transition-all ${isSelected ? 'border-bronze shadow-[0_0_10px_#A37E2C]' : 'border-white/10 group-hover/opt:border-white/30'}`}>
                                            {isSelected && <div className="w-2.5 h-2.5 bg-bronze rounded-full" />}
                                        </div>
                                        <span className={`text-lg font-light tracking-wide ${isSelected ? 'text-white' : 'text-white/50'}`}>{opt}</span>
                                        {isCorrect && <CheckCircle2 size={24} className="ml-auto text-emerald-400 animate-fade-in" />}
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                ))}

                <div className="fixed bottom-10 left-80 right-10 flex justify-center pointer-events-none">
                    <div className="pointer-events-auto glass-card rounded-full px-12 py-6 border border-white/10 flex items-center gap-10 shadow-2xl backdrop-blur-3xl">
                        {score === null ? (
                             <button 
                                onClick={submitTest}
                                className="bg-bronze text-black px-12 py-3 rounded-full font-bold shadow-2xl hover:scale-105 transition-all text-xs tracking-[0.2em] uppercase flex items-center gap-3"
                             >
                                Finalize Evaluation <MoveRight size={16} />
                             </button>
                        ) : (
                            <div className="flex items-center gap-8 animate-fade-in">
                                <div className="flex items-center gap-4 border-r border-white/10 pr-8">
                                    <Trophy size={24} className="text-gold" />
                                    <span className="text-white/40 text-xs font-bold uppercase tracking-widest">{t.assess.score}</span>
                                </div>
                                <span className={`text-4xl font-serif font-bold tracking-tighter ${score === questions.length ? 'text-emerald-400' : 'text-bronze'}`}>
                                    {score} <span className="text-white/20 font-light text-xl">/</span> {questions.length}
                                </span>
                                <button onClick={() => { setQuestions([]); setScore(null); setTopic(''); }} className="ml-4 text-[10px] font-bold text-bronze uppercase tracking-[0.3em] hover:text-white transition-colors">Reset</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )}
       </div>
    </div>
  );
};

export default Assessment;