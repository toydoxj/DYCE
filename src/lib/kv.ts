import { Redis } from "@upstash/redis";

// KV 캐시 키 상수
export const CACHE_KEYS = {
  // Project 스키마가 바뀌면 키 버전을 올린다. 구 키는 TTL로 자연 소멸하므로
  // 수동 무효화 없이 새 스키마로 갈아탈 수 있다. v2: description 필드 추가
  ALL_PROJECTS: "projects:all:v2",
  FILTER_OPTIONS: "projects:filter-options",
  LAST_SYNC: "projects:last-sync",
  // 실적 카드 사진 유무 판정표 (해시: 프로젝트 id → {has, at}). TTL 없음 —
  // 확인이 한동안 멈춰도 판정이 사라져 사진 카드가 낮은 카드로 바뀌지 않게
  IMAGE_PRESENCE: "projects:image-presence:v1",
  // 사진 유무 확인을 시도한 시각 (해시: 프로젝트 id → ISO 시각). 판정과 따로 둔다 — TTL 없음
  IMAGE_ATTEMPTS: "projects:image-attempt:v1",
  // 사진 유무 확인 차례의 잠금 (동시에 한 차례만, 간격 제한 겸용)
  IMAGE_SWEEP_LOCK: "projects:image-sweep:lock",
} as const;

// TTL (초)
export const CACHE_TTL = {
  PROJECTS: 60 * 60 * 24, // 24시간
  FILTER_OPTIONS: 60 * 60 * 24 * 7, // 7일
} as const;

// Lazy 초기화 (빌드 시 환경변수 부재로 인한 에러 방지)
let redis: Redis | null = null;
let redisChecked = false;

function getRedis(): Redis | null {
  if (redisChecked) return redis;
  redisChecked = true;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) return null;

  redis = new Redis({ url, token });
  return redis;
}

// KV 사용 가능 여부
export function isKvConfigured(): boolean {
  return getRedis() !== null;
}

// KV에서 값 조회 (미설정 시 null)
export async function kvGet<T>(key: string): Promise<T | null> {
  const client = getRedis();
  if (!client) return null;
  try {
    return await client.get<T>(key);
  } catch (error) {
    console.error(`KV GET 실패 [${key}]:`, error);
    return null;
  }
}

// KV에 값 저장 (미설정 시 무시)
export async function kvSet<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
  const client = getRedis();
  if (!client) return;
  try {
    if (ttlSeconds) {
      await client.set(key, value, { ex: ttlSeconds });
    } else {
      await client.set(key, value);
    }
  } catch (error) {
    console.error(`KV SET 실패 [${key}]:`, error);
  }
}

// 해시 전체 조회. 미설정이면 null, 조회 실패는 예외로 던진다
// (kvGet 처럼 실패를 null 로 바꾸면 "비어 있음"과 "못 읽음"을 가를 수 없다)
export async function kvHashGetAll(key: string): Promise<Record<string, unknown> | null> {
  const client = getRedis();
  if (!client) return null;
  const value = await client.hgetall<Record<string, unknown>>(key);
  return value ?? {};
}

// 해시 한 칸 저장 (다른 칸은 건드리지 않음). 미설정이면 무시, 실패는 로그만 남긴다
export async function kvHashSet<T>(key: string, field: string, value: T): Promise<void> {
  const client = getRedis();
  if (!client) return;
  try {
    await client.hset(key, { [field]: value });
  } catch (error) {
    console.error(`KV HSET 실패 [${key}]:`, error);
  }
}

// 키가 없을 때만 저장하고 만료를 건다. 잡았으면 true. 미설정·실패면 false
export async function kvSetIfAbsent(key: string, value: string, ttlSeconds: number): Promise<boolean> {
  const client = getRedis();
  if (!client) return false;
  try {
    const result = await client.set(key, value, { nx: true, ex: ttlSeconds });
    return result === "OK";
  } catch (error) {
    console.error(`KV SET NX 실패 [${key}]:`, error);
    return false;
  }
}
