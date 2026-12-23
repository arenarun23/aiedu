# baduk — 꼬마 바둑 교실 ⚫

저장소 `arenarun23/baduk` · 허브 경로 `/baduk/` · **Vite + React + TypeScript 빌드 앱** (2026-11-20 추가)

## 기능
- 📚 배우기: 판다 선생님과 레슨 10개(바둑판과 돌 → 숨구멍 → 돌 잡기 → 단수 → 도망가기 → 이어진 돌 → 둘 수 없는 곳 → 패 → 따먹기 바둑 → 집 짓기). 직접 돌을 놓아 보고, 두 번 틀리면 정답 자리를 보여 줌.
- ✏️ 문제 풀기(2026-12-23 개편): 쉬움·보통·어려움 10문제씩, 순서 섞기, 첫 답으로 채점, 단계마다 별 3개(`quizStars`, 예전 `quizBest` 는 쉬움 별로 옮김). 종류: 숨구멍 세기·잡기·단수·도망·잇기·⭕❌·집 세기·양단수·축·집 완성·집 비교.
- 🎮 AI와 대국: 따먹기 바둑. 바둑판 5·7·9·12·15·17·19·24줄, 먼저 잡기 0·1·3·5·7·9·10·15·20개. AI 는 🐢 거북이(무작위) · 🐿️ 다람쥐(절반은 토끼, 절반은 무작위) · 🐰 토끼(잡기·도망·단수 치기) · 🐯 호랑이(축 수읽기). 힌트·무르기·단수 도우미. 엔진은 가로·세로 줄 수(`w`,`h`)를 따로 다룬다.
- 🏠 집 바둑(2026-12-23, `#/play/house`, `src/engine/house.ts`): 7·9줄, 집+잡은 돌(한국식, 덤 없음). AI 는 몬테카를로 나무 탐색(거북이 12판·다람쥐 40·토끼 200·호랑이 1500판 둬 보기 + 깜빡 비율), 나눠서 생각하고 2.5초 상한. 계가는 끝까지 둬 보기 400번으로 자리 주인을 정해 평균이 0 이하인 무리를 죽은 돌로 봄(센 AI 가 마저 둔 결과와 99.6% 일치). `#/play` 는 놀이 고르기 + 이어서 하기, `#/play/capture` 는 따먹기.
- 봐주기: AI 가 30% 더 깜빡. **접바둑은 넣지 말 것** — 따먹기 9점에도 호랑이 상대 승률 0~2%, 집 바둑 9줄 4~5점에도 7% 로 효과가 없음을 확인함.
- 틀린 문제만 다시 풀기(별 기록에는 넣지 않음).
- 목표 0개는 저절로 끝나지 않으므로(돌을 잡으면 빈칸이 다시 생김) 내 수가 칸 수×0.75 에 이르면 자동 종료, 🏁 끝내기 버튼(정해진 수의 절반부터). 많이 잡은 쪽이 승리.
- 작은 칸(26px 미만)을 손가락으로 누르면 자리 보기 → 다시 누르기/✅ 로 놓기(`Board.tsx` 의 `SMALL_CELL_PX`, `pending`). 마우스는 한 번에 놓기.
- 두던 판 자동 저장·이어서 하기(`src/lib/save.ts`, `baduk-save-go`·`baduk-save-omok`, 끝나면 지움).
- 🗣️ 자동으로 읽어 주기(홈, `baduk-autoread`, 기본 꺼짐). 대국 중에는 결과·경고·안내만 읽음(`Teacher` 의 `auto`).
- 🖐️ 오목 놀이(2026-11-21, 홈 메뉴 4번째, 주소 `#/omok`): 12×12, 5개 이상 먼저 나란히면 승리(금수 없음), 🐢🐿️🐰🐯 AI(`src/engine/omok.ts`: 이기는 수·막는 수 → 5칸 창 점수로 공격+수비), 이긴 줄 노란 테두리, 힌트·무르기·4개 경고 도우미. 기록 `omokWins`, 이용 기록 태그 `omok-<레벨>`·`omok-kidwin|botwin|draw`.
- 🎵 배경 음악(2026-11-24, `src/lib/music.ts`·`bgm.ts`): 소리 파일 없이 Web Audio 로 생성하는 72bpm 오음계 음악. 구간 A(뜯는 가락 8마디)→B(피리+아르페지오 8)→A→C(풍경·물방울 4)→조 바꾸기, 1-2마디 동기를 3-4마디에서 되풀이, 8마디째 으뜸음 마침, 구간 끝 바둑돌 "딱". 효과음과 같은 AudioContext(`sound.ts` 의 `getAudio`)·압축기 공유, 음악 음량 0.55(평균 약 -28dBFS). 🎵 버튼(설정 `baduk-music`, 기본 켜짐)·첫 터치에 시작(브라우저 규칙)·`visibilitychange` 로 숨기면 멈춤·읽어 주기 중 30% 로 줄임. 미리 듣기 파일은 `scheduleMusic` + `OfflineAudioContext` 로 만들 수 있다. 시험 `src/lib/music.test.ts`(오음계·구간 순서·동기 되풀이·으뜸음 마침·조 바꾸기).
- 효과음(Web Audio 합성, 소리 파일 없음), 🔊 읽어 주기(`speechSynthesis`), 진행 기록은 localStorage(`baduk-progress-v1`, `baduk-muted`).

## 허브에 들어가는 방식 (다른 앱과 다름)
- 허브는 정적 파일만 가져오므로, 앱 저장소의 `.github/workflows/hub-build.yml` 이 main push 때 시험·빌드 → `dist` 를 **`hub` 브랜치**에 강제 push(매번 새 커밋 하나) → 허브 Deploy Hook 호출(Secret `HUB_DEPLOY_HOOK` 있을 때).
- 허브 `apps.json` 은 `"ref": "hub"`. 허브의 배포 sha 는 `hub` 브랜치 커밋이고, 커밋 메시지에 원본 main 커밋이 적혀 있다(`build: <sha>`).
- `hub` 브랜치에는 `vercel.json`(`git.deploymentEnabled:false`)이 들어 있어 앱 저장소 Vercel 의 미리보기 배포를 막는다(허브 빌드는 vercel.json 을 자동 제외).
- **반영이 안 되면**: 앱 저장소 Actions 의 "Build for AIEDU hub" 실행 결과(시험 실패 시 hub 브랜치가 안 바뀜) → `hub` 브랜치 최신 커밋 → 허브 `apps.json` sha 순서로 본다.

## 파일
| 파일 | 역할 |
|---|---|
| `index.html` | 복귀 아이콘(body 첫 요소), `../fonts/jua.css`, `../aiedu-log.js` |
| `src/engine/go.ts` · `ai.ts` | 바둑 규칙(숨구멍·따내기·착수 금지·패) · AI 3단계와 축 수읽기 |
| `src/engine/omok.ts` · `src/screens/Omok.tsx` | 오목 판정·AI · 오목 화면 |
| `src/data/lessons.ts` · `quiz.ts` · `steps.ts` | 레슨·문제(판은 글자 그림, 정답은 엔진이 계산) |
| `src/screens/*` | 홈·배우기·문제·대국 화면 (해시 주소 `#/learn/<id>`, `#/quiz`, `#/play`) |
| `src/lib/sound.ts` · `speech.ts` · `log.ts` | 효과음 · 읽어 주기 · 이용 기록 |

## 주의
- **다크 모드**(2026-11-21): 삼성 인터넷·크롬의 '웹 페이지 어둡게' 강제 다크가 흰 돌까지 검게 칠하던 문제 → 앱이 `<meta name="color-scheme" content="light dark">` + `prefers-color-scheme: dark` 색으로 직접 다크 모드를 지원해 강제 다크를 피함. 바둑판·돌·돌 아이콘 색은 모드와 무관하게 고정. 시험: Playwright `--blink-settings=forceDarkModeEnabled=true` + `colorScheme:'dark'` 에서 흰 돌 밝기(수정 전 28 → 후 245). 다른 앱도 강제 다크에서 흰 그림이 뒤집힐 수 있으니 같은 방법으로 점검.
- 이용 기록 태그: `lesson-<id>`, `quiz-<단계>`, `quiz-<단계>-star0~3`, `turtle|squirrel|rabbit|tiger`, `kidwin|botwin|draw`, `house-…`, `omok-…` 만. 아이의 답은 보내지 않는다.
- 한 화면 맞춤: 가로 화면은 바둑판 왼쪽·설명 오른쪽 2열, 바둑판 크기는 화면 높이에 맞춤(`--reserve`, 세로가 긴 판은 `--ar`=가로/세로 비율만큼 폭을 줄임). 작은 폰 세로(높이 ≤700px)에서는 대국 설정의 AI 설명 한 줄을 숨김. 2026-11-20 측정: 8가지 크기 × 화면 7개(홈·목록·레슨·문제·대국 설정·9줄 대국 등)에서 360×640 대국 설정 2px 외 모두 0px.
- 시험: `npm test`(규칙·AI·모든 레슨/문제의 정답·설명 숫자 검사, 난이도 순서, 저장, 음악). 문제를 추가하면 시험이 풀 수 있는지 확인한다.
