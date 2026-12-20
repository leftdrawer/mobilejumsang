# 휴대점상 (mobilejumsang)

무구(巫具)를 휴대전화에서 쓰는 점상(占床) 웹앱. 설치형 PWA.
Three.js + Rapier 물리 엔진으로 3D 무구를 흔들고 던져 점을 친다.

- 현재 판: **v1.3.31** (2026-12-20)
- 배포: https://leftdrawer.github.io/mobilejumsang/ (GitHub Pages, `main`을 그대로 올린다)
- 저장소: https://github.com/leftdrawer/mobilejumsang

버전 숫자는 세 곳이 같다.

- `index.html`의 `APP_VERSION`
- 화면의 `<div class="ver">`
- `sw.js` 캐시 이름 `hyudae-jeomsang-1.3.31`

엽전 소리는 `assets/coin-hits.wav`에 들어 있다. 앱은 첫 설치 때 음원과 결과 화면 효과를 캐시에 저장한다.

v1.3.4는 지금 판이 아니다. 2026-11-13에 풀 리퀘스트 #1로 올라간 옛 판이고, 엽전 옆면을 주조 황동으로 바꾼 내용이 들어 있다. v1.3.1부터 v1.3.4까지가 그 배포에 함께 있다. 머지 커밋은 `3c662ada081e734a430c407e5c7ec200a72cb6eb`이다.

## 이력

자세한 문장은 `docs/CHANGELOG.md`에 있다. 아래는 `main`에 있는 판만 모은 것이다. `CHANGELOG.md`가 v1.3.7 이후를 "미배포"로 적어 둔 곳이 있어도, 그 커밋은 `main`에 합쳐져 있고 Pages가 그 `main`을 제공한다.

| 판 | 커밋 | 요지 |
|----|------|------|
| v1.3.31 | 서비스 워커 | 휴대점상 구판 캐시만 정리하고 앱 안에서만 새 판 알림 전송 |
| v1.3.30 | 엽전 | 뒷면 火·七 좌우 방향과 한 닢이 다른 닢 위에 살짝 얹힌 경우의 판정 수정 |
| v1.3.29 | `e6b376e`·`2782653` 및 테두리 판정 보완 | 높이와 관계없이 테두리 접촉은 낱개, 뒷면 火·七, 명주실 0~12알 |
| v1.3.26~28 | `ba2666e`·`ac34ad3`·`324308d` | 엽전 착지·겹침 판정 및 金 간격 수정, 동전 녹음 적용 |
| v1.3.25 | `49ccb67` (PR #22, `6ca20e4`) | gemini-frontend-design 글자 크기 세 단계, 13px 아래 글자 없음 |
| v1.3.24 | `ec3b9fd` (PR #20, `2ba8f3b`) | 요미산 쌀더미의 양을 v1.3.21과 같거나 조금 더 많게 |
| v1.3.23 | `5de7a29` | 요미산 더미를 부은 쌀에 가깝게. 안식각, 속광, 배아 자국 |
| v1.3.22 | `2a60f58` | 요미산 낱알 크기·접촉 그늘 |
| v1.3.21 | `14ace05` (PR #19, `f13c2ed`) | 요미산 쉬고 있는 더미를 낱알 더미로. PR #8의 `a84b37d`를 이 위로 옮긴 것이다 |
| v1.3.20 | `82c389d` (PR #18, `bcbeafc`) | 이남 칠방기 태극기를 3:2로 |
| v1.3.19 | `dd21756` (PR #17, `9b6c838`) | 일곱 닢이 모두 한 겹침이면 카드의 낱개는 0. `405c456`에서 괘 이름이 섞였다가 풀린다 |
| v1.3.18 | `13903fe` (PR #16) | 엽전은 각속도로 눕고, 홀짝 카드에서 앞뒷면을 뺌 |
| v1.3.17 | `69866e8` (PR #15) | 던지기 전에는 닢을 그리지 않음 |
| v1.3.16 | `3f39fc2` (PR #14) | 던지기 전 무더기, 착지 뒤 떨림 |
| v1.3.15 | `04a3bec` (PR #13) | 엽전 두께 2.0mm |
| v1.3.14 | `73a4311` (PR #12) | 착지한 뒤 까닥이던 것 |
| v1.3.13 | `3d90f1a` (PR #10) | 질량 4.0g, 쉬는 접촉을 직접 밈 |
| v1.3.12 | `f8a085a` (PR #9, `4339ecb`) | 주역 64괘 이름, 겹침 줄, 산통 알림, Rapier 월드 해제. 쌀더미 PR #8과는 다른 판이다 |
| v1.3.11 | `b8c425e` (PR #7, `a5fbcdc`) | 엽전 판정을 자리가 멈춘 뒤로 |
| v1.3.10 | `0621a76` | 요미산 밑단이 쟁반에 붙음, 엽전 홀짝을 닢마다 셈 |
| v1.3.8 | 변경 기록만 | 화상점 접촉 그림자를 줄이고 판정을 앞당긴다는 기록이 있다. 캐시 이름 `1.3.8`을 올린 커밋은 `main`에 없다 |
| v1.3.7 | `bd6a113` (PR #4, `6a06b7b`) | 엽전 판정을 화면에 그린 자리로, 겹침 줄 |
| v1.3.6 | `f11f2c2` (PR #3) | 요미산 쌀·쟁반의 누런·붉은 기운을 뺌. 배포 |
| v1.3.5 | `fb3324b` (PR #2) | 요미산 쌀·명주실 실사. 배포 |
| v1.3.4 | `3c662ad` (PR #1) | 엽전 옆면 주조 황동. v1.3.1–v1.3.4 배포 |

v1.3.9로 올린 판은 없다. v1.3.0과 그 이전은 `docs/CHANGELOG.md` 아래쪽을 본다.

## 구조

- `index.html` — 앱 본체 (단일 파일 진입점)
- `sw.js` — 서비스 워커 (stale-while-revalidate 캐싱)
- `manifest.webmanifest` — PWA 매니페스트
- `assets/` — 나무·엽전·쌀·명주실 맵
- `vendor/` — 화면 효과 (`eunho-fx`)
- `scripts/` — 헤드리스 검사
- `docs/` — `PROJECT.md`, `APP_ARCHITECTURE.md`, `CHANGELOG.md`
- `tests/` — Playwright 화면 비교와 기준 그림

## 검사

앱을 실행하지 않는 검사는 Node로 돈다.

```bash
node scripts/check.mjs
node --test scripts/rice-mound.test.mjs scripts/coin-overlap.test.mjs scripts/home-rice-contact.test.mjs scripts/service-worker.test.mjs
node scripts/part1.test.mjs
```

한 번에 돌리려면 `npm test`다. 서비스 워커 검사는 다른 앱의 캐시·탭·요청을 구분하는지 확인한다.

`npm run test:visual -- tests/service-worker.spec.js`는 별도 Chromium 세션에서 실제 서비스 워커를 켜서 구판 캐시 정리, 다른 앱 캐시 보존, 알림을 누른 뒤 새 판 전환, 오프라인 재실행과 음원 로딩을 확인한다.

화면 비교는 Playwright다. 첫 화면, 기 고르기, 엽전(던지기 전), 요미산(점법 고르기), 주역, 산통을 너비 360·390·430·768·1024에서 찍어 `tests/visual.spec.js-snapshots/`의 기준과 비교한다. 산통 산가지처럼 처음 자리를 난수로 잡는 화면은 검사 안에서만 난수 씨앗을 고정한다. 배포되는 앱의 난수는 바꾸지 않는다.

```bash
npm ci
npx playwright install --with-deps chromium
npm run test:visual
```

기준을 바꿀 때는 `npm run test:visual:update`로 다시 찍고, 그림을 커밋한다. 비교는 리눅스 headless Chromium이다.

푸시와 풀 리퀘스트에서는 `.github/workflows/ci.yml`이 위 검사를 돌린다. GitHub Pages 배포 워크플로는 그대로 두고, 이 워크플로는 배포하지 않는다. 이번 검사 추가는 `APP_VERSION`과 서비스 워커 캐시를 올리지 않는다.

## 개발 메모

- 처음 이 저장소를 여는 사람은 `docs/PROJECT.md`부터 읽을 것.
- `index.html`이 앱 로직의 단일 진입점이다.
- `main`에는 바로 올리지 않는다. `cursor/…` 브랜치와 풀 리퀘스트로 올리고, 합치는 것은 은호당님 승인 뒤다.
