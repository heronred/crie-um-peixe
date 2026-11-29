import {
  HOUR_MS,
  IN_GAME_DAY_MS,
  OFFLINE_DECAY_PER_HOUR,
  ONLINE_RATE_PER_MINUTE,
  STAGE_AGE_MS,
} from '../config/gameConfig';

export type PetStage = 'filhote' | 'jovem' | 'adulto';

export type DayPhase = 'amanhecer' | 'dia' | 'entardecer' | 'noite';

export interface PetState {
  ownerId: string;
  name: string;
  stage: PetStage;
  hunger: number;
  cleanliness: number;
  fun: number;
  energy: number;
  health: number;
  isSleeping: boolean;
  isDead: boolean;
  generation: number;
  bornAt: number;
  lastUpdated: number;
}

export interface OfflineSummary {
  awayMs: number;
  evolvedFrom: PetStage | null;
  evolvedTo: PetStage | null;
}

export interface TimeOfDayInfo {
  phase: DayPhase;
  label: string;
  progress: number;
  isNight: boolean;
  celestialProgress: number; // 0..1 across sky arc
}

export const STAGE_LABELS: Record<PetStage, string> = {
  filhote: 'Filhote',
  jovem: 'Jovem',
  adulto: 'Adulto',
};

export function clampStat(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.max(0, Math.min(100, value)) * 10) / 10;
}

export function sanitizePetName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 24);
  return cleaned.length > 0 ? cleaned : 'Babilho';
}

export function computeAgeDays(bornAt: number, now: number = Date.now()): number {
  const elapsed = Math.max(0, now - bornAt);
  return Math.floor(elapsed / IN_GAME_DAY_MS);
}

export function computeStageByAge(bornAt: number, now: number = Date.now()): PetStage {
  const ageMs = Math.max(0, now - bornAt);
  if (ageMs >= STAGE_AGE_MS.adulto) return 'adulto';
  if (ageMs >= STAGE_AGE_MS.jovem) return 'jovem';
  return 'filhote';
}

export function computeTimeOfDay(now: number = Date.now()): TimeOfDayInfo {
  const progress = ((now % IN_GAME_DAY_MS) + IN_GAME_DAY_MS) % IN_GAME_DAY_MS / IN_GAME_DAY_MS;

  if (progress < 0.18) {
    return {
      phase: 'amanhecer',
      label: 'Amanhecer',
      progress,
      isNight: false,
      celestialProgress: progress / 0.78,
    };
  }
  if (progress < 0.62) {
    return {
      phase: 'dia',
      label: 'Dia',
      progress,
      isNight: false,
      celestialProgress: progress / 0.78,
    };
  }
  if (progress < 0.78) {
    return {
      phase: 'entardecer',
      label: 'Entardecer',
      progress,
      isNight: false,
      celestialProgress: progress / 0.78,
    };
  }
  return {
    phase: 'noite',
    label: 'Noite',
    progress,
    isNight: true,
    celestialProgress: (progress - 0.78) / 0.22,
  };
}

/**
 * OFFLINE RULE (CRITICAL):
 * - Updates age & stage by elapsed time.
 * - Reduces ONLY hunger, cleanliness, and fun proportionally to hours offline.
 * - NEVER reduces health, NEVER causes sickness or death while offline.
 */
export function applyOfflineProgress(
  pet: PetState,
  now: number = Date.now()
): { updatedPet: PetState; summary: OfflineSummary } {
  if (pet.isDead) {
    return {
      updatedPet: pet,
      summary: { awayMs: 0, evolvedFrom: null, evolvedTo: null },
    };
  }

  const awayMs = Math.max(0, now - pet.lastUpdated);
  const awayHours = awayMs / HOUR_MS;
  const nextStage = computeStageByAge(pet.bornAt, now);
  const evolved = nextStage !== pet.stage;

  const nextHunger = clampStat(pet.hunger - awayHours * OFFLINE_DECAY_PER_HOUR.hunger);
  const nextCleanliness = clampStat(
    pet.cleanliness - awayHours * OFFLINE_DECAY_PER_HOUR.cleanliness
  );
  const nextFun = clampStat(pet.fun - awayHours * OFFLINE_DECAY_PER_HOUR.fun);

  const updatedPet: PetState = {
    ...pet,
    stage: nextStage,
    hunger: nextHunger,
    cleanliness: nextCleanliness,
    fun: nextFun,
    // Energy & health stay safe while offline (never loses health offline!)
    health: pet.health,
    lastUpdated: now,
  };

  return {
    updatedPet,
    summary: {
      awayMs,
      evolvedFrom: evolved ? pet.stage : null,
      evolvedTo: evolved ? nextStage : null,
    },
  };
}

/**
 * ONLINE RULE:
 * - All 5 bars update continuously while the app is open.
 * - Sleeping regenerates energy, slows/floors hunger/cleanliness/fun,
 *   protects health, and NEVER causes death while sleeping.
 * - When awake and hunger, cleanliness, or fun hits 0%, health begins dropping.
 * - Health <= 0% while awake marks the catfish as dead (Memorial screen).
 */
export function applyOnlineTick(pet: PetState, elapsedMs: number): PetState {
  if (pet.isDead || elapsedMs <= 0) return pet;

  const mins = elapsedMs / (60 * 1000);
  const now = pet.lastUpdated + elapsedMs;
  const nextStage = computeStageByAge(pet.bornAt, now);

  const hungerRate = pet.isSleeping
    ? ONLINE_RATE_PER_MINUTE.hungerSleeping
    : ONLINE_RATE_PER_MINUTE.hungerAwake;
  const cleanlinessRate = pet.isSleeping
    ? ONLINE_RATE_PER_MINUTE.cleanlinessSleeping
    : ONLINE_RATE_PER_MINUTE.cleanliness;
  const funRate = pet.isSleeping
    ? ONLINE_RATE_PER_MINUTE.funSleeping
    : ONLINE_RATE_PER_MINUTE.funAwake;
  const energyRate = pet.isSleeping
    ? ONLINE_RATE_PER_MINUTE.energySleeping
    : ONLINE_RATE_PER_MINUTE.energyAwake;

  const applySleepFloor = (prev: number, rawNext: number): number => {
    if (!pet.isSleeping) return clampStat(rawNext);
    const floor = Math.min(prev, 15);
    return clampStat(Math.max(floor, rawNext));
  };

  const nextHunger = applySleepFloor(pet.hunger, pet.hunger + mins * hungerRate);
  const nextCleanliness = applySleepFloor(
    pet.cleanliness,
    pet.cleanliness + mins * cleanlinessRate
  );
  const nextFun = applySleepFloor(pet.fun, pet.fun + mins * funRate);
  const nextEnergy = clampStat(pet.energy + mins * energyRate);

  let healthDelta = 0;
  if (pet.isSleeping) {
    // Sleeping never drains health and gently rests up to full health
    if (pet.health < 100) {
      healthDelta = mins * ONLINE_RATE_PER_MINUTE.healthSleepingRecovery;
    }
  } else if (nextHunger <= 0 || nextCleanliness <= 0 || nextFun <= 0) {
    healthDelta = mins * ONLINE_RATE_PER_MINUTE.healthWhenNeglected;
  } else if (nextHunger >= 65 && nextCleanliness >= 65 && nextFun >= 65 && pet.health < 100) {
    healthDelta = mins * ONLINE_RATE_PER_MINUTE.healthNaturalRecovery;
  }

  const nextHealth = pet.isSleeping
    ? Math.max(pet.health, clampStat(pet.health + healthDelta))
    : clampStat(pet.health + healthDelta);
  const isDead = !pet.isSleeping && nextHealth <= 0;

  return {
    ...pet,
    stage: nextStage,
    hunger: nextHunger,
    cleanliness: nextCleanliness,
    fun: nextFun,
    energy: nextEnergy,
    health: nextHealth,
    isSleeping: isDead ? false : pet.isSleeping,
    isDead,
    lastUpdated: now,
  };
}

export function formatDurationPt(ms: number): string {
  const totalMins = Math.max(1, Math.floor(ms / (60 * 1000)));
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours === 0) return `${mins} min`;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export function createNewPetState(
  ownerId: string,
  name: string,
  generation: number = 1,
  now: number = Date.now()
): PetState {
  return {
    ownerId,
    name: sanitizePetName(name),
    stage: 'filhote',
    hunger: 85,
    cleanliness: 92,
    fun: 82,
    energy: 92,
    health: 100,
    isSleeping: false,
    isDead: false,
    generation,
    bornAt: now,
    lastUpdated: now,
  };
}
