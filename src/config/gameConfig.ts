/**
 * Configurações centrais de ritmo de tempo e evolução do PetBabilho.
 * Altere IN_GAME_DAY_MS para ajustar a velocidade dos dias no aquário.
 */

// 1 dia no aquário = 2 horas reais (7.200.000 ms)
export const IN_GAME_DAY_MS = 2 * 60 * 60 * 1000;

export const HOUR_MS = 60 * 60 * 1000;

// Marcos evolutivos baseados em tempo real de vida
export const STAGE_AGE_MS = {
  filhote: 0,
  jovem: 24 * HOUR_MS, // 24 horas reais (12 dias no aquário)
  adulto: 72 * HOUR_MS, // 72 horas reais (36 dias no aquário)
} as const;

// Taxas de decaimento OFFLINE por hora real (NUNCA afeta Saúde)
export const OFFLINE_DECAY_PER_HOUR = {
  hunger: 5.5,
  cleanliness: 3.8,
  fun: 4.5,
} as const;

// Taxas de atualização ONLINE por minuto real
export const ONLINE_RATE_PER_MINUTE = {
  hungerAwake: -1.4,
  hungerSleeping: -0.25,
  cleanliness: -0.9,
  cleanlinessSleeping: -0.1,
  funAwake: -1.2,
  funSleeping: -0.15,
  energyAwake: -0.85,
  energySleeping: +4.2,
  healthWhenNeglected: -1.4, // quando Fome, Limpeza ou Diversão estão em 0% (apenas acordado)
  healthNaturalRecovery: +0.35, // leve recuperação quando todas barras >= 65%
  healthSleepingRecovery: +0.25, // descanso noturno protege e recupera saúde lentamente
} as const;

// Intervalos de sincronização em segundo plano
export const ONLINE_TICK_INTERVAL_MS = 2000;
export const CLOUD_SYNC_INTERVAL_MS = 15000;
export const OFFLINE_BANNER_MIN_AWAY_MS = 5 * 60 * 1000; // 5 minutos
