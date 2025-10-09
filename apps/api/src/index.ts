import 'dotenv/config'
import express, { Request, Response } from 'express'
import cors from 'cors'
import tablesRouter from './routes/tables'
import maskingRouter from './routes/masking'
import configRouter from './routes/config'

const app = express()
const PORT = process.env.PORT || 4000

// 미들웨어
app.use(cors())
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// 라우트
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'success',
    message: 'API 서버가 정상적으로 작동 중입니다! 🚀',
    timestamp: new Date().toISOString(),
  })
})

app.get('/api', (_req: Request, res: Response) => {
  res.json({
    message: 'PII Masking API 서버에 오신 것을 환영합니다',
    version: '1.0.0',
  })
})

// API 라우트 등록
app.use('/api/tables', tablesRouter)
app.use('/api/masking', maskingRouter)
app.use('/api/config', configRouter)

// 404 핸들러
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    status: 'error',
    message: '요청하신 리소스를 찾을 수 없습니다',
  })
})

// 에러 핸들러
app.use((err: Error, _req: Request, res: Response) => {
  console.error('에러 발생:', err)
  res.status(500).json({
    status: 'error',
    message: '서버 내부 오류가 발생했습니다',
    error: err.message,
  })
})

// 서버 시작
app.listen(PORT, () => {
  console.log(`🚀 API 서버가 포트 ${PORT}에서 실행 중입니다`)
  console.log(`   http://localhost:${PORT}`)
  console.log('')
  
  // OpenAI API 키 상태 확인
  const hasApiKey = !!(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() !== '');
  if (hasApiKey) {
    console.log('✅ OpenAI API 키가 설정되어 있습니다. AI 마스킹 기능을 사용할 수 있습니다.')
  } else {
    console.log('⚠️  OpenAI API 키가 설정되지 않았습니다.')
    console.log('   AI 마스킹을 사용하려면 apps/api/.env 파일에 다음을 추가하세요:')
    console.log('   OPENAI_API_KEY=your_api_key_here')
    console.log('   (API 키 없이도 기본 더미 데이터로 테스트할 수 있습니다)')
  }
  
  console.log('')
  console.log('사용 가능한 엔드포인트:')
  console.log('  - GET    /api/health')
  console.log('  - GET    /api/config/openai-status')
  console.log('  - GET    /api/tables')
  console.log('  - POST   /api/tables')
  console.log('  - GET    /api/tables/:id')
  console.log('  - DELETE /api/tables/:id')
  console.log('  - GET    /api/tables/:id/download')
  console.log('  - POST   /api/masking/mask')
  console.log('  - POST   /api/masking/unmask')
})

