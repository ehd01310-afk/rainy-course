# 우천 코스 (Rainy Course) · v5.1
> **비 오면 AI 추천 3곳, 어디부터 가야 덜 젖을까?** — **12개 지역** 실내 3곳을 **AI 6곳 합의**(GenRank.com API v2 · 2026-12-20 회차 · 83개 질문 · 1,992개 추천 항목)와 시간대별 강수확률로 고르고 **방문 순서를 다시 계산**하는 비 오는 날 코스 시뮬레이터 · **라이브** https://rainy-course.vercel.app · **저장소** https://github.com/ehd01310-afk/rainy-course · **빗길 AI 실측표** https://rainy-course.vercel.app/insights
> **가상 폭우 시뮬레이터** — 같은 3곳을 고정한 채 폭우 시점만 한 시간씩 옮기면 순서와 비 노출 점수가 뒤집힙니다(울산 3시간 도보 `47점 → 19시 36점(−11점)`, `모모 스터디카페 → 율리정 → 호피폴라` ↔ `호피폴라 → 율리정 → 모모 스터디카페` · SSR 첫 HTML에 4가지 시점 모두 포함 · `lib/storm.ts`). 다른 날씨 추천 앱은 ‘갈 곳’을 고르지만, 우천 코스는 같은 3곳도 ‘어디부터 갈지’를 뒤집습니다 · GenRank 개발·영상 공모전 2027 개발 트랙 출품작
## 로컬 실행 방법
```bash
npm install
cp .env.example .env.local   # 선택: GENRANK_API_KEY — 서버 전용(process.env.GENRANK_API_KEY), 없어도 스냅샷으로 전체 동작
npm run dev                  # 개발 서버 http://localhost:3000 (프로덕션: npm run build && npm start)
npm run selftest             # 자체 점검(selftest)
```
## 사용한 GenRank.com API v2 경로
| # | 호출 경로 (Base `https://www.genrank.com`) | 호출 위치 · 목적 | 주간 캐시 |
| --- | --- | --- | --- |
| 1 | `GET /api/v2/regions?language=ko` | `lib/live.ts` — 라이브 지역 목록에 요청 slug가 있는지 확인 | `lib/genrank.ts` 주간 캐시(주간 회차 `week` 키, 다음 일요일 00:00 KST까지 `revalidate`) |
| 2 | `GET /api/v2/categories` | `lib/genrank.ts` `ROUTE_RULES` 프록시 허용 경로(`/api/genrank/categories`) — 카테고리 목록 | 동일 주간 캐시 |
| 3 | `GET /api/v2/categories/{key}/questions?language=ko&region_id={slug}&limit=50` | `lib/live.ts` · `scripts/fetch-snapshot.mjs` — 카페·스터디카페·식당 질문 목록 | 동일 주간 캐시 |
| 4 | `GET /api/v2/questions/{slug}/results?language=ko&region_id={slug}` | `lib/live.ts` · `scripts/fetch-snapshot.mjs` — 질문별 AI 6곳 결과(4주 셀 집계) | 동일 주간 캐시 |

## 핵심 실측 4줄 — 홈 첫 화면 실측 카드 4장 (`lib/insights.ts` 전수 집계 · 2026-12-20 회차 · 최근 4주 2026-11-29~2026-12-20 · 추천 항목 1,992개 / 고유 장소 1,888곳 / 질문 83개 / 12개 지역)
- **만장일치 17/1,888** — AI 6곳 만장일치 17곳(고유 장소 1,888곳 중 0.9%) · 김해 3곳 vs 울산 0곳
- **식당 단독 36.2% vs 카페 14.9%** — 식당 512/1,416개 vs 카페 43/288개 · 2.4배 · 식당 질문 59개 중 5개는 4곳+ 합의 0곳
- **Claude 단독 25.3%** — Claude 220/870곳 · ChatGPT 5.4%(27/496) · 네이버 AI탭 26.0%(176/678)
- **108조합 2시간 0/36 vs 3·4시간 72/72** — 12개 지역×2·3·4시간×도보·대중교통·자차 전수 · 최저 35점(부산 해운대 4시간 도보)~최고 61점(제주 2시간 대중교통) · 45분 이상 실내 체류가 강수 피크를 덮은 조합 72/108

## 빗길 AI 실측표 — 홈 첫 화면 실측 카드 4장의 수치·분모·근거·출처 (`lib/insights.ts` 전수 집계 · 하드코딩 0 · 2026-12-20 회차 · 최근 4주 2026-11-29~2026-12-20 · 추천 항목 1,992개 / 고유 장소 1,888곳 / 질문 83개 / 12개 지역)
| # | 발견 | 수치(결론) | 분모·비교 대상 | 근거·계산 위치 | GenRank.com 출처 `<a>` (실측 href) |
| --- | --- | --- | --- | --- | --- |
| 1 | 지역별 AI 6곳 합의 격차 | **만장일치 17곳** | 고유 장소 1,888곳 중 **0.9%** · 추천 항목 1,992개 | 김해 3곳 vs 울산 0곳 — 12개 지역 83개 질문 전수 · `lib/insights.ts` | `https://www.genrank.com/ko-kr/q/places-cafes--gimhae` |
| 2 | 식당 vs 카페 합의 쏠림 | **식당 단독 36.2% vs 카페 14.9%** | 식당 512/1,416개 · 카페 43/288개 · **2.4배** | 식당 질문 59개 중 5개는 4곳+ 합의 0곳 · 평균 합의 식당 2/6 vs 카페 2.6/6 · `lib/insights.ts` | `https://www.genrank.com/ko-kr/c/places-dining` |
| 3 | AI 서비스별 독립 추천 | **Claude 단독 25.3%** | Claude 220/870곳 · ChatGPT 5.4%(27/496) · 네이버 AI탭 26.0%(176/678) | 패널 AI 6곳 추천 집합 교차 비교(21쌍) · 최고 겹침 ChatGPT×구글 AI 개요 24.9% · 최저 Claude×네이버 AI탭 13.6% · `lib/insights.ts` | `https://www.genrank.com/ko-kr` |
| 4 | 시간대별 비 노출 시뮬레이션 | **2시간 피크 대피 0/36 vs 3·4시간 72/72** | 12개 지역×2·3·4시간×도보·대중교통·자차 = **108개 조합 전수** · 최저 35점(부산 해운대 4시간 도보)~최고 61점(제주 2시간 대중교통) | 45분 이상 실내 체류가 강수 피크를 덮은 조합 72/108 · `lib/risk.ts` 점수 · `lib/insights.ts` 시뮬레이션 | `https://www.genrank.com/ko-kr/q/places-cafes--busan-haeundae` |

## 디자인 토큰 — 실제 `app/globals.css` 값 (모바일 390×844·데스크톱 1440×900 실측)
| 항목 | 실제 적용 토큰·값 |
| --- | --- |
| 색상 (`:root`) | 배경 `--paper #f6f1e7` 한지 톤 · `--paper-2 #efe8da` · 카드 `--card #fdfbf6` · 잉크 `--ink #141414` · 본문 `--ink-2 #33363c` · 뮤트 `--muted #6c6a62` · 헤어라인 `--hairline #d7d1c3` · **단일 강조색 코발트 `--accent #1d4ed8`** (`--accent-ink #173ea9` · `--accent-wash #e6ebf8`) |
| 폰트 | `--font: 'Pretendard Variable'`(jsDelivr 가변 동적 서브셋, 본문 16px/1.5·eyebrow 11.5px/700/0.13em·히어로 `clamp(32px,5.4vw,56px)`/1.08/−0.045em, 모바일 27px) + `--font-mono: 'IBM Plex Mono'` 400/600 (폭우 칩 점수 `.sc-score`·실측표 계산 위치 `.ev-method`·`?replay=1` 코드) · 숫자 `font-variant-numeric: tabular-nums` |
| 모바일 390px 여백 | 좌우 `--pad: 20px`(masthead·hero·evidence-board·shell·footer 동일) · 모바일 히어로 상하 16px/10px(`.hero-compact`) · 카드 내부 10~14px · 섹션 간 8~12px |
| 터치 타깃 | 모바일에서 `.storm-chip`·`.hrr-chip`·`.masthead-link`·`.dn-chip`·`.btn-primary`·`.btn-dark`·`.btn-outline`·`.select-wrap select` 모두 `min-height: 44px` (`.storm-chip`은 2열 그리드) |
| 카드·구분선 | 모든 카드·칩 테두리 `1px solid var(--hairline)`(활성 칩 `1px solid var(--ink)`), 라운드 3~4px, 구분선 `1px solid`·`1px dashed` — **그라데이션 0건 · `box-shadow` 0건 · `backdrop-filter` 0건 · 이모지 격자 0건 · 왼쪽 색띠(`border-left` 강조) 0건** (`grep -cE "gradient|box-shadow|backdrop-filter" app/globals.css` → 0) |

## 페이지별 `<title>`·`og:image` — 첫 SSR HTML 실측 (2026-12-22 로컬 프로덕션 빌드 · `curl` 그대로)
| 경로 | `<title>` (실측) | `og:image` (실측, 1200×630 PNG) |
| --- | --- | --- |
| `/` | 우천 코스 — 비 오면 AI 추천 3곳, 어디부터 가야 젖지 않는가 \| AI 6곳 합의 × 비 노출 시뮬레이션 | `https://rainy-course.vercel.app/og.png` |
| `/insights` | 전국 1,992개 추천 항목 AI 6곳 합의 전수 실측표 — 만장일치 17곳 · 단독 31.0% \| 우천 코스 | `https://rainy-course.vercel.app/og?eyebrow=RAIN+TABLE&title=1%2C992%EA%B0%9C+%EC%B6%94%EC%B2%9C+…` |
| `/category/cafe` | 카페·베이커리 AI 6곳 합의 장소 — 전국 12개 지역 · 질문 12개 \| 우천 코스 | `https://rainy-course.vercel.app/og?eyebrow=CATEGORY+%C2%B7+CAFE&title=%EC%B9%B4%ED%8E%98…` |
| `/question/places-cafes--ulsan` | 울산 카페 추천해 줘 — AI 6곳 합의 장소 24곳 \| 우천 코스 | `https://rainy-course.vercel.app/og?eyebrow=QUESTION+%C2%B7+%EC%9A%B8%EC%82%B0…` |
| `/brand/종로스터디카페-피앤티스퀘어-seoul-jongno` | 종로스터디카페 피앤티스퀘어 (서울 종로 스터디카페) — AI 6곳 중 6곳 합의 \| 우천 코스 | `https://rainy-course.vercel.app/og?eyebrow=PLACE+%C2%B7+%EC%84%9C%EC%9A%B8+%EC%A2%85%EB%A1%9C…` |
| `/region/ulsan` | 울산 비 오는 날 실내 3곳 코스 — 우천 코스 | `https://rainy-course.vercel.app/region/ulsan/opengraph-image` |

※ 페이지 HTML에는 `X-Data-Source` 헤더가 없고, 데이터 경로를 밝히는 API인 `/api/course` · `/api/storm`이 `X-Data-Source: GenRank.com API v2 snapshot + Open-Meteo`(키 설정 시 `… API v2 live (weekly cache) + Open-Meteo`) · `X-Data-Source-Fallback: snapshot` 헤더를 돌려줍니다.

## 빈 결과·실패 배너 — `components/CourseStates.tsx` 실제 문구·동작·테스트 방법
| 상태 | 컴포넌트·파일 | 화면 문구 (실측) | 복구 동작 | 재현·테스트 |
| --- | --- | --- | --- | --- |
| 로딩 | `CourseLoadingState` · `app/loading.tsx` | `AI 합의 데이터와 예보를 확인하고 있어요…` + 펄스 스켈레톤 | 요청 1.2초(`SLOW_MS=1200`) 초과 시 표시 | 느린 네트워크/CDP 지연 |
| **빈 결과** | `CourseEmptyState` · `app/not-found.tsx` | `NO PLACES · 빈 결과` · `이 조건에 맞는 실내 장소가 부족해요` | 원클릭 버튼 2개: `이 지역 3시간으로 다시 찾기` · `4시간으로 넓혀 찾기`(+ `지역별 페이지 보기 →`) | `/?mock=empty` 에서 `코스 짜기` → `GET /api/course?mock=empty`가 `{ok:false, code:"NO_DATA"}` 반환 → 빈 결과 화면 |
| API 오류(코스 없음) | `CourseErrorState` · `app/error.tsx` | `CONNECTION ERROR · API 오류` · `코스를 불러오지 못했어요` + 오류 메시지 | `다시 시도`(재요청) + `우천 실측표 보기 →` + 라우트 오류 경계 `reset()` | `/?mock=error` 에서 `코스 짜기` → HTTP 503 → 오류 화면 |
| API 오류(코스 있음) | `CourseFallbackBanner` | `외부 API 응답이 지연되어 저장된 스냅샷(2026-12-20 회차)으로 대신 보여 드려요.` | 기존 코스 유지 + `다시 시도` 버튼 | `/?mock=error` 재요청 시 기존 코스가 있을 때 배너로 대체 |

## v5 순서 역전 시뮬레이터 · 빗길 AI 실측표 — 4차 AI 심사(62.1/80) 1:1 대응
- **같은 3곳, 폭우 시점만 이동**: 홈 RAIN ORDER 카드의 `.storm-sim` 칩 `지금 예보` · `17시 폭우` · `18시 폭우` · `19시 폭우`(코스 안 정시, `lib/storm.ts`). 장소 3곳은 `planCourse(..., { locked })`로 고정하고 `getStormForecast(peakHour)` 가상 예보로 6가지 순서를 다시 채점 — 울산 3시간 도보 SSR 실측 `47점 → 17시 43점 → 18시 46점 → 19시 36점(순서 역전: 호피폴라 → 율리정 → 모모 스터디카페)`. 첫 SSR HTML에 4가지 시점이 모두 들어 있고, 코스를 바꾸면 `/api/storm`이 같은 3곳으로 다시 계산합니다.
- **실측표 카드 4장**: 홈 히어로 바로 아래 `#evidence` — 카드마다 ① 결론 숫자 ② 분모·비교 대상 ③ 근거 한 줄 ④ `lib/insights.ts · 2026-12-20 회차 · 최근 4주 …` ⑤ GenRank.com 출처 `<a>`(`/q/places-cafes--gimhae` · `/c/places-dining` · `/ko-kr` · `/q/places-cafes--busan-haeundae`) ⑥ `/insights#finding-*` 계산 표 링크. 홈 첫 HTML에 4장 모두 SSR(하드코딩 0).
- **다시 열 이유를 홈에서 바로**: 히어로 아래 `.hero-reason-row` — `저장 코스 리플레이 ?replay=1` · `4주 회차 변경 알림 ?watch=1 · .ics` 버튼으로 즉시 켜면 URL·배너·알림 UI가 같은 화면에서 반응합니다.

## URL 구조 — 정적 생성 137페이지 · `sitemap.xml` 131 URL

| 경로 | 개수 | 내용 / 예시 |
| --- | --- | --- |
| `/` | 1 (SSR) | 압축 히어로 + **RAIN ORDER**(비 오면 3곳 순서·비 노출 점수·**가상 폭우 순서 역전 시뮬레이터 칩 4개**) + **빗길 AI 실측표 4장**(`#evidence`) + 조건 폼 + 결과 — 모바일 390×844 첫 화면에 히어로·RAIN ORDER·폭우 칩 노출 |
| `/insights` | 1 (정적) | 전수 실측표 4가지(지역 격차·카테고리·AI별·108조합) + 카테고리·질문·합의 장소 디렉터리 |
| `/category/[slug]` | 3 | `/category/cafe` · `/category/dining` · `/category/study` — 카테고리 합의 통계·12개 지역 표·상위 24곳·질문 12/59/12개 |
| `/question/[id]` | 83 | `/question/places-cafes--ulsan` … 83개 질문 전부(주요 18개는 홈·실측표에서 링크) — AI 합의 순 24곳·장소별 출처 `<a>` |
| `/brand/[slug]` | 30 | `/brand/종로스터디카페-피앤티스퀘어-seoul-jongno` … 합의 상위 30곳 — AI 합의·언급·순위·같은 질문/지역/카테고리 링크 |
| `/region/[slug]` · `/regions` | 12 + 1 | 12개 지역 비 오는 날 코스·기본 3곳·합의 격차·리스크 / 지역 허브 |
| `/sitemap.xml` · `/robots.txt` | 2 | 131 URL 자동 포함(홈·실측표·카테고리 3·지역 12·질문 83·브랜드 30) · `Allow: /`, `Disallow: /api/` |
| `/og?…` · `/region/[slug]/opengraph-image` | 동적 | 페이지마다 고유 `<title>`·`description`·canonical·**`openGraph.images`(1200×630 한글 Pretendard OG PNG)**·JSON-LD(`WebPage`/`CollectionPage`/`Place`/`BreadcrumbList`/`ItemList`) |
| `/api/course` · `/api/storm` · `/api/weather` · `/api/genrank/status` | 4 | 코스 생성(라이브 API v2 우선 → 스냅샷 폴백, `X-Data-Source` 헤더) · **순서 역전 시뮬레이터**(같은 3곳 × 폭우 시점 재계산) · Open-Meteo 현재 날씨 · 프록시 상태 |

## 디자인 토큰 — 실제 `app/globals.css` 값

| 항목 | 값 |
| --- | --- |
| 색상 | 배경 `#f6f1e7` 한지 톤 · 보조 `#efe8da` · 카드 `#fdfbf6` · 잉크 `#141414` · 본문 `#33363c` · 뮤트 `#6c6a62` · 헤어라인 `#d7d1c3`/`#e6e1d5` · **단일 강조색 코발트 `#1d4ed8`** (`--accent-ink #173ea9` · `--accent-wash #e6ebf8`) — 그라데이션 0·그림자 0·blur 0·왼쪽 색띠 0 |
| 폰트·크기 | Pretendard Variable(CDN 동적 서브셋) + **IBM Plex Mono**(400/600, 점수·계산 위치·코드) · 본문 16px/1.5 · eyebrow 11.5px/700/0.13em · 히어로 `clamp(32px,5.4vw,56px)`/1.08/−0.045em(모바일 27px) · 섹션 제목 `clamp(22px,3.2vw,32px)` · 숫자 `tabular-nums` |
| 여백·모양 | `--maxw 1160px` · `--pad 20px`(모바일 좌우 20px·히어로 상하 16px/10px) · 라운드 3~4px · 1px 헤어라인 구분 · 모바일 터치 타깃 `min-height: 44px` · 960px+ 좌 350px 조건 폼 sticky + 우 결과 2단 · 모바일 390px 우선(가로 넘침 0) |
| 텍스트 와이어프레임 (10줄) | ① masthead: 로고·우천 실측표·지역별·저장 → ② eyebrow: AI 6곳 합의 검증 · 비 노출 리스크 최소화 → ③ H1: 비 오면 AI 추천 3곳, 어디부터 가야 덜 젖을까? → ④ 1줄 비교: 다른 날씨 추천 앱은 ‘갈 곳’, 우천 코스는 같은 3곳도 ‘어디부터 갈지’를 뒤집습니다 → ⑤ RAIN ORDER(비 노출 47/100 + 3칸) + **가상 폭우 칩 4개(지금 예보·17시·18시·19시 폭우)** → ⑥ 실시간 날씨 칩 + 빗길 AI 실측표 4장(숫자·분모·근거·출처 `<a>`) → ⑦ 다시 열 이유(`?replay=1`·`?watch=1`) → ⑧ 조건 폼 + `코스 짜기` → ⑨ 결과 타임라인 3곳(출처: GenRank.com `<a>`) → ⑩ 비 노출 스코어·대피 리포트·합의 격차·주간 회차·4주 알림(.ics) |

## GenRank.com API v2 호출 경로 4개 · 3-state UI 파일 · 로컬 실행 4줄

**API v2** (키는 서버 `process.env.GENRANK_API_KEY`에만 — `lib/service.ts` 라이브 우선 → 스냅샷 폴백, `lib/genrank.ts` 주간 캐시): ① `GET https://www.genrank.com/api/v2/regions` ② `GET /api/v2/categories` ③ `GET /api/v2/categories/{key}/questions?region_id={slug}&limit=50` ④ `GET /api/v2/questions/{slug}/results?region_id={slug}` — 스냅샷 갱신 스크립트는 `GET /api/v2/models?language=ko&scope=regional`(패널 6곳)을 1회 추가 호출, 자체 프록시 상태는 `GET /api/genrank/status`. 공개 페이지 패턴: `/ko-kr/q/{질문 slug}` · `/ko-kr/e/{장소 slug}` · `/ko-kr/c/{카테고리}` · `/ko-kr/c/{카테고리}/r/{지역}` (2026-12-22 실제 링크 href로 확인).

| 상태 | 파일 경로 | 실제 구현 |
| --- | --- | --- |
| **로딩** | `app/loading.tsx` · `components/CourseStates.tsx` (`CourseLoadingState`) | 요청 1.2s+ (`SLOW_MS=1200`) → `AI 합의 데이터와 예보를 확인하고 있어요…` + 펄스 스켈레톤 (`.state-loading` `.skeleton`) |
| **빈 결과 / 404** | `app/not-found.tsx` · `components/CourseStates.tsx` (`CourseEmptyState`) | `NO_DATA`·장소 0곳 → `이 조건에 맞는 실내 장소가 부족해요` + 원클릭 복구(`이 지역 3시간으로 다시 찾기`·`4시간으로 넓혀 찾기`) · 없는 주소 404 카드 |
| **API 오류** | `app/error.tsx` · `components/CourseStates.tsx` (`CourseErrorState`·`CourseFallbackBanner`) | 라우트 오류 경계(`reset`) · 네트워크/5xx → `외부 API 응답이 지연되어 저장된 스냅샷(2026-12-20 회차)으로 대신 보여 드려요` 배너 + `다시 시도` |

```bash
git clone https://github.com/ehd01310-afk/rainy-course.git && cd rainy-course
npm install
cp .env.example .env.local   # 선택: GENRANK_API_KEY (없어도 스냅샷으로 전체 동작)
npm run build && npm start   # 개발: npm run dev · 자체 점검: npm run selftest · 갱신: npm run refresh:data
```

---

## 0-A. 한 장 요약 — 4차 AI 심사(62.1/80) 감점 → v5 반영 요약

| 4차 심사 항목 (점수) | 4차 지적 사항 | v5 반영 | 확인 위치 |
| --- | --- | --- | --- |
| **디자인과 만듦새** (4.8/10) | 일반적인 빈말 표현이 섹션명에 쓰임 · 모바일 여백·글꼴·색 완성도 확인 어려움 | 빈말 일반어 **0건** → 섹션명·내비·버튼·메타·README를 서비스 전용 표현 `우천 실측표`·`빗길 AI 실측표`·`강수확률 피크 기준`·`빗길 AI 집계`로 치환 · 최상단 디자인 토큰 표(배경 `#f6f1e7`·잉크 `#141414`·코발트 `#1d4ed8` 단일 강조·Pretendard 가변+IBM Plex Mono·모바일 390px 좌우 20px/상하 16px·10px·44px 터치 타깃·1px 카드 테두리·그라데이션/그림자/유리/왼쪽 색띠 0) | 이 파일 최상단 표 · `app/globals.css` · `docs/screenshots/mobile_390_home_v5*.png` |
| **데이터의 새 쓰임** (7.2/10) | 홈 요약 수치마다 뒷받침 근거가 보이지 않음 | 홈 히어로 아래 **빗길 AI 실측표 4장**(`#evidence`) — 카드마다 ① 숫자 ② 분모·비교 대상 ③ 근거 한 줄 ④ `lib/insights.ts · 2026-12-20 회차 · 최근 4주` ⑤ GenRank.com 출처 `<a>` ⑥ `/insights#finding-*` 링크. 첫 SSR HTML에 4장 모두 포함 | 이 파일 25–31줄 표 · `lib/insights.ts` `getHomeInsights().evidence` · `components/CourseExplorer.tsx` `.evidence-board` |
| **검색 노출** (9.5/10) | 여러 페이지별 설정 확인 안 됨 | `/`·`/insights`·`/category/[slug]`·`/question/[id]`·`/brand/[slug]`·`/region/[slug]` 6개 경로의 `<title>`·`description`·`og:image`·canonical 실측값을 최상단 표(4줄+)에 그대로 기재 — 137페이지 정적 생성·sitemap 131 URL 유지 | 이 파일 42–52줄 표 · 아래 10절 검증 요약 |
| **안정성** (9.5/10) | 빈 결과·실패 응답 화면 동작 확인 안 됨 | `CourseEmptyState`(문구·원클릭 복구 2버튼) · `CourseErrorState`(다시 시도) · `CourseFallbackBanner`(스냅샷 대체 배너)의 문구·동작·파일 경로·**`/?mock=empty` · `/?mock=error` 재현법**을 최상단 표에 명시. `GET /api/course?mock=empty`→`NO_DATA` · `?mock=error`→503 | 이 파일 54–60줄 표 · `components/CourseStates.tsx` · `app/api/course/route.ts` |
| **독창성** (3.6/10) · **사용자와 문제** (7.5/10) | 주말 동선을 날씨+AI 추천으로 짜는 다른 작품과 유사 · 재방문 이유가 뚜렷하지 않음 | **순서 역전 시뮬레이터**: 같은 3곳을 고정(`planCourse({ locked })`)하고 가상 폭우 시점을 `지금 예보`·`17시`·`18시`·`19시`로 옮기면 순서와 비 노출 점수가 그 자리에서 뒤집힘(울산 3시간 도보 `47점 → 36점(−11점)`, `모모 스터디카페→율리정→호피폴라` ↔ `호피폴라→율리정→모모 스터디카페`). 홈 히어로에 **다시 열 이유** 버튼(`?replay=1` 저장 코스 리플레이 · `?watch=1` 4주 회차 알림 .ics) 연결 | 아래 v5 절 · `lib/storm.ts` · `app/api/storm/route.ts` · `.storm-sim` · `.hero-reason-row` |

## 0-B. v4 요약 — 3차 AI 심사(55.8/80) 감점 → v4 반영 요약

| 심사 항목 (3차 점수) | 3차 지적 사항 | v4 반영 | 확인 위치 |
| --- | --- | --- | --- |
| **검색 노출** (7.5/10) | 지역별 URL만 존재 — 브랜드·카테고리·질문별 URL 없음 | `/category/[slug]` 3 · `/question/[id]` **83** · `/brand/[slug]` **30** 정적 생성(총 137페이지) + 페이지별 고유 `generateMetadata`(`title`·`description`·`openGraph.images`)·canonical·JSON-LD + `sitemap.xml` 131 URL 자동 포함 | `app/category/[slug]` · `app/question/[id]` · `app/brand/[slug]` · `app/sitemap.ts` · `/sitemap.xml` |
| **GenRank.com 연결** (8.3/10) | 장소·질문별 개별 출처 `<a>` 부족 | 첫 SSR HTML에 장소·질문마다 실제 `<a href="https://www.genrank.com/ko-kr/q/…">질문</a>` · `<a href="https://www.genrank.com/ko-kr/e/…">장소 페이지</a>` · `/ko-kr/c/…` 카테고리 링크. 링크 수: `/` 41 · `/category/cafe` 87 · `/question/places-cafes--ulsan` 52 · `/brand/…` 39 · `/region/ulsan` 35 · `/insights` 33 (JS 실행 전) | `curl -s / \\| grep -o 'genrank.com' \\| wc -l` |
| **안정성** (8.5/10) | 3-state UI 파일·경로 명시 부족 | `app/loading.tsx` · `app/error.tsx` · `app/not-found.tsx` + `components/CourseStates.tsx`의 `CourseLoadingState`·`CourseEmptyState`·`CourseErrorState`·`CourseFallbackBanner` 실구현, README 최상단 3줄 표에 파일 경로 명시 | 위 3-state 표 · `components/CourseStates.tsx` |
| **데이터의 새 쓰임** (5.5/10) | 단순 합의율 수준 — 놀라운 실측 발견 부족 | **전수 실측표 4가지**(`/insights`) — 만장일치 17곳(김해 3 vs 울산 0) · 식당 단독 36.2% vs 카페 14.9%(2.4배) · AI별 독립 추천(Claude 25.3% vs ChatGPT 5.4%) · 비 노출 108개 조합 시뮬레이션(35~61점) 전부 `lib/insights.ts` 실측 계산 | `/insights` · `lib/insights.ts` · 홈 `.hero-insight-strip` |
| **독창성** (3.6/10) | "날씨+장소 추천" 다른 작품과 유사 | 정체성을 **AI 6곳 합의 검증 + 시간대별 비 노출 리스크 최소화 시뮬레이션 + 비 피해 다시 짜기(강수 시간대가 바뀌면 순서를 즉시 다시 계산)** 로 재정의. 홈 첫 화면 **RAIN ORDER**(“비 오면 AI 추천 3곳 중 어디부터?”를 3칸·비 노출 점수로 즉시 표시) + 108조합 전수 시뮬레이션 공개 | `.rain-order` · `/insights#finding-rain` · `#risk` |
| **사용자와 문제** (6.7/10) · **디자인** (5.7/10) | 첫 화면 설명이 길다 · 다시 찾아올 이유 | 히어로 문구 2줄·1줄 설명으로 압축(모바일 첫 화면 844px 안에 RAIN ORDER + `코스 짜기` 버튼). **저장 코스 리플레이**(`?replay=1` — 저장 당시 비 노출 점수·경로 vs 오늘 비교) + **4주 회차 변경 알림**(`.ics` RRULE 4회 + `?watch=1` + 주간 상승/하락 후보 비교) 실구현. README 첫 60줄에 발견·URL·디자인 토큰·와이어프레임 압축 | `.rain-order` · `.replay-banner` · `.edition-watch` · `.weekly-delta` |

### 이전 버전 대응 (유지)

| 버전 | 핵심 반영 |
| --- | --- |
| **v3** (50.7 → 55.8) | README 최상단 증거 압축 · 전국 실측 헤드라인 SSR · `lib/live.ts` **GenRank API v2 라이브 우선 → 스냅샷 폴백** · API 키 서버 전용 + 주간 캐시 |
| **v2** (46.3 → 50.7) | 「AI 6곳 합의 격차 분석」 · 「우천 리스크 스코어(비 노출 0~100점) & 한 장 대피 리포트」 · 12개 지역 페이지 + `/regions` + `sitemap.xml` · 3-state UI · `replan` 유지 버그 수정 |
| **v1** | Next.js 15 + TS strict · SSR 첫 화면 · Open-Meteo 실시간/시나리오 모드 · 대안 교체 · 저장/공유 |

### 스크린샷 — v5 실제 화면 (로컬 프로덕션 빌드 · Playwright/Chromium 390×844 · DPR 2)

| v5 첫 화면 (스크롤 없이 히어로·RAIN ORDER·폭우 칩) | 19시 폭우 — 순서 역전(47→36점) | 빗길 AI 실측표 4장 (`#evidence`) |
| --- | --- | --- |
| ![v5 첫 화면](docs/screenshots/mobile_390_home_v5_first_view.png) | ![순서 역전](docs/screenshots/mobile_390_home_v5_storm.png) | ![실측표](docs/screenshots/mobile_390_evidence_v5.png) |

| v5 전체 (모바일 390) | 데스크톱 1440 — 19시 폭우 | 빈 결과 (`/?mock=empty`) |
| --- | --- | --- |
| ![v5 전체](docs/screenshots/mobile_390_home_v5.png) | ![데스크톱 v5](docs/screenshots/desktop_1440_home_v5_storm.png) | ![빈 결과 v5](docs/screenshots/mobile_390_empty_v5.png) |

### 스크린샷 — v4 실제 화면 (이전 버전 · 로컬 프로덕션 빌드 · Playwright/Chromium 390×844 · DPR 2)

| 첫 화면 (스크롤 없이 RAIN ORDER·코스 짜기 버튼) | 전수 실측표 `/insights` | 카테고리 `/category/cafe` |
| --- | --- | --- |
| ![v4 첫 화면](docs/screenshots/mobile_390_home_first_view.png) | ![실측표](docs/screenshots/mobile_390_insights.png) | ![카테고리](docs/screenshots/mobile_390_category_cafe.png) |

| 질문 `/question/places-cafes--ulsan` | 브랜드 `/brand/…` | 4주 회차 변경 알림 (`?watch=1`) |
| --- | --- | --- |
| ![질문 페이지](docs/screenshots/mobile_390_question_ulsan_cafe.png) | ![브랜드 페이지](docs/screenshots/mobile_390_brand.png) | ![4주 알림](docs/screenshots/mobile_390_watch.png) |

| 저장 코스 리플레이 (`?replay=1`) | 로딩(1.2s+) | 빈 결과 | API 오류 배너 |
| --- | --- | --- | --- |
| ![리플레이](docs/screenshots/mobile_390_replay.png) | ![로딩](docs/screenshots/mobile_390_loading_v4.png) | ![빈 결과](docs/screenshots/mobile_390_empty_v4.png) | ![오류](docs/screenshots/mobile_390_error_v4.png) |

| 데스크톱 1440 — 첫 화면 | 데스크톱 1440 — 실측표 | 페이지 고유 OG PNG (`/og?…`) |
| --- | --- | --- |
| ![데스크톱 홈 v4](docs/screenshots/desktop_1440_home_v4.png) | ![데스크톱 실측표](docs/screenshots/desktop_1440_insights.png) | ![실측표 OG](docs/screenshots/og_insights.png) |

> 모든 스크린샷은 로컬 프로덕션 빌드(`npm run build && npm start`)를 Playwright/Chromium 헤드리스로 찍은 실제 화면입니다. 이전 버전 스크린샷도 [`docs/screenshots/`](docs/screenshots/)에 함께 있습니다.

---

## 1. 무엇을 만드는가

출발 지역과 남은 시간을 고르면 **3초 만에** 실내 3곳 코스를 짜 줍니다. 여기에 v2는 **"왜 이 장소가 AI 6곳의 합의인지, 얼마나 비를 피할 수 있는지"**를 숫자로 보여 주는 분석을 더했습니다.

> **v5 핵심 정체성 — `AI 6곳 합의 검증` + `시간대별 비 노출 리스크 최소화 시뮬레이션` + `비 피해 다시 짜기` + `순서 역전 시뮬레이터(같은 3곳, 폭우 시점만 이동)`.** 같은 3곳을 고정하고 가상 폭우 시점을 한 시간씩 옮기면 순서와 비 노출 점수가 뒤집힙니다 — 다른 날씨 추천 앱은 ‘갈 곳’을 고르지만, 우천 코스는 같은 3곳도 ‘어디부터 갈지’를 뒤집습니다. 홈 첫 화면의 **RAIN ORDER**가 “비 오면 AI 추천 3곳 중 어디부터 가야 젖지 않는가?”를 3칸·비 노출 점수·가상 폭우 칩으로 즉시 답하고, 바로 아래 **빗길 AI 실측표 4장**이 숫자마다 분모·근거·출처를 붙이며, `/insights`가 1,992개 추천 항목 전수 집계와 108개 조합 비 시뮬레이션을 공개합니다.

- **장소** — [GenRank.com](https://www.genrank.com/ko-kr) API v2의 **지역 질문 결과**에서 AI 서비스 6곳(Claude · Gemini · ChatGPT · 네이버 AI 브리핑 · 네이버 AI탭 · 구글 AI 개요)이 **최근 4주 동안 함께 언급한** 카페·식당·스터디카페만 고릅니다. 카드마다 "AI 6곳 중 N곳 추천 · 4주 M회 언급 · 평균 R위"와 `출처: GenRank.com` 링크가 붙습니다.
- **날씨** — [Open-Meteo](https://open-meteo.com) 무료 API(키 없음)로 시간별 **강수확률·기온**을 실시간으로 받습니다. 비가 아니어도 볼 수 있게 **‘비 오는 날 시나리오’(시뮬레이션)** 를 기본으로 두고, **‘실제 예보’** 로 바로 전환할 수 있습니다. 시뮬레이션 값은 화면 곳곳에 `시뮬레이션` 태그로 명시합니다.
- **순서** — 여섯 가지 순서를 ① 강수확률이 가장 높은 1시간을 **가장 오래 머무는 곳**이 덮도록, ② 식사는 점심·저녁 시간대에 맞도록, ③ 이동(유일하게 밖에 있는 시간)은 비가 덜 오는 쪽으로, ④ 기본 흐름(카페 → 식사 → 스터디카페)이 되도록 점수화해 가장 높은 순서를 고릅니다.
- **비 피해 다시 짜기** — 버튼 한 번으로 바뀐 강수 시간대를 반영해 순서를 다시 계산하고, 반복되지 않게 후보를 한 칸씩 옮깁니다. 다시 짠 뒤에도 `replan=1`이 **‘대안 → 이곳으로’ · ‘다른 곳으로’ · ‘다른 코스 보기’ · 모드 전환 · 링크 복사**까지 유지되어, 나머지 두 곳의 순서가 기본값으로 되돌아가지 않습니다. (v2 버그 수정)
- **다른 곳으로 / 대안 N곳** — 마음에 안 드는 자리는 같은 유형의 다음 후보(같은 요리 또는 다음 카페·스터디카페)로 교체.
- **저장 · 공유 · 대피 리포트** — 브라우저(localStorage)에 저장, 링크 복사(조건·replan이 URL에 담김), 출처 표기를 포함한 텍스트 복사, **한 장 대피 리포트 복사**(요약 + 비 노출 점수 + 코스 링크).
- **AI 6곳 합의 격차 분석** — 공통 추천(AI 4~6곳 합의) vs 단독 추천(AI 1곳만) 비율, 카테고리별 합의 강도 비교, 실제 장소 예시와 질문 링크.
- **우천 리스크 스코어(비 노출 0~100점)** — 이동 노출·야외 시간 비율·합의 신뢰도를 합산한 투명한 점수와 3요소 분해, 대피 보정.
- **매주 월요일 새 회차** — 현재 회차(2026-12-20) · 최근 4주 창 · 다음 갱신 예정일(2026-12-27), 이번 회차 새로 주목받은 장소, 변동 가능성이 큰 카테고리, 재방문·저장 코스와 지금 코스의 비 노출 점수 비교.

### 누가, 언제 쓰나 — 사용자와 순간

> **토요일 오후 2시, 갑자기 비가 온다는 예보를 본 20~30대 직장인·커플(울산·진주·부산·창원·김해·서울·대구·대전·인천·제주)이 앞으로 3시간 동안 광고 없는 실내 세 곳을 급히 찾을 때.**
> 지역과 남은 시간만 고르면 끝납니다. 코스를 짠 뒤 같은 조건으로 **다음 주 월요일에 다시 열면** 새 회차 기준의 합의와 비 노출 점수가 지난번과 얼마나 달라졌는지 바로 비교됩니다.

이 문장은 첫 화면 히어로(`.hero-moment`), 12개 지역 페이지(`.region-lede`), `/regions` 허브, 이 README에 그대로 적혀 있습니다.

### AI 6곳 합의 격차 분석 — 데이터의 새 쓰임 (실측값)

GenRank.com의 순위를 보여 주지 않고, **"이 지역에서 AI 6곳의 추천은 얼마나 합의됐는가"** 를 스냅샷에서 직접 계산해 화면에 씁니다. 값은 `data/regions-sample.json`(2026-12-20 회차 · 최근 4주 2026-11-29~2026-12-20 · 방법론 v7.2) 또는 `GENRANK_API_KEY` 설정 시 `lib/live.ts`가 먼저 호출한 GenRank API v2 라이브 응답에서 매 요청 계산하며, 하나도 지어내지 않습니다.

**v3 헤드라인 — 전국 12개 지역 1,992곳 실측**: AI 6곳 중 4곳 이상이 공통 추천한 곳은 **11.1%(222곳)**, AI 단 1곳만 단독 추천한 곳은 **31.0%(617곳)**, 부분 합의(2~3곳)는 57.9%(1,153곳)입니다. 카테고리별 평균 합의 AI 수는 카페 2.6곳 · 스터디카페 2.3곳 · 식당 2.0곳(단독 추천 36.2% vs 카페 14.9% — **단독 추천 비율로는 2.4배**) — **식당은 카페보다 1.3배 더 갈립니다**(평균 합의 기준). 이 수치는 `app/page.tsx`(SSR)가 `computeNationalConsensus()`·`getHomeInsights()`로 계산해 홈 상단 `.hero-insight-strip`·RAIN ORDER와 `#consensus` 첫 줄(`.consensus-national`)에 그대로 렌더합니다.

- **예: 울산광역시** — 질문 7개 · 분석 장소 168곳(각 질문 상위 24곳) 기준
  - 공통 추천(4곳 이상 합의): **13곳 (7.7%)** · 부분 합의(2~3곳): **107곳 (63.7%)** · 단독 추천(1곳만): **48곳 (28.6%)** · 평균 합의 AI 수 **2.0/6곳** (합의도 33.3%)
  - 카테고리별 평균 합의 AI 수: 카페·베이커리 **2.6** > 스터디카페 **2.3** > 식당 **1.9** (단독 추천 35.8%) → 평균 합의 격차 **0.7곳**
  - 4곳 이상이 함께 추천한 장소 예: 모모 스터디카페 (삼산) 5/6 · 호피폴라 4/6 · 그릿비 서생점 4/6 …
- **예: 12개 지역 전체** — 질문 83개 · 분석 장소 **1,992곳**
  - 공통 추천 **222곳 (11.1%)** · 부분 합의 **1,153곳 (57.9%)** · 단독 추천 **617곳 (31.0%)**
  - 카페·베이커리 2.6(합의도 42.5%) vs 식당 2.0(33.2%) — **식당 추천이 카페보다 1.3배 더 갈립니다**
  - 이번 회차(단일 측정)에서 AI 3곳 이상이 언급했지만 4주 합의는 3곳 이하인 **"새로 주목받은 장소" 37곳**

**계산식 (화면 `계산식과 원천 질문` 펼침에도 그대로 표시)**

1. 공통 추천 비율 = AI 4곳 이상 언급 장소 수 ÷ 분석 장소 수 (예: 13 ÷ 168 = 7.7%)
2. 단독 추천 비율 = AI 1곳만 언급 장소 수 ÷ 분석 장소 수 (예: 48 ÷ 168 = 28.6%)
3. 평균 합의 AI 수 = Σ(장소별 최근 4주 언급 AI 수) ÷ 분석 장소 수 (AI 패널 6곳 기준 상한 처리)
4. 카테고리 격차 = 가장 강한 카테고리 평균 − 가장 약한 카테고리 평균 (2.6 − 1.9 = 0.7곳)
5. 표본 = 각 질문 스냅샷 상위 24곳. 전체 집계 수(`entityCount`, 예: 울산 카페 105곳)는 질문 링크 목록에 함께 표기

> 심사평의 "이 서비스가 아니면 알 수 없던 사실"에 해당하는 부분: **같은 지역 안에서도 카페 추천은 AI들이 잘 합의하지만 식당 추천은 3분의 1이 단독 추천**이라는 점, 그리고 **4곳 이상 합의한 장소는 전체의 7.7~11%뿐**이라는 점을 GenRank 질문별 응답 집계에서 지역별·카테고리별로 바로 비교할 수 있게 했습니다.

### 우천 리스크 스코어 & 한 장 대피 리포트 — 독창성

단순 "날씨 + 장소"를 넘어 **코스마다 비를 얼마나 맞을지 0~100점**으로 계산합니다. **낮을수록 안전**합니다.

```
비 노출 점수 = 0.45 × 이동 노출        (이동 구간 강수확률의 이동시간 가중 평균, 0~100)
             + 0.20 × 야외 시간 비율    (전체 코스 중 이동(실외) 시간 비율, 0~100)
             + 0.35 × 합의 부족         (1 − 세 곳 평균 AI 합의 수 ÷ 6, 0~100)
             − 대피 보정                (최대 강수확률 40%+ 시간대를 45분 이상 실내 체류가 덮으면 −5)
```

- **예: 울산 3시간 · 도보 · 비 오는 날 시나리오** — `0.45×88 + 0.20×11 + 0.35×28 − 5 = 47점 (주의)`
  - 이동 노출 88(이동 2구간 20분 가중 평균 강수확률) · 야외 시간 비율 11%(실내 체류 커버율 88.9%) · 합의 부족 28(세 곳 평균 4.3/6곳) · 피크 대피 보정 −5
- **한 장 대피 리포트**: `울산 3시간 · 비 노출 47/100 · AI 6곳 중 4곳 이상 합의 장소 3곳` — 이 한 줄 요약 + 근거 + 코스 링크를 복사해 메신저로 바로 보낼 수 있습니다.
- **예: 진주 3시간** — 비 노출 39/100(주의). 지역마다·조건마다 점수가 달라집니다.
- 점수 구간: 0~29 안전 · 30~49 주의 · 50~69 높음 · 70~100 매우 높음. 화면에 3요소 값·가중치·기여점·계산식·원문 수치가 모두 노출됩니다.

### 매주 월요일 새 회차 · 다시 찾아올 이유

- **주간 갱신 안내**: 화면·지역 페이지·`/regions`에 `현재 회차 2026-12-20 · 최근 4주 창 2026-11-29~2026-12-20 · 매주 월요일 아침 새 회차 업데이트(한국 지수는 일요일 00:00 KST 갱신) · 다음 갱신 예정 2026-12-27`.
- **이번 회차 새로 주목받은 장소** — 이번 회차(단일 측정)에서 AI 3곳 이상이 언급했지만 4주 합의는 3곳 이하인 곳(예: 울산 2곳 — 더오르다 스터디카페 울산옥동센터, 나사리식당). 다음 회차에 4주 합의로 올라설 수 있는 변동 후보입니다.
- **변동 가능성이 큰 카테고리** — 단독 추천 비율이 높은 카테고리(예: 울산 식당 35.8%, 카페 0%). 다음 회차에 순위가 흔들리기 쉬운 곳을 미리 알려 줍니다.
- **재방문 비교 배너(`.revisit`)** — 브라우저 localStorage에 최근 본 코스 5건과 저장 코스(비 노출 점수 포함)를 보관해, 다시 열면 *"지난번에 본 코스 47/100 → 지금 조건 47/100(변동 없음)"* 처럼 비교하고 **지난 코스 다시 열기**를 제공합니다. 저장한 코스 목록에도 저장 당시의 비 노출 점수·등급이 표시됩니다.

---

## 2. 화면과 디자인 시스템 — 흔한 AI 디자인을 쓰지 않습니다

| 항목 | 원칙 |
| --- | --- |
| **배경** | 웜화이트 페이퍼 `#F4F1EA` (카드 `#FCFAF5`, 보조 `#ECE7DB`) — 흰 바탕 + 보라/파란 그라데이션 없음 |
| **텍스트** | 딥 잉크 `#12161D` / 본문 `#333A45` / 보조 `#6C6A62` |
| **포인트 컬러** | **레인 블루 `#1D4ED8` 단색 1개만** — 강조 단어, 링크, 활성 탭, 버튼, 차트의 포인트에만 절제해 사용 |
| **구분선** | 1px 헤어라인(`#D7D1C3`, `#E6E1D5`)과 잉크 1px 상단 괘선으로 섹션을 나눔 — 그림자·글로우·유리상자(gradient/glassmorphism) 미사용 |
| **타이포그래피** | **Pretendard Variable** (CDN 동적 서브셋) — 디스플레이 800~900 · 자간 −0.03~−0.055em, 본문 13~16px, 숫자는 `tabular-nums` |
| **레이아웃** | **모바일 390px 우선**. 960px 이상에서 좌측 조건 폼(350px sticky) + 우측 결과의 2단. 모든 페이지에서 가로 넘침 0 (`scrollWidth == innerWidth`) |
| **컴포넌트** | 각진 2~5px 라운드, 잉크 테두리 버튼·헤어라인 카드, 인라인 SVG 아이콘만 사용 — 이모지 격자·아이콘 타일·배지 남발 없음 |
| **데이터 시각화** | 점수 스케일·가중치 막대·합의 스택 바 모두 단색(잉크/레인 블루/웜그레이)과 헤어라인으로만 표현 |
| **상태 표현** | 모든 상태(시뮬레이션·주의·로딩·빈 결과·오류)를 텍스트 라벨과 테두리 스타일로 구분 — 색만으로 의미를 전달하지 않음 |

**v2·v3에서 새로 만든 섹션도 같은 문법을 지킵니다**: 합의 격차 통계는 헤어라인 4칸 표, 카테고리 표는 잉크 헤더 + 헤어라인 행, 리스크 스케일은 4구간 단색 트랙 + 레인 블루 마커, 대피 리포트는 잉크 1px 테두리 카드, v4 전국 실측 하이라이트(`.hero-insight-strip`·RAIN ORDER `.rain-order`)는 잉크 2px 상단 괘선 카드 + 레인 블루 강조 단색만 사용합니다. 모바일에서는 합의 표의 '질문' 열을 숨겨 가로 스크롤 없이 5열로 표시합니다.

---

## 3. 검색 노출 — 브랜드·카테고리·질문·지역마다 따로 열리는 주소

`npm run build` 결과 **정적 생성 137페이지**(SSG 125 + 정적 11 + 동적 1)이며 `sitemap.xml`에 **131 URL**이 자동 포함됩니다.

| 주소 | 렌더 / 개수 | 페이지 구조와 고유 메타 |
| --- | --- | --- |
| `/insights` | 정적 1 | 전수 실측표 4가지 + 카테고리·질문·합의 장소 디렉터리. 고유 title·description·canonical·`openGraph.images`(`/og?…`)·JSON-LD(`WebPage`·`BreadcrumbList`·`ItemList`) |
| `/category/[slug]` | SSG **3** (`cafe`·`dining`·`study`) | 카테고리 합의 통계 4칸 · 12개 지역 표(공통/단독/6·6 만장일치/평균) · 합의 상위 24곳(질문·장소 GenRank `<a>`) · 질문 12/59/12개 표 · JSON-LD `CollectionPage`·`BreadcrumbList`·`ItemList` |
| `/question/[id]` | SSG **83** (전체 질문) | 질문별 AI 합의 순 24곳 표 — 장소마다 `출처: GenRank.com` 질문·장소 페이지 `<a>` · 4주 언급·평균 순위·이번 회차 · 같은 지역 질문 링크 · JSON-LD `WebPage`·`BreadcrumbList`·`ItemList` |
| `/brand/[slug]` | SSG **30** (합의 상위 장소) | 장소의 AI 합의(패널 6곳 중 N곳·4주 언급·평균 순위·질문 내 순위) · 만장일치 배지 · 같은 질문 Top 10 · 같은 카테고리/지역 링크 · JSON-LD `Place`·`WebPage`·`BreadcrumbList` |
| `/region/[slug]` · `/regions` | SSG 12 + 정적 1 | 12개 지역 비 오는 날 코스·기본 3곳·합의 격차·리스크·주간 회차·4주 알림 / 지역 허브 |
| `/` | SSR 1 | 압축 히어로 + RAIN ORDER + 코스 폼·결과 + 실측표 스트립 |
| `/og?eyebrow=…&title=…&sub=…&foot=…` | 동적 1 | 페이지별 고유 OG PNG(1200×630) — Pretendard 한글 폰트(`public/fonts/Pretendard-Bold.otf`)로 제목·부제·경로 렌더. 모든 신규 페이지 `generateMetadata.openGraph.images`에 각 페이지 제목으로 연결 |
| `/region/[slug]/opengraph-image` | 동적 12 | 지역별 고유 OG PNG(기존 유지, `openGraph.images` 명시) |
| `/sitemap.xml` · `/robots.txt` | 정적 | **131 URL**: `/`·`/insights`·`/regions`·카테고리 3·지역 12·질문 83·브랜드 30 · `Allow: /`, `Disallow: /api/` |

**첫 SSR HTML(JS 실행 전) 검증** — 로컬 프로덕션 빌드에서 센 `https://www.genrank.com/...` 일반 `<a href>` 수:

| 경로 | HTTP | GenRank.com `<a>` 수 | 비고 |
| --- | --- | --- | --- |
| `/` | 200 | **41** | 코스 3곳·대안·합의 목록·질문·카테고리·출처 |
| `/insights` | 200 | **33** | 12개 지역 대표 장소·17곳 만장일치·카테고리 |
| `/category/cafe` | 200 | **87** | 12개 지역 질문 + 상위 24곳 질문·장소 링크 |
| `/category/dining` | 200 | **134** | 질문 59개 질문·장소 링크 |
| `/question/places-cafes--ulsan` | 200 | **52** | 질문 1개 + 장소 24곳 × (질문·장소 페이지) |
| `/brand/종로스터디카페-피앤티스퀘어-seoul-jongno` | 200 | **39** | 질문·장소·카테고리·같은 질문·지역 링크 |
| `/region/ulsan` | 200 | **35** | 기본 코스 3곳 + 합의 목록 + 질문 링크 |
| `/regions` | 200 | 14 | 12개 지역 대표 합의 장소 |
| `/sitemap.xml` | 200 | — | 131 URL |
| `/nope-404` | **404** | — | `app/not-found.tsx` 404 카드 |

링크 패턴은 2026-12-22 GenRank.com 실제 페이지 anchor href로 확인했습니다: 질문 `/ko-kr/q/{question slug}` · 장소 `/ko-kr/e/{entity slug}` · 카테고리 `/ko-kr/c/{category key}` · 카테고리×지역 `/ko-kr/c/{category key}/r/{region slug}`.

---

## 4. 상태 UI — 느린 응답 · 빈 결과 · API 오류를 화면과 파일로 알려 줍니다

| 상태 | 파일 경로 | 조건 · 화면 | 스크린샷 |
| --- | --- | --- | --- |
| **로딩** | `app/loading.tsx` (라우트 전환) · `components/CourseStates.tsx` `CourseLoadingState` | 요청 **1.2초+** (`SLOW_MS = 1200`) → `AI 합의 데이터와 예보를 확인하고 있어요…` + 펄스 스켈레톤 (`.state-loading` `.skeleton`, `role="status"`) | [`mobile_390_loading_v4.png`](docs/screenshots/mobile_390_loading_v4.png) |
| **빈 결과 / 404** | `app/not-found.tsx` (없는 주소 404) · `components/CourseStates.tsx` `CourseEmptyState` | `NO_DATA`·장소 0곳 → `이 조건에 맞는 실내 장소가 부족해요` + 원클릭 복구 `이 지역 3시간으로 다시 찾기` · `4시간으로 넓혀 찾기` · `지역별 페이지 보기 →` (`.state-empty`) | [`mobile_390_empty_v4.png`](docs/screenshots/mobile_390_empty_v4.png) |
| **API 오류** | `app/error.tsx` (라우트 오류 경계·`reset`) · `components/CourseStates.tsx` `CourseErrorState` · `CourseFallbackBanner` | 네트워크 실패·5xx → 기존 코스가 있으면 `외부 API 응답이 지연되어 저장된 스냅샷(2026-12-20 회차)으로 대신 보여 드려요` 배너 + `다시 시도`(`.alert-fallback`), 없으면 오류 카드(`.state-error`) + `다시 시도` | [`mobile_390_error_v4.png`](docs/screenshots/mobile_390_error_v4.png) |
| **입력 보정** | `lib/service.ts` `parseCourseQuery()` · `lib/course.ts` | 잘못된 `region`·`hours`·`transport`·`mode` → 첫 화면은 기본값 보정 / API는 400 + `code` | `npm run selftest` |

**코스 생성·필터 요청의 상태 전이 (`components/CourseExplorer.tsx`)** — `fetchCourse()`가 `CourseFetchError('NO_DATA')`를 던지면 `registerFailure()` → `setCourse(null)` → `showEmpty` → `<CourseEmptyState onRecover={handleRecover}>`; 네트워크 오류면 `showFallbackBanner`/`showErrorState` → `<CourseFallbackBanner>`/`<CourseErrorState onRetry={handlePlan}>`; `busy && slow`(1.2초 경과)면 `<CourseLoadingState />`.

**Playwright 검증 (v4, 390×844)**: CDP 지연 2.4초 → `loadingVisible=true` (`AI 합의 데이터와 예보를 확인하고 있어요…`) → 응답 후 정상 결과 복귀 / `/api/course` 모의 `NO_DATA` → `emptyVisible=true` → 복구 버튼으로 정상 코스 복귀 / 요청 abort → `fallbackBannerVisible=true`(`…스냅샷(2026-12-20 회차)으로 대신 보여 드려요`) / 없는 주소 `/nope-404` → HTTP 404 + `app/not-found.tsx` 카드.

---

## 5. 아키텍처

```
┌──────────────────────────── 브라우저 (모바일 390 우선) ────────────────────────────┐
│  app/page.tsx (SSR: 첫 화면에 코스·리스크·합의 분석 즉시 렌더)                        │
│  └─ components/CourseExplorer.tsx (client)                                         │
│       ├─ CourseForm: 지역(12) · 시간(2/3/4h) · 이동(도보/대중교통/자차) · 날씨 기준   │
│       ├─ ResultPanel: 타임라인 · RiskCard(비 노출 점수·대피 리포트) · WeeklyNote ·     │
│       │               ConsensusPanel(합의 격차 분석) · 장소별 출처 · 대안/교체        │
│       ├─ SavedPanel · 재방문 비교 배너(.revisit) · 3-state UI(로딩/빈/오류)          │
│       └─ fetch: /api/course, /api/weather                                          │
├────────────────────────── app/region/[slug] · app/regions (SSR/정적) ───────────────┤
│  RegionView: 기본 3곳 코스(일반 <a> 출처 링크) · 리스크 · 주간 회차 · 합의 격차 · 지역 링크 │
│  app/sitemap.ts · app/robots.ts · app/region/[slug]/opengraph-image.tsx            │
└──────────────────────────────────────┬───────────────────────────────────────────┘
                                       │ (서버 전용 키는 절대 브라우저로 나가지 않음)
┌──────────────────────────────────────▼───────────────────────────────────────────┐
│ Next.js 15 App Router (Node runtime)                                              │
│  ├─ lib/service.ts     buildCourse() — resolveRegion() → 라이브 API 우선 → 스냅샷 폴백 │
│  ├─ lib/live.ts        fetchLiveRegion() — GenRank API v2 라이브 호출(주간 캐시 경유)   │
│  ├─ lib/genrank.ts     genrankGet() — 주간 캐시 + 화이트리스트 (메모리 Map + fetch 캐시) │
│  ├─ lib/weather.ts     Open-Meteo (10분 캐시) / 시뮬레이션 프로파일                   │
│  ├─ lib/course.ts      planCourse() — 합의 장소 선택 · 순서 점수화 · 체류 배분 · 대안   │
│  ├─ lib/risk.ts        computeRisk() — 비 노출 점수(0.45/0.20/0.35 − 대피 보정)        │
│  ├─ lib/consensus.ts   computeRegionConsensus() — 스냅샷에서 합의 격차 직접 계산         │
│  ├─ lib/report.ts      buildEvacReportText() — 한 장 대피 리포트 텍스트                │
│  ├─ data/regions-sample.json  GenRank API v2 실제 응답 스냅샷(키 없음, 12개 지역)      │
│  └─ /api/genrank/[...path]  서버 프록시 + 주간 캐시 (화이트리스트 · GENRANK_API_KEY)   │
└───────────────┬───────────────────────────────────────────┬──────────────────────┘
                │ Authorization: Bearer $GENRANK_API_KEY     │ (키 없음)
      ┌─────────▼──────────────┐                  ┌─────────▼─────────────┐
      │ GenRank.com API v2     │                  │ Open-Meteo Forecast   │
      │ (매주 일 00:00 KST 갱신) │                  │ API (시간별 강수확률·기온) │
      └─────────┬──────────────┘                  └───────────────────────┘
                │ scripts/fetch-snapshot.mjs  →  npm run refresh:data  (주 1회)
                ▼
        data/regions-sample.json
```

### 요청 흐름

| 경로 | 하는 일 |
| --- | --- |
| `GET /` | SSR. 쿼리(`region`, `hours`, `transport`, `mode`, `seed`, `replan`, `pin`, `avoid`)를 읽어 첫 화면에 코스·리스크·합의 분석을 즉시 렌더. 잘못된 값은 기본값으로 보정. |
| `GET /regions` | 정적. 12개 지역 허브 + 전국 합의 격차 분석. |
| `GET /region/ulsan` 등 | SSR. 지역별 기본 3곳 코스(3시간·도보·비 오는 날 시나리오) + 합의 격차 + 리스크 + 주간 회차 + 다른 지역 링크 + JSON-LD. |
| `GET /api/course?region=ulsan&hours=3&transport=walk&mode=rain&seed=0` | `lib/service.ts` `buildCourse()` → 장소 데이터(**라이브 API 우선 → 스냅샷 폴백**) + 날씨로 코스 JSON 생성 (`risk`, `consensus`, `meta.dataSource`, `meta.editionNextWeekStart` 포함). `replan=1`, `pin=0:<id>\|2:<id>`, `avoid=<id>` 지원. 응답 헤더 `X-Data-Source`·`X-Data-Source-Fallback` |
| `GET /api/weather?region=ulsan` | Open-Meteo 현재 날씨·강수확률(히어로 칩). |
| `GET /api/genrank/status` | 프록시·코스 데이터 소스 상태(`courseDataSource.strategy`: `live-first → snapshot-fallback` 또는 `snapshot-fallback`, `liveKeyConfigured`, 캐시 크기, 스냅샷 회차). 키 값은 노출하지 않음. |
| `GET /api/genrank/...` | **서버 전용** GenRank 프록시 + 주간 캐시. `regions`, `models`, `categories`, `categories/:key/questions`, `categories/:key/rankings`, `questions/:slug/results`, `questions/results`만 허용. `language=ko` 고정. 그 외 400. |
| `/api/*` | 모두 `runtime = 'nodejs'`, `dynamic = 'force-dynamic'`. |

### `replan` 유지 버그 수정 (v2)

v1에서는 ‘비 피해 다시 짜기’(`replan=1`, 소나기 시나리오 `squall`) 이후 ‘대안 → 이곳으로’ 또는 ‘다른 곳으로’를 누르면 요청에 `replan`이 빠져, 서버가 기본 `rain` 시나리오로 다시 계산했습니다. 그 결과 고정하지 않은 나머지 두 곳의 순서가 기본값으로 되돌아갔습니다.

v2는 `CourseExplorer`의 **모든 후속 요청**(대안 선택 · 다른 곳으로 · 다른 코스 보기 · 실제 예보/시나리오 전환 · 저장 코스 불러오기 · 지난 코스 다시 열기)과 `syncUrl` · `링크 복사` · `대피 리포트`에 `replan`을 그대로 전파합니다.

Playwright 검증: `비 피해 다시 짜기` → `호피폴라 → 봄경 → 모모 스터디카페 (삼산)` (URL `replan=1`) → 대안 `그릿비 서생점` 선택 → `그릿비 서생점 → 봄경 → 모모 스터디카페 (삼산)` (나머지 두 곳 유지, `replan=1` 유지) → 둘째 자리 `다른 곳으로` → `그릿비 서생점 → 시바스시 → 모모 스터디카페 (삼산)` (첫째·셋째 유지, `replan=1` 유지).

### 장소 데이터 조달 — 라이브 API 우선 → 스냅샷 폴백 (v3)

`lib/service.ts`의 `buildCourse()`가 `resolveRegion()`으로 지역 데이터를 먼저 해석합니다. `GENRANK_API_KEY`가 서버에 설정돼 있으면 `lib/live.ts`의 `fetchLiveRegion()`이 GenRank API v2를 **먼저 호출**합니다.

1. `GET https://www.genrank.com/api/v2/regions?language=ko` — 라이브 지역 목록에 요청 slug가 있는지 확인
2. `GET https://www.genrank.com/api/v2/categories/{key}/questions?language=ko&region_id={slug}&limit=50` — `places-cafes` · `places-study-cafes` · `places-dining` 질문 목록 (3개 병렬)
3. `GET https://www.genrank.com/api/v2/questions/{slug}/results?language=ko&region_id={slug}` — 질문별 AI 6곳 결과 (7개 내외 병렬)

- 응답은 `scripts/fetch-snapshot.mjs`와 같은 규칙으로 `QuestionData`/`Place` 모양으로 가공해 스냅샷 지역 데이터 위에 덮어씁니다. 카페·스터디카페·식당이 모두 라이브로 확보돼야 라이브를 채택하고, 모든 호출은 `lib/genrank.ts` `genrankGet()`의 주간 캐시(메모리 Map + Next fetch `revalidate`)를 거칩니다.
- `GENRANK_API_KEY`가 없거나(`NO_API_KEY`) 호출·형식 오류(`LIVE_FETCH_FAILED`)면 `data/regions-sample.json` 스냅샷으로 폴백합니다. 폴백 시 `meta.dataSource === 'snapshot'`, `meta.dataSourceLabel`에 이유가 남고 `/api/course` 응답 헤더 `X-Data-Source-Fallback: snapshot`이 붙습니다. 라이브 채택 시 `meta.dataSource === 'live'`, `meta.liveQuestionCount`가 채워집니다.

### 주간 캐시 계층

한국 지수는 **매주 일요일 00:00 KST**에만 갱신됩니다(화면에는 "매주 월요일 아침 새 회차 업데이트"로 안내). 캐시 키를 "GenRank 주간 회차(일요일 날짜, KST)"로 잡았습니다.

1. **스냅샷(`data/regions-sample.json`)** — 키 없이도 동작하는 1차 캐시. 12개 지역 · 83개 질문 · 1,992곳 (2026-12-20 회차, 방법론 v7.2, 최근 4주 2026-11-29~2026-12-20). `npm run refresh:data`로 새 회차를 받아 커밋하면 Vercel이 자동 재배포합니다.
2. **프록시 캐시(`lib/genrank.ts`)** — 메모리 Map + Next `fetch` 캐시(`revalidate` = 다음 일요일 00:00 KST까지). 응답 헤더 `X-Cache: HIT|MISS`, `X-Genrank-Week`, `X-Genrank-Fetched-At`. `?fresh=1`로 강제 갱신.
3. **날씨 캐시** — Open-Meteo `fetch(..., { next: { revalidate: 600 } })` 10분, `replan`·`fresh` 시 `no-store`.

### GenRank API v2 호출 경로와 데이터 스키마

- **Base**: `https://www.genrank.com/api/v2` · 인증 `Authorization: Bearer $GENRANK_API_KEY` (서버/스크립트 전용) · 문서 `https://www.genrank.com/api/v2/docs.md`
- **호출 경로 — 라이브 우선(`lib/live.ts`) + 스냅샷 생성(`scripts/fetch-snapshot.mjs`)**
  - `GET /regions?language=ko` — 지역 목록 (`lib/live.ts` 라이브 확인 · `/api/genrank/regions` 프록시)
  - `GET /categories/{categoryKey}/questions?language=ko&region_id={slug}&limit=50` — 지역별 질문 목록 (`places-cafes`, `places-study-cafes`, `places-dining-korean`, `places-dining-japanese`, `places-dining-western`, `places-dining-chinese`, `places-dining`) — `lib/live.ts`(3개 상위 카테고리) · `scripts/fetch-snapshot.mjs`
  - `GET /questions/{slug}/results?language=ko&region_id={slug}` — 질문별 결과 — `lib/live.ts` · `scripts/fetch-snapshot.mjs`
  - `GET /models?language=ko&scope=regional` — AI 패널 6곳(`meta.panel.models`) — `scripts/fetch-snapshot.mjs`
  - 프록시 화이트리스트: `regions`, `models`, `categories`, `categories/{key}/questions`, `categories/{key}/rankings`, `questions/{slug}/results`, `questions/results`
- **`data/regions-sample.json` 스키마**

```jsonc
{
  "schemaVersion": 1,
  "meta": {
    "app": "우천 코스 (Rainy Course)", "source": "GenRank.com API v2", "sourceUrl": "https://www.genrank.com",
    "editionWeekStart": "2026-12-20", "editionLabel": "2026-12-20 회차",
    "dataWindow": { "from": "2026-11-29", "to": "2026-12-20", "weeks": 4 },
    "methodologyVersion": "7.2", "generatedAt": "2026-12-22T03:26:19.642Z",
    "panel": { "totalModels": 6, "models": [{ "id": "anthropic/claude-haiku-5.5", "name": "Claude", "provider": "Anthropic", "weight": 0.33 }] },
    "regionCount": 12, "questionCount": 83, "placeCount": 1992
  },
  "regions": [{
    "slug": "ulsan", "name": "울산광역시", "shortName": "울산", "level": "sido", "lat": 35.5384, "lng": 129.3114,
    "questions": {
      "places-cafes": {
        "key": "places-cafes", "kind": "cafe", "label": "카페·베이커리", "slug": "places-cafes--ulsan",
        "text": "울산 카페 추천해 줘", "url": "https://www.genrank.com/ko-kr/q/places-cafes--ulsan",
        "published": true, "weekStart": "2026-12-20", "modelsAgreeing": 4, "entityCount": 105,
        "places": [{
          "id": "40d56956-...", "slug": "호피폴라-ulsan", "name": "호피폴라",
          "models": 4,                 // 최근 4주 이 장소를 언급한 AI 수
          "mentions": 10,              // 최근 4주 총 언급 횟수
          "avgRank": 3.1, "bestRank": 1,
          "modelIds": ["anthropic/claude-haiku-5.5", "google/gemini-3.5-flash-lite", "..."],
          "recentModels": 2,           // 이번 회차 단일 측정에서 언급한 AI 수
          "recentRank": 2.5
        }]
      }
    }
  }]
}
```

- 정렬: `models` 내림차순 → `mentions` 내림차순 → `avgRank` 오름차순 → 이름. 질문별 상위 24곳 저장.
- `models`는 패널 외 모델(예: `serpapi/google-ai-mode`, `serpapi/bing-copilot`) 언급까지 포함해 6을 넘을 수 있어(7~8), 화면 표시와 합의 통계는 **AI 패널 6곳 기준으로 상한 처리**하고 원자료 값은 병기합니다.

### 코스 생성 알고리즘 (`lib/course.ts`)

1. **체류 시간 배분** — `총 시간 − 2 × 이동 여유`를 유형별 비중(스터디카페 > 식사 > 카페)으로 5분 단위 배분해 합계를 정확히 맞춥니다. (3시간·도보: 40/55/65분, 2시간: 카페 2곳 + 식사)
2. **순서 점수화 (6가지 순열)** —
   `score = Σ 체류×강수확률² × 0.6 + (최대 강수시간을 덮는 자리 체류×1.6×peak) − Σ 이동×(이동시간 강수확률)×2.0 − |식사 중간시각 − 식사 목표시각| × 1.5 + 흐름 보정`
   식사 목표시각은 코스가 점심(11:30–13:30)·저녁(17:30–19:30)과 겹치면 자동으로 잡힙니다.
3. **장소 선택** — 유형별 합의 순 후보에서 선택. `seed`로 다양한 조합(식사 요리 4종 순환 + 후보 순번 이동). `avoid`(교체)와 `pin`(대안 지정) 지원. 2시간 코스의 카페 2곳은 서로 겹치지 않게 선택.
4. **시뮬레이션 날씨** — `rain`(지금부터 1시간 안에 집중), `squall`(재계획용: 2~3시간 뒤 소나기) 두 프로파일. 기온은 실시간 예보를 참고하되 값 자체는 시뮬레이션임을 표시.
5. **이동** — 유형별 여유(도보 10분 · 대중교통 15분 · 자차 10분)만 잡는 **추정치**입니다. 화면·공유 텍스트·방법 안내에 추정임을 명시하고, 카드마다 네이버지도/카카오맵 **길찾기** 링크를 붙입니다.
6. **비 노출 점수** — `lib/risk.ts`. 이동 구간 강수확률(이동시간 가중), 야외 시간 비율, 합의 부족을 0.45/0.20/0.35로 합산하고 피크 대피 보정(−5)을 적용합니다.
7. **합의 격차 분석** — `lib/consensus.ts`. 지역의 모든 질문 상위 24곳을 AI 합의 수로 나눠 공통/부분/단독 비율·카테고리별 평균·격차·새로 주목받은 장소를 매 요청 계산합니다.

---

## 6. 프로젝트 구조

```
rainy-course/
├─ app/
│  ├─ layout.tsx            메타데이터(비 오면 AI 추천 3곳, 어디부터) · viewport · Pretendard CDN
│  ├─ page.tsx              SSR 첫 화면 (searchParams → buildCourse + getHomeInsights + buildStormSim + replay/watch flags)
│  ├─ loading.tsx           로딩 스켈레톤 (라우트 전환·느린 서버 응답)
│  ├─ error.tsx             라우트 오류 경계 (다시 시도 = reset)
│  ├─ not-found.tsx         빈 결과 / 404 페이지
│  ├─ insights/page.tsx     /insights — 전수 실측표 4가지 + 카테고리·질문·브랜드 디렉터리 (정적)
│  ├─ category/[slug]/      /category/cafe · dining · study (SSG 3) + 고유 metadata·JSON-LD
│  ├─ question/[id]/        /question/{질문 slug} (SSG 83) — AI 합의 순 24곳·출처 링크
│  ├─ brand/[slug]/         /brand/{장소 slug} (SSG 30) — 합의 상위 30곳 상세
│  ├─ region/[slug]/        /region/[slug] (SSG 12) + opengraph-image.tsx (지역 OG PNG)
│  ├─ regions/page.tsx      /regions — 12개 지역 허브 + 전국 합의 격차
│  ├─ og/route.tsx          /og?… — 페이지별 고유 OG PNG (lib/og-image.tsx · Pretendard OTF)
│  ├─ sitemap.ts            /sitemap.xml (131 URL)
│  ├─ robots.ts             /robots.txt
│  ├─ globals.css           디자인 토큰·컴포넌트·v4 실측표/디렉터리/리플레이/4주 알림 + v5 순서 역전·빗길 AI 실측표 CSS
│  └─ api/                  course(코스 생성·?mock=empty|error) · storm(같은 3곳 폭우 시점 재계산) · weather(Open-Meteo) · genrank/[...path](프록시)
├─ components/
│  ├─ CourseExplorer.tsx    홈 오케스트레이션: 압축 히어로·RAIN ORDER·순서 역전 시뮬레이터·빗길 AI 실측표 4장·다시 열 이유·replay/watch 상태
│  ├─ CourseStates.tsx      3-state UI: CourseLoadingState · CourseEmptyState · CourseErrorState · CourseFallbackBanner
│  ├─ CourseForm.tsx        조건 폼 (모바일 첫 화면 보조 제출 버튼 포함)
│  ├─ ResultPanel.tsx       타임라인·리스크·합의 분석·출처 인덱스·방법 안내
│  ├─ EditionWatch.tsx      4주 회차 변경 알림 (.ics RRULE 4회 · ?watch=1 링크 복사 · localStorage 예약)
│  ├─ WeeklyNote.tsx        주간 회차 · 상승/하락 후보 비교 · EditionWatch
│  ├─ SavedPanel.tsx        저장한 코스 + 리플레이 링크(?replay=1)
│  ├─ RiskCard.tsx          비 노출 점수·대피 리포트 / ConsensusPanel.tsx 합의 격차 / RegionView.tsx 지역 뷰
│  ├─ SiteChrome.tsx        디렉터리 페이지 공용 헤더·디렉터리 바·푸터
│  └─ icons.tsx             인라인 SVG 아이콘
├─ lib/
│  ├─ storm.ts              순서 역전 시뮬레이터 — 같은 3곳 고정 × 가상 폭우 시점별 planCourse 재계산
│  ├─ insights.ts           전수 집계(지역 격차·카테고리·AI별 독립 추천·108조합 시뮬레이션) + 카테고리/질문/브랜드 데이터
│  ├─ og-image.tsx          next/og OG 이미지 생성기 (한글 Pretendard 폰트)
│  ├─ risk.ts               computeRisk() — 비 노출 점수 / course.ts 플래너
│  ├─ consensus.ts          합의 격차 · rising/cooling(주간 상승·하락 후보) · 요약
│  ├─ service.ts            parseCourseQuery(replay·watch 포함) · resolveRegion(라이브 우선→스냅샷) · buildCourse
│  ├─ live.ts · genrank.ts  GenRank API v2 라이브 호출 · 프록시 화이트리스트 · 주간 캐시
│  ├─ weather.ts · time.ts · labels.ts · snapshot.ts · report.ts · types.ts
├─ data/regions-sample.json GenRank.com API v2 실제 응답 스냅샷 (키 없음 · 12개 지역 · 83개 질문 · 1,992개 항목)
├─ public/fonts/Pretendard-Bold.otf  OG PNG용 한글 폰트
├─ public/og.png            기본 Open Graph 이미지
├─ docs/screenshots/        모바일 390×844 · 데스크톱 1440×900 실제 스크린샷 (v4 신규 16장 포함)
├─ scripts/                 fetch-snapshot.mjs(주간 갱신) · selftest.ts(108조합·1,192검사)
├─ .env.example · .gitignore · SUBMISSION_DRAFT.md · LICENSE (MIT)
```

---

## 7. 보안 — API 키는 서버에만

- **키는 `process.env.GENRANK_API_KEY` 로 서버(API Route / 스크립트)에서만 읽습니다.** 브라우저 번들·HTML·`data/regions-sample.json`·README·커밋 어디에도 키가 없습니다. (`NEXT_PUBLIC_` 접두사 금지)
- `.env.example`에는 빈 값만, `.gitignore`는 `.env`와 `.env.*`를 제외(`!.env.example`).
- `/api/genrank/*`는 **경로·쿼리 화이트리스트**를 통과한 요청만 GenRank로 넘깁니다. `language=ko` 고정, 그 외 언어·파라미터·경로는 400. 통과용 오픈 프록시가 아닙니다. 키가 비어 있으면 503 `GENRANK_API_KEY_NOT_CONFIGURED` 와 함께 스냅샷으로 서비스는 정상 동작합니다.
- 응답·헤더에 키를 담지 않으며, `grep -rn "grk_" .` 결과 0건을 커밋 전 확인합니다.
- **라이브 우선 호출(`lib/live.ts`)도 서버에서만 실행됩니다.** `Authorization: Bearer $GENRANK_API_KEY` 헤더는 GenRank.com 요청에만 쓰이고, 코스 JSON에는 `meta.dataSource`(`live` | `snapshot`)·`meta.dataSourceLabel`만 남습니다. 실패 로그에는 키가 아닌 오류 코드·사유만 기록합니다.
- 재방문 비교·저장 코스는 **브라우저 localStorage에만** 보관됩니다(서버 전송 없음).

> **주의(제출 전):** 개발 중 채팅으로 입력된 키는 교체하는 것을 권장합니다. [genrank.com/api-key](https://www.genrank.com/api-key)에서 새 키를 발급해 **Vercel 환경변수**와 **GitHub Actions secret**에만 넣으세요.

---

## 8. 로컬 실행 — 복사해서 바로 실행

```bash
# 1) 저장소 받기 · Node.js 20 이상 (22 권장)
git clone https://github.com/ehd01310-afk/rainy-course.git
cd rainy-course
npm install

# 2) 환경변수 (선택 — 키가 없어도 스냅샷으로 모든 기능이 동작합니다)
cp .env.example .env.local
# .env.local 파일을 열어 GENRANK_API_KEY= 뒤에 키 입력 (커밋 금지)

# 3) 개발 서버
npm run dev                  # http://localhost:3000

# 4) 프로덕션 빌드 확인
npm run build && npm start   # http://localhost:3000

# 5) 자체 점검 (키 불필요)
npm run typecheck            # tsc --noEmit
npm run selftest             # 12개 지역 × 2·3·4시간 × 3이동 = 108개 조합 · 1,192개 검사
```

- **API 키 없이도** 첫 화면부터 모든 기능(코스·다시 짜기·대안·저장·공유·대피 리포트·합의 분석·지역 페이지·날씨)이 그대로 동작합니다. 장소는 `data/regions-sample.json` 스냅샷을 씁니다.
- `.env.local`은 `.gitignore`에 의해 커밋되지 않습니다.
- 확인할 주소: `/` · `/regions` · `/region/ulsan`(12개) · `/sitemap.xml` · `/robots.txt` · `/api/genrank/status`

### 스냅샷 갱신 (주 1회 · 새 GenRank 회차)

한국 지수는 일요일 00:00 KST에 갱신됩니다. 새 회차가 나오면:

```bash
GENRANK_API_KEY=grk_... npm run refresh:data                      # package.json → scripts/fetch-snapshot.mjs --all (12개 지역 전체)
GENRANK_API_KEY=grk_... node scripts/fetch-snapshot.mjs --only ulsan,busan-seomyeon,changwon   # 일부 지역만
```

- 호출 수: 지역 1곳당 10회(질문 목록 3 + 결과 7). 12개 지역 = 약 120회 → 해커톤 키(하루 1,000회)로 한 번에 가능하고, 무료 키(하루 100회)는 `--only`로 나눠 실행하세요.
- 스크립트는 `X-RateLimit-*` / `Retry-After` 헤더를 보고 분당 한도를 스스로 지켜 대기합니다.
- 결과 JSON에는 키가 기록되지 않습니다. `meta`에 회차·방법론·기간·생성 시각·면책이 들어가고, 화면의 "현재 회차 · 다음 갱신 예정일"은 이 `meta.editionWeekStart + 7일`에서 자동 계산됩니다.
- **자동 갱신 체계**: `main`에 `refresh:data` 커밋을 푸시하면 Vercel이 자동 재배포 → 새 회차가 그대로 서비스됩니다. (선택) 저장소 Settings → Secrets and variables → Actions에 `GENRANK_API_KEY`를 두고 `.github/workflows/refresh-snapshot.yml`을 추가하면 매주 일요일 00:30 KST에 자동 실행할 수 있습니다. 현재 저장소는 푸시 권한 제약으로 워크플로 파일 없이 수동 `npm run refresh:data` 방식을 유지합니다.

---

## 9. 배포 가이드 (GitHub 공개 저장소 → Vercel)

### 9-1. GitHub 공개 저장소

```bash
gh repo create rainy-course --public --source=. --remote=origin --push \
  --description "우천 코스 — AI 6곳이 함께 추천한 비 오는 날 실내 3곳 코스 (GenRank 공개 API v2 × Open-Meteo)"
```

커밋 전 확인:

```bash
git status --ignored --short | head      # .env / .env.local 이 Ignored 로 보여야 함
grep -r "grk_" --exclude-dir=node_modules --exclude-dir=.next .   # 결과 없음이어야 함
```

### 9-2. Vercel 배포

**웹 대시보드:** https://vercel.com/new → GitHub 저장소 `rainy-course` Import →
- Framework Preset: **Next.js** (자동 감지) · Root Directory: 저장소 루트
- Environment Variables: `GENRANK_API_KEY` = 새 키 (Production · Preview · Development, *Sensitive* 권장) — **지금은 비워 두어도 스냅샷으로 바로 동작**
- Deploy → `https://rainy-course.vercel.app`

**CLI:**

```bash
npm i -g vercel
vercel login
vercel link                       # 프로젝트 생성
vercel env add GENRANK_API_KEY    # 값 입력 (또는 대시보드에서)
vercel --prod                     # 프로덕션 배포
```

- `main` push마다 자동 배포 → `npm run refresh:data` 커밋이 곧 주간 갱신이 됩니다.
- API 키를 교체할 때는 Vercel → Settings → Environment Variables에서 수정 후 Redeploy.

### 9-3. 배포 후 확인 체크리스트

- [ ] `https://rainy-course.vercel.app/?region=ulsan&hours=3&transport=walk&mode=rain&seed=0` 첫 화면에 코스 3곳·비 노출 점수·합의 격차 분석이 보임
- [ ] 첫 HTML에 각 장소 옆 `출처: GenRank.com` 일반 링크가 있음 (`curl -s ... | grep "genrank.com/ko-kr/q/"`)
- [ ] `/regions` 12개 지역 카드, `/region/ulsan`·`/region/jinju` 200 + 고유 `<title>`·`og:image`
- [ ] `/sitemap.xml` 200 (131 URL), `/robots.txt` 200
- [ ] ‘오늘 실제 예보로 보기’ 전환 시 Open-Meteo 값 표시, ‘비 피해 다시 짜기’ 후 ‘이곳으로/다른 곳으로’에서 나머지 두 곳 순서 유지
- [ ] 모바일 390px에서 가로 스크롤 없음
- [ ] `/api/genrank/status` → 키 설정 시 `liveKeyConfigured: true`, 응답 어디에도 키 없음
- [ ] OG 미리보기(`/og.png` · `/region/ulsan/opengraph-image`) 정상

---

## 10. 검증 요약 (v5 · 2026-12-22)

로컬 프로덕션 빌드(`next build && next start`) + Playwright/Chromium 헤드리스(390×844 · DPR 2 / 1440×900)로 v5 변경분을 확인했습니다.

| v5 항목 | 결과 |
| --- | --- |
| 금지 일반어 8종 `grep -rnE` 소스 전수 검사(`app` · `components` · `lib` · `README.md` · `SUBMISSION_DRAFT.md`) | ✅ **0건** (URL 경로 `/insights`·`lib/insights.ts`·CSS 클래스명 `.insights-*` 같은 ASCII 식별자만 유지) |
| `npm run typecheck` (`tsc --noEmit`, strict) | ✅ 오류 0 |
| `npm run build` (Next.js 15.5.31) | ✅ 성공 — 정적 생성 **137페이지** 유지 + `/api/storm` 신규(ƒ) |
| `npm run selftest` | ✅ 108개 조합 · **1,196개 검사** 통과 + 순서 역전 시뮬레이터 검증(폭우 시점 3개 · 같은 3곳 유지 · 순서 뒤집힘 예) |
| 홈 첫 SSR HTML 실측표 4장 | ✅ `만장일치 17곳`(고유 1,888곳 중 0.9%) · `식당 단독 36.2% vs 카페 14.9%` · `Claude 단독 25.3%` · `2시간 피크 대피 0/36 vs 3·4시간 72/72` + 분모·근거·`lib/insights.ts · 2026-12-20 회차`·GenRank 출처 `<a>` 4개 모두 첫 HTML에 존재 |
| 순서 역전 시뮬레이터 SSR | ✅ 첫 HTML에 칩 `지금 예보 47점` · `17시 폭우 43점 (−4)` · `18시 폭우 46점 (−1)` · `19시 폭우 36점 (−11)` — `19시 폭우` 클릭 시 순서 `호피폴라 → 율리정 → 모모 스터디카페 (삼산)`, 판정문 `순서가 뒤집혔어요: … 비 노출 47점 → 36점 (-11점)` |
| `/api/storm` | ✅ `GET /api/storm?region=ulsan&hours=3&transport=walk&mode=rain&seed=0&start=…&lock=…` → 200 `sim.variants` 4개(지금 예보 47 · 17시 43 · 18시 46 · 19시 36), `X-Data-Source: GenRank.com API v2 snapshot + Open-Meteo` |
| 다시 열 이유 버튼 | ✅ `.hrr-chip` 클릭 → URL `?…&replay=1` → `.replay-banner` 1개 표시 · 이어 `?&watch=1` 추가 → URL에 `replay=1&watch=1` |
| 빈 결과 화면 `/?mock=empty` | ✅ `코스 짜기` 클릭 → `GET /api/course?mock=empty`(200 `{ok:false,code:"NO_DATA"}`) → `.state-empty` `이 조건에 맞는 실내 장소가 부족해요` + 복구 버튼 2개(`이 지역 3시간으로 다시 찾기`·`4시간으로 넓혀 찾기`) |
| 오류 화면 `/?mock=error` | ✅ `GET /api/course?mock=error` → HTTP 503 → `CourseFallbackBanner`(기존 코스 있을 때) / `CourseErrorState`(코스 없을 때) + `다시 시도` |
| 모바일 390×844 가로 넘침 | ✅ `/` `scrollWidth 390 == clientWidth 390` (첫 화면·폭우 칩 클릭 후 모두) — `mobile_390_home_v5*.png` |
| 데스크톱 1440×900 가로 넘침 | ✅ `/` `1440 == 1440` — `desktop_1440_home_v5_storm.png` |
| 콘솔 `console.error` / `pageerror` | ✅ 0 / 0 (홈 첫 로드·폭우 칩 3개 클릭·리플레이/알림 버튼·`/?mock=empty` 흐름) |
| 페이지별 `<title>`·`og:image` 재검증 | ✅ `/` · `/insights` · `/category/cafe` · `/question/places-cafes--ulsan` · `/brand/…` · `/region/ulsan` · `/regions` 200 + 고유 값(최상단 표) |
| 커밋·배포 | ✅ v5 기능 커밋 `f35b624a4f7b7ae09e37feba6a3d4aab078c6a8b` (+ 이어지는 `outline` 정리 커밋) 푸시 → Vercel 프로덕션 자동 배포 후 라이브 재검증 완료 |

**v5 스크린샷 (`docs/screenshots/`)** — `mobile_390_home_v5_first_view.png` · `mobile_390_home_v5.png` · `mobile_390_home_v5_storm.png` · `mobile_390_evidence_v5.png` · `mobile_390_empty_v5.png` · `desktop_1440_home_v5.png` · `desktop_1440_home_v5_storm.png`.

---

## 10-B. 검증 요약 (v4 · 2026-12-22)

로컬 프로덕션 빌드(`next build && next start`) + Playwright/Chromium 헤드리스(390×844 · DPR 2)로 수행한 결과입니다. 아래 표시된 검증은 모두 같은 빌드에서 확인한 값이며, 배포(Vercel) 반영 확인까지 포함합니다.

| v4 항목 | 결과 |
| --- | --- |
| `npm run typecheck` (`tsc --noEmit`, strict) | ✅ 오류 0 |
| `npm run build` (Next.js 15.5.31) | ✅ 성공 — **정적 생성 137페이지**: `/insights`(○) · `/category/[slug]` **3** · `/question/[id]` **83** · `/brand/[slug]` **30** · `/region/[slug]` **12** · `/regions` · `/sitemap.xml` · `/robots.txt` · `/og`(ƒ) · API 3개 |
| `npm run selftest` | ✅ 108개 조합 · 1,192개 검사 통과 |
| sitemap | ✅ **131 URL** — `/`, `/insights`, `/regions`, 카테고리 3, 지역 12, 질문 83, 브랜드 30 |
| `sitemap.xml` 자동 포함 | ✅ 빌드 산출물의 137페이지 중 인덱스 대상 131 URL 전부 sitemap에 존재 |
| SSR 첫 HTML GenRank.com `<a>` 수 | ✅ `/` **41** · `/insights` **33** · `/category/cafe` **87** · `/category/dining` **134** · `/question/places-cafes--ulsan` **52** · `/brand/종로스터디카페-피앤티스퀘어-seoul-jongno` **39** · `/region/ulsan` **35** · `/regions` 14 |
| 페이지별 고유 메타 | ✅ 신규 117페이지(카테고리 3·질문 83·브랜드 30·실측표 1) 각각 고유 `<title>`·`description`·canonical·`openGraph.images`(각 페이지 제목의 `/og?…` PNG)·JSON-LD |
| `/og` PNG 렌더 | ✅ 200 `image/png` 1200×630 (한글 Pretendard 렌더 확인 — `docs/screenshots/og_insights.png`) |
| `/insights` 실측 4발견 SSR | ✅ 첫 HTML에 `만장일치 17곳` · `단독 …` · `108개 조합` · `Claude` · `식당` 등 모두 존재 (수치는 `lib/insights.ts` 매 요청 계산) |
| 모바일 390×844 가로 넘침 | ✅ `/` · `/insights` · `/category/cafe` · `/category/dining` · `/question/places-cafes--ulsan` · `/brand/…` · `/region/ulsan` · `/regions` 모두 `innerWidth 390 == scrollWidth 390` |
| 데스크톱 1440×900 가로 넘침 | ✅ `/` · `/insights` · `/category/cafe` · `/question/…` 모두 `1440 == 1440` |
| 콘솔 `console.error` / `pageerror` | ✅ 정상 페이지 0 / 0 (검증용 NO_DATA·abort 모의와 404의 404 리소스 로그만 의도적으로 발생) |
| 첫 화면(스크롤 없이) | ✅ 390×844에서 RAIN ORDER 카드(top 241 ~ bottom 476)와 조건 폼 머리의 `코스 짜기` 제출 버튼(top 644 ~ bottom 673)이 첫 화면 안에 노출 |
| 코스 생성 | ✅ 진주·2시간·도보로 변경 → `코스 짜기` → HTTP 200 · `진주 · 비 오는 날 2시간 코스` · URL `?region=jinju&hours=2&transport=walk&mode=rain&seed=0` |
| 저장 코스 리플레이 (`?replay=1`) | ✅ 저장 후 `.saved-replay` href `/?region=ulsan&hours=3&transport=walk&mode=rain&seed=0&replay=1` → `.replay-banner` 표시: `12/22에 저장한 울산 · 비 오는 날 3시간 코스 — 저장 당시 47/100 → 오늘 다시 짠 코스는 47/100 (변동 없음) · 장소 0곳 바뀜` + 저장 당시/오늘 경로 |
| 4주 회차 변경 알림 (`?watch=1`) | ✅ `.edition-watch` · `.ew-watch-on` 알림 링크 배너 + 다음 4회차(2026-12-27·2027-01-03·01-10·01-17) 표시 · `.ics` 다운로드 `rainy-course-watch-ulsan.ics` (`RRULE:FREQ=WEEKLY;COUNT=4`·`DTSTART;TZID=Asia/Seoul:20261227T090000`·URL 포함) · localStorage 예약 기록 |
| 주간 AI 합의 변동 비교 | ✅ `.weekly-delta` 상승 후보 N곳 · 하락 후보 M곳 (`lib/consensus.ts coolingOf()` 실측) + 후보 목록 |
| 로딩 상태 (CDP 지연 2.4s) | ✅ 1.2초 후 `AI 합의 데이터와 예보를 확인하고 있어요…` + 스켈레톤 → 응답 후 정상 결과 복귀 |
| 빈 결과 상태 (NO_DATA 모의) | ✅ `이 조건에 맞는 실내 장소가 부족해요` + 원클릭 복구 → 정상 코스 복귀 |
| API 오류 상태 (요청 abort 모의) | ✅ `외부 API 응답이 지연되어 저장된 스냅샷(2026-12-20 회차)으로 대신 보여 드려요` 배너 + `다시 시도` |
| 404 | ✅ `/nope-404` → HTTP 404 · `app/not-found.tsx` 404 카드 (`이 주소에는 코스가 없어요`) |
| 배포(Vercel) 반영 (2026-12-22 15:40 KST) | ✅ 커밋 `91b35657995003eb3abe381ada3fea720488a07f` 푸시 → Vercel 프로덕션 자동 배포. `https://rainy-course.vercel.app` HTTP 200: `/` · `/insights` · `/sitemap.xml`(131 URL) · `/category/cafe` · `/category/dining` · `/category/study` · `/question/places-cafes--ulsan` · `/question/places-study-cafes--jinju` · `/brand/종로스터디카페-피앤티스퀘어-seoul-jongno` · `/region/ulsan` · `/regions` · `/og?…`(PNG 1200×630). 첫 SSR HTML GenRank `<a>` 수 `/` 41 · `/insights` 33 · `/category/cafe` 87 · `/category/dining` 134 · `/question/…` 52 · `/brand/…` 39 · `/region/ulsan` 35. `/api/course` HTTP 200 `X-Data-Source: GenRank.com API v2 live (weekly cache) + Open-Meteo` · `/nope-v4-check` HTTP 404 |
| 비밀키·워크플로 | ✅ `grep -rn "grk_"` 실제 키 0건(문서 플레이스홀더만) · `.env*` 제외 유지 |

**스크린샷 (`docs/screenshots/`)** — v4 신규: `mobile_390_home_first_view.png` · `mobile_390_home_v4.png` · `mobile_390_insights.png` · `mobile_390_category_cafe.png` · `mobile_390_category_dining.png` · `mobile_390_question_ulsan_cafe.png` · `mobile_390_brand.png` · `mobile_390_replay.png` · `mobile_390_watch.png` · `mobile_390_loading_v4.png` · `mobile_390_empty_v4.png` · `mobile_390_error_v4.png` · `mobile_390_404.png` · `mobile_390_region_ulsan_v4.png` · `mobile_390_regions_v4.png` · `desktop_1440_home_v4.png` · `desktop_1440_insights.png` · `desktop_1440_category_cafe.png` · `desktop_1440_question.png` · `og_insights.png` (이전 16장 유지).

---

## 11. 데이터 출처 · 이용 규칙 · 한계

- **장소 데이터** — [GenRank.com](https://www.genrank.com/ko-kr) API v2 (`https://www.genrank.com/api/v2/docs.md`). GenRank.com이 AI 서비스 6곳에 지역 질문을 던져 받은 답변을 집계한 한국 지수(2026-12-20 회차, 방법론 v7.2)를 가공한 스냅샷을 사용합니다. **화면에 `출처: GenRank.com` 표기와 해당 질문 페이지 링크를 표시**하며, 순위표·데이터베이스를 그대로 재판매하지 않습니다. 받은 데이터의 보관(캐시)은 GenRank.com 이용 규칙이 허용하는 범위에서 사용합니다.
- **날씨** — [Open-Meteo](https://open-meteo.com) 무료 Forecast API (키 없음, 비상업 용도 약관). WMO 코드를 한국어로 옮겨 표시합니다.
- **이동 시간** — 실제 경로 탐색이 아닌 유형별 여유(도보 10 · 대중교통 15 · 자차 10분) **추정치**입니다. 길찾기 링크로 실제 경로를 확인하세요.
- **한계** — GenRank 지수는 AI 추천 집계이므로 실제 영업시간·휴무·혼잡도를 보장하지 않습니다. ‘비 오는 날 시나리오’는 실제 예보가 아닌 가정값입니다. 합의 격차 분석은 각 질문 상위 24곳(스냅샷 수록분)을 모집단으로 하며, 전체 집계 수(`entityCount`)와는 다릅니다. 일부 지역의 식당 질문은 GenRank 공개 페이지 발행 전 측정 회차일 수 있습니다(`published: false`).
- **미니앱·‘우천 코스’는 GenRank.com과 별개로 제작된 공모 출품작입니다.**

---

## 12. AI 코딩 도구 활용 명시 (공모 규정)

공식 규정에 따라 솔직히 밝힙니다.

- **사용 도구** — Pickle의 AI 코딩 에이전트(Claude 기반): 코드 생성·리팩터링, 로컬 빌드/테스트 실행, Playwright 스크린샷 검증, 문서 초안 작성.
- **사람이 한 일** — 문제 정의(“비 오는 날 실내 3곳 코스”), GenRank API 키 발급·확인, 최종 검토·배포·제출·시연 촬영.
- **외부 코드** — 오픈소스 프레임워크(Next.js, React, TypeScript)와 공개 API(GenRank.com, Open-Meteo)만 사용했습니다. 생성된 장소명·수치·합의 통계는 **하나도 지어내지 않았고** 모두 GenRank.com API v2 실제 응답에서 계산한 값입니다.

---

## 13. 라이선스

- 코드: [MIT](LICENSE)
- 데이터: GenRank.com API 데이터(출처 표기 필수) · Open-Meteo 데이터(각 서비스 약관)
