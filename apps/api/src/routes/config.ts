import { Router, Request, Response } from 'express';

const router: Router = Router();

// OpenAI API 설정 상태 확인
router.get('/openai-status', (_req: Request, res: Response) => {
  const hasApiKey = !!(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() !== '');

  res.json({
    success: true,
    hasApiKey,
    message: hasApiKey
      ? 'OpenAI API 키가 설정되어 있습니다.'
      : 'OpenAI API 키가 설정되지 않았습니다. AI 기능을 사용하려면 .env 파일에 OPENAI_API_KEY를 추가하세요.',
  });
});

export default router;

