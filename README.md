# PII Masking 모노레포 프로젝트

CSV 파일 데이터 테이블 내의 개인정보 및 중요 보안 정보를 마스킹하는 시스템입니다.
pnpm workspace를 사용하는 TypeScript 기반 모노레포 프로젝트입니다.

## 주요 기능

✨ **데이터 테이블 생성**: CSV 파일 업로드 또는 직접 입력으로 데이터 테이블 생성  
🔒 **지능형 마스킹**: GPT API를 활용하여 실제 같은 가짜 데이터 생성  
🔄 **복호화**: 매핑 테이블을 이용한 원본 데이터 복원  
📥 **CSV 다운로드**: 마스킹된 데이터를 CSV 파일로 다운로드  
🎨 **직관적인 UI**: 컬럼 선택 및 인스펙터를 통한 쉬운 마스킹 설정  

## 프로젝트 구조

```
PIIMasking/
├── apps/
│   ├── client/          # Vite + React + TypeScript 클라이언트 앱
│   └── api/             # Node.js + Express + TypeScript API 서버
├── packages/
│   └── shared/          # 공유 타입 정의
├── pnpm-workspace.yaml  # pnpm workspace 설정
└── package.json         # 루트 package.json
```

## 기술 스택

### 클라이언트 (apps/client)
- ⚛️ React 18
- ⚡ Vite
- 📘 TypeScript
- 🎨 CSS
- 🔀 React Router

### API 서버 (apps/api)
- 🟢 Node.js
- 🚂 Express
- 📘 TypeScript
- 🔄 tsx (개발 서버)
- 🤖 OpenAI GPT API
- 📄 CSV 파싱 및 생성

### 공유 패키지 (packages/shared)
- 📘 TypeScript 타입 정의
- 🔄 API 요청/응답 인터페이스

## 시작하기

### 사전 요구사항

- Node.js (v18 이상)
- pnpm (v8 이상)

pnpm이 설치되어 있지 않다면:
```bash
npm install -g pnpm
```

### 설치

1. 저장소 클론 (이미 완료):
```bash
cd /Users/taehoonkim/Documents/PIIMasking
```

2. 의존성 설치:
```bash
pnpm install
```

3. (선택사항) OpenAI API 키 설정:
```bash
cd apps/api
cp .env.example .env
# .env 파일에 OPENAI_API_KEY 추가
```

> **참고**: OpenAI API 키가 없어도 더미 데이터로 마스킹 기능을 테스트할 수 있습니다.

### 개발 서버 실행

**모든 앱을 동시에 실행:**
```bash
pnpm dev
```

**클라이언트만 실행:**
```bash
pnpm dev:client
```

**API 서버만 실행:**
```bash
pnpm dev:api
```

### 포트

- **클라이언트**: http://localhost:3000
- **API 서버**: http://localhost:4000

클라이언트는 `/api` 경로로 시작하는 요청을 자동으로 API 서버(포트 4000)로 프록시합니다.

### 빌드

**모든 앱 빌드:**
```bash
pnpm build
```

**개별 앱 빌드:**
```bash
pnpm build:client
pnpm build:api
```

## 프로젝트에 새 패키지 추가하기

### 특정 워크스페이스에 패키지 추가

```bash
# 클라이언트에 패키지 추가
pnpm --filter client add <package-name>

# API 서버에 패키지 추가
pnpm --filter api add <package-name>

# 개발 의존성으로 추가
pnpm --filter client add -D <package-name>
```

### 루트에 패키지 추가

```bash
pnpm add -w <package-name>
```

## 사용 가능한 스크립트

### 루트 레벨
- `pnpm dev` - 모든 앱 개발 서버 실행
- `pnpm dev:client` - 클라이언트 개발 서버 실행
- `pnpm dev:api` - API 서버 개발 서버 실행
- `pnpm build` - 모든 앱 빌드
- `pnpm build:client` - 클라이언트 빌드
- `pnpm build:api` - API 서버 빌드

### 클라이언트 (apps/client)
- `pnpm dev` - Vite 개발 서버 시작
- `pnpm build` - 프로덕션 빌드
- `pnpm preview` - 프로덕션 빌드 미리보기
- `pnpm lint` - ESLint 실행

### API 서버 (apps/api)
- `pnpm dev` - tsx watch 모드로 개발 서버 시작
- `pnpm build` - TypeScript 컴파일
- `pnpm start` - 빌드된 파일 실행

## 사용 방법

### 1. 데이터 테이블 생성
1. "새 데이터 테이블" 버튼 클릭
2. 테이블 이름 입력
3. CSV 데이터 입력 (직접 입력, 파일 업로드, 또는 샘플 데이터 사용)
4. "생성" 버튼 클릭

### 2. 데이터 마스킹
1. 테이블 목록에서 테이블 선택
2. 마스킹할 컬럼의 헤더 클릭
3. 우측 인스펙터에서 데이터 타입 선택 (이름, 전화번호, 이메일, 주소 등)
4. 필요시 설명 추가
5. "마스킹 진행" 버튼 클릭
6. GPT API가 가짜 데이터를 생성하고 1:1 매핑

### 3. 데이터 복호화
1. 마스킹된 컬럼 헤더 클릭
2. 우측 인스펙터에서 "복호화" 버튼 클릭
3. 원본 데이터로 복원

### 4. CSV 다운로드
1. 테이블 뷰에서 "CSV 다운로드" 버튼 클릭
2. 현재 상태의 데이터가 CSV 파일로 다운로드

## 지원 데이터 타입

- 📛 이름
- 📞 전화번호
- 📧 이메일
- 🏠 주소
- 🆔 주민등록번호
- 💳 카드번호
- 🏦 계좌번호
- 📝 텍스트
- 📅 날짜
- 🔢 숫자

## 환경 변수

### API 서버 (`apps/api/.env`)
```
PORT=4000
NODE_ENV=development
OPENAI_API_KEY=your_openai_api_key_here  # 선택사항
```

## 라이선스

MIT

