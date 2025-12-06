import React, { useState } from 'react';
import { DictionaryEntry, PartOfSpeech } from '../types';
import { playPronunciation } from '../services/api';

interface ResultsProps {
  data: DictionaryEntry;
  isSaved: boolean;
  onSave: () => void;
}

const PlayButton: React.FC<{ text: string; size?: 'large' | 'small'; className?: string }> = ({ text, size = 'large', className = '' }) => {
  const [loading, setLoading] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      await playPronunciation(text);
    } catch (e) {
      console.error("Audio playback failed", e);
    } finally {
      setLoading(false);
    }
  };

  if (size === 'large') {
    return (
      <button 
        onClick={handleClick}
        disabled={loading}
        className={`group flex items-center justify-center w-12 h-12 md:w-14 md:h-14 bg-white text-blue-600 rounded-full shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-70 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-blue-300 ${className}`}
        aria-label="Play pronunciation"
      >
        {loading ? (
          <span className="animate-pulse font-bold text-lg">...</span>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 md:w-8 md:h-8">
            <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 2.485.586 4.821 1.66 6.871.202.38.599.629 1.04.629h2.24l4.5 4.5c.944.945 2.56.276 2.56-1.06V4.06zM18.584 5.106a.75.75 0 011.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 11-1.06-1.06 2.75 2.75 0 010-11.668.75.75 0 010-1.06z" />
            <path d="M15.932 7.757a.75.75 0 011.061 0 6 6 0 010 8.486.75.75 0 01-1.06-1.061 4.5 4.5 0 000-6.364.75.75 0 010-1.06z" />
          </svg>
        )}
      </button>
    );
  }

  return (
    <button 
      onClick={handleClick}
      disabled={loading}
      className={`ml-2 p-1.5 text-blue-500 bg-blue-50 hover:bg-blue-100 rounded-full transition-colors disabled:opacity-50 ${className}`}
      aria-label="Play example"
    >
      {loading ? (
         <div className="w-4 h-4 rounded-full border-2 border-blue-500 border-t-transparent animate-spin"></div>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
          <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 2.485.586 4.821 1.66 6.871.202.38.599.629 1.04.629h2.24l4.5 4.5c.944.945 2.56.276 2.56-1.06V4.06zM18.584 5.106a.75.75 0 011.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 11-1.06-1.06 2.75 2.75 0 010-11.668.75.75 0 010-1.06z" />
        </svg>
      )}
    </button>
  );
};

const Results: React.FC<ResultsProps> = ({ data, isSaved, onSave }) => {
  const isSentence = data.type === 'sentence';
  const isNoun = data.partOfSpeech === PartOfSpeech.NOUN;
  const isVerb = data.partOfSpeech === PartOfSpeech.VERB;
  const isAdjective = data.partOfSpeech === PartOfSpeech.ADJECTIVE;

  // Header content differs for word vs sentence
  const headerContent = (
    <div className="flex justify-between items-start pr-12">
      <div className="flex-1">
        {isSentence && <div className="text-blue-200 text-sm mb-1 font-medium uppercase tracking-wide">瑞典语翻译</div>}
        <h1 className={`${isSentence ? 'text-2xl md:text-3xl leading-relaxed font-serif' : 'text-4xl md:text-5xl font-bold'} tracking-tight mb-2 break-words`}>
           {data.word}
        </h1>
        <div className="flex items-center space-x-3 text-blue-100">
          {!isSentence && data.pronunciationIPA && <span className="font-mono bg-blue-700/50 px-2 py-1 rounded text-sm">{data.pronunciationIPA}</span>}
          <span className="italic opacity-90">{isSentence ? 'Sentence' : data.partOfSpeech}</span>
        </div>
      </div>
      <PlayButton text={data.word} size="large" className="ml-4 flex-shrink-0" />
    </div>
  );

  return (
    <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl overflow-hidden animate-fade-in-up transition-all">
      {/* Header Section */}
      <div className="bg-blue-600 p-6 md:p-8 text-white relative">
        <div className="absolute top-6 right-6 flex items-center space-x-3">
          <button 
            onClick={onSave}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            title={isSaved ? "Remove from Vocabulary" : "Add to Vocabulary"}
          >
            {isSaved ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-yellow-300">
                <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.563.045.797.77.373 1.146l-4.183 3.693a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.183-3.693c-.424-.376-.19-.1.373-1.146l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
              </svg>
            )}
          </button>
        </div>

        {headerContent}
        
        <div className="mt-6 flex flex-wrap gap-2">
            {!isSentence && data.gender && (
               <span className={`px-3 py-1 rounded-full text-sm font-semibold shadow-sm ${data.gender === 'en' ? 'bg-yellow-400 text-yellow-900' : 'bg-green-400 text-green-900'}`}>
                 {data.gender}
               </span>
            )}
            <span className="text-xl font-medium text-white">{data.translation}</span>
        </div>
      </div>

      <div className="p-6 md:p-8 space-y-8">
        
        {/* SENTENCE MODE CONTENT */}
        {isSentence && data.sentenceAnalysis && (
          <>
            <div>
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">语法解析 (Grammar Analysis)</h3>
              <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-5 text-gray-700 leading-relaxed text-sm shadow-sm">
                {data.sentenceAnalysis.grammarExplanation}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">逐词分解 (Word Breakdown)</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                 {data.sentenceAnalysis.wordBreakdown.map((item, idx) => (
                   <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                      <span className="font-semibold text-gray-800">{item.word}</span>
                      <span className="text-gray-500 text-sm">{item.translation}</span>
                   </div>
                 ))}
              </div>
            </div>
          </>
        )}

        {/* WORD MODE CONTENT */}
        {!isSentence && (
          <>
            {/* Definitions */}
            <div>
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">定义 (Definition)</h3>
              <p className="text-gray-800 text-lg leading-relaxed border-l-4 border-blue-500 pl-4 bg-gray-50 py-2">
                {data.definition}
              </p>
            </div>

            {/* Usage Notes */}
            {data.usageNotes && (
               <div>
                 <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">用法提示 (Usage Notes)</h3>
                 <div className="bg-amber-50 border border-amber-100 rounded-lg p-4 text-gray-700 leading-relaxed text-sm">
                   <div className="flex items-start">
                     <span className="text-amber-500 mr-2 mt-0.5">💡</span>
                     <span>{data.usageNotes}</span>
                   </div>
                 </div>
               </div>
            )}

            {/* Verb Conjugation Table */}
            {isVerb && data.verbForms && (
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">动词变位 (Verb Forms)</h3>
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-left font-medium text-gray-500">Imperativ (命令式)</th>
                        <th scope="col" className="px-4 py-3 text-left font-medium text-gray-500">Infinitiv (不定式)</th>
                        <th scope="col" className="px-4 py-3 text-left font-medium text-gray-500">Presens (现在时)</th>
                        <th scope="col" className="px-4 py-3 text-left font-medium text-gray-500">Preteritum (过去式)</th>
                        <th scope="col" className="px-4 py-3 text-left font-medium text-gray-500">Supinum (完成式)</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      <tr>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.verbForms.imperative}</td>
                        <td className="px-4 py-3 text-gray-700">att <span className="font-semibold text-gray-900">{data.verbForms.infinitive}</span></td>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.verbForms.present}</td>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.verbForms.past}</td>
                        <td className="px-4 py-3 text-gray-700">har <span className="font-semibold text-gray-900">{data.verbForms.supine}</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Noun Declension Table */}
            {isNoun && data.nounForms && (
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">名词变格 (Noun Forms)</h3>
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200 text-sm text-center">
                    <thead className="bg-gray-50">
                      <tr>
                        <th colSpan={2} className="px-4 py-2 border-b border-gray-200 font-semibold text-gray-600">Singular (单数)</th>
                        <th colSpan={2} className="px-4 py-2 border-b border-gray-200 font-semibold text-gray-600">Plural (复数)</th>
                      </tr>
                      <tr>
                        <th scope="col" className="px-4 py-2 text-xs font-medium text-gray-500 uppercase">Obestämd (不定)</th>
                        <th scope="col" className="px-4 py-2 text-xs font-medium text-gray-500 uppercase">Bestämd (定)</th>
                        <th scope="col" className="px-4 py-2 text-xs font-medium text-gray-500 uppercase">Obestämd (不定)</th>
                        <th scope="col" className="px-4 py-2 text-xs font-medium text-gray-500 uppercase">Bestämd (定)</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white">
                      <tr>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.nounForms.indefiniteSingular}</td>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.nounForms.definiteSingular}</td>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.nounForms.indefinitePlural}</td>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.nounForms.definitePlural}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {/* Adjective Forms Table */}
            {isAdjective && data.adjectiveForms && (
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">形容词变形 (Adjective Forms)</h3>
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-left font-medium text-gray-500 w-1/3">En-form (Common)</th>
                        <th scope="col" className="px-4 py-3 text-left font-medium text-gray-500 w-1/3">Ett-form (Neuter)</th>
                        <th scope="col" className="px-4 py-3 text-left font-medium text-gray-500 w-1/3">Plural (复数)</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      <tr>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.adjectiveForms.common}</td>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.adjectiveForms.neuter}</td>
                        <td className="px-4 py-3 text-gray-900 font-medium">{data.adjectiveForms.plural}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Examples */}
            {data.examples.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">例句 (Examples)</h3>
                <ul className="space-y-4">
                  {data.examples.map((ex, idx) => (
                    <li key={idx} className="bg-gray-50 p-4 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-gray-900 font-medium text-lg mb-1 flex items-center">
                            {ex.swedish}
                            <PlayButton text={ex.swedish} size="small" />
                          </p>
                          <p className="text-gray-500">{ex.translation}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Results;