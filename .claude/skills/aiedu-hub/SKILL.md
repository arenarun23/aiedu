---
name: aiedu-hub
description: AIEDU 허브 사이트(유아·초등 저학년 놀이 서비스 모음) 전체 구조와 운영 방법. 허브 화면 수정, 배포·자동 갱신, 화면 크기 대응, 아이콘, 장애/갱신 안 됨 점검, 다른 세션에서 작업 이어받기 등 AIEDU 허브와 관련된 모든 작업의 시작점. "AIEDU", "허브", "aiedu-pearl", "apps.json", "자동 갱신", "반영이 안 돼" 같은 말이 나오면 먼저 읽는다.
---

# AIEDU 허브 — 이어받기 가이드

유아·초등 저학년용 정적 웹앱 8개를 한 곳에서 보여 주는 허브. 서비스는 자주 추가/삭제된다.

## 한눈에
| 항목 | 값 |
|---|---|
| 허브 저장소 | `arenarun23/aiedu` (main 에 push → Vercel 자동 배포) |
| 허브 주소 | https://aiedu-pearl.vercel.app |
| 서비스 8개 | flagmap(국기) · hangul(한글 쓰기) · hanja(한자 찾기) · calcul(소리셈) · word(끝말잇기) · game(게임 모음) · sudoku(스도쿠) · baduk(바둑, 빌드 결과를 `hub` 브랜치에서 가져옴) — 각각 `arenarun23/<이름>` 저장소. 자세히는 `aiedu-services` 스킬 |
| 호스팅 | Vercel (Hobby), 프로젝트 `aiedu`. 허브 저장소를 연결해 push 마다 배포 |
| 서비스 추가/제거 | `add-service` 스킬 (또는 `apps.json` 직접 수정) |

## 구조 (어떻게 동작하나)
```
apps.json ──(빌드: scripts/build.mjs)──> dist/
   각 항목의 repo 를 git clone --depth 1 → dist/<id>/ 로 복사 (.git·exclude 제거)
   dist/apps.json 에 각 앱의 배포 커밋(sha)·href 기록
public/  (허브 화면: index.html, 아이콘, manifest) ──> dist/ 로 복사
```
- 서비스는 허브 도메인 아래 **하위 경로**로 서비스된다: `/flagmap/`, `/word/` … (앱은 상대경로만 써야 한다. 모두 정적 파일이라 빌드 불필요)
- 항목에 `url` 이 있으면 가져오지 않고 그 주소로 바로 연결(따로 배포된 서비스용).
- 허브 화면은 `apps.json`(배포된 dist/apps.json)을 fetch 해서 카드를 그린다. 카드는 **새 탭**(`target=_blank rel=noopener`)으로 열린다.
- Vercel 설정은 `vercel.json`(buildCommand `npm run build`, output `dist`). Node ≥ 20.

## 자동 갱신 (앱을 고치면 허브가 알아서 갱신)
두 겹으로 되어 있다.
1. **즉시**: 앱 저장소의 `.github/workflows/notify-hub.yml` 이 main push 때 허브의 Vercel **Deploy Hook**(`apps-updated`)을 POST → 20~60초 안에 허브 재배포.
   - 필요: 각 앱 저장소 Secret `HUB_DEPLOY_HOOK` (값 = Vercel aiedu > Settings > Git > Deploy Hooks 의 주소). **Secret 이 없으면 워크플로는 "건너뜁니다"로 조용히 성공 처리**되므로 로그의 `HOOK:` 값이 `***` 인지 본다.
   - 허브+앱 5개 저장소는 등록 확인됨(2026-11-03). `game` 저장소는 Secret 등록 여부를 첫 push 의 Actions 로그(`HOOK: ***`)로 확인할 것.
2. **안전망**: 허브의 `.github/workflows/sync-apps.yml` 이 5분마다 `scripts/check-updates.mjs` 실행 → 배포된 `apps.json` 의 sha 와 각 앱의 최신 커밋(`git ls-remote`) 비교, 다르면 Deploy Hook 호출(종료코드 10 = 갱신 필요). 허브 저장소에도 `HUB_DEPLOY_HOOK` 필요, 선택 변수 `SITE_URL`.
   - **GitHub 예약(cron) 실행은 신뢰할 수 없다**: 만든 뒤 85분 동안 한 번도 안 돈 적이 있다. 즉시 알림(1번)이 주력, 2번은 보조.
- 훅 주소는 비밀번호처럼 취급: 파일·커밋·로그에 적지 않는다.
- 새 앱을 추가하면 그 앱 저장소에 `templates/notify-hub.yml` 복사 + Secret 등록(사용자 몫) → `add-service` 스킬이 안내.

## 허브 화면 규칙 (public/index.html) — 깨뜨리지 말 것
- **한 화면에 맞추기가 핵심 요구**(태블릿 가로에서 잘림이 실제 문제였다). 기준 단위 `--u = min(1vw, 1.6vh × --k)`; 로고·카드·글자·여백이 `--u` 비례.
- JS 가 카드 수·방향으로 `--cols`, `--k` 를 계산(가로 최대 4열/세로·좁은 폭 2열, 행이 늘면 크기 배율 `--k` 감소). 5개 → 가로 3+2, 6개 → 3+3, 4개 → 한 줄.
- 낮은 화면(≤460px)은 카드 설명 숨김, 작은 폰 세로(≤700px)는 안내 문구 숨김. `prefers-reduced-motion` 은 애니메이션 끔.
- 색: pink · sky · orange · mint · lemon · lilac · peach (7색 모두 사용 중: sudoku 가 lemon(2026-11-18). 8번째 서비스부터는 색이 겹친다 — 이웃 카드와 다른 색을 고를 것. baduk(8번째)은 sky: 가로 4+4 배치에서 hangul(sky)과 이웃하지 않음). 카드 순서 = `apps.json` 순서.
- 검증: `node scripts/fit-check.mjs <URL>` (8가지 화면 크기에서 세로 넘침 측정). 현재 기준: 카드 4~6개에서 전부 0px, 360×640 만 4px(허용). 서비스 7개 이상은 작은 폰에서 스크롤이 생김(정상). 7개 측정(2026-11-18): 태블릿·PC·폰 가로 0px, 390×780 43px, 360×640 171px. 8개 측정(2026-11-20, 가로 4+4): 태블릿·PC·폰 가로·태블릿 세로 0px, 390×780 60px, 360×640 188px.
- 상세·튜닝 이력: `references/layout-and-testing.md`

## 허브 파비콘·홈 화면 아이콘
`public/favicon.svg`(웃는 별, 원본) → `node scripts/make-icons.mjs` 가 favicon-32.png · favicon.ico · apple-touch-icon.png · icon-192/512.png · icon-maskable-512.png 재생성. `manifest.webmanifest`(이름 AIEDU, standalone). 모양을 바꾸려면 SVG 만 고치고 스크립트 실행.

## 자주 쓰는 명령
```bash
cd /home/user/aiedu && npm run build                          # dist 생성(앱 clone 포함)
python3 -m http.server 8080 -d dist                           # 로컬 확인 (끝나면 pkill -f "http.server 8080")
node scripts/fit-check.mjs http://localhost:8080/             # 화면 크기별 넘침 측정
node scripts/check-updates.mjs                                # 배포본 vs 최신 비교(SITE_URL 로 대상 변경)
```
배포 확인: `curl -s https://aiedu-pearl.vercel.app/apps.json` 의 각 `sha` 가 앱 저장소 최신 커밋(앞 7자리)과 같으면 최신.

## 허브 복귀 아이콘 (모든 서비스 공통 규칙)
모든 서비스에는 AIEDU 허브로 돌아가는 **같은 모양의 아이콘**이 있다. 새 서비스에도 반드시 넣는다.
- **모양**: 웃는 별 캐릭터(분홍 별, 노랑·복숭아 원형 버튼, 44px). 집 모양이 아닌 이유: `word`·`game` 에 앱 안 🏠(처음 화면) 버튼이 이미 있어 헷갈리기 때문.
- **위치(통일)**: **페이지 왼쪽 위**, `left/top 8px`, `position:absolute`, `<body>` 바로 다음 첫 요소(컨테이너 안에 넣으면 좌표가 달라진다). 링크는 상대경로 `../`(허브 하위 경로에서 허브 첫 화면으로).
- **자리 비우기**: 아이콘이 다른 요소를 가리지 않게 앱마다 왼쪽 위 52×52px 를 비운다. 현재 방식: 제목 줄이 있는 앱은 `.top{padding-left:52px}`(calcul·word), game 은 `#bar{padding-left:calc(.7rem + 46px)}`, hangul/hanja 는 `.left h2{padding-left:52px}` + 좁은/낮은 화면에서 `.left{padding-top:52px}`, flagmap 은 상태 말풍선이 가운데라 별도 처리 없음. 필기판·캔버스 위에는 두지 않는다(아이가 글씨를 쓰다 실수로 누르는 것 방지).
- **원본 코드**: `templates/aiedu-home.html` (CSS + `<a>`). 아이콘 모양을 바꾸려면 이 파일과 8개 앱을 함께 고친다(baduk 은 `index.html` 에 들어 있고, 제목 줄 `.topbar{padding-left:40px}` 로 자리를 비움).
- **검증**: 8가지 화면 크기에서 (1) 아이콘 좌표가 모두 `8,8` 인지 (2) 다른 버튼·입력·제목과 겹치지 않는지 (3) 넘침이 수정 전과 같은지. 확인된 기준(2026-11-04): 6개 앱 모두 `8,8`, 겹침 없음(한글·한자의 `h2` 박스 겹침은 글자가 52px 비켜 있어 실제 겹침 아님), 넘침 변화 없음(`calcul` 시작 화면의 기존 스크롤은 별개).

## 버튼 누르는 느낌(입체 버튼) — 모든 서비스 공통 (2026-11-18)
허브 카드와 7개 앱의 버튼은 **아래쪽 두꺼운 그림자(테두리)** 가 있고, 누르면 그만큼 **내려앉는다**. 새 버튼·새 서비스도 같은 방식으로 만든다.
- 방식: 각 앱 CSS 끝의 `/* 누르는 느낌(입체 버튼) … */` 블록. 버튼마다 `--d`(두께, 보통 3~5px)·`--e`(테두리 색 = 버튼 색을 어둡게, 보통 `color-mix(in srgb,<색> 62~72%,#000)`) 를 주고 `box-shadow:0 var(--d) 0 var(--e)`, `:active:not(:disabled)` 에서 `translateY(calc(var(--d) - 1px))` + `box-shadow:0 1px 0 var(--e)` + `transition-duration:0s`(누를 땐 즉시, 뗄 때 0.14초에 돌아옴). 선택된 상태(`.on`, `aria-pressed=true`)는 `--e` 만 그 색으로 바꾼다.
- 그림자·이동만 쓰므로 **레이아웃(한 화면 맞춤)에 영향 없음**. 공용 규칙은 특이도를 낮게(sudoku 는 `button:where(:not(.cell,.brand))`) 두어 개별 규칙이 이기게 한다.
- 제외: 필기판·캔버스, 스도쿠 칸(`.cell`), 글자 링크. 게임 모음은 게임 안 버튼까지 적용(색칠 물감 `.sw`, 분류 물건 `.it`, 두더지 구멍 `.hole`, 레이싱 `.rwc`·`.rbtn`·`.rcard`). `pointerdown` 에서 `preventDefault()` 하는 버튼은 `:active` 가 켜지지 않으므로 클래스로 눌림을 표시한다(두더지 `.hole.press`, 레이싱 조종 `.rbtn.on`). **누르자마자 화면이 바뀌는 버튼**(게임 고르기 카드, 레이싱 캐릭터·차·경기장)은 눌림이 보이기 전에 사라지므로 `G.pressThen(btn, fn)`(game `core.js`)으로 눌린 모양(`.picked`)을 0.17초 보여 준 뒤 넘어간다 — 새로 만드는 '고르면 바로 넘어가는' 버튼도 이걸 쓴다.
- 점검: 게임마다 보이는 누를 수 있는 요소 중 아래 그림자가 없는 것을 찾는 방식으로 빠진 버튼을 확인했다(2026-11-18, 9개 게임·레이싱 경기 화면·보상 화면·큐브 원리/공식 화면).
- 아이폰·아이패드 사파리는 터치 리스너가 있어야 `:active` 가 보인다 → 복귀 아이콘 스크립트(`templates/aiedu-home.html`)에 `document.addEventListener('touchstart',function(){},{passive:true})` 한 줄, 허브는 `public/index.html` 에 같은 줄.
- 복귀 아이콘도 같은 느낌: `box-shadow:0 4px 0 #e2916b,…`, 누르면 `translateY(3px)`. 바꾸면 템플릿과 7개 앱을 함께 고친다.
- 확인: 버튼을 마우스로 누른 채(`mouse.down`, 떼기 전에 밖으로 옮겨 클릭 방지) 위치가 `--d - 1px` 만큼 내려가는지 측정.

## 여러 저장소를 한꺼번에 고칠 때 (사고 교훈 2026-11-04)
- **사고 1**: 다른 세션이 먼저 올린 변경과 내 변경이 충돌한 상태에서 `git stash pop` → `git add -A` → push 가 그대로 진행되어 `<<<<<<<` 표시가 `game` main 에 올라갔다(약 15초 후 정정). **충돌이 나면 멈추고, 충돌 표시를 지운 뒤 푸시한다. `git add -A` 는 충돌 파일을 "해결됨"으로 표시해 버린다.**
- **사고 2**: "내 CSS 줄 제거"를 `.aiedu-home` 가 들어간 줄 전체 삭제로 처리했다가, **내 CSS 가 뒤에 붙어 있던 원래 한 줄짜리 `<style>`**(calcul)까지 지워 숨김 규칙(`[hidden]{display:none!important}`)이 사라지고 화면이 크게 깨졌다. push 전 측정에서 잡았다. **자동 치환·삭제 후에는 HEAD 대비 삭제된 줄(`git diff HEAD -U0 | grep '^-'`)을 반드시 눈으로 확인한다.** 내 코드는 앱의 기존 줄 끝에 이어 붙이지 말고 별도 줄/블록으로 넣는다.
- **절차**: 저장소마다 `bash scripts/safe-push.sh <폴더> <메시지파일>` 로 커밋·push. 원격이 앞서 있거나, 충돌 표시·공백 오류가 있거나, unmerged 파일이 있으면 멈춘다. 멈추면 그 저장소만 따로 처리하고 나머지를 계속한다. `git stash` 로 우회하지 않는다.
- push 전에 측정(`scripts/fit-check.mjs`)과 눈으로 보기를 먼저 하고, push 후 `curl .../apps.json` 의 sha 로 허브 반영을 확인한다.

## 이용 기록(익명)과 관리자 페이지 (2026-11-07)
- 기기·위치(시·도)·활동(열기·시작·완료·이용 시간) 기록을 모아 **비밀 링크(`/admin/#값`)로만 열리는 관리자 페이지**에서 본다. 서버 함수 2개(`api/log.js`·`api/admin.js`)와 Upstash Redis 를 쓴다. **서버 환경변수 `LOGGING_ENABLED=1` 이 아니면 아무것도 저장하지 않는다.**
- 구조·설정(운영자가 Vercel 에서 할 일)·보안 설계·시험·한계: `references/usage-log.md`. 입력 내용·IP 는 기록하지 않는다. `aieduLog()` 에는 이벤트 종류와 안전한 태그만 넘긴다.
- 서비스를 추가하면 `<head>` 에 `<script src="../aiedu-log.js"></script>`, `api/_lib/log-core.js` 의 `SERVICES`, `public/admin/admin.js` 의 `SVC` 를 함께 고친다.
- 이 세션처럼 `GITHUB_TOKEN` 이 환경에 있으면 연결하지 않은 공개 저장소(miro 등)를 빌드가 못 받는다 → `env -u GITHUB_TOKEN npm run build`.

## 방문자 수(오늘·전체) — 허브 첫 화면 아래 (2026-12-04)
- 허브 footer 의 "👀 오늘 N명 · 전체 N명". 서버 `api/visit.js`(로직 `api/_lib/visit-core.js`), 화면 `public/index.html` 의 `#vcount` 스크립트, 시험 `tests/visit.test.mjs`(7개).
- **숫자 두 개만 저장**: `aiedu:visit:d:<KST날짜>`(400일 뒤 만료)·`aiedu:visit:total`. 기기 ID·IP 저장 안 함. '하루 한 번'은 기기 localStorage `aiedu-visit-day` 로 거른다(브라우저 데이터를 지우면 다시 셈). 횟수 제한: 같은 망 하루 400번·전체 하루 20000번(매일 바뀌는 IP 해시 키, 만료).
- **이용 기록(`LOGGING_ENABLED`)과 별개**: Upstash Redis 만 연결돼 있으면 동작, `VISIT_COUNTER=0` 이면 끔. 저장소가 없거나 오류·오프라인이면 숫자를 숨긴다. 기록 거부(DNT·GPC·`aiedu-log-off`) 기기는 더하지 않고 보기만 한다. 안내는 `privacy.html` "첫 화면의 방문자 수".
- 허브 첫 화면을 연 기기만 센다(서비스를 즐겨찾기로 바로 여는 경우는 빠짐). 폰 세로에서는 footer 가 두 줄이 되어 아래로 18px 늘어난다(원래 스크롤 있는 화면, 태블릿·가로는 변화 0).

## 보안 (2026-11-04 점검·강화 완료)
- 상세·점검 결과·사용자 몫: `references/security.md` (**서비스를 고치거나 추가하기 전에 3절 규칙을 읽는다**).
- 핵심: **외부 호스트 호출 금지**(예외 `inputtools.google.com` 필기 인식 하나) — CSP 가 브라우저에서 차단한다. 글꼴은 `../fonts/<slug>.css`(자체 호스팅), 국기 등 이미지는 앱 저장소 안.
- 빌드는 `apps.json` 을 검증하고(`scripts/lib.mjs`), 서비스의 `.github`·`CLAUDE.md`·`README.md`·`vercel.json` 등 내부 파일은 **배포에서 항상 제외**한다. 라이선스 고지(`source/LICENSE-*`)는 `exclude` 로 빼지 말 것.
- 시험: `scripts/security/csp-monkey.cjs`(무작위 조작 중 CSP 위반), `net-audit.cjs`(외부 호스트·글꼴·깨진 이미지), `header-server.py`(vercel.json 헤더 적용 임시 서버). 서비스 추가·변경 후 **외부 호스트 0, CSP 위반 0**.
- 워크플로: 외부 액션은 커밋 해시로 고정(+dependabot), `permissions` 최소화, 시간 제한. 훅 주소·Secret 값은 파일·커밋·로그에 쓰지 않는다.

## 이 클라우드 환경에서의 주의 (겪은 문제)
- **작업 폴더**: 워커가 재시작되면 cwd 가 어긋나 `not a git repository` 가 난다. 항상 `cd /home/user/<저장소> && …` 로 시작. 쓰기 권한으로 붙인 저장소는 `/home/user/<이름>`, 읽기 전용은 `/home/user/arenarun23/<이름>`.
- 저장소는 `add_repo`(access=push) 로 붙이고, clone 은 한 번에 하나씩, 시간제한 넉넉히. push 전 `git fetch origin main`, 겹치면 rebase (word 에서 다른 세션이 먼저 push 해 충돌한 적 있음 → 같은 앱을 두 세션에서 동시에 고치지 말 것).
- `git push` 는 `remote rejected … Internal Server Error` 처럼 서버 일시 오류가 날 수 있다 → 재시도(2→4→8→16초). `safe-push.sh` 가 이미 재시도하며, **원격이 앞서 있어 거절(non-fast-forward)된 경우만** 즉시 멈춘다.
- `gh`: GraphQL 은 막힘 → `gh api` REST 사용. Actions **Secrets 조회는 차단**(로그의 `HOOK: ***` 로 간접 확인). 워크플로 수동 실행은 `gh api -X POST repos/arenarun23/<repo>/actions/workflows/<파일>.yml/dispatches -f ref=main` 로 가능.
- Vercel·GitHub **Secret 등록, Deploy Hook 생성, Vercel 프로젝트 삭제는 사용자가 직접** 해야 한다.
- 커밋 메시지 끝에 시스템이 지정한 Co-Authored-By / Claude-Session 줄을 넣는다(heredoc 사용).

## 미해결·결정 대기
- 삼성 인터넷에서 새 창이 안 뜨고 같은 창으로 이동한다는 제보: `target=_blank` 는 정상 코드. 캐시 또는 바로가기(PWA) 모드 의심. 시크릿 모드로 확인 요청한 상태(결과 미수신). 필요하면 클릭 시 `window.open` 폴백 추가.
- `hangul` 은 자체 Vercel 프로젝트(`hangul-xi-jet.vercel.app`)가 따로 있다. 허브는 쓰지 않으므로 사용자가 지워도 된다(미정).
- 앱 6개 모두 즉시 알림(notify-hub + Secret)으로 연결해 두었다. 새 앱도 같은 방식으로 연결할 것.
- `baduk`(2026-11-20 추가)은 앱 저장소의 `hub-build.yml` 이 빌드 후 허브 Deploy Hook 을 부르지만 **저장소 Secret `HUB_DEPLOY_HOOK` 등록은 사용자 몫**. 등록 전에는 5분 주기 안전망으로 갱신된다.
- `sudoku`(2026-11-18 추가)는 `notify-hub.yml` 은 넣었으나 **저장소 Secret `HUB_DEPLOY_HOOK` 등록은 사용자 몫**(Actions 로그 `HOOK: ***` 로 확인). 등록 전에는 5분 주기 안전망으로만 갱신된다.
- 보안 시험 서버(`header-server.py`)에서 허브 첫 화면이 `networkidle` 에 도달하지 못해 `net-audit.cjs`·`fit-check.mjs` 가 시간 초과된다(2026-11-18 확인, 기존 문제). 그때는 `waitUntil:'load'` 사본으로 돌리거나 `python3 -m http.server -d dist` 로 측정한다.

## 더 읽을 것
- `references/layout-and-testing.md` — 화면 대응·테스트 방법과 수치
- `references/security.md` — 보안 점검 결과·방어 구성·서비스 규칙·사용자 몫
- `references/usage-log.md` — 이용 기록·관리자 페이지(구조·설정·보안·시험)
- `references/history.md` — 결정 이력(왜 이렇게 했나)
- `scripts/safe-push.sh` — 저장소 커밋·push 안전 절차(충돌·원격 앞섬 감지)
- `references/troubleshooting.md` — "반영이 안 돼요" 등 증상별 점검 순서
- `aiedu-services` 스킬 — 서비스 8개 각각의 설명
- `add-service` 스킬 — 서비스 추가/제거 절차

## 오프라인
허브·서비스는 처음 한 번 열면 인터넷 없이도 열린다(빌드가 서비스 워커 자동 생성, 열 때마다 버전 확인·예전 저장본 삭제, 학생 기록 미접촉). 상세·시험: `references/offline.md`.
