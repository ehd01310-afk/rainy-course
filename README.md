# 우천 코스 (Rainy Course) · v6.0 — AI 6곳 추천 갈림 · 비 노출 역전 계산기

> **AI 6곳 추천이 갈린 3곳, 비 피해 순서를 뒤집다** — 지역과 남는 시간만 고르면 **AI 6곳 합의**(GenRank.com API v2 · 2026-12-20 회차 · 12개 지역 83개 질문 · **1,992개 추천 항목**)와 **Open-Meteo** 시간별 강수확률로 비 오는 날 실내 3곳의 방문 순서를 계산합니다. 같은 3곳을 고정한 채 폭우 시각을 1시간 옮기면 **108개 조합 중 36개(33.3%)**에서 순서가 뒤집힙니다.
> **라이브** https://rainy-course.vercel.app · **저장소** https://github.com/ehd01310-afk/rainy-course · **전수 실측표** https://rainy-course.vercel.app/insights
> **이 버전** v6.0 (2026-12-23) · 1차 AI 심사 **59.2 / 80** → v6.0 대개편 (아래 §1의 감점 11곳을 전부 코드·화면으로 대응) · GenRank 개발·영상 공모전 2027 개발 트랙 출품작
> **v6.0 코드 커밋** [`6052055`](https://github.com/ehd01310-afk/rainy-course/commit/605205577173b43e2c0036d8325f3a85ff2865c7) · **라이브 검증(2026-12-23 17:32 KST, Vercel 자동 배포 완료)**: 홈 `<title>` v6.0 갱신 · `INSTANT RESULT` · `6-AI CONSENSUS MATRIX` · `1→2→3 길찾기` · `WEEKLY SHIFT` · `LIVE · API v2` 배지 · GenRank.com 링크 172개 · `/api/course` `x-data-source: GenRank.com API v2 live (weekly cache) + Open-Meteo` · `matrix.rows 7` · `routeMapUrl` 포함 · 주요 라우트 전부 200

## 로컬 실행 방법

```bash
npm install
cp .env.example .env.local   # 선택: GENRANK_API_KEY — 서버 전용(process.env.GENRANK_API_KEY), 없어도 스냅샷으로 전체 동작
npm run dev                  # 개발 서버 http://localhost:3000 (프로덕션: npm run build && npm start)
npm run selftest             # 자체 점검 — 12개 지역 × 2·3·4시간 × 3이동수단 = 108조합 · 1,850개 검사
```

## 사용한 GenRank.com API v2 경로

| # | 호출 경로 (Base `https://www.genrank.com`) | 호출 위치 · 목적 | 주간 캐시 |
| --- | --- | --- | --- |
| 1 | `GET /api/v2/regions?language=ko` | `lib/live.ts` — 라이브 지역 목록에 요청 slug가 있는지 확인 | `lib/genrank.ts` 주간 캐시(주간 회차 `week` 키, 다음 일요일 00:00 KST까지 `revalidate`) |
| 2 | `GET /api/v2/categories` | `lib/genrank.ts` `ROUTE_RULES` 프록시 허용 경로(`/api/genrank/categories`) — 카테고리 목록 | 동일 주간 캐시 |
| 3 | `GET /api/v2/categories/{key}/questions?language=ko&region_id={slug}&limit=50` | `lib/live.ts` · `scripts/fetch-snapshot.mjs` — 카페·스터디카페·식당 질문 목록 | 동일 주간 캐시 |
| 4 | `GET /api/v2/questions/{slug}/results?language=ko&region_id={slug}` | `lib/live.ts` · `scripts/fetch-snapshot.mjs` — 질문별 AI 6곳 결과(4주 셀 집계 · 이번 회차 응답) | 동일 주간 캐시 |

공개 페이지 패턴(2026-12-22 실제 링크 href 확인): `/ko-kr/q/{질문 slug}` · `/ko-kr/e/{장소 slug}` · `/ko-kr/c/{카테고리}` · `/ko-kr/c/{카테고리}/r/{지역}`

---

## 0. 30초 요약 — 1차 심사(59.2/80)에서 무엇이 바뀌었나

| 1차 감점 (심사위원 문장) | v6.0에서 바꾼 것 | 증빙 |
| --- | --- | --- |
| "첫 화면이 설명과 입력 칸을 먼저 보여 주고, 다시 올 이유는 알림 기능에 머문다. 긴 설명과 실측 내용 뒤에 코스 조건 입력이 나온다." | **390×844 첫 뷰포트 안**에 H1 → 컨트롤(지역·시간·이동·날씨) → 1탭 프리셋 → **즉시 결과 카드**(3곳 순서·AI 6곳 점·비 노출 점수·역전 배지) → **다음 행동 4버튼**이 전부 들어옵니다. 긴 실측표·방법론은 결과 아래로 이동. 재방문 이유는 **주간 합의 갈림 추적(상승 37·하락 55) + 저장 계획 델타 배지 + 예보 재확인**으로 확장. | `docs/screenshots/v6/mobile-home.png` · `mobile-weekly.png` · `mobile-saved.png` |
| "날씨와 추천을 합친 코스 짜기는 익숙한 방식이며 특별히 눈에 띄지 않는다." / "다른 참가작의 결정 보드와 비슷한 결과를 준다." | 제품의 중심 객체를 '코스 목록'에서 **6-AI 합의 매트릭스 × 비 노출 순서 역전 계산기**로 재정의. 같은 3곳을 고정한 채 폭우 시각만 1시간씩 옮겨 순서·점수가 뒤집히는지를 계산하는 **RAIN FLIP 레일**과 AI별 점 매트릭스를 시각의 중심으로 옮겼습니다. | `mobile-matrix.png` · `mobile-flip.png` · `mobile-storm.png` · `desktop-discovery.png` |
| "합의 격차와 쏠림 수치는 근거와 함께 있지만 화면의 중심이 아니고 눈에 띄는 새 사실로 보기 어렵다." | 첫 화면 바로 아래 **DISCOVERY 보드**: ① 합의율 11.1% ② 식당 vs 카페 2.4배 ③ 네이버 AI탭 단독 26.0% ④ 폭우 순서 역전 36/108조합 — 네 타일 모두 분모·회차·GenRank.com 출처 링크를 달았고, 이어서 **6-AI × 장소 점 매트릭스**(코스 3곳 + 공통 추천 + 단독 추천)와 **역전 레일**이 이어집니다. | `mobile-discovery.png` · `mobile-matrix.png` · `mobile-flip.png` |
| "이 순서로 열기와 다시 짜기는 있으나 결과를 보고 바로 할 일이 분명하게 이어지는 흐름은 약하다." | 결과 카드 안에 **① 1→2→3 길찾기 ② 캘린더 저장(.ics) ③ 공유 ④ 다시 계산**을 바로 배치하고, 아래 **NEXT ACTIONS** 카드에서 전체 순서 구글 지도 길찾기 + 장소별 네이버 지도 3개, **.ics 캘린더 파일**, **공유 링크·문구 미리보기**, **1탭 교체**까지 이 화면에서 끝냅니다. | `mobile-home.png` · `mobile-actions.png` · `mobile-actions-copied.png` · `mobile-detail.png` |
| "휴대전화 화면의 여백과 배치가 완성도 높다는 점은 제출 자료만으로 확인하기 어렵다." / "그라데이션이나 이모지 없는 디자인이라는 설명은 README에만 있고 화면 근거가 충분하지 않다." | 390×844 DPR 2 실제 캡처 16장 + 1280×800 캡처 5장을 README에 직접 첨부. `app/v6.css` 새 디자인 토큰(한지·잉크·레인 블루·역전 주황), 0 그라데이션·0 그림자·0 blur·0 왼쪽 색띠·0 이모지(전부 SVG 선 아이콘), 360/390/768/1280 가로 넘침 0, 터치 타깃 36px 미만 0. | `mobile-home.png` ~ `states-*.png` (아래 §2 전체 목록) |
| "출처 링크는 있지만 일부 카드에만 붙어 있다." | 데이터가 있는 **모든 카드 옆**에 GenRank.com 링크: 히어로 카드, 발견 타일 4개, 매트릭스의 8개 장소 행(질문 페이지 링크) + 지역 질문 링크 3개, 장소 카드 3곳(질문+장소 페이지), 주간 상승·하락 목록, 실측표 카드 4장, 푸터. | `mobile-matrix.png` · `mobile-detail.png` · `mobile-weekly.png` · `mobile-evidence.png`(§2) |
| "홈과 실측표의 제목·설명·공유 그림은 보이나 모든 페이지별 설정은 확인되지 않습니다." | 홈·실측표·지역 12·카테고리 3·질문 83·장소 30 = **137개 라우트 전부** 고유 `<title>`·`<meta description>`·`og:image`를 첫 SSR HTML에 출력(§8 표 실측). | §8 표 |
| "서버가 API 응답을 장소와 추천 결과로 가공하며 스냅샷 대체도 지원합니다." | 라이브 API v2 우선(주간 캐시) 구조는 그대로 두고, **카드에 `LIVE · API v2` / `스냅샷 대체` 배지**로 경로를 표시. 6-AI 매트릭스는 라이브로 해석된 region 객체로 `planCourse` 안에서 계산하며, 스냅샷은 응답 장애 시에만 씁니다(§7). | `mobile-home.png` 우측 상단 배지 |
| 빈 결과·느린 응답·API 오류 | 로딩 스켈레톤·빈 결과(3개 복구 버튼)·API 오류(재시도+스냅샷 안내)·스냅샷 대체 배너 4종을 v6 컴포넌트로 다시 만들고 실제 캡처 4장을 첨부(§9). | `states-loading.png` · `states-empty.png` · `states-error.png` · `states-fallback.png` |

※ 1차 총점 59.2/80은 2026-12-22 외부 AI 심사 결과이며, v6.0의 재심사 점수는 아직 매겨지지 않았습니다. 위 표는 감점 사유별 대응과 증빙 위치입니다(전체 24개 세부 항목 대응표는 §1).

---

## 1. 1차 심사 24개 항목 — Before → After 대응표

| 카테고리 | 심사 항목 | 1차 | 1차 감점 사유 / 유지 | v6.0 대응 | 증빙 |
| --- | --- | --- | --- | --- | --- |
| 독창성 (4.9) | 이미 많이 나온 형식이 아닌 것을 만든다 (3) | 2.5 | "날씨와 추천을 합친 코스 짜기는 익숙한 방식" | 핵심 객체를 **6-AI 합의 매트릭스 × 비 노출 순서 역전 계산기**로 재정의 — '어디를 갈지'가 아니라 '같은 3곳을 어디부터 갈지'가 뒤집히는 계산 | `lib/matrix.ts` · `lib/discovery.ts` · `mobile-matrix.png` · `mobile-flip.png` |
| 독창성 | 다른 참가작과 같은 사람에게 같은 결과를 주지 않는다 (2) | 0.7 | "주말 나들이 결정 보드와 비슷한 결과" | AI별 추천 점(6-AI matrix) → 장소별 합의 부족 → 비 노출 점수 0.35 가중치 → 폭우 시각을 옮기면 순서가 뒤집히는 **역전 계산**까지 한 흐름으로 연결 | `mobile-discovery.png` · `mobile-flip.png` · `mobile-actions.png` |
| 독창성 | 처음 본 사람이 '이런 것도 되는구나' 할 만큼 새롭다 (5) | 1.7 | "새 사실로 보기 어렵다" | 헤드라인 발견 4개: 합의율 11.1%, 식당 단독 36.2% vs 카페 14.9%(2.4배), 네이버 AI탭 단독 26.0%, **폭우 1시간에 36/108 조합 순서 역전**(예: 진주 16시 폭우 38→28점) | `mobile-discovery.png` · `mobile-flip.png` · `desktop-discovery.png` |
| 데이터의 새 쓰임 (6.8) | GenRank 데이터에 다른 데이터나 기능을 엮어 새 일을 한다 (3) | 3 | 유지 | GenRank.com API v2(장소·합의·이번 회차 응답) × Open-Meteo(시간별 강수확률·기온) × 6-AI 패널 × 지도·캘린더(.ics)·공유 | `lib/course.ts` · `lib/storm.ts` · `components/v6/courseActions.ts` |
| 데이터의 새 쓰임 | 화면의 핵심 결과를 API 응답으로 만든다 (2) | 1.3 | "스냅샷 대체도 지원" | 라이브 API v2 우선(주간 캐시) → 실패 시에만 스냅샷. 카드에 **`LIVE · API v2` / `스냅샷 대체`** 배지 + `X-Data-Source` 헤더. 매트릭스·동결합의·코스는 매 요청 `planCourse`에서 해석된 region으로 계산(하드코딩 0) | `app/api/course/route.ts` · `lib/service.ts` · `mobile-home.png` |
| 데이터의 새 쓰임 | 이 서비스가 아니면 알 수 없던 사실을 근거와 함께 (5) | 2.5 | "화면의 중심이 아니다" | DISCOVERY 보드를 히어로 바로 다음 시각의 중심으로. 모든 타일에 **분모·측정 회차·최근 4주 창·GenRank.com 링크** 부착 | `components/v6/DiscoveryBoard.tsx` · `mobile-discovery.png` |
| 사용자와 문제 (5.8) | 쓰는 사람과 그 사람이 여는 순간 (3) | 3 | 유지 | 토요일 오후 2시, 비 예보를 본 20~30대 직장인·커플이 3시간 실내 세 곳을 급히 찾을 때 | `app/layout.tsx` · `§5` |
| 사용자와 문제 | 첫 화면 한 줄로 무엇을 하는지 알린다 (2) | 2 | 유지 | H1 "AI 6곳 추천이 갈린 3곳, 비 피해 순서를 뒤집다" + 1줄 설명 + eyebrow "AI 6곳 추천 갈림 · 비 노출 역전 계산기" | `mobile-home.png` |
| 사용자와 문제 | 설명을 읽지 않고 첫 화면에서 바로 쓰고, 다시 찾아올 이유 (5) | 0.8 | "첫 화면이 설명·입력 칸, 긴 설명 뒤에 조건 입력" | 첫 390×844 안에 컨트롤·1탭 프리셋·즉시 결과·다음 행동 4버튼. **재방문**: 주간 갈림 추적, 저장 코스 합의 변동 배지(4→4 비교), 예보 재확인 | `mobile-home.png` · `mobile-weekly.png` · `mobile-saved.png` · `mobile-saved-compare.png` |
| 핵심 기능 (7.8) | 데모에서 핵심 기능이 실제 데이터로 의미 있는 결과 (3) | 2.5 | 유지 | `npm run selftest`: 108조합 × 17검사 = **1,850개 통과** (순서·예산·출처·매트릭스·길찾기 URL) | §10 검증 로그 |
| 핵심 기능 | 사람이 고르거나 넣은 것에 맞춰 결과가 달라진다 (2) | 2 | 유지 | 컨트롤 변경 **즉시 재계산**(지역·시간·이동·날씨), 1탭 프리셋 5개, 1탭 교체·대안 5곳 | `components/V6App.tsx` · `mobile-actions.png` |
| 핵심 기능 | 결과를 보고 바로 할 일이 분명하고 화면에서 이어서 (5) | 3.3 | "바로 할 일 흐름이 약하다" | 결과 카드 4버튼 + NEXT ACTIONS 3단계(전체 순서 길찾기·장소별 지도 3, 캘린더 .ics, 공유 링크·문구 미리보기) + 1탭 교체 + 예보 재확인 + 저장 | `mobile-actions.png` · `mobile-actions-copied.png` · `mobile-detail.png` |
| 디자인과 만듦새 (5.7) | 흔한 AI 디자인을 쓰지 않는다 (3) | 2 | "화면 근거가 충분하지 않다" | `app/v6.css`: 그라데이션 0 · 그림자 0 · 뒤 blur 0 · 왼쪽 색띠 0 · 이모지 0(grep 0). 헤어라인 표·6-AI 점 매트릭스·SVG 선 아이콘 | §6 grep · `mobile-matrix.png` |
| 디자인과 만듦새 | 화면 문구를 이 서비스에 맞게 구체적으로 (2) | 2 | 유지 | 화면마다 "AI N/6", "이번 주 ▼2", "폭우 시각을 옮기면", "1탭 교체 · 그릿비 서생점" 등 실제 값이 들어간 문구 | `mobile-detail.png` · `mobile-weekly.png` |
| 디자인과 만듦새 | 정보 순서·여백·글꼴·색·휴대폰 완성도 (5) | 1.7 | "휴대전화 화면 완성도 확인 어렵다" | 390×844 DPR2 실캡처 16장 + 1280×800 5장. 360/390/768/1280 가로 넘침 0, 36px 미만 터치 타깃 0. 한지 `#F4EFE3` + 잉크 `#16181B` + 레인 블루 `#1B4A7A` + 역전 주황 `#AD461D` | §2 스크린샷 · §6 토큰 · §10 |
| 검색 노출 (9.5) | 검색 결과에서 이 서비스가 보인다 (4) | 4 | 유지 | `robots.txt` Allow `/`, `noindex` 0, SSR/SSG 공개 페이지 | §8 · §10 |
| 검색 노출 | 페이지마다 제목·설명·공유 그림 (3) | 2.5 | "모든 페이지별 설정은 확인되지 않는다" | 137개 라우트 전부 `generateMetadata`로 고유 title·description·og:image(1200×630 PNG) 출력 — §8에 12개 대표 라우트 실측 | §8 표 |
| 검색 노출 | 서비스 밖에서 검색으로 들어올 페이지 (3) | 3 | 유지 | `sitemap.xml` **131 URL** (홈·실측표·카테고리 3·지역 12·질문 83·장소 30) | §8 |
| GenRank.com 연결 (9.2) | 화면의 정보 옆에 근거가 되는 GenRank.com 링크 (5) | 4.2 | "일부 카드에만 붙어 있다" | 타일 4·매트릭스 8행·질문 링크 3·히어로 카드·장소 카드 3곳·주간 목록·실측표 4장·푸터 — 데이터 옆에 전부 링크 | §7 · `mobile-matrix.png` |
| GenRank.com 연결 | 데이터가 어떤 기간의 측정인지 화면에서 안다 (3) | 3 | 유지 | 모든 블록에 `2026-12-20 회차 · 최근 4주 2026-11-29~2026-12-20` 병기 | `mobile-home.png` · `mobile-matrix.png` |
| GenRank.com 연결 | 데이터가 현재 상황에 맞게 유지된다 (2) | 2 | 유지 | 주간 캐시(일요일 00:00 KST 갱신 키) · 다음 갱신 2026-12-27 · 4주 회차 알림 `.ics` | §7 · `mobile-weekly.png` |
| 안정성 (9.5) | API 키가 화면이나 저장소에 드러나지 않는다 (4) | 4 | 유지 | 키는 서버 `process.env.GENRANK_API_KEY`만. 빌드 산출물·저장소 grep 0건(§10) | §10 |
| 안정성 | 빈 결과·느린 응답·API 오류를 화면에서 알려 준다 (3) | 2.5 | "일부 경우 안내" | 로딩·빈 결과·오류·스냅샷 대체 4종 + 실캡처 4장 + `?mock=empty|error` 재현 훅 + 2.2초 지연 로딩 캡처 | `components/v6/V6States.tsx` · `states-*.png` |
| 안정성 | README에 실행 방법과 API 호출 경로 (3) | 3 | 유지 | 이 문서 최상단 + §12 | 이 문서 |

---

## 2. v6.0 실제 화면 — 로컬 프로덕션 빌드 캡처 (Playwright · Chrome Headless Shell)

빌드: `npm run build` → `next start -p 3100` → 390×844 @2x(모바일) · 1280×800(데스크톱) 캡처. 캡처 시각 2026-12-23 17:30 KST 기준이라 코스 시작 시각(현재 시각)과 날씨 값은 열 때마다 달라집니다.

### 첫 화면 — 설명 대신 바로 쓰는 컨트롤 + 즉시 결과 + 다음 행동

![v6 모바일 첫 화면](docs/screenshots/v6/mobile-home.png)

**`docs/screenshots/v6/mobile-home.png`** — 390×844 첫 뷰포트. 위에서부터 H1 → 지역/시간/이동/날씨 기준 → 1탭 프리셋("지금 · 3시간" 등) → **INSTANT RESULT**(울산 3시간 도보 17:30–20:30 · 비 노출 47/100 주의 · 호피폴라 17:30–18:10 AI 4/6 → 율리정 18:20–19:15 AI 4/6 → 모모 스터디카페 19:25–20:30 AI 5/6 · 18시 피크 95% 실내 3곳이 덮음) → 역전 배지 → **1→2→3 길찾기 · 캘린더 저장 · 공유 · 다시 계산**. 스크롤 없이 바로 누를 수 있습니다.

![v6 데스크톱 첫 화면](docs/screenshots/v6/desktop-home.png)

**`docs/screenshots/v6/desktop-home.png`** — 1280×800. 왼쪽 컬럼(제목·컨트롤·프리셋)과 오른쪽 즉시 결과 카드가 한 화면에 나란히 놓여, 컨트롤을 바꾸는 동안 카드만 바로 갱신됩니다.

### 시각의 중심 — AI 6곳 추천 갈림 · 순서 역전

![발견 타일](docs/screenshots/v6/mobile-discovery.png)

**`docs/screenshots/v6/mobile-discovery.png`** — 히어로 바로 아래 DISCOVERY. 4개 타일: ① AI 4곳+ 공통 추천 **11.1%**(222/1,992 항목 · 단독 31.0% 617곳 · 평균 2.1/6) ② 식당 단독 **36.2%** vs 카페 **14.9%**(512/1,416 vs 43/288 = 2.4배) ③ 네이버 AI탭 단독 **26.0%**(176/678) vs ChatGPT 5.4%(27/496) ④ 폭우 1시간에 순서 역전 **36/108 조합**(폭우 시점 216개 중 36번, 16.7%). 각 타일 하단에 GenRank.com 출처 링크와 `2026-12-20 회차`가 붙습니다.

![6-AI 합의 매트릭스](docs/screenshots/v6/mobile-matrix.png)

**`docs/screenshots/v6/mobile-matrix.png`** — 6-AI 합의 매트릭스(울산). 열: 네이버 브리핑 · GPT · Claude · 구글 AI · Gemini · 네이버 AI탭. 행: 지금 코스 3곳(파란 배경, ① ② ③) → 공통 추천 3곳 → 1곳만 추천한 단독 예시 2곳. 점 ● = 그 AI가 최근 4주 답변에서 추천, **+1** = 패널 6곳 밖 모델 언급 포함, `이번 주 ▼2` = 이번 회차 단일 측정 − 최근 4주 합의. 행마다 GenRank.com 질문 페이지 링크가 걸려 있고, 하단에 지역 질문 3개 링크(`/q/places-cafes--ulsan` · `/q/places-study-cafes--ulsan` · `/q/places-dining--ulsan`)가 있습니다.

![폭우 순서 역전 레일](docs/screenshots/v6/mobile-flip.png)

**`docs/screenshots/v6/mobile-flip.png`** — RAIN FLIP. 같은 3곳을 고정한 채 폭우 시각을 코스 안 정시로 옮겼을 때의 점수 막대(지금 47 → 18시 43 → 19시 46 → 20시 36). 각 행을 누르면 위 즉시 결과 카드가 그 시점의 순서로 다시 계산됩니다. 아래에 전국 108조합 전수 결과(36/108 조합, 216시점 중 36번)와 실제 예시(진주 — 한식→스터디→카페 38점 → 16시 폭우에 카페→한식→스터디 28점, −10)가 붙습니다.

![폭우 시점 선택 후](docs/screenshots/v6/mobile-storm.png)

**`docs/screenshots/v6/mobile-storm.png`** — 레일에서 "20시 폭우"를 눌렀을 때: 카드 헤더가 `STORM ORDER · 20시 폭우`, 비 노출 47 → **36점(−11)** 으로 바뀌고 같은 3곳의 순서가 유지되는지/뒤집히는지를 한 줄로 판정합니다.

![데스크톱 발견 보드](docs/screenshots/v6/desktop-discovery.png)

**`docs/screenshots/v6/desktop-discovery.png`** — 1280×800에서 타일 4개가 한 줄, 매트릭스(좌)와 RAIN FLIP(우)이 나란히 놓인 발견 보드.

### 결과↓ 다음 행동

![NEXT ACTIONS](docs/screenshots/v6/mobile-actions.png)

**`docs/screenshots/v6/mobile-actions.png`** — 결과 카드 아래 NEXT ACTIONS 3단계. ① **전체 순서 길찾기**(현재 위치 → 1번 → 2번 → 3번, Google Maps directions URL) + 장소별 네이버 지도 링크 3개 ② **캘린더에 저장(.ics)** — 오늘 17:30–20:30 일정, 3곳 시간·이동·GenRank.com 출처·출발 30분 전 알림 ③ **동행자에게 공유** — 조건이 담긴 링크 복사·공유 문구 복사와 미리보기 블록. 아래에 비 예보 바뀌면 다시 계산 · 비 피해 다시 짜기 · 다른 코스 보기 · 이 코스 저장.

![공유 문구 복사됨](docs/screenshots/v6/mobile-actions-copied.png)

**`docs/screenshots/v6/mobile-actions-copied.png`** — "공유 문구 복사"를 누른 직후의 확인 상태(버튼 라벨 "공유 문구 복사됨" + 상태 문구).

![장소 상세 카드](docs/screenshots/v6/mobile-detail.png)

**`docs/screenshots/v6/mobile-detail.png`** — 장소 카드: 시간·체류·유형·"비 집중 시간대" 표시, AI 6곳 점 + `AI 4/6 (+1)` + `이번 주 −2`, 왜 이곳인지, 강수확률·기온, `최근 4주 4곳 합의 → 이번 회차 2곳`, **네이버지도 길찾기 · 카카오맵 · 구글 지도 · 1탭 교체 · 대안 5곳 보기**, GenRank.com 질문·장소 페이지 링크.

### 재방문 — 주간 합의 변동 · 저장 계획

![주간 합의 변동](docs/screenshots/v6/mobile-weekly.png)

**`docs/screenshots/v6/mobile-weekly.png`** — "이번 주 AI 추천이 새로 갈린 곳": `2026-12-20 회차` · 다음 갱신 `2026-12-27` · 최근 4주 대비 **상승 후보 37곳 / 하락 후보 55곳**. 울산 상승 2곳(더오르다 스터디카페 울산옥동센터, 나사리식당) · 하락 6곳(그릿비 서생점 ▼3 등)을 지금 지역부터 먼저 보여 주고, 전국 상위 목록과 4주 회차 알림 `.ics`·`?watch=1` 링크가 이어집니다.

![저장한 계획](docs/screenshots/v6/mobile-saved.png)

**`docs/screenshots/v6/mobile-saved.png`** — "이 코스 저장" 후 다시 열었을 때. 저장 당시 회차(`2026-12-20 회차 기준`)와 비 노출 점수, 장소별 `AI 4/6` · `이번 주 ▼3` 같은 **주간 합의 변동 배지**, "지금 다시 계산" · "리플레이로 비교" 버튼이 함께 남습니다.

![저장 코스와 비교](docs/screenshots/v6/mobile-saved-compare.png)

**`docs/screenshots/v6/mobile-saved-compare.png`** — 저장한 계획을 "지금 다시 계산"한 결과. 저장 당시 3곳을 pin으로 고정해 같은 장소로 다시 계산하고, `저장한 코스와 비교 — 12/23 저장 당시 (47점) → 지금 47점 (변동 없음) · 호피폴라 합의 4→4 · 율리정 4→4 · 모모 스터디카페 5→5`를 결과 위에 표시합니다. 다음 회차에 GenRank 값이 바뀌면 이 줄에서 바로 차이가 드러납니다.

### 결과 아래 — 빗길 AI 실측표 4장 (긴 실측·방법론은 결과 뒤로 이동)

![실측표 4장](docs/screenshots/v6/mobile-evidence.png)

**`docs/screenshots/v6/mobile-evidence.png`** — 결과·주간·저장 아래로 옮긴 EVICENCE 섹션. 카드마다 결론 숫자 · 분모 · 근거 · `lib/insights.ts · 2026-12-20 회차 · 최근 4주 2026-11-29~2026-12-20` · GenRank.com 출처 링크 · `/insights#finding-*` 계산 표 링크가 붙습니다.

### 데스크톱 — 상세·행동·주간

![데스크톱 상세](docs/screenshots/v6/desktop-detail.png)
**`desktop-detail.png`** — 좌: 시간대별 날씨 막대(17~20시 85·95·80·55%)와 장소 타임라인 / 우: NEXT ACTIONS 카드와 비 노출 점수.

![데스크톱 행동](docs/screenshots/v6/desktop-actions.png)
**`desktop-actions.png`** — NEXT ACTIONS·비 노출 스코어(RiskCard) 2단.

![데스크톱 주간](docs/screenshots/v6/desktop-weekly.png)
**`desktop-weekly.png`** — 주간 상승·하락 2단.

---

## 3. 첫 화면: 설명을 읽지 않아도 바로 쓰는 구조 (사용자와 문제)

| 순서 | 위치(390×844) | 내용 | 높이(px) |
| --- | --- | --- | --- |
| 1 | 0–48 | 마스트헤드: 우천 코스 · 우천 실측표 · 지역별 · 저장 | 48 |
| 2 | 48–128 | eyebrow `AI 6곳 추천 갈림 · 비 노출 역전 계산기` + H1 2줄 + 1줄 설명 | ~80 |
| 3 | 128–415 | **컨트롤**: 지역 select + `코스 짜기` / 남는 시간 2·3·4시간 / 이동 도보·대중교통·자차 / 날씨 기준 비 시나리오·오늘 실제 예보 / **빠른 시작 프리셋 5개** | ~287 |
| 4 | 415–834 | **INSTANT RESULT**: 비 노출 점수·등급·피크 / 3곳 순서 + AI 6곳 점 / 역전 배지 / **다음 행동 4버튼** | ~419 |

- **컨트롤을 바꾸면 즉시 다시 계산**됩니다(지역 select, 시간·이동·날씨 세그먼트, 프리셋). 별도 '제출'을 찾지 않아도 되고, `코스 짜기` 버튼도 같은 동작입니다. 요청은 `GET /api/course`이며 이전 요청보다 늦게 온 응답은 `reqSeq`로 버려 순서가 꼬이지 않습니다.
- **프리셋**: `지금 · 3시간` · `오늘 실제 예보` · `4시간 여유` · `부산 서면` · `진주` — 한 번 누르면 조건이 바뀌고 결과 카드까지 스크롤합니다.
- **긴 설명·실측표·방법론은 결과 아래로 이동**: 히어로에는 1줄 설명만 남기고, 실측표 4장(`#evidence`)·방법론(`DATA & METHOD` 접기)·합의 격차 상세는 결과→주간→저장 뒤에 배치했습니다.

---

## 4. 시각의 중심: AI 6곳 추천 갈림 · 비 노출 역전 계산기 (독창성 · 데이터의 새 쓰임)

### 4-1. 발견 타일 4개 — 전부 요청 시점에 다시 계산 (하드코딩 0)

| 타일 | 값 | 분모 · 비교 대상 | 계산 위치 | GenRank.com 링크 |
| --- | --- | --- | --- | --- |
| ① AI 4곳 이상 공통 추천 | **11.1%** (222곳) | 1,992개 추천 항목 · 단독 31.0%(617곳) · 평균 합의 2.1/6 · 합의도 35.4% | `lib/discovery.ts` `getNationalDiscovery()` ← `lib/insights.ts` | `/ko-kr/c/places-cafes` |
| ② 식당 vs 카페 단독 추천 | **36.2% vs 14.9% = 2.4배** | 식당 512/1,416개 · 카페 43/288개 · 평균 합의 식당 2.0/6 vs 카페 2.6/6 | `lib/insights.ts` `kindStats` | `/ko-kr/c/places-dining` |
| ③ 한 AI에 쏠린 추천 | **네이버 AI탭 단독 26.0%** | 176/678곳 · Claude 25.3%(220/870) · ChatGPT 5.4%(27/496) · 21쌍 교차 비교 | `lib/insights.ts` `modelStats` | `/ko-kr` (패널 6곳) + `/insights#finding-models` |
| ④ 폭우 1시간에 순서 역전 | **36/108 조합 (33.3%)** | 12개 지역 × 2·3·4시간 × 도보·대중교통·자차 · 폭우 시점 216개 중 36번(16.7%) · 가장 많이 뒤집히는 시각 16시 | `lib/discovery.ts` `getFlipSummary()` ← `lib/storm.ts` `buildStormSim` | `/insights#finding-rain` |

### 4-2. 6-AI 합의 매트릭스 — "함께 고른 곳 vs 한 곳만 미는 곳"

- 열: 패널 6곳(`snapshot.meta.panel.models` — 네이버 AI 브리핑 · GPT-6 Luna · Claude Haiku 5.5 · Google AI Overviews · Gemini 3.5 Flash-Lite · 네이버 AI 탭). 행: **지금 코스 3곳** → 지역 공통 추천 상위 3곳 → 1곳만 추천한 단독 예시 2곳.
- 점은 `Place.modelIds ∩ 패널 6곳`으로 계산합니다. 원자료 `models`가 패널 밖 모델(예: Google AI 모드)을 포함해 더 크면 `+1`로 따로 표시해 점 개수와 합의 수가 어긋나 보이지 않게 했습니다.
- 매트릭스는 `lib/matrix.ts` `buildRegionMatrix(region, totalModels)`가 **라이브 API로 해석된 region 객체**로 계산하고 `planCourse`가 `CoursePayload.matrix`에 담아 내려줍니다. 지역을 바꾸면 매트릭스·쏠림(이 지역 언급 장소 수: Claude 69 · 네이버 AI탭 60 · 구글 AI 개요 57 · 네이버 AI 브리핑 43 · ChatGPT 42 · Gemini 38)도 함께 바뀝니다.
- 각 행은 GenRank.com 질문 페이지로, 매트릭스 하단은 지역 질문 3개(카페·스터디카페·맛집) 링크로 연결됩니다.

### 4-3. RAIN FLIP — 같은 3곳, 폭우 시각만 1시간씩

- 현재 코스의 3곳을 `planCourse(..., { locked })`로 고정하고, 코스 안 정시마다 `getStormForecast(peakMin)` 가상 폭우로 6가지 순서를 다시 채점합니다(`lib/storm.ts`). API는 `GET /api/storm`.
- 레일 행을 누르면 위 즉시 결과 카드가 `STORM ORDER · {시각} 폭우`로 바뀌고 점수·순서·판정("순서가 뒤집혀요 / 그대로예요")이 갱신됩니다. 지금 시각에 따라 역전이 없는 시간대면 카드가 전국 역전 예시(진주 16시 폭우 38→28점)를 안내하고, 레일은 그대로 동작합니다.
- 전국 전수 계산: 108조합 × 평균 2시점 = 216시점 중 **36번** 역전, 역전이 한 번이라도 나온 조합 **36/108(33.3%)**. 토요일 오후 2시 '비 오는 날 시나리오' 기준이며, 계산에 50ms 내외가 걸려 모듈 캐시로 1회만 수행합니다.

---

## 5. 결과를 보고 바로 할 일 (핵심 기능)

| 할 일 | 위치 | 실제 동작 | 검증 결과 (`interact.py` 실측) |
| --- | --- | --- | --- |
| **1→2→3 길찾기** | 즉시 결과 카드 · NEXT ACTIONS | `https://www.google.com/maps/dir/?api=1&travelmode=walking&waypoints=울산 호피폴라%7C울산 율리정&destination=울산 모모 스터디카페 (삼산)` — 현재 위치에서 1→2→3 순서 | SSR HTML에 URL 존재 (`google.com/maps/dir`), selftest 전 조합 검사 |
| **장소별 지도** | 장소 카드 3곳 | 네이버지도 길찾기(`map.naver.com/p/search/…`) · 카카오맵 · 구글 지도 | selftest 전 조합 검사 |
| **캘린더 저장 (.ics)** | 결과 카드 · NEXT ACTIONS | `buildCourseIcs()` — `DTSTART;TZID=Asia/Seoul`, 3곳 시간·이동·지도 링크·GenRank.com 출처·`VALARM -PT30M`, 75옥텟 줄바꿈 | 다운로드 파일 `rainy-course-ulsan-3h.ics` · 39줄 · `20261223T172500`~`20261223T202500` |
| **동행자에게 공유** | 결과 카드 · NEXT ACTIONS | 조건(지역·시간·이동·날씨·seed)이 담긴 링크 복사 + 짧은 공유 문구 복사 + 미리보기 | "공유 문구를 복사했어요…" 상태 문구 확인 |
| **1탭 교체** | 장소 카드 3곳 | "1탭 교체 · 그릿비 서생점" — 나머지 2곳 pin + 현재 장소 avoid로 `/api/course` 재요청, 즉시 순서·점수 갱신 | `호피폴라 → 그릿비 서생점`, "1탭 교체 — … 비 노출 47점" |
| **대안 5곳 보기** | 장소 카드 3곳 | 같은 유형 후보 5곳(AI 합의 순) · "이곳으로" 한 번으로 교체 | `components/v6/ResultDetail.tsx` |
| **비 예보 바뀌면 다시 계산** | 결과 카드 · NEXT ACTIONS | `fresh=1`로 같은 조건 재요청 → 순서가 그대로인지/바뀌었는지 한 줄 판정 | `handleRecheck` |
| **비 피해 다시 짜기** | NEXT ACTIONS | 소나기 시간대가 옮겨진 상황(시나리오)으로 순서·점수 재계산 | `handleReplan` |
| **저장** | NEXT ACTIONS | localStorage에 3곳 합의(4주 AI 수·이번 회차)·비 노출 점수·회차 저장 | 저장 JSON에 `capModels`·`recentModels`·`editionLabel` 포함 |

---

## 6. 디자인과 만듦새 — 이 서비스를 위한 규칙

| 항목 | v6.0 값 (`app/v6.css`) |
| --- | --- |
| 색 | 한지 `--v6-paper #F4EFE3` · 보조 `#EBE4D4` · 카드 `#FCFAF4` · 잉크 `#16181B` · 본문 `#36393D` · 뮤트 `#67685F` · 헤어라인 `#D3CCBA`/`#E6E0D1` · **레인 블루 `#1B4A7A`**(합의·강수) · **역전 주황 `#AD461D`**(순서 역전·하락) · 안전 `#2C684C` · 주의 `#8A6414` — 각 색은 의미가 있을 때만 |
| 폰트 | Pretendard Variable(동적 서브셋) + IBM Plex Mono(점수·시각·표 숫자·eyebrow) · H1 27px(mobile)/46px(desktop)/1.12/−0.05em/800 · 섹션 H2 25px/1.22/800 · 본문 12.5~13.5px/1.5 · 숫자 `tabular-nums` |
| 여백 | `--v6-pad 16px`(모바일) → 24px(640px+) · `--v6-maxw 1120px` · 카드 내부 11~14px · 섹션 간 26~34px · 1px 헤어라인 구분, 라운드 3~4px |
| 레이아웃 | 모바일 1열(390 우선) → 960px+: 히어로 좌우 2단(컨트롤 | 즉시 결과), 발견 보드 매트릭스 | 플립 2단, 상세 좌 타임라인 | 우 NEXT ACTIONS·스코어 |
| 컴포넌트 규칙 | 6-AI 점 매트릭스(원형 점) · 수평 막대(점수·강수확률) · 2줄 모델 라벨 · 상태 배지(신규/▲▼/이번 주 N곳) · 모든 아이콘은 `components/icons.tsx`의 **SVG 선 아이콘** |
| 터치 타깃 | 세그먼트 38px · 셀렉트 40px · 주요 버튼 40px · 프리셋 36px · **36px 미만 0** (360·390·768·1280 실측) |
| 가로 넘침 | 360: 0px · 390: 0px · 768: 0px · 1280: 0px (`scrollWidth − innerWidth`) |
| 흔한 AI 디자인 배제 (grep 실측) | `grep -cE "gradient\|box-shadow\|backdrop-filter" app/v6.css` → **0** · `grep -c "border-left" app/v6.css` → **0** · 이모지 0(모든 아이콘 SVG) |

디자인 감사 명령:

```bash
grep -cE "gradient|box-shadow|backdrop-filter" app/v6.css   # 0
grep -c "border-left" app/v6.css                            # 0
grep -rnP "[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]" components/v6 components/V6App.tsx app/v6.css | wc -l   # 0
```

---

## 7. GenRank.com 연결 · 측정 기간 · 라이브 우선 구조

- **데이터가 있는 모든 카드 옆에 링크**: 히어로 카드(`출처: GenRank.com` + `6-AI 합의 자세히 ↓`), 타일 4개(카테고리·패널·108조합), 매트릭스 8개 행(질문 페이지) + 지역 질문 링크 3개, 장소 카드 3곳(질문 페이지 + 장소 페이지), 대안 목록 5곳, 주간 상승·하락 목록, 실측표 카드 4장, 푸터.
- **측정 기간을 화면에서**: 히어로 카드 우측 `2026-12-20 회차`, 하단 `최근 4주 (2026-11-29~2026-12-20)`; 매트릭스 하단 `2026-12-20 회차 · 최근 4주 2026-11-29~2026-12-20`; 주간 섹션 `다음 갱신 2026-12-27`; 실측표 카드마다 `lib/insights.ts · 2026-12-20 회차 · 최근 4주 …`.
- **라이브 API 우선 → 스냅샷은 장애 대체**:
  - `lib/service.ts` `resolveRegion()` — `GENRANK_API_KEY`가 서버에 있으면 `lib/live.ts` `fetchLiveRegion()`이 API v2 4경로를 주간 캐시로 호출해 지역 데이터를 덮어쓰고, 없거나 실패할 때만 `data/regions-sample.json` 스냅샷을 씁니다.
  - 즉시 결과 카드 우측 상단 배지: 라이브 응답이면 **`LIVE · API v2`**(초록), 스냅샷이면 **`스냅샷 대체`**(주황) + 그 옆에 회차.
  - `/api/course` · `/api/storm` 응답 헤더: `X-Data-Source: GenRank.com API v2 live (weekly cache) + Open-Meteo` 또는 `… snapshot + Open-Meteo` · `X-Data-Source-Fallback: snapshot`.
  - 로컬 검증(키 미설정): `x-data-source: GenRank.com API v2 snapshot + Open-Meteo`, `x-data-source-fallback: snapshot`. 라이브 Vercel(키 설정): `x-data-source: GenRank.com API v2 live (weekly cache) + Open-Meteo`.
  - 스냅샷 파일은 `scripts/fetch-snapshot.mjs`가 GenRank.com API v2 실제 응답을 받아 가공한 것이며, 수치는 전부 코드에서 계산합니다(하드코딩 0).
- **주간 갱신**: GenRank 한국 지수는 일요일 00:00 KST 갱신 → `lib/genrank.ts` 캐시 키가 주간 회차. 다음 갱신 2026-12-27, `?watch=1` 링크와 4주 `.ics` 알림(`components/EditionWatch.tsx`) 제공.

---

## 8. 검색 노출 — 페이지별 `<title>`·`description`·`og:image` 첫 SSR 실측 (2026-12-23 로컬 프로덕션 빌드 · `curl` 그대로)

| 경로 | `<title>` (실측) | `description` | `og:image` (실측) |
| --- | --- | --- | --- |
| `/` | 우천 코스 — AI 6곳 추천이 갈린 3곳, 비 피해 순서를 뒤집다 \| 비 노출 역전 계산기 | 231자 | `https://rainy-course.vercel.app/og.png` (1200×630, v6.0 새 이미지) |
| `/insights` | 전국 1,992개 추천 항목 AI 6곳 합의 전수 실측표 — 만장일치 17곳 · 단독 31.0% \| 우천 코스 | 180자 | `https://rainy-course.vercel.app/og?eyebrow=RAIN+TABLE&title=1%2C992…` |
| `/regions` | 지역별 비 오는 날 실내 3곳 코스 — 12개 지역 \| 우천 코스 | 129자 | `https://rainy-course.vercel.app/og.png` |
| `/region/ulsan` | 울산 비 오는 날 실내 3곳 코스 — 우천 코스 | 135자 | `https://rainy-course.vercel.app/region/ulsan/opengraph-image` |
| `/region/jinju` | 진주 비 오는 날 실내 3곳 코스 — 우천 코스 | 133자 | `https://rainy-course.vercel.app/region/jinju/opengraph-image` |
| `/category/cafe` | 카페·베이커리 AI 6곳 합의 장소 — 전국 12개 지역 · 질문 12개 \| 우천 코스 | 174자 | `https://rainy-course.vercel.app/og?eyebrow=CATEGORY+%C2%B7+CAFE…` |
| `/category/dining` | 식당 AI 6곳 합의 장소 — 전국 12개 지역 · 질문 59개 \| 우천 코스 | 165자 | `https://rainy-course.vercel.app/og?eyebrow=CATEGORY+%C2%B7+DINING…` |
| `/category/study` | 스터디카페 AI 6곳 합의 장소 — 전국 12개 지역 · 질문 12개 \| 우천 코스 | 170자 | `https://rainy-course.vercel.app/og?eyebrow=CATEGORY+%C2%B7+STUDY…` |
| `/question/places-cafes--ulsan` | 울산 카페 추천해 줘 — AI 6곳 합의 장소 24곳 \| 우천 코스 | 173자 | `https://rainy-course.vercel.app/og?eyebrow=QUESTION+…` |
| `/question/places-dining-korean--ulsan` | 울산 한식 맛집 추천해 줘 — AI 6곳 합의 장소 24곳 \| 우천 코스 | 172자 | `https://rainy-course.vercel.app/og?eyebrow=QUESTION+…` |
| `/brand/종로스터디카페-피앤티스퀘어-seoul-jongno` | 종로스터디카페 피앤티스퀘어 (서울 종로 스터디카페) — AI 6곳 중 6곳 합의 \| 우천 코스 | 140자 | `https://rainy-course.vercel.app/og?eyebrow=PLACE+…` |
| `/robots.txt` · `/sitemap.xml` | — | — | `Allow: /` · `Disallow: /api/` · **131 URL** |

- 빌드 산출: `○ Static` + `● SSG` + `ƒ Dynamic` 합계 **137개 페이지** (`/`, `/insights`, `/regions`, `/category/[3]`, `/question/[83]`, `/brand/[30]`, `/region/[12]`, `/og`, `/api/*`, `/robots.txt`, `/sitemap.xml`).
- 모든 라우트 200 · `noindex` 0건 · 모든 페이지 `generateMetadata`에서 고유 title·description·OpenGraph/Twitter 이미지(1200×630 PNG) 출력. JSON-LD(`WebPage`/`CollectionPage`/`Place`/`BreadcrumbList`/`ItemList`)도 유지.

---

## 9. 상태 UI — 느린 응답 · 빈 결과 · API 오류 · 스냅샷 대체

| 상태 | 컴포넌트 · 파일 | 화면 문구 (실측) | 복구 동작 | 재현 |
| --- | --- | --- | --- | --- |
| **로딩** | `V6LoadingState` · `components/v6/V6States.tsx` | `LOADING · 계산 중` · `AI 6곳 합의와 시간별 예보를 다시 읽고 있어요…` + 펄스 스켈레톤 | 요청이 1.2초(`SLOW_MS=1200`)를 넘으면 표시 | `?mock=empty` 없이 `/api/course`를 2.2초 지연시켜 캡처 |
| **빈 결과** | `V6EmptyState` | `NO PLACES · 빈 결과` · `이 조건에 맞는 실내 장소가 부족해요` | `이 지역 3시간으로 다시 찾기` · `4시간으로 넓혀 찾기` · `기본 조건(울산·3시간)으로 초기화` · `지역별 페이지 보기 →` | `/?mock=empty` → `코스 짜기` → `NO_DATA` |
| **API 오류** | `V6ErrorState` | `CONNECTION ERROR · API 오류` · `코스를 불러오지 못했어요` + 메시지 + 스냅샷 재시도 안내 | `다시 시도 (스냅샷 대체)` · `우천 실측표 보기 →` | 빈 결과 뒤 `history.replaceState('?mock=error')` → 재요청 → 503 |
| **오류(코스 유지)** | `V6FallbackBanner` | `외부 API 응답이 지연되어 저장된 GenRank.com 스냅샷(2026-12-20 회차)으로 대신 보여 드려요. 지금 보고 있는 코스는 유지됩니다.` | `다시 시도` | `/?mock=error`에서 `코스 짜기` |

![로딩](docs/screenshots/v6/states-loading.png)
**`states-loading.png`** — 2.2초 지연 요청 중 로딩 스켈레톤.

![빈 결과](docs/screenshots/v6/states-empty.png)
**`states-empty.png`** — `NO PLACES · 빈 결과`와 복구 버튼 3개.

![API 오류](docs/screenshots/v6/states-error.png)
**`states-error.png`** — `CONNECTION ERROR · API 오류`와 스냅샷 재시도.

![스냅샷 대체 배너](docs/screenshots/v6/states-fallback.png)
**`states-fallback.png`** — 기존 코스를 유지한 채 상단에 스냅샷 대체 배너.

---

## 10. 검증 결과 (v6.0 · 2026-12-23)

**빌드 · 타입 · 자체 점검**

```
$ npx tsc --noEmit            # 오류 0
$ npm run build               # ✓ Compiled successfully · ✓ Generating static pages (137/137)
$ npm run selftest
  순서 역전 시뮬레이터: 폭우 시점 3개 · 같은 3곳 유지 · 순서 뒤집힘 아니오 — 3곳 모두 순서가 그대로예요…
  전국 발견: 공통 추천 11.1%(222/1992) · 단독 31% · 폭우 순서 역전 36/108조합 (36/216시점) · 주간 상승 37·하락 55곳
  우천 코스 플래너 자체 점검: 조합 108개 · 검사 1850개
  모두 통과 ✓
```

**라우트 · SSR · 보안**

| 검사 | 결과 |
| --- | --- |
| 대표 12개 라우트 HTTP | 전부 **200** (`/` `/insights` `/regions` `/region/ulsan` `/region/jinju` `/category/cafe|dining|study` `/question/…` `/brand/…` `/robots.txt` `/sitemap.xml`) |
| 페이지별 title · description · og:image | 전부 존재 · 고유 · `noindex` 0 |
| `sitemap.xml` | 131 URL |
| 홈 첫 HTML(SSR) 포함 항목 | H1 · `INSTANT RESULT` · `1→2→3 길찾기` · `6-AI CONSENSUS MATRIX` · 11.1% · `WEEKLY SHIFT` · `빗길 AI 실측표 4장` · `google.com/maps/dir` · `2026-12-20 회차` · `저장한 비 오는 날 계획` · GenRank.com 링크 30+ · `noindex` 없음 |
| API | `/api/course` 200(31.5KB JSON · `matrix`·`routeMapUrl` 포함) · `/api/storm` 200 · `/api/weather` 200 · `/api/genrank/status` 200 |
| API 키 유출 | `.next/static` 번들에서 `GENRANK_API_KEY`·`grk_` 검색 **0건** · 저장소 전체 실제 키 패턴 **0건** |
| 가로 넘침 | 360×780 0px · 390×844 0px · 768×1024 0px · 1280×800 0px |
| 터치 타깃(<36px) | 0개 (4개 뷰포트) |

**Vercel 라이브 검증 (2026-12-23 17:32 KST · 푸시 후 자동 배포)**

| 검사 | 결과 |
| --- | --- |
| 홈 `GET https://rainy-course.vercel.app/` | 200 · `<title>우천 코스 — AI 6곳 추천이 갈린 3곳, 비 피해 순서를 뒤집다 \| 비 노출 역전 계산기</title>` |
| v6.0 요소 | `INSTANT RESULT` · `1→2→3 길찾기` · `캘린더 저장` · `6-AI CONSENSUS MATRIX` · 11.1% · `WEEKLY SHIFT` · `빗길 AI 실측표 4장` · `google.com/maps/dir` · **`LIVE · API v2`** 배지(주황 `스냅샷 대체` 없음) · GenRank.com 링크 **172개** · `noindex` 없음 |
| `GET /api/course?region=ulsan&hours=3&transport=walk&mode=rain&seed=0` | 200 · `x-data-source: GenRank.com API v2 live (weekly cache) + Open-Meteo` · `meta.dataSource: live` · `matrix.rows 7` · `course.routeMapUrl` 포함 |
| `/insights` `/regions` `/region/ulsan` `/category/cafe` `/question/places-cafes--ulsan` `/sitemap.xml` `/robots.txt` `/og.png` | 전부 200 · 각 라우트 고유 `<title>` 실측 확인 · `og.png` 41.6KB(1200×630) |

**실제 상호작용 테스트 (Playwright · 390×844 · `pageerror` 0건)**

- 프리셋 `오늘 실제 예보` 클릭 → `GET /api/course` 즉시 재요청 · 결과 카드 갱신 · `지금 · 3시간`으로 복귀.
- RAIN FLIP `20시 폭우` 클릭 → 카드 헤더 `STORM ORDER · 20시 폭우` · 47점 → 36점(−11) · `지금 예보로` 복귀 동작.
- `1탭 교체 · 그릿비 서생점` → `호피폴라` → `그릿비 서생점` 교체 · "1탭 교체 — ‘호피폴라’ 대신 ‘그릿비 서생점’으로 바꿨어요. 비 노출 47점."
- `캘린더 저장` → `rainy-course-ulsan-3h.ics` (39줄 · `BEGIN:VCALENDAR` ~ `END:VCALENDAR` · `DTSTART;TZID=Asia/Seoul:20261223T172500` · `DTEND…T202500` · `VALARM -PT30M`).
- `이 코스 저장` → localStorage에 params·stops(`capModels` 4/4/5 · `recentModels` 1/2/3 · `avgRank`)·`editionLabel: 2026-12-20 회차` 저장 → 새로고침 후 유지 → `지금 다시 계산` → `저장한 코스와 비교 — 12/23 저장 당시 (47점) → 지금 47점 (변동 없음) · 호피폴라 합의 4→4 · 율리정 4→4 · 모모 스터디카페 5→5`.
- `공유 문구 복사` → "공유 문구를 복사했어요…" · `빈 결과/오류/대체 배너/로딩` 4종 문구 확인.

> 참고: 위 수치는 로컬에서 `GENRANK_API_KEY` 없이 스냅샷 경로로 검증한 값입니다(그래서 배지가 `스냅샷 대체`). 배포(Vercel)에는 키가 설정돼 있어 `LIVE · API v2` 배지와 `x-data-source: GenRank.com API v2 live (weekly cache) + Open-Meteo` 헤더로 동작합니다(§7). 코스 시작 시각이 현재 시각이라 점수·순서·폭우 시점 목록은 방문 시각에 따라 달라집니다.

---

## 11. 아키텍처 · 프로젝트 구조

```
app/
  page.tsx                 홈 SSR — buildCourse + getNationalDiscovery + getHomeInsights + buildStormSim → <V6App/>
  layout.tsx               v6.0 메타(제목·설명·OG) + globals.css + v6.css
  v6.css                   v6.0 홈 디자인 시스템 (새 클래스 전부 v6- 접두 · 기존 페이지는 globals.css 유지)
  api/course/route.ts      코스 생성 (라이브 API v2 우선 → 스냅샷 폴백 · X-Data-Source 헤더)
  api/storm/route.ts       같은 3곳 고정 · 폭우 시점별 순서 재계산
  api/weather/route.ts     Open-Meteo 현재 날씨
  api/genrank/[...path]/   GenRank API v2 프록시(화이트리스트 · 키 서버 전용 · 상태)
  insights · regions · region/[slug] · category/[slug] · question/[id] · brand/[slug] · og · sitemap · robots
components/
  V6App.tsx                v6.0 홈 클라이언트 셸 (상태·재요청·저장·비교·공유·ics)
  v6/PlannerHero.tsx       첫 화면 컨트롤 + 즉시 결과 카드 + 다음 행동 4버튼
  v6/DiscoveryBoard.tsx    발견 타일 4개 + 6-AI 매트릭스 + RAIN FLIP 레일
  v6/ResultDetail.tsx      타임라인(장소별 지도·1탭 교체·대안·출처) + NEXT ACTIONS + RiskCard + 출처 + 방법론
  v6/WeeklyShift.tsx       이번 주 합의 갈림(상승·하락) + 재방문 안내 + EditionWatch(.ics)
  v6/SavedPlans.tsx        저장한 계획 + 주간 변동 배지 + 지금 다시 계산/리플레이
  v6/EvidenceSection.tsx   빗길 AI 실측표 4장 (결과 아래로 이동)
  v6/V6States.tsx          로딩·빈 결과·오류·스냅샷 대체
  v6/courseActions.ts      공유 문구·공유 URL·.ics 생성(줄바꿈·VALARM)
  v6/types.ts              Draft·PRESETS·배지 라벨
  icons.tsx                SVG 선 아이콘 (Calendar·Share·Swap·Route·Clock·Layers·Compass 추가)
  RegionView.tsx · RiskCard.tsx · ConsensusPanel.tsx · WeeklyNote.tsx · EditionWatch.tsx · SiteChrome.tsx (지역·디렉터리 페이지)
lib/
  matrix.ts                buildRegionMatrix — 라이브 region 기준 6-AI 매트릭스·주간 상태·쏠림
  discovery.ts             getNationalDiscovery — 전국 합의율·카테고리 갈림·AI 쏠림·108조합 폭우 역전·주간 상승/하락
  course.ts                planCourse — 순서 점수화 + matrix·routeMapUrl·panelModelIds·capModels·weekDelta 추가
  storm.ts                 buildStormSim — 같은 3곳 · 폭우 시점별 순서/점수
  service.ts · live.ts · genrank.ts · weather.ts · risk.ts · consensus.ts · insights.ts · snapshot.ts · labels.ts · time.ts · report.ts · og-image.tsx
data/regions-sample.json   GenRank.com API v2 실제 응답 스냅샷 (12개 지역 83개 질문 1,992개 항목 · 2026-12-20 회차)
scripts/selftest.ts        자체 점검 108조합 1,850검사
scripts/fetch-snapshot.mjs 주 1회 스냅샷 갱신
docs/screenshots/v6/       v6.0 실제 캡처 20장 (이 문서 첨부)
```

**요청 흐름**: 브라우저 컨트롤 변경 → `GET /api/course?region&hours&transport&mode&seed` → `resolveRegion`(라이브 API v2 주간 캐시 → 실패 시 스냅샷) → `getLiveForecast`/`getSimForecast` → `planCourse`(6가지 순서 채점 + 장소 선택 + `computeRisk` + `computeRegionConsensus` + `buildRegionMatrix` + `routeMapUrl`) → `CoursePayload` → 즉시 결과 카드·매트릭스·상세 갱신 → 코스가 바뀌면 `GET /api/storm`으로 같은 3곳의 폭우 시점별 순서 재계산.

---

## 12. 데이터 출처 · 이용 규칙 · 한계 · AI 도구 활용 · 라이선스

- **장소·추천 근거**: [GenRank.com](https://www.genrank.com/ko-kr) API v2 — `{editionLabel}` · 최근 4주 `{dataWindow.from}`~`{dataWindow.to}` · AI 6곳(Naver AI Briefing · GPT-6 Luna · Claude Haiku 5.5 · Google AI Overviews · Gemini 3.5 Flash-Lite · Naver AI Tab)의 지역 질문 답변 집계. 스냅샷 12개 지역 · 83개 질문 · 1,992개 추천 항목(고유 장소 1,888곳).
- **날씨**: [Open-Meteo](https://open-meteo.com) 시간별 강수확률·기온. ‘비 오는 날 시나리오’는 실제 예보가 아닌 가정 시뮬레이션임을 화면에 항상 표시합니다.
- **이용 규칙**: 받은 데이터는 주간 캐시해 사용하며 모든 카드에 “출처: GenRank.com”과 해당 질문·장소 페이지 링크를 표시합니다. 순위표·데이터베이스를 그대로 재판매하지 않습니다.
- **한계**: AI 추천 집계는 실제 영업시간·휴무·혼잡도를 보장하지 않습니다. 이동 시간은 도보 10분·대중교통 15분·자차 10분의 추정 여유 시간이며 실제 경로는 지도 링크로 확인해야 합니다. 일부 식당 질문은 GenRank 공개 페이지에 아직 발행되지 않은 측정 회차일 수 있습니다.
- **보안**: `GENRANK_API_KEY`는 서버 `process.env`로만 읽고 브라우저·저장소·응답에 남기지 않습니다(`.env.example`만 커밋).
- **AI 코딩 도구 활용 명시**: 코드·문서 작성에 AI 코딩 도구의 도움을 받았으며, 데이터·수치는 전부 GenRank.com API v2와 Open-Meteo 응답에서 요청 시점에 계산합니다.
- **라이선스**: MIT (`LICENSE`) · GenRank 개발·영상 공모전 2027 개발 트랙 출품작이며 GenRank.com과 별개로 제작했습니다.
- 이전 버전(v5.1) README와 스크린샷은 git 히스토리와 `docs/screenshots/` 루트에 보존되어 있습니다. v6.0 새 화면은 `docs/screenshots/v6/` 21장입니다.
