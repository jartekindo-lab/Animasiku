import React, { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { STORY_IDEA_PRESETS } from '../data/presets';

export interface CreateStoryPayload {
  title: string;
  language: 'id' | 'en';
  sceneCount: number;
  aspectRatio: '16:9' | '9:16';
  ttsMode: 'expressive' | 'fast';
  autoNarrate: boolean;
}

interface StoryCreatorModalProps {
  isOpen: boolean;
  isGenerating: boolean;
  statusMessage: string;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (payload: CreateStoryPayload) => void;
}

export const StoryCreatorModal: React.FC<StoryCreatorModalProps> = ({
  isOpen,
  isGenerating,
  statusMessage,
  errorMessage,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState<'id' | 'en'>('id');
  const [sceneCount, setSceneCount] = useState(4);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [ttsMode, setTtsMode] = useState<'expressive' | 'fast'>('expressive');
  const [autoNarrate, setAutoNarrate] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isGenerating) return;
    onSubmit({
      title: title.trim(),
      language,
      sceneCount,
      aspectRatio,
      ttsMode,
      autoNarrate,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d14]/82 p-4">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#121822] text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-white">
              Buat Film Animasi Baru
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tanpa narator — AI menyusun dialog bersahut-sahutan karakter 2D CharAI, musik latar, dan SFX otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isGenerating}
            aria-label="Tutup"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label htmlFor="story-title-input" className="block text-sm font-medium text-slate-200 mb-2">
              Judul Cerita
            </label>
            <input
              id="story-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isGenerating}
              placeholder="Contoh: Petualangan Tupai Kecil Mencari Bintang Jatuh"
              className="w-full rounded-xl border border-white/12 bg-[#0b1018] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70 transition-colors"
              autoFocus
            />
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-400">
              <span>Inspirasi cepat:</span>
              {STORY_IDEA_PRESETS.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => {
                    setTitle(preset.title);
                    setLanguage(preset.language);
                  }}
                  className="text-amber-300/90 hover:text-amber-200 underline underline-offset-2 transition-colors text-left"
                >
                  {preset.title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-400 mb-2">Bahasa Cerita</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0b1018] border border-white/8">
                {(['id', 'en'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setLanguage(lang)}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      language === lang
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {lang === 'id' ? 'Indonesia' : 'English'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-400 mb-2">Jumlah Adegan</span>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#0b1018] border border-white/8">
                {[3, 4, 5, 6].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setSceneCount(cnt)}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors font-mono-tabular ${
                      sceneCount === cnt
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-400 mb-2">Format Video</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0b1018] border border-white/8">
                {(['16:9', '9:16'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors font-mono-tabular whitespace-nowrap ${
                      aspectRatio === ratio
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/8">
            <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoNarrate}
                disabled={isGenerating}
                onChange={(e) => setAutoNarrate(e.target.checked)}
                className="w-4 h-4 rounded accent-amber-500"
              />
              <span>Otomatis buat suara dialog tiap karakter (tanpa narator)</span>
            </label>

            {autoNarrate ? (
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0b1018] border border-white/8 shrink-0">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setTtsMode('expressive')}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                    ttsMode === 'expressive'
                      ? 'bg-slate-700 text-white font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Ekspresif (Tawa/Kaget)
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setTtsMode('fast')}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                    ttsMode === 'fast'
                      ? 'bg-slate-700 text-white font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Cepat & Ringan
                </button>
              </div>
            ) : null}
          </div>

          {errorMessage ? (
            <div className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-4 py-3 text-xs text-rose-200">
              {errorMessage}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-4 pt-2">
            <span className="text-xs text-slate-400 truncate">
              {isGenerating ? statusMessage : 'Siap merangkai naskah, gerakan karakter, dan suara.'}
            </span>
            <button
              type="submit"
              disabled={!title.trim() || isGenerating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Membuat...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Buat Cerita</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
