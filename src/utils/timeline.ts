import type { DialogueTurn, StoryScene, TimelineCursor } from '../types/story';

export const SCENE_INTRO_SEC = 0.45;
export const TURN_GAP_SEC = 0.24;
export const SCENE_OUTRO_SEC = 0.6;

export interface TurnWindow {
  turn: DialogueTurn;
  index: number;
  startSec: number;
  endSec: number;
  durationSec: number;
}

export function estimateTurnDuration(text: string): number {
  const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1.8, Math.min(6.0, Number((1.05 + words * 0.38).toFixed(2))));
}

export function getTurnEffectiveDuration(turn: DialogueTurn): number {
  if (turn.audioDurationSec && turn.audioDurationSec > 0.6) {
    return Number((turn.audioDurationSec + 0.16).toFixed(2));
  }
  if (turn.durationSec && turn.durationSec > 1.0) {
    return Number(turn.durationSec.toFixed(2));
  }
  return estimateTurnDuration(turn.text);
}

export function getSceneTurnWindows(scene: StoryScene): TurnWindow[] {
  const turns = scene.dialogues || [];
  const windows: TurnWindow[] = [];
  let cursor = SCENE_INTRO_SEC;

  for (let i = 0; i < turns.length; i++) {
    const turn = turns[i];
    const dur = getTurnEffectiveDuration(turn);
    windows.push({
      turn,
      index: i,
      startSec: cursor,
      endSec: cursor + dur,
      durationSec: dur,
    });
    cursor += dur + (i < turns.length - 1 ? TURN_GAP_SEC : 0);
  }
  return windows;
}

export function getSceneEffectiveDuration(scene: StoryScene): number {
  const turns = scene.dialogues || [];
  if (turns.length === 0) {
    return Math.max(3, scene.durationSec || 5);
  }
  const windows = getSceneTurnWindows(scene);
  const lastEnd = windows[windows.length - 1]?.endSec ?? SCENE_INTRO_SEC;
  return Number((lastEnd + SCENE_OUTRO_SEC).toFixed(2));
}

export function getTotalDuration(scenes: StoryScene[]): number {
  return scenes.reduce((sum, s) => sum + getSceneEffectiveDuration(s), 0);
}

export function getSceneStartOffset(scenes: StoryScene[], targetIndex: number): number {
  let acc = 0;
  for (let i = 0; i < Math.min(targetIndex, scenes.length); i++) {
    acc += getSceneEffectiveDuration(scenes[i]);
  }
  return acc;
}

export function resolveTimelineCursor(
  scenes: StoryScene[],
  globalTime: number,
  fps = 30
): TimelineCursor {
  const totalDuration = Math.max(0.1, getTotalDuration(scenes));
  const clamped = Math.max(0, Math.min(globalTime, totalDuration));

  let elapsed = 0;
  let sceneIndex = Math.max(0, scenes.length - 1);
  let sceneLocalTime = 0;
  let sceneProgress = 0;

  for (let i = 0; i < scenes.length; i++) {
    const dur = getSceneEffectiveDuration(scenes[i]);
    if (clamped < elapsed + dur || i === scenes.length - 1) {
      sceneIndex = i;
      sceneLocalTime = Math.max(0, clamped - elapsed);
      sceneProgress = Math.min(1, sceneLocalTime / Math.max(0.01, dur));
      break;
    }
    elapsed += dur;
  }

  const activeScene = scenes[sceneIndex];
  let activeTurnIndex = -1;
  let activeTurnLocalTime = 0;
  let activeTurnProgress = 0;

  if (activeScene) {
    const windows = getSceneTurnWindows(activeScene);
    for (const w of windows) {
      if (sceneLocalTime >= w.startSec && sceneLocalTime <= w.endSec) {
        activeTurnIndex = w.index;
        activeTurnLocalTime = sceneLocalTime - w.startSec;
        activeTurnProgress = Math.min(1, activeTurnLocalTime / Math.max(0.01, w.durationSec));
        break;
      }
    }
  }

  return {
    globalTime: clamped,
    totalDuration,
    sceneIndex,
    sceneLocalTime,
    sceneProgress,
    activeTurnIndex,
    activeTurnLocalTime,
    activeTurnProgress,
    frame: Math.floor(clamped * fps),
    totalFrames: Math.max(1, Math.round(totalDuration * fps)),
  };
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}
