# 우천 코스 (Rainy Course)

> **비 오는 날, 세 곳이면 충분합니다.**
> AI 6곳이 함께 추천한 실내 장소로 짜는 '비 오는 날 2·3·4시간 코스'

[![OG image](public/og.png)](https://www.genrank.com/ko-kr)

**GenRank 개발·영상 공모전 2027 — 개발 트랙 출품작** (접수 2026-12-21 ~ 2027-01-11 23:59 KST)

---

## 1. 무엇을 만드는가

출발 지역과 남은 시간을 고르면 **3초 만에** 실내 3곳 코스를 짜 줍니다.

- **장소** — [GenRank.com](https://www.genrank.com/ko-kr) API v2의 **지역 질문 결과**에서 AI 서비스 6곳(Claude · Gemini · ChatGPT · 네이버 AI 브리핑 · 네이버 AI탭 · 구글 AI 개요)이 **최근 4주 동안 함께 언급한** 카페·식당·스터디카페만 고릅니다. 카드마다 "AI 6곳 중 N곳 추천 · 4주 M회 언급 · 평균 R위"와 `출처: GenRank.com` 링크가 붙습니다.
- **날씨** — [Open-Meteo](https://open-meteo.com) 무료 API(키 없음)로 시간별 **강수확률·기온**을 실시간으로 받습니다. 비가 아니어도 볼 수 있게 **‘비 오는 날 시나리오’(시뮬레이션)** 를 기본으로 두고, **‘실제 예보’** 로 바로 전환할 수 있습니다. 시뮬레이션 값은 화면 곳곳에 `시뮬레이션` 태그로 명시합니다.
- **순서** — 여섯 가지 순서를 ① 강수확률이 가장 높은 1시간을 **가장 오래 머무는 곳**이 덮도록, ② 식사는 점심·저녁 시간대에 맞도록, ③ 이동(유일하게 밖에 있는 시간)은 비가 덜 오는 쪽으로, ④ 기본 흐름(카페 → 식사 → 스터디카페)이 되도록 점수화해 가장 높은 순서를 고릅니다.
- **비 피해 다시 짜기** — 버튼 한 번으로 바뀐 강수 시간대를 반영해 순서를 다시 계산하고, 반복되지 않게 후보를 한 칸씩 옮깁니다. (시나리오 모드에서는 소나기 집중 시간대가 뒤로 밀린 상황을 가정)
- **다른 곳으로 / 대안 N곳** — 마음에 안 드는 자리는 같은 유형의 다음 후보(같은 요리 또는 다음 카페·스터디카페)로 교체.
- **저장 · 공유** — 브라우저(localStorage)에 저장, 링크 복사(조건이 URL에 담겨 같은 코스로 다시 열림), 출처 표기를 포함한 텍스트 복사.

### 공식 심사 기준 "데이터의 새 쓰임" 대응

공식 페이지가 이미 흔한 작품으로 꼽는 ① 브랜드 리포트 ② 순위표·대시보드 ③ AI 서비스별 비교 ④ API 위 챗봇·검색창을 모두 피했습니다.
「우천 코스」는 GenRank의 순위를 **보여 주지 않고**, GenRank AI 합의 장소 × 날씨(강수확률) × 시간·체류 × 이동 여유를 엮어 **"지금 내가 갈 수 있는 일정"** 이라는 새 결과물을 만듭니다. 모든 장소 카드와 하단에 `출처: GenRank.com` 표기와 해당 질문 페이지 링크가 있으며, 순위표·데이터베이스를 그대로 재판매하지 않습니다.

---

## 2. 데모 · 스크린샷

| 모바일 390px | 데스크톱 1440px |
| --- | --- |
| ![모바일](docs/screenshots/mobile_390_result.png) | ![데스크톱](docs/screenshots/desktop_1440_result.png) |

> 스크린샷은 로컬 프로덕션 빌드(`npm run build && npm start`)를 Playwright/Chromium 헤드리스로 찍은 것입니다. 전체 세트는 `docs/screenshots/`에 있습니다.

---

## 3. 아키텍처

```
┌──────────────────────────── 브라우저 (모바일 390 우선) ────────────────────────────┐
│  app/page.tsx (SSR: 첫 화면에 코스 즉시 렌더)  +  components/CourseExplorer.tsx     │
│    ├─ 조건 폼: 지역(12) · 남은 시간(2/3/4h) · 이동(도보/대중교통/자차) · 날씨 기준    │
│    ├─ 결과: 시간표 타임라인 · 강수확률 막대 · 대안/교체 · 다시 짜기 · 저장/공유        │
│    └─ fetch: /api/course, /api/weather                                           │
└──────────────────────────────────────┬───────────────────────────────────────────┘
                                       │ (서버 전용 키는 절대 브라우저로 나가지 않음)
┌──────────────────────────────────────▼───────────────────────────────────────────┐
│ Next.js 15 App Router (Node runtime)                                              │
│  ├─ lib/service.ts  buildCourse()  ← parseCourseQuery → 날씨 + 코스 생성           │
│  ├─ lib/weather.ts  getLiveForecast()  Open-Meteo (10분 fetch 캐시) / 시뮬레이션     │
│  ├─ lib/course.ts   planCourse()  합의 장소 선택 + 순서 점수화 + 체류 배분 + 대안     │
│  ├─ data/regions-sample.json  GenRank API v2 실제 응답을 가공한 주간 스냅샷(키 없음) │
│  └─ /api/genrank/[...path]  서버 프록시 + 주간 캐시 (화이트리스트 · GENRANK_API_KEY)  │
└───────────────┬───────────────────────────────────────────┬──────────────────────┘
                │ Authorization: Bearer $GENRANK_API_KEY     │ (키 없음)
      ┌─────────▼──────────────┐                  ┌─────────▼─────────────┐
      │ GenRank.com API v2     │                  │ Open-Meteo Forecast   │
      │ (매주 일 00:00 KST 갱신) │                  │ API (시간별 강수확률·기온) │
      └─────────┬──────────────┘                  └───────────────────────┘
                │ scripts/fetch-snapshot.mjs  npm run refresh:data  (주 1회)
                ▼
        data/regions-sample.json
```

### 요청 흐름

| 경로 | 하는 일 |
| --- | --- |
| `GET /` | SSR. 쿼리(`region`, `hours`, `transport`, `mode`, `seed`)를 읽어 첫 화면에 코스를 즉시 렌더. 잘못된 값은 기본값으로 보정. |
| `GET /api/course?region=ulsan&hours=3&transport=walk&mode=rain&seed=0` | 날씨(실시간/시뮬레이션) + 스냅샷으로 코스 JSON 생성. `replan=1`, `pin=0:<id>\|2:<id>`, `avoid=<id>` 지원. |
| `GET /api/weather?region=ulsan` | Open-Meteo 현재 날씨·강수확률(히어로 칩). |
| `GET /api/genrank/status` | 프록시 상태(키 설정 여부·캐시 크기·스냅샷 회차). 키 값은 노출하지 않음. |
| `GET /api/genrank/regions` 등 | **서버 전용** GenRank 프록시 + 주간 캐시. `regions`, `models`, `categories`, `categories/:key/questions`, `categories/:key/rankings`, `questions/:slug/results`, `questions/results`만 허용. `language=ko` 고정. 그 외 경로·파라미터는 400. |
| `/api/*` | 모두 `runtime = 'nodejs'`, `dynamic = 'force-dynamic'`. |

### 주간 캐시 계층

한국 지수는 **매주 일요일 00:00 KST**에만 갱신됩니다. 그래서 캐시 키를 "GenRank 주간 회차(일요일 날짜, KST)"로 잡았습니다.

1. **스냅샷(`data/regions-sample.json`)** — 키 없이도 동작하는 1차 캐시. 12개 지역 · 83개 질문 · 1,992곳 (2026-12-20 회차, 방법론 v7.2, 최근 4주 2026-11-29~2026-12-20). `npm run refresh:data`로 새 회차를 받아 커밋하면 Vercel이 자동 재배포합니다.
2. **프록시 캐시(`lib/genrank.ts`)** — 메모리 Map + Next `fetch` 데이터 캐시(`revalidate` = 다음 일요일 00:00 KST까지). 응답 헤더 `X-Cache: HIT|MISS`, `X-Genrank-Week`, `X-Genrank-Fetched-At`. `?fresh=1`로 강제 갱신.
3. **날씨 캐시** — Open-Meteo `fetch(..., { next: { revalidate: 600 } })` 10분, `replan`·`fresh` 시 `no-store`.

### 스냅샷의 합의 계산 (실데이터)

GenRank API v2 `GET /questions/{slug}/results?language=ko&region_id=...` 응답에서:

- `cells_4w.cells` — 최근 4주, AI 서비스별 언급 횟수·평균 순위 → 장소별 **`models`(언급한 AI 서비스 수)**, **`mentions`(총 언급 횟수)**, **`avgRank`(가중 평균 순위)**, **`bestRank`**, `modelIds`.
- `responses[].entities` — 이번 회차 각 AI 답변에 나온 순서 → `recentModels`, `recentRank`(참고 지표).
- 정렬: `models` 내림차순 → `mentions` 내림차순 → `avgRank` 오름차순 → 이름.
- 질문별 상위 24곳을 스냅샷에 담습니다.
- 지역별 수집 질문: `places-cafes`(카페·베이커리), `places-study-cafes`(스터디카페), `places-dining-korean/japanese/western/chinese`(한·일·양·중식) + `places-dining`(맛집).
- 일부 지역의 식당 질문은 GenRank 공개 페이지 발행 게이트가 아직 `published: false`일 수 있습니다(측정 3주차). API로 읽히는 측정값이며, 스냅샷 `gate`에 상태를 남겨 두고 화면 ‘데이터 & 방법’에 한계로 명시합니다.

### 코스 생성 알고리즘 (`lib/course.ts`)

1. **체류 시간 배분** — `총 시간 − 2 × 이동 여유`를 유형별 비중(스터디카페 > 식사 > 카페)으로 5분 단위 배분해 합계를 정확히 맞춥니다. (3시간·도보: 40/55/65분, 2시간: 카페 2곳 + 식사)
2. **순서 점수화 (6가지 순열)** —
   `score = Σ 체류×강수확률² × 0.6 + (최대 강수시간을 덮는 자리 체류×1.6×peak) − Σ 이동×(이동시간 강수확률)×2.0 − |식사 중간시각 − 식사 목표시각| × 1.5 + 흐름 보정`
   식사 목표시각은 코스가 점심(11:30–13:30)·저녁(17:30–19:30)과 겹치면 자동으로 잡힙니다.
3. **장소 선택** — 유형별 합의 순 후보에서 선택. `seed`로 다양한 조합(식사 요리 4종 순환 + 후보 순번 이동). `avoid`(교체)와 `pin`(대안 지정) 지원. 2시간 코스의 카페 2곳은 서로 겹치지 않게 선택.
4. **시뮬레이션 날씨** — `rain`(지금부터 1시간 안에 집중), `squall`(재계획용: 2~3시간 뒤 소나기) 두 프로파일. 기온은 실시간 예보를 참고하되 값 자체는 시뮬레이션임을 표시.
5. **이동** — 유형별 여유(도보 10분 · 대중교통 15분 · 자차 10분)만 잡는 **추정치**입니다. 화면·공유 텍스트·방법 안내에 추정임을 명시하고, 카드마다 네이버지도/카카오맵 **길찾기** 링크를 붙입니다.

---

## 4. 프로젝트 구조

```
rainy-course/
├─ app/
│  ├─ layout.tsx            메타데이터·OG·Pretendard CDN
│  ├─ page.tsx              SSR 첫 화면 (searchParams → buildCourse)
│  ├─ globals.css           디자인 시스템 (웜화이트/잉크/레인블루 · Pretendard)
│  ├─ icon.svg              파비콘
│  └─ api/
│     ├─ course/route.ts    코스 생성 API
│     ├─ weather/route.ts   Open-Meteo 현재 날씨 API
│     └─ genrank/[...path]/route.ts   GenRank 서버 프록시 + 주간 캐시
├─ components/
│  ├─ CourseExplorer.tsx    상태·요청·저장·공유 오케스트레이션 (client)
│  ├─ CourseForm.tsx        조건 폼 (client)
│  ├─ ResultPanel.tsx       타임라인·날씨 막대·대안·방법 안내 (client)
│  ├─ SavedPanel.tsx        저장한 코스 (client)
│  └─ icons.tsx             인라인 SVG 아이콘
├─ lib/
│  ├─ types.ts              공용 타입
│  ├─ labels.ts             AI 서비스 한국어 라벨·이동 여유·요리 라벨
│  ├─ time.ts               KST(UTC+9) 시간 유틸 · GenRank 주간 회차 계산
│  ├─ snapshot.ts           스냅샷 로더
│  ├─ weather.ts            Open-Meteo 파서 · 시뮬레이션 프로파일 · WMO 한국어
│  ├─ course.ts             코스 플래너 (점수화·선택·대안·설명 생성)
│  ├─ service.ts            쿼리 검증 + 날씨/코스 오케스트레이션
│  └─ genrank.ts            GenRank 프록시 화이트리스트 + 주간 캐시
├─ data/
│  └─ regions-sample.json   GenRank.com API v2 실제 응답 스냅샷 (키 없음, 12개 지역)
├─ scripts/
│  └─ fetch-snapshot.mjs    주간 스냅샷 갱신 스크립트 (GENRANK_API_KEY 필요)
├─ public/og.png            Open Graph 이미지 (1200×630)
├─ docs/screenshots/        로컬 검증 스크린샷
├─ .env.example             GENRANK_API_KEY= (빈 값)
├─ .gitignore               .env* 제외 (.env.example 예외)
├─ .github/workflows/refresh-snapshot.yml   (선택) 매주 일요일 스냅샷 자동 갱신
├─ SUBMISSION_DRAFT.md      공모 제출용 작품 설명 초안 + 90초 시연 영상 스크립트
└─ LICENSE                  MIT (코드)
```

---

## 5. 보안 — API 키는 서버에만

- **키는 `process.env.GENRANK_API_KEY` 로 서버(API Route / 스크립트)에서만 읽습니다.** 브라우저 번들·HTML·`data/regions-sample.json`·README·커밋 어디에도 키가 없습니다. (`NEXT_PUBLIC_` 접두사 금지)
- `.env.example`에는 빈 값만, `.gitignore`는 `.env`와 `.env.*`를 제외(`!.env.example`).
- `/api/genrank/*`는 **경로·쿼리 화이트리스트**를 통과한 요청만 GenRank로 넘깁니다. `language=ko` 고정, 그 외 언어·파라미터·경로는 400. 통과용 오픈 프록시가 아닙니다. 키가 비어 있으면 503 `GENRANK_API_KEY_NOT_CONFIGURED` 와 함께 스냅샷으로 서비스는 정상 동작합니다.
- 응답·헤더에 키를 담지 않으며, 검증 스크립트로 홈 HTML · API 응답 · 헤더에 키 문자열이 없는지 확인했습니다.

> **주의(제출 전):** 개발 중 채팅으로 입력된 키는 교체하는 것을 권장합니다. [genrank.com/api-key](https://www.genrank.com/api-key)에서 새 키를 발급해 **Vercel 환경변수**와 **GitHub Actions secret**에만 넣으세요.

---

## 6. 로컬 실행

```bash
# Node.js 20 이상 (22 권장)
npm install
npm run dev        # http://localhost:3000
# 또는 프로덕션 빌드 확인
npm run build && npm start
npm run selftest   # 키 없이 플래너 자체 점검 (108개 조합 · 760개 검사)
```

- **API 키 없이도** 첫 화면부터 모든 기능(코스·다시 짜기·대안·저장·공유·날씨)이 그대로 동작합니다. 장소는 `data/regions-sample.json` 스냅샷을 씁니다.
- 키를 연결하려면 `.env.local`에 `GENRANK_API_KEY=grk_...` 를 넣고 재시작합니다. (`.env.local`은 `.gitignore`에 의해 커밋되지 않습니다.)
  ```bash
  cp .env.example .env.local   # 파일을 열어 GENRANK_API_KEY= 뒤에 키 입력 (커밋 금지)
  ```

### 스냅샷 갱신 (주 1회 · 새 GenRank 회차)

한국 지수는 일요일 00:00 KST에 갱신됩니다. 새 회차가 나오면:

```bash
GENRANK_API_KEY=grk_... npm run refresh:data                      # 12개 지역 전체
GENRANK_API_KEY=grk_... node scripts/fetch-snapshot.mjs --only ulsan,busan-seomyeon,changwon   # 일부만
```

- 호출 수: 지역 1곳당 10회(질문 목록 3 + 결과 7). 12개 지역 = 약 120회 → 해커톤 키(하루 1,000회)로 한 번에 가능하고, 무료 키(하루 100회)는 `--only`로 나눠 실행하세요.
- 스크립트는 `X-RateLimit-*` / `Retry-After` 헤더를 보고 분당 한도를 스스로 지켜 대기합니다.
- 결과 JSON에는 키가 기록되지 않습니다. `meta`에 회차·방법론·기간·생성 시각·면책이 들어갑니다.

---

## 7. 배포 가이드 (GitHub 공개 저장소 → Vercel)

### 7-1. GitHub 공개 저장소

이 폴더는 `node_modules`·`.next`·`.env*`가 제외된 상태로 커밋할 수 있게 준비돼 있습니다.

```bash
cd rainy-course
git init -b main && git add . && git commit -m "feat: 우천 코스 v1 — GenRank × Open-Meteo 비 오는 날 코스"
gh repo create rainy-course --public --source=. --remote=origin --push --description "우천 코스 — AI 6곳이 함께 추천한 비 오는 날 실내 3곳 코스 (GenRank 공개 API v2 × Open-Meteo)"
# 또는 GitHub 웹에서 새 공개 저장소를 만든 뒤:
git remote add origin https://github.com/<your-id>/rainy-course.git && git push -u origin main
```

커밋 전 확인:

```bash
git status --ignored --short | head      # .env / .env.local 이 Ignored 로 보여야 함
grep -r "grk_" --exclude-dir=node_modules --exclude-dir=.next .   # 결과 없음이어야 함
```

### 7-2. Vercel 배포 (1-클릭 또는 CLI)

**웹 대시보드:** https://vercel.com/new → GitHub 저장소 `rainy-course` Import →
- Framework Preset: **Next.js** (자동 감지)
- Root Directory: 저장소 루트
- Environment Variables: `GENRANK_API_KEY` = 새 키 (Production · Preview · Development, *Sensitive* 권장) — **지금은 비워 두어도 스냅샷으로 바로 동작**
- Deploy 클릭 → `https://<project>.vercel.app` 발급

**CLI:**

```bash
npm i -g vercel
vercel login
vercel link                       # 프로젝트 생성
vercel env add GENRANK_API_KEY    # 값 입력 (또는 대시보드에서)
vercel --prod                     # 프로덕션 배포
```

- 배포 후 `metadataBase`, OG URL(`/og.png`), `README`의 스크린샷 경로를 실제 도메인에 맞추면 됩니다.
- (선택) `vercel git connect` 후 GitHub 연동 시 `main` push마다 자동 배포 → `npm run refresh:data` 커밋이 곧 주간 갱신이 됩니다.
- (선택) **GitHub Actions 자동 갱신** — 저장소 Settings → Secrets and variables → Actions에 `GENRANK_API_KEY` 추가. `.github/workflows/refresh-snapshot.yml` 이 매주 일요일 00:30 KST(= 토요일 15:30 UTC)에 스냅샷을 갱신·커밋합니다.
- API 키를 나중에 교체할 때는 Vercel → Settings → Environment Variables에서 수정 후 Redeploy.

### 7-3. 배포 후 확인 체크리스트

- [ ] `https://<domain>/?region=ulsan&hours=3&transport=walk&mode=rain&seed=0` 첫 화면에 코스 3곳이 보임
- [ ] 카드마다 `출처: GenRank.com` 링크(질문 페이지)가 열림
- [ ] ‘오늘 실제 예보로 보기’ 전환 시 Open-Meteo 값 표시, ‘비 피해 다시 짜기’ 시 순서·장소 변경
- [ ] 모바일 390px에서 가로 스크롤 없음
- [ ] `/api/genrank/status` → `liveKeyConfigured: true` (키 설정 시), 응답 어디에도 키 없음
- [ ] OG 미리보기(`/og.png`) 정상

---

## 8. 검증 요약

로컬 프로덕션 빌드(`next build && next start`) 대상으로 수행했습니다.

| 항목 | 결과 |
| --- | --- |
| `npm run build` (Next.js 15.5, TypeScript strict) | ✅ 성공 — 정적 페이지 4 + 동적 라우트 4 |
| Playwright/Chromium 390×844 (mobile) · 1440×950 (desktop) | ✅ 스크린샷 `docs/screenshots/` |
| 레이아웃 | ✅ 가로 넘침 0건 (`scrollWidth == innerWidth`, 390/1440) |
| 콘솔 에러 · page error · 실패 요청 | ✅ **0 / 0 / 0** (모바일·데스크톱 모두) |
| 인터랙션 (다시 짜기 · 대안 보기/선택 · 다른 곳으로 · 실제 예보 전환 · 저장 · 링크/텍스트 복사 · 지역/시간/이동 변경 · 조건부 방법 열기) | ✅ 전 단계 통과 |
| API·보안 자동 검증 (37개 체크, 키 연결 시) | ✅ 37/37 — 잘못된 입력 400, 프록시 화이트리스트 차단, 캐시 HIT/MISS, 키 미노출 |
| API 자동 검증 (키 없는 환경, 23개 체크) | ✅ 23/23 — 프록시 503 `GENRANK_API_KEY_NOT_CONFIGURED`, 스냅샷으로 코스·날씨 정상 |
| 플래너 자체 점검 (`npm run selftest`) | ✅ 108개 조합(12지역×2·3·4h×3이동) · 760개 검사 통과 |
| SSR 쿼리 반영 · 잘못된 쿼리 보정 | ✅ |
| 브라우저 번들 키 미포함 | ✅ (`grep grk_` 결과 없음) |

세부 내역은 `deliverables/genrank-rainy-course/VERIFICATION.md` 참고.

---

## 9. 데이터 출처 · 이용 규칙 · 한계

- **장소 데이터** — [GenRank.com](https://www.genrank.com/ko-kr) API v2 (`https://www.genrank.com/api/v2/docs.md`). GenRank.com이 AI 서비스 6곳에 지역 질문을 던져 받은 답변을 집계한 한국 지수(2026-12-20 회차, 방법론 v7.2)를 가공한 스냅샷을 사용합니다. **화면에 `출처: GenRank.com` 표기와 해당 질문 페이지 링크를 표시**하며, 순위표·데이터베이스를 그대로 재판매하지 않습니다. 받은 데이터의 보관(캐시)은 GenRank.com 이용 규칙이 허용하는 범위에서 사용합니다.
- **날씨** — [Open-Meteo](https://open-meteo.com) 무료 Forecast API (키 없음, 비상업 용도 약관). WMO 코드를 한국어로 옮겨 표시합니다.
- **이동 시간** — 실제 경로 탐색이 아닌 유형별 여유(도보 10 · 대중교통 15 · 자차 10분) **추정치**입니다. 길찾기 링크로 실제 경로를 확인하세요.
- **한계** — GenRank 지수는 AI 추천 집계이므로 실제 영업시간·휴무·혼잡도를 보장하지 않습니다. ‘비 오는 날 시나리오’는 실제 예보가 아닌 가정값입니다. 일부 지역의 식당 질문은 GenRank 공개 페이지 발행 전 측정 회차일 수 있습니다.
- **미니앱·‘우천 코스’는 GenRank.com과 별개로 제작된 공모 출품작입니다.**

---

## 10. AI 코딩 도구 활용 명시 (공모 규정)

공식 규정에 따라 솔직히 밝힙니다.

- **사용 도구** — Pickle의 AI 코딩 에이전트(Claude 기반): 코드 생성·리팩터링, 로컬 빌드/테스트 실행, 스크린샷 검증, 문서 초안 작성.
- **사람이 한 일** — 문제 정의(“비 오는 날 실내 3곳 코스”), GenRank API 키 발급·확인, 최종 검토·배포·제출·시연 촬영.
- **외부 코드** — 오픈소스 프레임워크(Next.js, React, TypeScript)와 공개 API(GenRank.com, Open-Meteo)만 사용했습니다. 생성된 장소명·평점·순위는 **하나도 지어내지 않았고** 모두 GenRank.com API v2 실제 응답에서 나온 값입니다.

---

## 11. 라이선스

- 코드: [MIT](LICENSE)
- 데이터: GenRank.com API 데이터(출처 표기 필수) · Open-Meteo 데이터(각 서비스 약관)
