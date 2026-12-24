export type CharAIHumanSkin =
  | 'mannequin'
  | 'tess'
  | 'kai'
  | 'ren'
  | 'baker'
  | 'captain'
  | 'duchess'
  | 'athlete'
  | 'titan'
  | 'explorer'
  | 'wizard'
  | 'knight'
  | 'farmer'
  | 'teacher'
  | 'doctor'
  | 'artist'
  | 'pilot'
  | 'scientist'
  | 'gardener'
  | 'musician';

export type CharAIAnimalPuppet =
  | 'dog'
  | 'cat'
  | 'tiger'
  | 'lion'
  | 'deer'
  | 'zebra'
  | 'camel'
  | 'elephant'
  | 'bear'
  | 'lamb'
  | 'bird'
  | 'snake'
  | 'frog'
  | 'monkey'
  | 'eagle';

export type CharacterArchetype = CharAIHumanSkin | CharAIAnimalPuppet;

export type CharacterCategory = 'human' | 'animal';

export type CharacterMood = 'happy' | 'curious' | 'excited' | 'surprised' | 'sad' | 'proud';

export type CharacterAction = 'idle' | 'walk' | 'wave' | 'jump' | 'talk' | 'dance' | 'nod';

export type EnvironmentTheme = 'village' | 'forest' | 'meadow' | 'night_sky' | 'beach';

export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';

export type CameraPreset =
  | 'establishing'
  | 'medium_two_shot'
  | 'closeup_left'
  | 'closeup_right'
  | 'orbit_gentle'
  | 'low_hero';

export type SceneProp = 'lantern' | 'book' | 'flower' | 'star' | 'basket' | 'none';

export type GeminiVoiceName = 'Puck' | 'Kore' | 'Zephyr' | 'Charon' | 'Fenrir';

export type MusicMood = 'cheerful' | 'adventure' | 'mystery' | 'magical' | 'celebration';

export type SceneTransition = 'cut' | 'iris' | 'fade' | 'whip';

export type DialogueEmotion =
  | 'happy'
  | 'excited'
  | 'curious'
  | 'surprised'
  | 'laugh'
  | 'proud'
  | 'sad'
  | 'whisper';

export type SfxType = 'none' | 'pop' | 'whoosh' | 'boing' | 'sparkle' | 'chime' | 'fanfare' | 'gasp' | 'step';

export interface DialogueTurn {
  id: string;
  characterId: string;
  speakerName: string;
  text: string;
  emotion: DialogueEmotion;
  action?: CharacterAction;
  sfx?: SfxType;
  durationSec?: number;
  audioDataUrl?: string;
  audioDurationSec?: number;
  ttsStatus?: 'idle' | 'generating' | 'ready' | 'error';
  ttsError?: string;
}

export interface StoryCharacter {
  id: string;
  name: string;
  archetype: CharacterArchetype;
  category: CharacterCategory;
  primaryColor: string;
  accentColor: string;
  hairColor?: string;
  skinTone?: string;
  voice: GeminiVoiceName;
  personality: string;
  source?: 'repo' | 'custom';
}

export interface SceneActorState {
  characterId: string;
  x: number; // 3D stage world X (-3.8 to +3.8)
  z: number; // 3D stage depth Z (-0.5 to +0.9)
  scale: number; // 0.65 to 1.35
  facing: 1 | -1; // 1 = right, -1 = left
  action: CharacterAction;
  mood: CharacterMood;
}

export interface StoryScene {
  id: string;
  index: number;
  title: string;
  environment: EnvironmentTheme;
  timeOfDay: TimeOfDay;
  camera: CameraPreset;
  durationSec: number;
  musicMood: MusicMood;
  transition: SceneTransition;
  introSfx: SfxType;
  dialogues: DialogueTurn[];
  cast: SceneActorState[];
  prop: SceneProp;
  charScript: string;
  // Legacy optional fields kept solely for smooth migration from older localStorage saves
  narration?: string;
  speakerName?: string;
  dialogueLine?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  ttsStatus?: 'idle' | 'generating' | 'ready' | 'error';
  ttsError?: string;
  leftAction?: CharacterAction;
  leftMood?: CharacterMood;
  rightAction?: CharacterAction;
  rightMood?: CharacterMood;
}

export interface StoryProject {
  id: string;
  title: string;
  subtitle: string;
  language: 'id' | 'en';
  aspectRatio: '16:9' | '9:16';
  fps: number;
  ageGroup: string;
  moral: string;
  narratorVoice?: GeminiVoiceName;
  characters: StoryCharacter[];
  scenes: StoryScene[];
  createdAt: number;
  aiVideoUrl?: string;
}

export interface TimelineCursor {
  globalTime: number;
  totalDuration: number;
  sceneIndex: number;
  sceneLocalTime: number;
  sceneProgress: number;
  activeTurnIndex: number; // -1 during intro/outro/gap beats
  activeTurnLocalTime: number;
  activeTurnProgress: number;
  frame: number;
  totalFrames: number;
}
