import React, { useState, useRef } from 'react';
import { ScrapbookEntry, Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { Book, Share, Download, Trash2, Plus, PenTool, Image as ImageIcon, Sparkles, Edit2, Check, X as XIcon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import html2canvas from 'html2canvas';

interface Props {
  entries: ScrapbookEntry[];
  setEntries: React.Dispatch<React.SetStateAction<ScrapbookEntry[]>>;
  lang: Language;
}

const Scrapbook: React.FC<Props> = ({ entries, setEntries, lang }) => {
  const t = TRANSLATIONS[lang];
  const [isExporting, setIsExporting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [editingTitle, setEditingTitle] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const handleDelete = (id: string) => {
    setEntries(prev => prev.filter(e => e.id !== id));
  };

  const handleStartEdit = (entry: ScrapbookEntry) => {
    setEditingId(entry.id);
    setEditingContent(entry.content);
    setEditingTitle(entry.title);
  };

  const handleSaveEdit = (id: string) => {
    setEntries(prev => prev.map(e => 
      e.id === id 
        ? { ...e, content: editingContent, title: editingTitle }
        : e
    ));
    setEditingId(null);
    setEditingContent('');
    setEditingTitle('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingContent('');
    setEditingTitle('');
  };

  const handleExport = async () => {
    if (!exportRef.current || entries.length === 0) return;
    
    setIsExporting(true);
    try {
      // 临时显示导出区域并等待渲染完成
      const exportEl = exportRef.current as HTMLElement;
      exportEl.style.display = 'block';
      exportEl.style.position = 'absolute';
      exportEl.style.left = '-9999px';
      exportEl.style.top = '0';
      exportEl.style.width = '1200px';
      
      // 等待一帧确保渲染完成
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // 使用html2canvas生成图片
      const canvas = await html2canvas(exportEl, {
        backgroundColor: '#0a0a0a', // obsidian背景色
        scale: 2, // 提高清晰度
        useCORS: true,
        logging: false,
        allowTaint: true,
        width: 1200,
      });

      // 创建下载链接并自动下载
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const timestamp = new Date().getTime();
      link.download = `heritage-scrapbook-${timestamp}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // 隐藏导出区域
      if (exportRef.current) {
        exportRef.current.style.display = 'none';
      }
    } catch (error) {
      console.error('Export failed:', error);
      alert(lang === 'zh' ? '导出失败，请重试' : 'Export failed, please try again');
      if (exportRef.current) {
        exportRef.current.style.display = 'none';
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="h-full bg-obsidian flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-12 py-10 border-b border-white/5 flex items-end justify-between">
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <span className="h-px w-10 bg-bronze"></span>
                    <span className="text-[10px] font-bold text-bronze uppercase tracking-[0.5em]">Digital Curating</span>
                </div>
                <h2 className="text-6xl font-serif font-bold text-white tracking-tighter leading-none">{t.scrapbook.title}</h2>
                <p className="text-white/40 mt-4 text-lg font-light">{t.scrapbook.subtitle}</p>
            </div>
            
            <button 
                onClick={handleExport}
                disabled={entries.length === 0 || isExporting}
                className="bg-bronze text-black px-10 py-4 rounded-2xl font-bold uppercase tracking-widest text-[10px] flex items-center gap-3 hover:scale-105 transition-all disabled:opacity-20 shadow-2xl"
            >
                {isExporting ? <Sparkles size={16} className="animate-spin" /> : <Download size={16} />}
                {t.actions.exportLong}
            </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-12 bg-white/[0.01] relative">
            <div className="max-w-4xl mx-auto space-y-12 pb-32" ref={scrollRef}>
                {/* 隐藏的导出区域 - 用于生成长图 */}
                <div 
                    ref={exportRef} 
                    className="bg-obsidian p-12"
                    style={{ 
                        position: 'absolute',
                        left: '-9999px',
                        top: 0,
                        width: '1200px',
                        display: 'none'
                    }}
                >
                    <div className="max-w-4xl mx-auto space-y-12">
                        {entries.map((entry, idx) => (
                            <div key={`export-${entry.id}`} className="flex flex-col md:flex-row gap-10 p-10 rounded-[3rem] border border-white/5 bg-white/[0.02]">
                                {entry.imageUrl && (
                                    <div className="w-full md:w-5/12 aspect-[3/4] rounded-[2rem] overflow-hidden border border-white/10 bg-ink">
                                        <img src={entry.imageUrl} className="w-full h-full object-cover" alt="Journal"/>
                                    </div>
                                )}
                                <div className="flex-1 space-y-6">
                                    <div className="flex items-center gap-4 text-bronze">
                                        <span className="text-4xl font-serif italic opacity-30">#{String(idx + 1).padStart(2, '0')}</span>
                                        <div className="h-px flex-1 bg-white/5"></div>
                                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">{new Date(entry.timestamp).toLocaleDateString()}</span>
                                    </div>
                                    <h3 className="text-3xl font-serif font-bold text-white tracking-tight leading-tight">{entry.title}</h3>
                                    <div className="text-white/70 font-light leading-relaxed text-lg prose prose-invert max-w-none">
                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                            {entry.content}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {entries.length === 0 ? (
                    <div className="h-[400px] flex flex-col items-center justify-center text-center opacity-30">
                        <Book size={64} className="mb-6 text-bronze" />
                        <p className="max-w-xs font-light tracking-wide">{t.scrapbook.empty}</p>
                    </div>
                ) : (
                    entries.map((entry, idx) => {
                        const isEditing = editingId === entry.id;
                        return (
                            <div key={entry.id} className="group relative flex flex-col md:flex-row gap-10 p-10 glass-card rounded-[3rem] border border-white/5 animate-fade-in hover:border-bronze/20 transition-all">
                                <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                                    {!isEditing ? (
                                        <>
                                            <button 
                                                onClick={() => handleStartEdit(entry)} 
                                                className="p-3 text-white/30 hover:text-bronze transition-colors"
                                                title={lang === 'zh' ? '编辑' : 'Edit'}
                                            >
                                                <Edit2 size={18}/>
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(entry.id)} 
                                                className="p-3 text-white/30 hover:text-cinnabar transition-colors"
                                                title={lang === 'zh' ? '删除' : 'Delete'}
                                            >
                                                <Trash2 size={18}/>
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button 
                                                onClick={() => handleSaveEdit(entry.id)} 
                                                className="p-3 text-bronze hover:text-white transition-colors"
                                                title={lang === 'zh' ? '保存' : 'Save'}
                                            >
                                                <Check size={18}/>
                                            </button>
                                            <button 
                                                onClick={handleCancelEdit} 
                                                className="p-3 text-white/30 hover:text-cinnabar transition-colors"
                                                title={lang === 'zh' ? '取消' : 'Cancel'}
                                            >
                                                <XIcon size={18}/>
                                            </button>
                                        </>
                                    )}
                                </div>

                                {entry.imageUrl && (
                                    <div className="w-full md:w-5/12 aspect-[3/4] rounded-[2rem] overflow-hidden border border-white/10 bg-ink group/image relative">
                                        <img src={entry.imageUrl} className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000" alt="Journal"/>
                                        <button 
                                            onClick={() => window.open(entry.imageUrl, '_blank')}
                                            className="absolute top-3 right-3 opacity-0 group-hover/image:opacity-100 transition-opacity p-2 bg-black/50 backdrop-blur-sm rounded-lg text-white hover:bg-bronze hover:text-black"
                                            title={lang === 'zh' ? '查看原图' : 'View original'}
                                        >
                                            <ImageIcon size={16} />
                                        </button>
                                    </div>
                                )}

                                <div className="flex-1 space-y-6">
                                    <div className="flex items-center gap-4 text-bronze">
                                        <span className="text-4xl font-serif italic opacity-30">#{String(idx + 1).padStart(2, '0')}</span>
                                        <div className="h-px flex-1 bg-white/5"></div>
                                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">{new Date(entry.timestamp).toLocaleDateString()}</span>
                                    </div>
                                    
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            value={editingTitle}
                                            onChange={(e) => setEditingTitle(e.target.value)}
                                            className="w-full text-3xl font-serif font-bold text-white bg-white/5 border border-bronze/50 rounded-xl px-4 py-2 focus:outline-none focus:border-bronze"
                                            placeholder={lang === 'zh' ? '标题' : 'Title'}
                                        />
                                    ) : (
                                        <h3 className="text-3xl font-serif font-bold text-white tracking-tight leading-tight">{entry.title}</h3>
                                    )}

                                    {isEditing ? (
                                        <textarea
                                            value={editingContent}
                                            onChange={(e) => setEditingContent(e.target.value)}
                                            className="w-full min-h-[300px] text-white/50 font-light leading-relaxed text-lg bg-white/5 border border-bronze/50 rounded-xl px-4 py-3 focus:outline-none focus:border-bronze resize-y font-mono"
                                            placeholder={lang === 'zh' ? '支持Markdown格式...' : 'Markdown supported...'}
                                        />
                                    ) : (
                                        <div 
                                            className="text-white/50 font-light leading-relaxed text-lg prose prose-invert max-w-none cursor-text hover:bg-white/[0.02] rounded-xl p-4 -m-4 transition-colors"
                                            onClick={() => handleStartEdit(entry)}
                                            title={lang === 'zh' ? '点击编辑' : 'Click to edit'}
                                        >
                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                {entry.content}
                                            </ReactMarkdown>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    </div>
  );
};

export default Scrapbook;
