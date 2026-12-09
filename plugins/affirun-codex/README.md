# Affirun plugin for Codex

Give Codex a viral product reel and it does two things in your own browser:

- **source-video-finder**: searches TikTok, Douyin, RedNote and Instagram for the footage the reel was cut from, opens each video to check it, and grades its subtitles.
- **coupang-product-finder**: finds the Coupang product the reel sells (the caption's link number, the account's link page, or Coupang itself).
- **source-find-queue**: works through the reels you lined up in the app (벤치마킹 > 원본 찾기, "큐에 넣기"), one at a time. Only for accounts that see the queue in the app.
- **daily-scenarios**: one unattended daily run, from picking about five topics in the breakout feed, through finding source videos for each, to finished AI scenarios you only have to judge. Only for accounts that have scenario autopilot turned on.
- **link-check**: checks every Coupang product link on your link pages for products that are sold out or no longer sold, replaces a dead link with the same product or the closest one still on sale, and leaves a notice in the app. Only for accounts that have link check turned on.

Both save to your Affirun account (벤치마킹 > 원본 찾기), where you play the videos and start a scenario from them.

## 준비

| 필요한 것 | 비고 |
|---|---|
| Codex | ChatGPT 데스크톱 앱의 Codex 또는 `codex` CLI |
| 브라우저 하나 | 내 크롬(Chrome 144 이상, 원격 디버깅) 또는 Ego Lite (`ego-browser`) |
| 어피런 Business 플랜 | 두 스킬 모두 Business 전용이다. 다른 플랜이면 시작하지 않고 결제 안내만 한다 |
| 어피런 다운로더 익스텐션 | 찾은 영상을 앱으로 받는다. 쓰는 브라우저에 설치한다 |
| `node` 18+ (`npx`), `curl`, `ffmpeg` | 스킬과 Chrome DevTools MCP 가 쓰는 로컬 도구 |
| 그 브라우저에서 틱톡, 더우인, 레드노트, 어피런 로그인 | 더우인·레드노트는 로그아웃이면 검색 결과가 없다 |

내 크롬을 쓰려면 `chrome://inspect/#remote-debugging` 에서 "Allow remote debugging for this browser instance" 를 켠다. 에이전트가 처음 붙을 때 크롬이 묻는 창에서 Allow 를 누른다. Codex 의 인앱 브라우저는 쓰지 않는다: 내 사이트 로그인과 다운로더 익스텐션이 없다.

## 설치

터미널에서:

```
codex plugin marketplace add affirun/claude-plugins
codex plugin add affirun@affirun
codex mcp login affirun
```

마지막 줄이 브라우저를 열면 어피런 계정으로 로그인하고 허용한다 (권한 `read`, `content:create`). 앱을 쓰고 있었다면 새 대화부터 플러그인이 보인다.

## 업데이트

```
codex plugin marketplace upgrade affirun
```

## 쓰기

```
이 릴스 원본 영상 찾아줘 https://www.instagram.com/reel/<code>/
이 릴스 쿠팡 상품 찾아줘 https://www.instagram.com/reel/<code>/
```

기본은 빠른 모드(5~10분)이고, "최대한 찾아줘" 라고 하면 30~60분 동안 꼼꼼히 찾는다.

**추론 강도는 높음(High)으로 둔다.** 기본 강도에서는 검색 두 번 만에 영상 3개로 끝내고 쿠팡 상품 찾기를 건너뛰었다. 높음에서는 같은 릴스로 영상 8개와 쿠팡 상품까지 찾았다. 앱은 입력창의 모델 선택에서, CLI 는 `codex -c model_reasoning_effort=high` 로 바꾼다.

릴스를 내려받고 Ego Lite 를 부르는 명령은 Codex 샌드박스 밖에서 돌아야 해서, 처음 몇 번은 Codex 가 실행해도 되는지 묻는다. 같은 대화 동안 허용해 두면 덜 묻는다.

## 알아 둘 것

- 에이전트는 검색과 열람만 한다 (좋아요, 팔로우, 댓글, 메시지 없음). 캡차는 풀지 않고 사용자에게 맡긴다. 그래도 자동 검색 기록은 로그인한 계정에 남고, 플랫폼이 계정을 제한할 수 있다.
- 원격 디버깅을 켠 동안에는 이 컴퓨터의 다른 프로그램도 크롬에 붙을 수 있다. 쓰지 않을 때는 꺼 둔다.
- 모델 사용량은 본인 ChatGPT 요금제에서 나간다.
- 저장할 때 이 런의 모델 호출 수와 토큰 수를 이 컴퓨터의 Codex 세션 파일(`~/.codex/sessions`)에서 읽어 어피런에 같이 보낸다. 숫자만 보내고 대화 내용은 보내지 않는다.

## License

Proprietary. You may install and run the plugin with your own Affirun account; copying, modifying and redistributing it are not permitted. See [LICENSE](LICENSE).
