# GardenBuddy

Expo SDK 57, React Native, TypeScript, Expo Router 기반의 스마트 텃밭 관리 앱입니다.

## 실행

```powershell
npm install
npx expo start --clear
```

## 들어간 기능

- 이메일 로그인/회원가입/로그아웃: Supabase Auth에 연결할 수 있습니다. 연결 키가 없으면 기기 저장 데모 로그인으로 화면과 개인 기록을 미리 사용할 수 있습니다.
- 홈: Open-Meteo 현재·시간대별 예보, 강수·폭염 안내, 할 일 추가 및 완료 체크
- 날씨: 내일과 7일 예보, 시간별 기온·강수 확률, 예보 기반 텃밭 관리 브리핑
- 농장 환경: 현재 기온·체감온도·습도·강수·풍속 상세. 토양 수분은 센서 미연결 예시값으로 표시
- 디지털 팜: 밭 타일을 눌러 작물 상세 상태/표준 생육 단계를 확인하고, 생육률·단계·수확량을 직접 기록
- 재배 코치: 작물 증상을 고르면 날씨·생육 단계와 함께 원인 후보와 관리 순서를 안내
- 성장 일기: 사진 보관함에서 사진을 선택해 날짜별 메모와 함께 저장
- 커뮤니티: 당근 동네생활 피드 형태의 지역 선택, 주제 필터, 최신/인기 정렬, 사진 첨부, 좋아요, 댓글, Supabase 게시물 및 사진 공유
- 랭킹: 수확·돌봄·성장 사진·작물 등록 점수로 이번 시즌 순위를 표시
- 개인 작물, 할 일, 사진 기록은 AsyncStorage에 사용자별로 저장됩니다.

토양 수분은 아직 센서 장비와 연결되지 않아 예시값으로 표시됩니다. 날씨 예보는 Open-Meteo 데이터를 사용하고, 재배 브리핑은 예보 임계값을 분석하는 규칙 기반 안내입니다. 사진을 자동 판독하는 외부 AI 모델은 연결되지 않았습니다. 좋아요와 체험 모드의 순위 이웃은 예시/기기별 데이터입니다. 로그인/서버를 설정하지 않은 체험 모드의 글·사진·댓글도 현재 기기에만 저장됩니다.

## Supabase 로그인과 커뮤니티 연결

1. Supabase에서 프로젝트를 만들고 Authentication의 Email provider를 켭니다.
2. 프로젝트의 URL과 Publishable key를 `.env.example`을 복사해 만든 `.env`에 입력합니다.

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

3. Supabase Dashboard의 SQL Editor에서 [`supabase/schema.sql`](supabase/schema.sql)을 실행합니다. 게시물·댓글·랭킹 테이블, 사진 저장 버킷과 접근 정책이 설정됩니다. 커뮤니티 사진은 공개 게시물 이미지로 저장되며 파일 크기는 6MB로 제한됩니다.
4. Expo를 완전히 종료한 뒤 다시 실행합니다.

```powershell
npx expo start --clear
```

`.env`에는 publishable/anon 클라이언트 키만 넣으세요. `service_role` 키는 앱에 넣으면 안 됩니다. `.env`는 Git에서 제외됩니다.

## 구조

```text
app/
├── _layout.tsx             # 인증 상태 보호, 앱 스택
├── index.tsx               # 로그인/온보딩 진입 분기
├── auth.tsx                # 로그인과 회원가입
├── onboarding.tsx           # 재배 환경 선택
├── environment.tsx          # 오늘의 농장 환경 상세
├── weather.tsx              # 시간별·주간 예보와 재배 브리핑
└── (tabs)/
    ├── _layout.tsx          # React Navigation 탭
    ├── index.tsx            # 가상 텃밭과 날씨 대시보드
    ├── farm.tsx             # 터치형 밭, 생육 기록과 재배 코치
    ├── diary.tsx            # 달력형 사진 성장 일기
    ├── community.tsx        # 지역 게시판, 사진/댓글/좋아요
    └── ranking.tsx          # 지역별 수확·돌봄 점수 랭킹
src/
├── components/              # 재사용 UI와 차트
├── context/                  # 인증 및 개인 텃밭 데이터
├── hooks/useWeather.ts       # 위치 기반 Open-Meteo 예보
├── lib/supabase.ts           # Supabase 클라이언트
├── lib/gardenAdvisor.ts      # 증상·날씨 기반 재배 조언
├── lib/weatherAdvisor.ts     # 주간 예보·등록 작물 기반 기상 브리핑
├── theme.ts                  # 생기 있는 공용 색상 토큰
└── types.ts                  # 공유 타입
supabase/schema.sql           # 게시글·댓글·랭킹·사진 저장소 및 RLS 정책
```

