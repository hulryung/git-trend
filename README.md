# git-trend

GitHub Trending 레포지토리를 자동 수집하고, AI(Claude 4 Sonnet via Replicate)로 분석하여 한국어/영어 요약을 제공하는 웹사이트.

![git-trend screenshot](docs/screenshot.png)

## 주요 기능

- **트렌딩 수집** — GitHub Trending 페이지를 크롤링하여 daily/weekly/monthly 트렌딩 레포를 자동 수집
- **AI 분석** — 각 레포의 README, 파일 구조, 기술 스택을 분석하여 한국어/영어 요약, 카테고리 분류, 난이도 평가 제공
- **날짜별 네비게이션** — 좌우 화살표로 과거 트렌드 탐색, 전체 페이지 수 표시
- **스타 히스토리** — 레포별 스타 추이를 차트로 시각화
- **RSS 피드** — 트렌딩 레포를 RSS로 구독 가능
- **Webhook 알림** — Slack, Discord, Microsoft Teams로 새로운 트렌딩 레포 알림 발송

## 기술 스택

| 구분 | 기술 |
|------|------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| UI | Tailwind CSS v4 + shadcn/ui |
| DB | Drizzle ORM + Cloudflare D1 (SQLite) |
| AI | Replicate API (anthropic/claude-4-sonnet) |
| Scraping | Cheerio |
| Chart | Recharts |
| Deploy | Cloudflare Workers (OpenNext) |

## 시작하기

### 1. 설치

```bash
git clone https://github.com/hulryung/git-trend.git
cd git-trend
npm install
```

### 2. 환경변수 설정

```bash
cp .dev.vars.example .dev.vars
```

| 이름 | 용도 |
|------|------|
| `CRON_SECRET` | 수집·분석 엔드포인트 보호. 없으면 모든 요청을 거부합니다 (필수) |
| `ADMIN_PASSWORD` | Webhook 관리 인증. 없으면 목록 조회·변경·삭제를 거부합니다 |
| `REPLICATE_API_TOKEN` | AI 분석. 없으면 분석을 건너뜁니다 |
| `GITHUB_TOKEN` | GitHub API rate limit 완화 (권장) |

### 3. 로컬 DB 마이그레이션

```bash
npm run db:migrate:local
```

### 4. 개발 서버 실행

```bash
npm run dev
```

`http://localhost:3000`에서 확인할 수 있습니다.

### 5. 데이터 수집 및 분석

```bash
# 트렌딩 데이터 수집
curl http://localhost:3000/api/cron/collect -H "Authorization: Bearer dev-secret"

# AI 분석 실행 (배치당 5개)
curl http://localhost:3000/api/cron/analyze -H "Authorization: Bearer dev-secret"
```

## API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/trending?period=daily&language=Python&date=2026-02-22` | 트렌딩 목록 |
| GET | `/api/repo/:owner/:name` | 레포 상세 + AI 분석 |
| GET | `/feed/rss.xml?period=daily&language=Rust` | RSS 피드 |
| GET | `/api/webhook` | Webhook 목록 조회 |
| POST | `/api/webhook` | Webhook 등록 |
| PATCH | `/api/webhook` | Webhook 활성/비활성 토글 |
| DELETE | `/api/webhook` | Webhook 삭제 |
| GET | `/api/cron/collect` | 트렌딩 수집 (크론) |
| GET | `/api/cron/analyze` | AI 분석 (크론) |

## 프로젝트 구조

```
src/
├── app/                    # Next.js App Router
│   ├── page.tsx            # 메인 (트렌딩 리스트 + 날짜 네비게이션)
│   ├── repo/[owner]/[name] # 레포 상세 페이지
│   ├── webhooks/           # Webhook 관리 페이지
│   ├── feed/rss.xml        # RSS 피드
│   └── api/                # API 라우트
├── lib/
│   ├── collectors/         # GitHub Trending 크롤러
│   ├── analyzer/           # Replicate AI 분석
│   ├── notifications/      # RSS, Webhook
│   └── db/                 # Drizzle ORM 스키마
└── components/             # React 컴포넌트
```

## Cloudflare 배포

```bash
npm run db:migrate                          # D1 마이그레이션
npx wrangler secret put CRON_SECRET         # 나머지 환경변수도 같은 방법으로 등록
npm run deploy
```

사이트 주소를 바꾸려면 빌드할 때 `NEXT_PUBLIC_APP_URL`을 지정하세요. 기본값은 `https://git-trend.hulryung.workers.dev`입니다.

크론은 `wrangler.jsonc`에 있고, `worker.ts`가 각 크론을 아래 경로로 연결합니다:

- `/api/cron/collect` — 매일 KST 07:00
- `/api/cron/analyze` — 매일 KST 08:00

Workers 런타임에서 미리 확인하려면 `npm run preview`를 실행하세요.

## License

MIT
