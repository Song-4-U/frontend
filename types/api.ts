/**
 * core-api / inference-api 의 요청/응답 타입.
 *
 * 단일 진실의 원천:
 * - Song-4-U/backend → docs/API_CONTRACTS.md
 *
 * 작성 규칙:
 * - 백엔드 응답 필드명을 그대로 (snake_case) 유지합니다.
 * - 변환은 hook/UI 레이어에서 처리합니다.
 * - 런타임 코드는 작성하지 않습니다 (타입 only).
 */

// =====================================================
// core-api: POST /uploads/presigned-url
// =====================================================

export interface PresignedUrlRequest {
  content_type: string;
}

export interface PresignedUrlResponse {
  upload_url: string;
  s3_key: string;
  expires_in: number;
}

// =====================================================
// core-api: POST /matches/by-voice
// =====================================================

export interface VoiceMatchRequest {
  s3_key: string;
  /** 프로필 등록 시 표시 이름. `save_profile=true` 면 필수 */
  display_name?: string;
  /** 이번 녹음을 매칭 풀에 프로필로 저장할지 동의 여부 (기본 false) */
  save_profile?: boolean;
  gender?: string;
  vocal_range?: string;
  top_k?: number;
}

export interface VoiceMatch {
  id: string;
  display_name: string;
  timbre_label: string;
  gender?: string | null;
  vocal_range?: string | null;
  /** 상대 프로필의 녹음 재생용 URL (옵션) */
  audio_url?: string | null;
  similarity: number;
}

export interface VoiceMatchResponse {
  query: {
    predicted_timbre_label: string;
    gender?: string;
    vocal_range?: string;
    top_k: number;
  };
  /** `save_profile=true` 로 새로 등록된 프로필 id. 저장하지 않았으면 null */
  saved_profile_id: string | null;
  matches: VoiceMatch[];
}

// =====================================================
// inference-api: POST /embed (참고용)
// =====================================================

export interface EmbedRequestByS3Key {
  bucket: string;
  key: string;
}

export interface EmbedRequestByPresignedUrl {
  presigned_get_url: string;
}

export type EmbedRequest = EmbedRequestByS3Key | EmbedRequestByPresignedUrl;

export interface EmbedResponse {
  /** 항상 길이 512인 float 배열 */
  embedding: number[];
}

// =====================================================
// 공통 에러 응답
// =====================================================

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    request_id?: string;
  };
}
