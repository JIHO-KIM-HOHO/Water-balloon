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
python tests/dungeon.py
```

두 탭 검증에는 tests/fakepeer.js를 사용한다. 실제 인터넷을 통한 연결과 기기별 전체화면 전환은 별도 실기 확인이 필요하다.

## 두리 던전

게임 고르기에서 혼자 하기를 고른 뒤 두리 던전 카드를 누른다. 화면 전체를 쓰며, 방 4개를 지나 오두막의 얼음 대왕을 물리치면 클리어다. 기획 배경은 docs/기안서_횡스크롤_던전모드.md에 있다.

| 입력 | 키보드 | 터치 |
| --- | --- | --- |
| 이동 / 달리기 | 방향키 / 같은 방향 두 번 | 왼쪽 패드 / 끝까지 밀기 |
| 공격 (3연타, 공중·달리기 공격) | Z | 공격 버튼 |
| 점프 | X | 점프 버튼 |
| 스킬 | A 물폭탄, S 얼음풍선, D 연속풍선, F 물보라 돌진, G 물방울 비, H 거대 물풍선 | 공격 버튼 둘레의 스킬 버튼 |
| 나가기 | 오른쪽 위 ✕ | 오른쪽 위 ✕ |

그림은 기존 에셋만 쓴다.

| 쓰임 | 에셋 |
| --- | --- |
| 캐릭터 대기·걷기·달리기·점프 | motion-I-0~11 |
| 피격·다운·클리어·필살기 컷인 | face-I-8, 4, 1, 5 |
| 몬스터 | gift_red, gift_teal, crate, bush, ice, star (눈은 Canvas로 덧그림) |
| 보스 얼음 대왕 | ice 두 개 + star 왕관 |
| 공격·스킬·아이템 | 아이템 시트의 balloon, balloon_p, balloon2, drop, shoe, splash |
| 부서지는 상자·장식 | 아이템 시트의 crate_village, crate_beach, hedge, rock |
| 배경 | village_bg, beach_bg의 가장자리 띠, cabin(보스 방), village_floor, beach_floor |

레벨과 경험치는 캐릭터별로 브라우저에 저장된다(wbp2_dun0, wbp2_dun1). 적·방·스킬 수치는 index.html의 DUN 객체에서 바꾼다.
