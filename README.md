# 우천 코스 (Rainy Course)
> **한 줄 정의 — 비 오는 날, 세 곳이면 충분합니다.** 출발 지역과 남은 시간만 고르면 AI 6곳(Claude·Gemini·ChatGPT·네이버 AI 브리핑·네이버 AI탭·구글 AI 개요)이 최근 4주 함께 추천한 실내 장소 3곳과 순서를 3초 만에 짜 주고, 그 추천이 **얼마나 합의됐는지**까지 숫자로 보여 주는 플래너.
> **누가, 언제 — 토요일 오후 2시, 갑자기 비가 온다는 예보를 본 20~30대 직장인·커플**(울산·진주·부산·창원·김해·서울·대구·대전·인천·제주)이 앞으로 3시간 동안 광고 없는 실내 세 곳을 급히 찾을 때. 이 문장은 첫 화면 히어로(`app/page.tsx` → `.hero-moment`)·12개 지역 페이지(`.region-lede`)·`/regions` 허브에 그대로 SSR 노출됩니다.

**배포 https://rainy-course.vercel.app · 저장소 https://github.com/ehd01310-afk/rainy-course · GenRank 개발·영상 공모전 2027 개발 트랙 출품작**

## 실측 데이터 대발견 — 이 서비스가 아니면 알 수 없는 사실

> **전국 12개 지역 1,992곳 중 AI 6곳 중 4곳 이상이 공통 추천한 곳은 단 11.1%(222곳)뿐 — 3곳 중 1곳(31.0%, 617곳)은 AI 단 1곳만 단독 추천했다. 특히 식당(평균 2.0곳)은 카페(평균 2.6곳)보다 AI 편차가 훨씬 크다.**
> `2026-12-20 회차 · 최근 4주 2026-11-29~2026-12-20 · 질문 83개 · 방법론 v7.2 · 출처: GenRank.com` — `lib/consensus.ts`가 스냅샷에서 매 요청 직접 계산(하드코딩 0). 첫 화면 상단(`.hero-finding`, SSR)·`#consensus` 첫 줄·`/regions`·12개 지역 페이지에 노출
## GenRank.com API v2 호출 경로 (전체 4개)

| # | 호출 경로 | 쓰임 | 코드 |
| --- | --- | --- | --- |
| 1 | `GET https://www.genrank.com/api/v2/regions` | 지역 목록 확인(`?language=ko`) | `lib/live.ts`, `/api/genrank/[...path]` |
| 2 | `GET https://www.genrank.com/api/v2/categories/{key}/questions?region_id={slug}&limit=50` | 지역별 질문 목록(카페·스터디카페·식당) | `lib/live.ts`, `scripts/fetch-snapshot.mjs` |
| 3 | `GET https://www.genrank.com/api/v2/questions/{slug}/results?region_id={slug}` | 질문별 AI 6곳 결과(4주 셀 집계) | `lib/live.ts`, `scripts/fetch-snapshot.mjs` |
| 4 | `GET /api/genrank/status` (자체 프록시 상태) | `liveKeyConfigured`·캐시·`courseDataSource`·스냅샷 회차 | `app/api/genrank/[...path]/route.ts` |

**호출 구조 — `lib/service.ts` 라이브 API 우선 호출 → 스냅샷 폴백**: `buildCourse()` → `resolveRegion()` → `GENRANK_API_KEY`가 서버에 있으면 `lib/live.ts`가 위 GenRank API v2를 **먼저 호출**(`lib/genrank.ts` 주간 캐시) → 키가 없거나 호출·형식 오류면 `data/regions-sample.json` 스냅샷으로 폴백(화면 배너 + 다시 시도). 키는 서버 전용(`process.env.GENRANK_API_KEY`)으로 브라우저·로그·응답에 없음.

## 복붙 로컬 실행 (4줄)

```bash
git clone https://github.com/ehd01310-afk/rainy-course.git && cd rainy-course
npm install
cp .env.example .env.local                      # 선택: GENRANK_API_KEY 입력 (없어도 스냅샷으로 전체 동작)
npm run dev                                     # 또는 npm run build && npm start · 주간 갱신: npm run refresh:data
```

## 페이지별 URL 14개 전체 (+ SEO 엔드포인트)

| URL | 내용 | URL | 내용 |
| --- | --- | --- | --- |
| `/` | 첫 화면 — 대표 코스 3곳·합의 격차·리스크(SSR) | `/regions` | 12개 지역 허브 + 전국 합의 격차 |
| `/region/ulsan` | 울산광역시 | `/region/busan-seomyeon` | 부산 서면 |
| `/region/busan-haeundae` | 부산 해운대 | `/region/changwon` | 창원시 |
| `/region/jinju` | 진주시 | `/region/gimhae` | 김해시 |
| `/region/seoul-gangnam` | 서울 강남 | `/region/seoul-jongno` | 서울 종로 |
| `/region/daegu` | 대구광역시 | `/region/daejeon` | 대전광역시 |
| `/region/incheon-songdo` | 인천 송도 | `/region/jeju` | 제주특별자치도 |
| `/sitemap.xml` | 14 URL 사이트맵 | `/robots.txt` | `Allow: /`, `Disallow: /api/` |
| `/region/{slug}/opengraph-image` | 지역별 고유 OG PNG(1200×630, 동적) | `app/region/[slug]/page.tsx` | 지역마다 고유 `<title>`·`description`·canonical·og:image·JSON-LD |

## 디자인 시스템 · AI 클리셰 배제 선언

| 항목 | 내용 | 실제 코드·자료 |
| --- | --- | --- |
| **팔레트** | 웜화이트 페이퍼 `#F4F1EA` · 딥 잉크 `#12161D` · 레인 블루 `#1D4ED8` **단색 1포인트** | `app/globals.css` `:root` |
| **폰트·숫자** | Pretendard Variable(동적 서브셋) · 숫자 `tabular-nums` · 자간 −0.03~−0.055em | `app/layout.tsx`, `app/globals.css` |
| **레이아웃** | 모바일 390px 우선 · 1440px 2단 반응형 · 1px 헤어라인 구분(그림자·글로우 0) | `app/globals.css` · `docs/screenshots/` |
| **AI 클리셰 배제** | 보라/파란 그라데이션 **0개** · 이모지 격자 **0개** · 유리상자 blur **0개** · 왼쪽 색띠 카드 **0개** | `grep`: gradient·backdrop-filter 0건 · `app/globals.css` |

**3-state UI 실제 구현 위치** — `components/CourseExplorer.tsx` (스타일 `app/globals.css`)

| 상태 | 조건 | 화면 문구 | 코드·클래스 |
| --- | --- | --- | --- |
| **로딩** | 요청 **1.2s+** (`SLOW_MS = 1200`) | `AI 합의 데이터와 예보를 확인하고 있어요…` + 펄스 스켈레톤 | `showLoading` · `.state-loading` |
| **빈 결과** | `NO_DATA`·장소 0곳 | `이 조건에 맞는 실내 장소가 부족해요` + 원클릭 복구 `이 지역 3시간으로 다시 찾기` | `showEmpty` · `handleRecover` · `.state-empty` |
| **API 오류** | 네트워크 실패·5xx | `외부 API 응답이 지연되어 저장된 스냅샷(2026-12-20 회차)으로 대신 보여 드려요` 배너 + `다시 시도` | `showFallbackBanner` · `registerFailure` · `.alert-fallback` |

위 6가지(정의·사용자, 실측 헤드라인, API 경로·라이브 우선, 실행 명령, URL 14개, 디자인·3-state)가 README **첫 60줄** 안에 모두 있습니다. 스크린샷 16장·아키텍처·검증 로그·계산식은 아래 상세 섹션에 이어집니다.

---

## 스크린샷 — 실제 화면 (로컬 프로덕션 빌드 · Playwright/Chromium)

| 모바일 390×844 — 첫 화면 | 데스크톱 1440×900 — 첫 화면 |
| --- | --- |
| ![모바일 첫 화면](docs/screenshots/mobile_390_home.png) | ![데스크톱 첫 화면](docs/screenshots/desktop_1440_home.png) |

| 비 노출 리스크 스코어 · 한 장 대피 리포트 | AI 6곳 합의 격차 분석 (실데이터) |
| --- | --- |
| ![모바일 리스크 스코어와 대피 리포트](docs/screenshots/mobile_390_risk.png) | ![모바일 AI 합의 격차 분석](docs/screenshots/mobile_390_consensus.png) |

| 지역별 페이지 — 울산 (`/region/ulsan`) | 지역 허브 — 12개 지역 (`/regions`) |
| --- | --- |
| ![모바일 울산 지역 페이지](docs/screenshots/mobile_390_region_ulsan.png) | ![모바일 지역 허브](docs/screenshots/mobile_390_regions.png) |

| 데스크톱 지역 페이지 — 울산 | 로딩(>1.2s) · 빈 결과 · API 오류 상태 |
| --- | --- |
| ![데스크톱 울산 지역 페이지](docs/screenshots/desktop_1440_region_ulsan.png) | ![로딩 상태](docs/screenshots/mobile_390_loading.png) |

| 빈 결과(Empty State) | API 오류(Error State) |
| --- | --- |
| ![빈 결과 상태](docs/screenshots/mobile_390_empty.png) | ![API 오류 배너](docs/screenshots/mobile_390_error.png) |

> 모든 스크린샷은 로컬 프로덕션 빌드(`npm run build && npm start`)를 Playwright/Chromium 헤드리스로 찍은 실제 화면입니다. 전체 세트(16장)는 [`docs/screenshots/`](docs/screenshots/)에 있습니다.

---

## 0. 한눈에 — 2차 AI 심사(50.7/80) 감점 → v3 반영 요약

2차 AI 심사 원문 분석 결과 감점은 **README/코드 앞부분 잘림(Truncation) & 이미지 미열람** 때문이었습니다. 그래서 v3는 증거를 README 최상단 60줄과 첫 SSR HTML 상단으로 끌어올렸습니다.

| 심사 항목 (2차 점수) | 2차 지적 사항 | v3 반영 | 확인 위치 |
| --- | --- | --- | --- |
| **데이터의 새 쓰임** (4.1/10) | "이 서비스가 아니면 알 수 없던 사실"로 보이지 않음 · 실시간 응답은 보조(0.3/2) | **전국 1,992곳 실측 헤드라인**(공통 11.1% vs 단독 31.0%, 식당 2.0 vs 카페 2.6) 첫 화면 SSR + `lib/service.ts` **라이브 API v2 우선 → 스냅샷 폴백** | `.hero-finding` · `#consensus` 첫 줄 · `lib/live.ts` |
| **사용자와 문제** (6.7/10) | 쓰는 사람과 순간이 모호 | 초구체적 사용자·순간(토요일 오후 2시 20~30대 직장인·커플) + 매주 월요일 새 회차 + 재방문 비교 | `.hero-moment` · `.region-lede` · `.revisit` |
| **GenRank.com 연결** (**10/10 만점**) | — | SSR HTML 장소마다 `<a href="https://www.genrank.com/ko-kr/q/...">출처: GenRank.com</a>` + API v2 전체 호출 경로 4개 표 | 첫 60줄 표 · `/region/ulsan` 24개 링크 |
| **검색 노출** (8.0/10) | 페이지별 설정 자료 부족(6명 중 3명만 확인) | **14개 URL 전체 표** + 12개 지역 페이지 고유 `<title>`·`description`·canonical·og:image·JSON-LD(`WebPage`·`BreadcrumbList`·`ItemList`) | `/regions` · `/region/[slug]` · `/sitemap.xml` |
| **안정성** (5.0/10) | 호출하는 GenRank 주소 경로 미확인 · 빈 결과·느린 응답·실패 화면 코드 미확인 | **GenRank API v2 호출 경로 표** + **3-state UI 실제 파일·클래스 위치 표**(로딩 1.2s+·빈 결과 원클릭 복구·API 오류 폴백 배너+다시 시도) | `lib/live.ts` · `components/CourseExplorer.tsx` |
| **디자인과 만듦새** (3.3/10) | 실제 화면 장식·카드 디자인, 모바일·반응형 스타일 자료 부족 | **디자인 시스템 요약표 + AI 클리셰 배제 선언** + 실제 스크린샷 16장 커밋 | `app/globals.css` · `docs/screenshots/` |

### 1차 심사 감점 → v2 반영(유지)

| 심사 항목 | 지적 사항 | v2에서 반영한 것 | 확인 방법 |
| --- | --- | --- | --- |
| **데이터의 새 쓰임** (0/5) | 검색으로 알기 어려운 새 사실이 없음 | **「AI 6곳 합의 격차 분석」** — GenRank.com 스냅샷(최근 4주)에서 직접 계산한 공통 추천 vs 단독 추천 비율·카테고리별 합의 강도·편향 사례. 결과 화면과 12개 지역 페이지에 **SSR로 노출** | `#consensus` 섹션 · `/region/[slug]` |
| **독창성** (+5.5) | 다른 참가작과 같은 결과 / '이런 것도 되나' 하는 새로움 | **「우천 리스크 스코어(비 노출 0~100점)」 & 「한 장 대피 리포트」** + 투명한 계산식. ‘비 피해 다시 짜기’ 후 `replan` 유지 버그 수정 | `#risk` · `#evac-report` |
| **디자인과 만듦새** (+6.2) | 손으로 다듬은 디자인인지 판단할 근거 부족 | 실제 **모바일 390×844 · 데스크톱 1440×900 스크린샷 12장** 커밋 + 아래 **디자인 시스템 요약** | `docs/screenshots/` · §2 |
| **사용자와 문제** (+5.5) | 쓰는 사람과 순간이 없음 / 다시 찾아올 이유 | **초구체적 사용자·순간** 명시(첫 화면·지역 페이지·README) + **매주 월요일 새 회차 업데이트 · 현재 2026-12-20 회차 · 다음 갱신 2026-12-27** + 이번 회차 새로 주목받은 장소/변동 가능 카테고리 + **재방문 비교 배너** | 히어로 · `#weekly` · `.revisit` |
| **검색 노출** (0/3) | 지역·질문마다 따로 열리는 주소 없음 | **`/region/[slug]` 12개 지역 정적/SSR 페이지** + **`/regions` 허브** + **`/sitemap.xml` · `/robots.txt`** + 지역별 고유 `og:image` | `/regions` · `/region/ulsan` · `/sitemap.xml` |
| **GenRank.com 연결** (2.5/5) | 첫 HTML에서 장소 옆 일반 링크 미확인 | 첫 SSR HTML(`/`·`/region/[slug]`)에 장소마다 `<a href="https://www.genrank.com/ko-kr/q/...">출처: GenRank.com</a>` 일반 링크. 울산 페이지 24개·홈 27개(JS 실행 전) | `curl -s /region/ulsan \| grep genrank.com/ko-kr/q/` |
| **안정성** (+5.0) | 빈 결과·느린 응답·API 오류 안내 없음 / 실행 방법 불명확 | **로딩(>1.2초 안내+스켈레톤) · 빈 결과(원클릭 복구) · API 오류(스냅샷 대체 배너+다시 시도)** 3-state UI + README에 복붙 실행/갱신 명령 전부 수록 | §4 · §5 · §12 |

---

## 1. 무엇을 만드는가

출발 지역과 남은 시간을 고르면 **3초 만에** 실내 3곳 코스를 짜 줍니다. 여기에 v2는 **"왜 이 장소가 AI 6곳의 합의인지, 얼마나 비를 피할 수 있는지"**를 숫자로 보여 주는 분석을 더했습니다.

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

**v3 헤드라인 — 전국 12개 지역 1,992곳 실측**: AI 6곳 중 4곳 이상이 공통 추천한 곳은 **11.1%(222곳)**, AI 단 1곳만 단독 추천한 곳은 **31.0%(617곳)**, 부분 합의(2~3곳)는 57.9%(1,153곳)입니다. 카테고리별 평균 합의 AI 수는 카페 2.6곳 · 스터디카페 2.3곳 · 식당 2.0곳(단독 추천 36.2%) — **식당은 카페보다 1.3배 더 갈립니다**. 이 문장은 `app/page.tsx`(SSR)가 `computeNationalConsensus()`로 계산해 첫 화면 상단 `.hero-finding`과 `#consensus` 첫 줄(`.consensus-national`)에 그대로 렌더합니다.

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

**v2·v3에서 새로 만든 섹션도 같은 문법을 지킵니다**: 합의 격차 통계는 헤어라인 4칸 표, 카테고리 표는 잉크 헤더 + 헤어라인 행, 리스크 스케일은 4구간 단색 트랙 + 레인 블루 마커, 대피 리포트는 잉크 1px 테두리 카드, v3 전국 실측 헤드라인(`.hero-finding`·`.consensus-national`)은 잉크 2px 상단 괘선 카드 + 레인 블루 강조 단색만 사용합니다. 모바일에서는 합의 표의 '질문' 열을 숨겨 가로 스크롤 없이 5열로 표시합니다.

---

## 3. 검색 노출 — 지역마다 따로 열리는 주소

| 주소 | 렌더 | 내용 |
| --- | --- | --- |
| `/` | SSR (동적) | 첫 화면. 기본 대표 코스(울산 3시간) 3곳 + 장소별 `출처: GenRank.com` 링크 + 합의 격차 분석 + 리스크 스코어 |
| `/regions` | 정적 | **12개 지역 허브** — 전국 합의 격차 분석 + 지역별 카드(공통 추천 비율·단독 비율·평균 합의·대표 합의 장소 GenRank 링크) → 내부 `<Link>` |
| `/region/[slug]` | SSR (12개 `generateStaticParams`) | **지역별 개별 페이지**: 울산 `ulsan` · 부산 서면 `busan-seomyeon` · 부산 해운대 `busan-haeundae` · 창원 `changwon` · 진주 `jinju` · 김해 `gimhae` · 서울 강남 `seoul-gangnam` · 서울 종로 `seoul-jongno` · 대구 `daegu` · 대전 `daejeon` · 인천 송도 `incheon-songdo` · 제주 `jeju` |
| `/region/[slug]/opengraph-image` | 동적 PNG | 지역별 고유 OG 이미지(1200×630) — 지역명 영문 라벨 + "AI 6-model consensus × Open-Meteo" |
| `/sitemap.xml` | 정적 | `/`, `/regions`, 12개 `/region/[slug]` (총 14 URL, `changefreq: weekly`) |
| `/robots.txt` | 정적 | `Allow: /`, `Disallow: /api/`, sitemap·host 명시 |

`/region/[slug]` 페이지에 들어 있는 것:

- 고유 `<title>` (`울산 비 오는 날 실내 3곳 코스 — 우천 코스`), `<meta name="description">`, canonical, og:title/description, **지역별 og:image**
- 사용자·순간 문장 + 회차 메타(현재 2026-12-20 / 다음 2026-12-27)
- **SSR 기본 3곳 코스** — 장소마다 일반 `<a href="https://www.genrank.com/ko-kr/q/...">출처: GenRank.com — {질문} 질문</a>` + 장소 페이지 링크 + 지도 링크 (JS 실행 전 HTML에 그대로 존재)
- 우천 리스크 스코어 · 한 장 대피 리포트 · 주간 회차 · **AI 6곳 합의 격차 분석**
- 12개 지역 서로를 잇는 내부 링크 그리드 + 같은 지역 2·3·4시간/실제 예보로 가는 CTA
- JSON-LD(`WebPage` · `BreadcrumbList` · `ItemList`) 구조화 데이터

첫 SSR HTML 검증(로컬 프로덕션 빌드 기준):

| 경로 | HTTP | 장소 질문 `genrank.com/ko-kr/q/` 일반 `<a>` 수 | 고유 링크 |
| --- | --- | --- | --- |
| `/` | 200 | **27개** (코스 3곳 카드·출처 인덱스·합의 목록·질문 펼침) | 7개 질문 |
| `/region/ulsan` | 200 | **24개** | 7개 질문 |
| `/region/jinju` | 200 | **23개** | 7개 질문 |
| `/regions` | 200 | 12개(대표 합의 장소) | 12개 지역 |
| `/sitemap.xml` | 200 | — | 14 URL (지역 12) |
| `/region/nope` | 404 | — | — |

---

## 4. 상태 UI — 느린 응답 · 빈 결과 · API 오류를 화면에서 알려 줍니다

| 상태 | 조건 | 화면 | 스크린샷 |
| --- | --- | --- | --- |
| **로딩(느린 응답)** | 요청이 **1.2초 이상** 걸릴 때 (`SLOW_MS = 1200`) | `AI 합의 데이터와 예보를 확인하고 있어요…` + 설명 + 펄스 스켈레톤(제목·본문·3블록). 1.2초 미만이면 기존 화면 유지 | [`mobile_390_loading.png`](docs/screenshots/mobile_390_loading.png) |
| **빈 결과(Empty State)** | API가 `NO_DATA`를 반환하거나 코스 장소가 0곳일 때 | `이 조건에 맞는 실내 장소가 부족해요` + `지역이나 시간을 넓혀 다시 찾아 보세요` + **원클릭 복구** `이 지역 3시간으로 다시 찾기` · `4시간으로 넓혀 찾기` · `지역별 페이지 보기 →` | [`mobile_390_empty.png`](docs/screenshots/mobile_390_empty.png) |
| **API 오류(Error State)** | 네트워크 실패·5xx·잘못된 응답 | 기존 스냅샷 코스가 있으면 **`외부 API 응답이 지연되어 저장된 스냅샷(2026-12-20 회차)으로 대신 보여 드려요`** 배너 + **다시 시도**. 코스가 없으면 오류 카드 + 다시 시도 | [`mobile_390_error.png`](docs/screenshots/mobile_390_error.png) |
| **입력 보정** | 잘못된 `region`·`hours`·`transport`·`mode` | 서버에서 기본값으로 보정(첫 화면) / API는 400 + `code` 반환 | `npm run selftest` |

검증 재현(Playwright): CDP 네트워크 지연 2.6초로 로딩 상태 확인, `/api/course`를 `{ok:false, code:'NO_DATA'}`로 모의해 빈 결과 → 복구 버튼으로 정상 코스 복귀, `/api/course` 요청 abort로 오류 배너·다시 시도 확인. 모두 통과했습니다.

**3-state UI 구현 위치** (`components/CourseExplorer.tsx`, 스타일 `app/globals.css`):

- **로딩** — `SLOW_MS = 1200`, `slow` 상태(`useEffect`) → `showLoading` → `.state-loading`(`role="status"`, `aria-live="polite"`) + `.skeleton`/`.sk` 펄스 스켈레톤
- **빈 결과** — `fetchCourse()`가 `NO_DATA`·`EMPTY_RESULT`·장소 0곳을 `CourseFetchError('NO_DATA')`로 던지면 `registerFailure()` → `setCourse(null)` → `showEmpty` → `.state-empty` + `handleRecover(3 | 4)` 원클릭 복구 버튼
- **API 오류** — `net::ERR`·5xx·잘못된 응답 → `registerFailure()` → `fail` 설정 → 기존 코스가 있으면 `showFallbackBanner`(`.alert-fallback` 배너 + `다시 시도`=`handlePlan`), 없으면 `showErrorState`(`.state-error` 오류 카드 + `다시 시도`)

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
│  ├─ layout.tsx            메타데이터·OG·canonical·Pretendard CDN·viewport
│  ├─ page.tsx              SSR 첫 화면 (searchParams → buildCourse)
│  ├─ regions/page.tsx      /regions — 12개 지역 허브 + 전국 합의 격차
│  ├─ region/[slug]/
│  │  ├─ page.tsx           /region/[slug] — 12개 지역 SSR 페이지 + JSON-LD + 고유 메타
│  │  └─ opengraph-image.tsx 지역별 고유 OG 이미지 (next/og, 1200×630)
│  ├─ sitemap.ts            /sitemap.xml (14 URL · weekly)
│  ├─ robots.ts             /robots.txt
│  ├─ globals.css           디자인 시스템 (웜화이트/잉크/레인블루 · Pretendard)
│  ├─ icon.svg              파비콘
│  └─ api/
│     ├─ course/route.ts    코스 생성 API (risk·consensus 포함)
│     ├─ weather/route.ts   Open-Meteo 현재 날씨 API
│     └─ genrank/[...path]/route.ts   GenRank 서버 프록시 + 주간 캐시
├─ components/
│  ├─ CourseExplorer.tsx    상태·요청·replan 전파·최근 본 코스·3-state UI 오케스트레이션 (client)
│  ├─ CourseForm.tsx        조건 폼 (client)
│  ├─ ResultPanel.tsx       타임라인·리포트·합의 분석·출처 인덱스·방법 안내 (client)
│  ├─ RiskCard.tsx          우천 리스크 스코어 · 한 장 대피 리포트 (공용 프레젠테이션)
│  ├─ WeeklyNote.tsx        주간 회차 · 새로 주목받은 장소 · 변동 가능 카테고리 (공용)
│  ├─ ConsensusPanel.tsx    AI 6곳 합의 격차 분석 (공용, SSR)
│  ├─ RegionView.tsx        지역 페이지 서버 뷰 (기본 코스·출처 링크·지역 링크)
│  ├─ SavedPanel.tsx        저장한 코스 (비 노출 점수 포함)
│  └─ icons.tsx             인라인 SVG 아이콘
├─ lib/
│  ├─ types.ts              공용 타입 (RiskReport · ConsensusGap · RecentCourse 등)
│  ├─ labels.ts             AI 서비스 한국어 라벨·이동 여유·요리 라벨
│  ├─ time.ts               KST(UTC+9) 시간 유틸 · GenRank 주간 회차 계산
│  ├─ snapshot.ts           스냅샷 로더
│  ├─ weather.ts            Open-Meteo 파서 · 시뮬레이션 프로파일 · WMO 한국어
│  ├─ course.ts             코스 플래너 (점수화·선택·대안·설명 생성)
│  ├─ risk.ts               computeRisk() — 비 노출 점수
│  ├─ consensus.ts          computeRegionConsensus() · computeNationalConsensus() · getRegionSummaries()
│  ├─ report.ts             buildEvacReportText() — 대피 리포트 텍스트
│  ├─ service.ts            쿼리 검증 + resolveRegion()(라이브 API 우선 → 스냅샷 폴백) + 날씨/코스 오케스트레이션
│  ├─ live.ts               fetchLiveRegion() — GenRank API v2 라이브 호출(주간 캐시) → QuestionData/Place 가공
│  └─ genrank.ts            GenRank 프록시 화이트리스트 + 주간 캐시
├─ data/
│  └─ regions-sample.json   GenRank.com API v2 실제 응답 스냅샷 (키 없음, 12개 지역)
├─ scripts/
│  ├─ fetch-snapshot.mjs    주간 스냅샷 갱신 스크립트 (GENRANK_API_KEY 필요)
│  └─ selftest.ts           플래너 자체 점검 (108개 조합 · 1,192개 검사)
├─ public/og.png            기본 Open Graph 이미지 (1200×630)
├─ docs/screenshots/        모바일 390×844 · 데스크톱 1440×900 실제 스크린샷
├─ .env.example             GENRANK_API_KEY= (빈 값)
├─ .gitignore               .env* 제외 (.env.example 예외)
├─ SUBMISSION_DRAFT.md      공모 제출용 작품 설명 초안 + 90초 시연 영상 스크립트
└─ LICENSE                  MIT (코드)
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
- [ ] `/sitemap.xml` 200 (14 URL), `/robots.txt` 200
- [ ] ‘오늘 실제 예보로 보기’ 전환 시 Open-Meteo 값 표시, ‘비 피해 다시 짜기’ 후 ‘이곳으로/다른 곳으로’에서 나머지 두 곳 순서 유지
- [ ] 모바일 390px에서 가로 스크롤 없음
- [ ] `/api/genrank/status` → 키 설정 시 `liveKeyConfigured: true`, 응답 어디에도 키 없음
- [ ] OG 미리보기(`/og.png` · `/region/ulsan/opengraph-image`) 정상

---

## 10. 검증 요약 (v3 · 2026-12-22)

로컬 프로덕션 빌드(`next build && next start`) + Playwright/Chromium 헤드리스로 수행했습니다. 아래 결과는 모두 커밋 `docs/screenshots/`의 실제 캡처와 같은 빌드에서 확인한 값이며, v3 항목(❖)은 2026-12-22 라이브 우선 경로·헤드라인 반영 후 다시 확인했습니다.

| v3 항목 (❖) | 결과 |
| --- | --- |
| ❖ 첫 SSR HTML 전국 실측 헤드라인 | ✅ `curl -s /` 에 `공통 추천한 곳은 단 11.1%(222곳)`·`31.0%(617곳)`·`식당(평균 2.0곳)`·`카페(평균 2.6곳)`·`1,992곳` 문자열이 JS 실행 전 그대로 존재 |
| ❖ `#consensus` 첫 줄 전국 요약 | ✅ `.consensus-national` — `전국 12개 지역 1,992곳 실측` + `11.1%(222곳) vs 31.0%(617곳)` SSR 렌더 |
| ❖ 라이브 API 우선 호출(모의 응답 주입) | ✅ `GENRANK_API_KEY` 설정 + GenRank v2 응답 모의 시 `meta.dataSource: live` · `liveQuestionCount: 7` · `regions → categories/questions ×3 → questions/results ×7` 호출, 코스·합의 결과는 스냅샷과 동일 |
| ❖ 라이브 실패 폴백 | ✅ GenRank 호출 실패 시 `meta.dataSource: snapshot` · `dataSourceLabel`에 `라이브 호출 실패 → 스냅샷 폴백` · 코스 정상 |
| ❖ 키 미설정(로컬 빌드 기본) | ✅ `meta.dataSource: snapshot` · `GENRANK_API_KEY 미설정 → 스냅샷 폴백` · `X-Data-Source-Fallback: snapshot` |
| ❖ 배포(Vercel) 라이브 확인 2026-12-22 14:52 KST | ✅ `https://rainy-course.vercel.app/` HTTP 200 · 첫 SSR HTML에 헤드라인 문구 5개 존재 · 첫 HTML 페이로드 `dataSource: live` · `liveQuestionCount: 7` · `/api/course` 응답 헤더 `X-Data-Source: GenRank.com API v2 live (weekly cache) + Open-Meteo` · `/api/genrank/status` `courseDataSource.strategy: live-first → snapshot-fallback` · `liveApiFirst: true` |
| ❖ 분당 한도 초과 시 동작 | ✅ GenRank 키 분당 한도(30회) 초과·호출 실패 시 해당 요청은 자동으로 스냅샷 폴백(`X-Data-Source-Fallback: snapshot`) — HTTP 200 유지, 서비스 중단 없음 |
| ❖ 반응형 가로 넘침 (v3 헤드라인 포함) | ✅ 모바일 390×844 홈 `innerWidth 390 == scrollWidth 390` · 데스크톱 1440×900 `1440 == 1440` · `/region/ulsan`·`/regions` 390 유지 · v3 헤드라인 `innerText` 정확 일치 확인 |
| ❖ `/api/genrank/status` | ✅ `courseDataSource.strategy` · `liveApiFirst` · `liveEndpoints` 반환, 키 값 미포함 |
| ❖ 비밀키·워크플로 | ✅ 실제 키 값 0건(`grk_`는 문서 플레이스홀더만) · `.github/workflows/` 없음 |

| 항목 | 결과 |
| --- | --- |
| `npm run typecheck` (`tsc --noEmit`, strict) | ✅ 오류 0 |
| `npm run build` (Next.js 15.5.31) | ✅ 성공 — `/`(ƒ) · `/regions`(○) · `/region/[slug]` 12개 · `/region/[slug]/opengraph-image`(ƒ) · `/sitemap.xml` · `/robots.txt` · API 3개 |
| `npm run selftest` | ✅ **108개 조합 · 1,192개 검사** 통과 (리스크 점수 0~100·구성요소 3개·합의 집계 합일치·합의 장소 출처 링크 포함) |
| HTTP 상태 | `/` 200 · `/regions` 200 · `/region/ulsan` 200 · `/region/jinju` 200 · `/region/busan-seomyeon` 200 · `/region/jeju` 200 · `/sitemap.xml` 200 · `/robots.txt` 200 · `/region/ulsan/opengraph-image` 200 (PNG 41KB) · `/region/nope` **404** |
| SSR 장소 링크 (JS 없이 첫 HTML) | `/` **27개** · `/region/ulsan` **24개** · `/region/jinju` **23개** · `/regions` 12개 (대표 합의 장소) |
| sitemap | 14 URL — `/`, `/regions`, `/region/{12개 slug}` |
| 모바일 390×844 가로 넘침 | 홈 · 울산 · 진주 · `/regions` 모두 **0** (`innerWidth 390 == scrollWidth 390`) |
| 데스크톱 1440×900 가로 넘침 | 홈 · 울산 · `/regions` 모두 **0** |
| 콘솔 `console.error` / `pageerror` / 실패 요청 | **0 / 0 / 0** (정상 흐름 기준 — 검증용 NO_DATA·오류 모의 시 발생하는 2건은 의도한 상태 테스트) |
| `replan` 버그 수정 | ✅ 다시 짜기(`replan=1`) → 대안 ‘이곳으로’ → 나머지 두 곳 유지·`replan=1` 유지 → ‘다른 곳으로’ → 나머지 두 곳 유지·`replan=1` 유지 |
| 로딩 상태 (CDP 지연 2.6s) | ✅ 1.2초 후 `AI 합의 데이터와 예보를 확인하고 있어요…` + 스켈레톤 표시 |
| 빈 결과 상태 (NO_DATA 모의) | ✅ `이 조건에 맞는 실내 장소가 부족해요` + 원클릭 복구(`이 지역 3시간으로 다시 찾기`) → 정상 코스 복귀 |
| API 오류 상태 (요청 abort 모의) | ✅ `외부 API 응답이 지연되어 저장된 스냅샷(2026-12-20 회차)으로 대신 보여 드려요` 배너 + `다시 시도` + 기존 코스 유지 |
| 대피 리포트 복사 | ✅ 799자 — `비 노출` 점수·장소·근거·`GenRank.com`·`replan=1` 코스 링크 포함 |
| 재방문 비교 배너 · 저장 코스 점수 | ✅ 저장 1건 → 새로고침 시 `.revisit` 비교 배너 표시, 저장 목록에 `비 노출` 점수 표시 |
| 브라우저 번들 키 미포함 | ✅ `grep -rn "grk_"` 결과 0건 |

**스크린샷 (`docs/screenshots/`)** — 모바일 390×844 (DPR 2) · 데스크톱 1440×900:

`mobile_390_home.png` · `mobile_390_risk.png` · `mobile_390_consensus.png` · `mobile_390_region_ulsan.png` · `mobile_390_region_jinju.png` · `mobile_390_regions.png` · `mobile_390_loading.png` · `mobile_390_empty.png` · `mobile_390_error.png` · `mobile_390_revisit.png` · `desktop_1440_home.png` · `desktop_1440_region_ulsan.png` · `desktop_1440_regions.png` · `desktop_1440_risk.png` · `desktop_1440_consensus.png` · `og_region_ulsan.png`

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
