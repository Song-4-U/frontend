/**
 * Mock fixture 데이터.
 *
 * `NEXT_PUBLIC_USE_MOCK_API=true` 일 때 lib/api.ts 가 사용합니다.
 * 백엔드 미완성 단계에서 프론트엔드 흐름을 단독 검증하기 위한 용도입니다.
 */

import type {
  PresignedUrlResponse,
  VoiceMatch,
  VoiceMatchResponse,
} from "@/types/api";

const NOW = () => new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);

export function createMockPresignedUrlResponse(
  contentType: string,
): PresignedUrlResponse {
  const ext = contentType.includes("webm") ? "webm" : "bin";
  return {
    upload_url: `https://mock-bucket.s3.ap-northeast-2.amazonaws.com/uploads/mock-${NOW()}.${ext}?mock=1`,
    s3_key: `uploads/mock/${NOW()}.${ext}`,
    expires_in: 900,
  };
}

const MOCK_PROFILES: Omit<VoiceMatch, "similarity">[] = [
  { id: "11111111-1111-4111-8111-111111111111", display_name: "Aria", timbre_label: "Husky", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", gender: "female", vocal_range: "soprano" },
  { id: "22222222-2222-4222-8222-222222222222", display_name: "Lull", timbre_label: "Normal", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", gender: "male", vocal_range: "tenor" },
  { id: "33333333-3333-4333-8333-333333333333", display_name: "Coda", timbre_label: "Clear", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", gender: "female", vocal_range: "alto" },
  { id: "44444444-4444-4444-8444-444444444444", display_name: "Nova", timbre_label: "Clear", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3", gender: "female", vocal_range: "soprano" },
  { id: "55555555-5555-4555-8555-555555555555", display_name: "Lowfield", timbre_label: "Husky", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3", gender: "male", vocal_range: "baritone" },
  { id: "66666666-6666-4666-8666-666666666666", display_name: "Yujin", timbre_label: "Clear", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3", gender: "female", vocal_range: "soprano" },
  { id: "77777777-7777-4777-8777-777777777777", display_name: "Daze", timbre_label: "Normal", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3", gender: "male", vocal_range: "tenor" },
  { id: "88888888-8888-4888-8888-888888888888", display_name: "Ren", timbre_label: "Husky", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3", gender: "male", vocal_range: "baritone" },
  { id: "99999999-9999-4999-8999-999999999999", display_name: "Mirae", timbre_label: "Clear", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3", gender: "female", vocal_range: "alto" },
  { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", display_name: "Sora", timbre_label: "Normal", audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3", gender: "female", vocal_range: "alto" },
];

export function createMockVoiceMatchesResponse(
  gender?: string,
  vocalRange?: string,
  topK = 10,
  saveProfile?: boolean,
): VoiceMatchResponse {
  const predictedLabel = "Husky";
  let pool = MOCK_PROFILES.filter((p) => p.timbre_label === predictedLabel);

  if (gender) {
    pool = pool.filter((p) => p.gender === gender);
  }
  if (vocalRange) {
    pool = pool.filter((p) => p.vocal_range === vocalRange);
  }

  if (pool.length === 0) {
    pool = MOCK_PROFILES;
  }

  const matches: VoiceMatch[] = pool
    .slice(0, topK)
    .map((profile, idx) => ({
      ...profile,
      similarity: Number((0.97 - idx * 0.03 - Math.random() * 0.02).toFixed(4)),
    }));

  return {
    query: {
      predicted_timbre_label: predictedLabel,
      gender,
      vocal_range: vocalRange,
      top_k: topK,
    },
    saved_profile_id: saveProfile
      ? "f89a5c54-3d73-47d4-8a3f-8f5c30960e42"
      : null,
    matches,
  };
}
