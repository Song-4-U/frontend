# Frontend Docs

이 디렉토리는 음색 트윈/듀엣 매칭 서비스 **프론트엔드 전용** 설계/운영 문서를 관리합니다.

## 프론트엔드 문서

- [`FRONTEND_STRUCTURE.md`](./FRONTEND_STRUCTURE.md): 폴더 구조 / 레이어 책임 / 컨벤션
- [`FRONTEND_TODO.md`](./FRONTEND_TODO.md): Phase별 To-Do 및 진행 현황

## 공용 계약 문서 (backend SSOT)

API 계약 / DB 스키마 / 파이프라인 / 환경변수는 backend 레포가 단일 진실의 원천입니다.

- [`API_CONTRACTS.md`](https://github.com/Song-4-U/backend/blob/master/docs/API_CONTRACTS.md): core-api / inference-api 주요 API 계약
- [`PIPELINE.md`](https://github.com/Song-4-U/backend/blob/master/docs/PIPELINE.md): 오디오 업로드부터 매칭 반환까지 전체 파이프라인
- [`DB_SCHEMA.md`](https://github.com/Song-4-U/backend/blob/master/docs/DB_SCHEMA.md): PostgreSQL + pgvector 스키마와 인덱스/쿼리 정책
- [`ENVIRONMENT.md`](https://github.com/Song-4-U/backend/blob/master/docs/ENVIRONMENT.md): `.env` 변수 정의 및 환경별 운영 원칙

## 업데이트 원칙

- 기능 구현/변경 시, 관련 문서를 같은 변경 단위에서 갱신합니다.
- 공용 계약(API/스키마/파이프라인/환경변수)이 바뀌면 backend 문서를 먼저 수정한 뒤 프론트엔드 코드에 반영합니다.
