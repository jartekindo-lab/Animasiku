import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, RefreshCw, Search, Upload, X } from 'lucide-react';
import { CHARAI_CATALOG, type CharAICatalogEntry } from '../data/charaiCatalog';
import { drawCharAICharacter, parseCharAIScriptImport } from '../engine/charai2d';
import type { CharacterArchetype, StoryCharacter, StoryScene } from '../types/story';

export type CharacterGalleryMode = 'browse' | 'add_to_scene' | 'replace';

interface CharacterGalleryModalProps {
  isOpen: boolean;
  mode: CharacterGalleryMode;
  activeScene?: StoryScene;
  characters: StoryCharacter[];
  replaceTargetCharacterId?: string;
  onAddCharacterToScene: (archetype: CharacterArchetype) => void;
  onReplaceCharacter: (targetId: string, archetype: CharacterArchetype) => void;
  onImportCharAIScript: (rawText: string) => number;
  onClose: () => void;
}

interface CharacterPreviewCanvasProps {
  entry: CharAICatalogEntry;
  isHovered: boolean;
  index: number;
}

const CharacterPreviewCanvas: React.FC<CharacterPreviewCanvasProps> = ({
  entry,
  isHovered,
  index,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const previewCharacter = useMemo<StoryCharacter>(
    () => ({
      id: `preview-${entry.archetype}`,
      name: entry.displayName,
      archetype: entry.archetype,
      category: entry.category,
      primaryColor: entry.defaultPrimary,
      accentColor: entry.defaultAccent,
      hairColor: entry.defaultHair,
      skinTone: entry.defaultSkin,
      voice: entry.defaultVoice,
      personality: entry.description,
      source: entry.isRepoNative ? 'repo' : 'custom',
    }),
    [entry]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const width = 160;
    const height = 136;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const renderFrame = (timeSec: number) => {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle warm storybook paper backdrop so pure 2D CharAI outlines read clearly
      ctx.fillStyle = '#f3ede0';
      ctx.fillRect(0, 0, width, height);

      // Subtle floor horizon line
      ctx.fillStyle = '#e4dbc8';
      ctx.fillRect(0, 112, width, 24);
      ctx.strokeStyle = 'rgba(29,27,34,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 112);
      ctx.lineTo(width, 112);
      ctx.stroke();

      const scaleBase =
        entry.category === 'animal'
          ? entry.archetype === 'bird' || entry.archetype === 'eagle'
            ? 56
            : entry.archetype === 'elephant' || entry.archetype === 'camel' || entry.archetype === 'bear'
              ? 48
              : 54
          : entry.archetype === 'titan' || entry.archetype === 'athlete'
            ? 46
            : entry.archetype === 'baker' || entry.archetype === 'captain' || entry.archetype === 'duchess'
              ? 50
              : 56;

      drawCharAICharacter(ctx, {
        character: previewCharacter,
        screenX: width / 2,
        groundY: 112,
        scale: scaleBase,
        facing: 1,
        time: timeSec,
        action: isHovered && !prefersReduced ? (entry.category === 'animal' ? 'walk' : 'wave') : 'idle',
        mood: isHovered ? 'excited' : 'happy',
        isSpeaking: false,
        audioEnergy: 0,
        seedOffset: index * 1.37,
      });

      ctx.restore();
    };

    if (!isHovered || prefersReduced) {
      renderFrame(0.65 + (index % 5) * 0.25);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      renderFrame((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [entry, index, isHovered, previewCharacter]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 160, height: 136 }}
      className="w-full h-[136px] object-contain rounded-lg block"
    />
  );
};

const SAMPLE_IMPORT_SNIPPET = `actor Bima = baker
actor Moka = dog
say("Roti hangat sudah siap!")`;

export const CharacterGalleryModal: React.FC<CharacterGalleryModalProps> = ({
  isOpen,
  mode,
  activeScene,
  characters,
  replaceTargetCharacterId,
  onAddCharacterToScene,
  onReplaceCharacter,
  onImportCharAIScript,
  onClose,
}) => {
  const [tab, setTab] = useState<'all' | 'human' | 'animal' | 'import'>('all');
  const [query, setQuery] = useState('');
  const [hoveredArch, setHoveredArch] = useState<CharacterArchetype | null>(null);
  const [importText, setImportText] = useState('');
  const [importMessage, setImportMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [recentActionArch, setRecentActionArch] = useState<CharacterArchetype | null>(null);

  const replaceTarget = useMemo(
    () => characters.find((c) => c.id === replaceTargetCharacterId),
    [characters, replaceTargetCharacterId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHARAI_CATALOG.filter((entry) => {
      if (tab === 'human' && entry.category !== 'human') return false;
      if (tab === 'animal' && entry.category !== 'animal') return false;
      if (!q) return true;
      return (
        entry.displayName.toLowerCase().includes(q) ||
        entry.labelId.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, tab]);

  const previewParsed = useMemo(() => {
    if (!importText.trim()) return null;
    return parseCharAIScriptImport(importText);
  }, [importText]);

  const sceneCounts = useMemo(() => {
    const counts = new Map<CharacterArchetype, number>();
    if (!activeScene) return counts;
    for (const actor of activeScene.cast) {
      const ch = characters.find((c) => c.id === actor.characterId);
      if (ch) {
        counts.set(ch.archetype, (counts.get(ch.archetype) ?? 0) + 1);
      }
    }
    return counts;
  }, [activeScene, characters]);

  if (!isOpen) return null;

  const handleCardSelect = (archetype: CharacterArchetype) => {
    if (mode === 'replace' && replaceTargetCharacterId) {
      onReplaceCharacter(replaceTargetCharacterId, archetype);
      onClose();
      return;
    }
    onAddCharacterToScene(archetype);
    setRecentActionArch(archetype);
    window.setTimeout(() => {
      setRecentActionArch((prev) => (prev === archetype ? null : prev));
    }, 1100);
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const count = onImportCharAIScript(importText);
    if (count > 0) {
      setImportMessage({
        type: 'ok',
        text: `Berhasil menambahkan ${count} karakter CharAI ke adegan aktif.`,
      });
      setImportText('');
    } else {
      setImportMessage({
        type: 'err',
        text: 'Format belum dikenali. Gunakan sintaks "actor Nama = baker" atau JSON skin CharAI.',
      });
    }
  };

  const heading =
    mode === 'replace' && replaceTarget
      ? `Ganti Karakter: ${replaceTarget.name}`
      : 'Galeri 35 Karakter CharAI 2D';

  const subheading =
    mode === 'replace' && replaceTarget
      ? 'Pilih karakter pengganti dari 20 manusia atau 15 hewan. Seluruh dialog dan posisi panggung tetap terjaga.'
      : '20 skin manusia & 15 boneka hewan bergaya kartun 2D murni. Klik karakter untuk langsung ditambahkan ke adegan aktif.';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d14]/84 p-4">
      <div className="w-full max-w-5xl max-h-[88vh] rounded-2xl border border-white/10 bg-[#121822] text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="min-w-0 pr-4">
            <h2 className="font-display text-lg font-bold text-white truncate">{heading}</h2>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{subheading}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Galeri Karakter"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/6 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Tabs + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-3 bg-[#0e141d] border-b border-white/8">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0a0f17] border border-white/8 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'Semua (35)' },
                { id: 'human', label: 'Manusia (20)' },
                { id: 'animal', label: 'Hewan (15)' },
                { id: 'import', label: 'Impor .char / JSON' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setImportMessage(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab !== 'import' ? (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari tess, baker, gajah, burung..."
                className="w-full rounded-lg bg-[#0a0f17] border border-white/10 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
              />
            </div>
          ) : null}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'import' ? (
            <form onSubmit={handleImportSubmit} className="max-w-2xl mx-auto space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Impor Skrip `.char` atau Definisi Skin JSON CharAI
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Tempel baris aktor bergaya `riponcm/CharAI` atau objek JSON warna skin. Karakter yang dikenali langsung masuk ke adegan aktif.
                </p>
              </div>

              <textarea
                rows={7}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportMessage(null);
                }}
                placeholder={SAMPLE_IMPORT_SNIPPET}
                className="w-full rounded-xl bg-[#0a0f17] border border-white/12 p-4 text-xs font-mono-tabular text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setImportText(SAMPLE_IMPORT_SNIPPET)}
                  className="text-xs text-amber-300 hover:text-amber-200 underline underline-offset-2"
                >
                  Isi contoh skrip
                </button>
                <button
                  type="submit"
                  disabled={!importText.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors disabled:opacity-45"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Impor ke Adegan Aktif</span>
                </button>
              </div>

              {previewParsed && previewParsed.characters.length > 0 ? (
                <div className="rounded-xl bg-[#0b1018] border border-white/10 p-4 space-y-1.5">
                  <p className="text-xs font-medium text-slate-300">
                    Terdeteksi {previewParsed.characters.length} karakter:
                  </p>
                  <p className="text-xs text-amber-300 font-mono-tabular">
                    {previewParsed.characters.map((c) => `${c.name} (${c.archetype})`).join(' · ')}
                  </p>
                  {previewParsed.dialogueLine ? (
                    <p className="text-xs text-slate-400">Dialog: “{previewParsed.dialogueLine}”</p>
                  ) : null}
                </div>
              ) : null}

              {importMessage ? (
                <div
                  className={`rounded-xl px-4 py-3 text-xs border ${
                    importMessage.type === 'ok'
                      ? 'bg-emerald-950/45 border-emerald-500/35 text-emerald-200'
                      : 'bg-rose-950/45 border-rose-500/35 text-rose-200'
                  }`}
                >
                  {importMessage.text}
                </div>
              ) : null}
            </form>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              Tidak ada karakter yang cocok dengan kata kunci “{query}”.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
              {filtered.map((entry, idx) => {
                const countInScene = sceneCounts.get(entry.archetype) ?? 0;
                const justAdded = recentActionArch === entry.archetype;
                const isReplaceCurrent =
                  mode === 'replace' && replaceTarget?.archetype === entry.archetype;

                return (
                  <div
                    key={entry.archetype}
                    onMouseEnter={() => setHoveredArch(entry.archetype)}
                    onMouseLeave={() =>
                      setHoveredArch((prev) => (prev === entry.archetype ? null : prev))
                    }
                    className={`rounded-xl border bg-[#0c111a] p-2.5 flex flex-col gap-2 transition-colors ${
                      isReplaceCurrent
                        ? 'border-amber-400/70'
                        : hoveredArch === entry.archetype
                          ? 'border-white/28'
                          : 'border-white/8'
                    }`}
                  >
                    <CharacterPreviewCanvas
                      entry={entry}
                      isHovered={hoveredArch === entry.archetype}
                      index={idx}
                    />

                    <div className="flex-1 min-w-0 space-y-0.5 px-0.5">
                      <p className="text-xs font-semibold text-white truncate">
                        {entry.labelId}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {entry.category === 'human' ? 'Manusia' : 'Hewan'} ·{' '}
                        {entry.isRepoNative ? 'Asli Repo' : 'Tambahan'}
                        {countInScene > 0 ? ` · ${countInScene} di adegan` : ''}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-snug line-clamp-2 pt-0.5">
                        {entry.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCardSelect(entry.archetype)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        justAdded
                          ? 'bg-emerald-500 text-slate-950'
                          : mode === 'replace'
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-white/8 hover:bg-amber-500 text-slate-100 hover:text-slate-950'
                      }`}
                    >
                      {justAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Ditambahkan</span>
                        </>
                      ) : mode === 'replace' ? (
                        <>
                          <RefreshCw className="w-3 h-3" />
                          <span>Ganti dengan Ini</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer summary */}
        <div className="px-6 py-3 border-t border-white/8 bg-[#0e141d] flex items-center justify-between gap-4 text-xs text-slate-400">
          <span>
            {activeScene
              ? `Adegan aktif memuat ${activeScene.cast.length} karakter 2D sekaligus.`
              : `${CHARAI_CATALOG.length} karakter tersedia.`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/14 text-slate-100 font-medium transition-colors"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
