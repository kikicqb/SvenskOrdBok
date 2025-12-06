import React, { useState, useEffect, useRef } from 'react';
import { lookupWord } from './services/api';
import { DictionaryEntry } from './types';
import Results from './components/Results';

const App: React.FC = () => {
  const [query, setQuery] = useState('');
  const [data, setData] = useState<DictionaryEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedWords, setSavedWords] = useState<DictionaryEntry[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved words from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('svensk_vocab');
      if (saved) {
        setSavedWords(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load vocab", e);
    }
  }, []);

  const handleSaveWord = (entry: DictionaryEntry) => {
    setSavedWords(prev => {
      const exists = prev.some(w => w.word === entry.word);
      let newWords;
      if (exists) {
        newWords = prev.filter(w => w.word !== entry.word);
      } else {
        newWords = [entry, ...prev];
      }
      localStorage.setItem('svensk_vocab', JSON.stringify(newWords));
      return newWords;
    });
  };

  const loadFromVocab = (entry: DictionaryEntry) => {
    setData(entry);
    setQuery(entry.word);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHome = () => {
    setData(null);
    setQuery('');
    setError(null);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setData(null);

    try {
      const result = await lookupWord(query.trim());
      setData(result);
    } catch (err: any) {
      setError("Failed to fetch dictionary data. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Export functionality
  const handleExport = () => {
    if (savedWords.length === 0) return;
    const jsonString = JSON.stringify(savedWords, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `svensk_vocab_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Import functionality trigger
  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const importedData = JSON.parse(content);
        
        if (Array.isArray(importedData)) {
          // Simple validation check on the first item
          if (importedData.length > 0 && !importedData[0].word) {
            alert("文件格式看似不正确");
            return;
          }

          // Merge strategy: Add new words, keep existing ones if duplicates
          setSavedWords(prev => {
             const currentMap = new Map(prev.map(item => [item.word, item]));
             importedData.forEach((item: DictionaryEntry) => {
               if (!currentMap.has(item.word)) {
                 currentMap.set(item.word, item);
               }
             });
             const merged = Array.from(currentMap.values());
             localStorage.setItem('svensk_vocab', JSON.stringify(merged));
             return merged;
          });
          alert(`成功导入生词本！当前共 ${importedData.length} 个生词。`);
        }
      } catch (err) {
        console.error("Import failed", err);
        alert("导入失败：文件损坏或格式不正确");
      }
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = '';
  };

  const isCurrentSaved = data ? savedWords.some(w => w.word === data.word) : false;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto flex flex-col items-center">
        
        {/* Header / Logo Area - Clickable to go home */}
        <div 
          className="text-center mb-10 cursor-pointer group select-none" 
          onClick={handleHome}
          title="点击返回首页"
        >
          <div className="inline-flex items-center justify-center p-3 bg-blue-600 rounded-xl shadow-lg mb-4 group-hover:scale-105 transition-transform duration-200">
             <span className="text-4xl">🇸🇪</span>
          </div>
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight sm:text-5xl mb-2 group-hover:text-blue-800 transition-colors">
            SvenskOrdbok
          </h1>
          <p className="text-lg text-gray-600 max-w-lg mx-auto">
            专业瑞典语词典 - 查词、变位、整句翻译
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="w-full max-w-lg mb-4 relative group z-10">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="输入单词或句子 (例如: 学校, Jag heter Anna)..."
              className="block w-full px-6 py-4 text-lg text-gray-900 bg-white rounded-full border-2 border-gray-200 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 focus:outline-none transition-all placeholder-gray-400"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="absolute right-2 top-2 bottom-2 bg-blue-600 text-white px-6 rounded-full font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600 flex items-center"
            >
              {loading ? (
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                '搜索'
              )}
            </button>
          </div>
        </form>

        {/* Back Button (Only visible when showing results) */}
        {data && (
          <div className="w-full max-w-2xl flex justify-start mb-6 px-2 animate-fade-in">
             <button
               onClick={handleHome}
               className="flex items-center text-gray-500 hover:text-blue-600 transition-colors font-medium bg-white px-3 py-1.5 rounded-lg shadow-sm border border-gray-100"
             >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 mr-1.5">
                  <path fillRule="evenodd" d="M11.03 3.97a.75.75 0 010 1.06l-6.22 6.22H21a.75.75 0 010 1.5H4.81l6.22 6.22a.75.75 0 11-1.06 1.06l-7.5-7.5a.75.75 0 010-1.06l7.5-7.5a.75.75 0 011.06 0z" clipRule="evenodd" />
                </svg>
                返回生词本
             </button>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="w-full max-w-lg bg-red-50 border-l-4 border-red-500 p-4 mb-8 rounded-r-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {data && (
          <Results 
            data={data} 
            isSaved={isCurrentSaved}
            onSave={() => handleSaveWord(data)}
          />
        )}

        {/* Vocabulary List Section */}
        {!data && !loading && (
          <div className="w-full max-w-2xl mt-8 animate-fade-in">
            <div className="flex items-center justify-between mb-4 px-2">
              <h2 className="text-xl font-bold text-gray-800 flex items-center">
                <span className="mr-2 text-yellow-500">⭐</span> 生词本 ({savedWords.length})
              </h2>
              
              {/* Export/Import Controls */}
              <div className="flex space-x-2">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  accept=".json"
                />
                <button 
                  onClick={triggerImport}
                  className="px-3 py-1 text-sm bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center shadow-sm"
                  title="导入备份文件"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 mr-1">
                    <path fillRule="evenodd" d="M10 3a.75.75 0 01.75.75v5.062l1.72-1.72a.75.75 0 111.06 1.06l-3 3a.75.75 0 01-1.06 0l-3-3a.75.75 0 111.06-1.06l1.72 1.72V3.75A.75.75 0 0110 3zM4.5 13.5a.75.75 0 01.75-.75h9.5a.75.75 0 010 1.5h-9.5a.75.75 0 01-.75-.75z" clipRule="evenodd" />
                  </svg>
                  导入
                </button>
                <button 
                  onClick={handleExport}
                  disabled={savedWords.length === 0}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  title="备份到本地文件"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 mr-1">
                     <path fillRule="evenodd" d="M4.5 13.5a.75.75 0 01.75-.75h9.5a.75.75 0 010 1.5h-9.5a.75.75 0 01-.75-.75zM10 3a.75.75 0 01.75.75v5.062l1.72-1.72a.75.75 0 111.06 1.06l-3 3a.75.75 0 01-1.06 0l-3-3a.75.75 0 111.06-1.06l1.72 1.72V3.75A.75.75 0 0110 3z" clipRule="evenodd" transform="rotate(180 10 10)" />
                  </svg>
                  备份
                </button>
              </div>
            </div>
            
            {savedWords.length === 0 ? (
               <div className="text-center p-8 bg-white rounded-xl shadow-sm border border-gray-100">
                  <p className="text-gray-400">还没有添加生词，快去搜索并收藏吧！</p>
               </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedWords.map((word) => (
                  <div 
                    key={word.word}
                    onClick={() => loadFromVocab(word)}
                    className="bg-white p-4 rounded-xl shadow-sm hover:shadow-md border border-transparent hover:border-blue-200 transition-all cursor-pointer group flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1" title={word.word}>
                        {word.word}
                      </div>
                      <div className="text-sm text-gray-500 line-clamp-1" title={word.translation}>
                        {word.translation}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs px-2 py-1 bg-gray-100 rounded text-gray-500 uppercase flex-shrink-0">
                        {word.partOfSpeech === 'sentence' ? 'SEN' : word.partOfSpeech.slice(0,3)}
                      </span>
                      <button 
                         onClick={(e) => {
                           e.stopPropagation();
                           handleSaveWord(word);
                         }}
                         className="p-2 text-gray-300 hover:text-red-500 transition-colors flex-shrink-0"
                         title="Remove"
                      >
                         <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                           <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                         </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;