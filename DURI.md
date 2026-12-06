# 두리 게임 화면과 에셋

오두막은 고정 배경이다. 상단의 우리 버튼은 이 브라우저의 최근 12건을 열며 게임 종류와 결과만 기록한다. 별명은 기기에 저장되고 방에 참가할 때 상대에게 표시된다. 실제 이름이나 사진은 필요 없다.

## 이미지 규격

| 파일 | 용도 |
| --- | --- |
| assets/duri/cabin.webp | 오두막 배경 |
| assets/duri/logo.webp, logo.png | 로비 로고와 투명 원본 |
| icon-192.png, icon-512.png, icon-1024.png | 설치 아이콘과 원본 |
| skin-I-S.png | I는 두두 0, 리리 1. S는 봄 1, 여름 2, 가을 3, 겨울 4, 크리스마스 5, 잠옷 6 |
| view-3-N.png | 두두 정면·측면·후면 0~2, 리리 3~5 |
| face-I-N.png | 기본, 웃음, 사랑, 부끄러움, 울음, 화남, 삐짐, 졸림, 놀람, 장난, 윙크, 뽀뽀 순으로 0~11 |
| motion-I-N.png | 걷기 0~3, 달리기 4~7, 점프 8~11 |
| pair-2-N.png | 포옹 0~3, 손잡기 4~7, 뽀뽀 8~11 |
| game-N.webp, map-N.webp | 게임과 맵 선택 카드 |
| crate, gift_red, gift_teal, star, ice, bush | 블록 PNG 원본과 실행용 WebP |

개별 포즈는 캐릭터 하단 중앙을 기준으로 그린다. 기본 스킨은 방향별 이미지와 옆으로 달리는 포즈를 쓰며 의상은 정면 원화를 좌우 반전하고 이동에 맞춰 기울인다. 의상별 전 방향 프레임은 포함하지 않는다. 기본 스킨의 로비 캐릭터를 누르거나 우리 화면에서 카드를 눌러 커플 동작을 확인할 수 있다. 조작부와 메뉴는 HTML, CSS, SVG, Canvas로 그린다.

## 확인 방법

저장소 루트에서 `python -m http.server 8000`을 실행하고 브라우저에서 로컬 서버를 연다. Chromium과 Python Playwright를 설치한 환경에서는 CHROMIUM_EXECUTABLE에 브라우저 실행 경로를 지정하고 아래 명령을 실행한다.

```sh
python tests/mobile_layout.py
python tests/duri.py
```

두 탭 검증에는 tests/fakepeer.js를 사용한다. 실제 인터넷을 통한 연결과 기기별 전체화면 전환은 별도 실기 확인이 필요하다.
