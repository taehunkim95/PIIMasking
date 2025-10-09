import axios, { AxiosInstance } from 'axios';
import { DataType } from '@pii-masking/shared';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface GptResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

// Authorization 헤더 생성
function createAuthHeader(): string | null {
  const apiKey = process.env.OPENAI_API_KEY;
  const systemCode = process.env.GPT_SYSTEM_CODE;
  const companyCode = process.env.GPT_COMPANY_CODE;

  if (!apiKey || apiKey.trim() === '') {
    return null;
  }

  // 커스텀 GPT API 방식: systemCode와 companyCode가 있으면 base64 인코딩
  if (systemCode && companyCode) {
    const authJson = {
      apiKey,
      systemCode,
      companyCode,
    };

    const jsonString = JSON.stringify(authJson);
    const base64Encoded = Buffer.from(jsonString).toString('base64');

    return `Bearer ${base64Encoded}`;
  }

  // 표준 OpenAI API 방식: 평문 API 키
  return `Bearer ${apiKey}`;
}

// Axios 인스턴스 생성
function createGptClient(): AxiosInstance | null {
  const apiUrl = process.env.GPT_API_URL || 'https://api.openai.com/v1/chat/completions';
  const authHeader = createAuthHeader();

  if (!authHeader) {
    return null;
  }

  return axios.create({
    baseURL: apiUrl,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': authHeader,
    },
  });
}

export async function generateMockData(
  dataType: DataType,
  description: string,
  originalValues: string[]
): Promise<string[]> {
  const gptClient = createGptClient();

  const count = originalValues.length;

  if (!gptClient) {
    console.warn('⚠️  OpenAI API 키가 설정되지 않았습니다. 더미 데이터를 사용합니다.');
    console.warn('   API 키를 설정하려면: apps/api/.env 파일에 OPENAI_API_KEY를 추가하세요.');
    return generateDummyData(dataType, count);
  }

  console.log(`🤖 OpenAI GPT를 사용하여 ${count}개의 ${dataType} 데이터 마스킹 중...`);
  console.log(`\n📝 원본 데이터:`);
  originalValues.forEach((val, idx) => {
    console.log(`   [${idx + 1}] ${val}`);
  });

  try {
    const originalDataList = originalValues.map((val, idx) => `${idx + 1}. ${val}`).join('\n');

    const prompt = `다음은 개인정보가 포함된 원본 데이터입니다. 각 데이터를 마스킹해주세요.

데이터 타입: ${dataType}
마스킹 지침: ${description}

원본 데이터:
${originalDataList}

중요한 규칙:
1. 마스킹 지침에 명시된 부분만 정확히 변경하세요
2. 지침에서 언급하지 않은 모든 내용은 절대 변경하지 마세요
3. 원본 데이터의 구조, 형식, 순서를 그대로 유지하세요
4. 변경하는 부분은 실제 같지만 완전히 가짜인 값으로 교체하세요
5. **매우 중요**: 같은 원본 값은 항상 같은 가짜 값으로 일관되게 매핑하세요 (예: 원본에서 "김민준"이 여러 번 나오면, 모두 동일한 가명으로 변경)
6. 반드시 JSON 배열 형식으로 ${count}개의 결과를 반환하세요

예시:
원본: "양승우가 오늘 저녁에 김치찌개를 먹었습니다"
지침: "사람 이름만 가명처리"
결과: "김철수가 오늘 저녁에 김치찌개를 먹었습니다"

**출력 형식 (반드시 JSON 배열로만 응답, 다른 설명 없이):**
["첫번째 마스킹 결과", "두번째 마스킹 결과", "세번째 마스킹 결과"]`;

    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: '당신은 개인정보 마스킹 전문가입니다. 원본 데이터에서 지침에 명시된 개인정보 부분만 정확히 찾아 가명으로 교체하고, 나머지는 일절 변경하지 않습니다. 반드시 JSON 배열 형식으로만 응답합니다.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ];

    const requestBody = {
      model: 'gpt-4o',
      messages,
      temperature: 0.8,
      // max_tokens: 1000,
    };

    const response = await gptClient.post<GptResponse | string>('', requestBody);

    // 커스텀 GPT API의 경우 response.data가 직접 문자열일 수 있음
    let content = '';
    if (typeof response.data === 'string') {
      content = response.data;
      console.log('📦 커스텀 GPT API 응답 (문자열 형식)');
    } else {
      content = response.data.choices?.[0]?.message?.content || '';
      console.log('📦 표준 OpenAI API 응답 (JSON 형식)');
    }

    console.log('\n🔍 원본 응답 (처음 500자):');
    console.log(content.substring(0, 500));
    console.log(`\n📏 전체 응답 길이: ${content.length}자`);

    // JSON 파싱 시도
    let lines: string[] = [];
    try {
      // JSON 코드 블록 제거 (```json ... ``` 형식일 경우)
      let jsonContent = content.trim();
      if (jsonContent.startsWith('```')) {
        jsonContent = jsonContent.replace(/^```json?\s*\n?/i, '').replace(/\n?```\s*$/i, '');
      }

      const parsed = JSON.parse(jsonContent);
      if (Array.isArray(parsed)) {
        lines = parsed;
        console.log(`📊 JSON 파싱 성공: ${lines.length}개 항목 추출`);
      } else {
        throw new Error('응답이 배열 형식이 아닙니다');
      }
    } catch (parseError) {
      console.warn('⚠️  JSON 파싱 실패, 줄바꿈 기반 파싱으로 전환');
      console.warn('   파싱 오류:', (parseError as Error).message);
      // 폴백: 기존 줄바꿈 방식
      lines = content
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);
      console.log(`📊 폴백 파싱 결과: ${lines.length}개 라인 추출`);
    }

    console.log(`✅ OpenAI가 ${lines.length}개의 데이터를 생성했습니다.`);
    console.log(`\n🎭 마스킹된 데이터:`);
    lines.forEach((val, idx) => {
      console.log(`   [${idx + 1}] ${val}`);
    });

    // 요청한 개수만큼 반환
    if (lines.length < count) {
      // 부족한 경우 더미 데이터로 채움
      console.warn(`⚠️  요청한 ${count}개보다 ${lines.length}개만 생성됨. 나머지는 더미 데이터로 채웁니다.`);
      const remaining = count - lines.length;
      const dummyData = generateDummyData(dataType, remaining);
      return [...lines, ...dummyData];
    }

    return lines.slice(0, count);
  } catch (error) {
    console.error('❌ OpenAI API 오류:', error);
    if (axios.isAxiosError(error)) {
      console.error('   상태 코드:', error.response?.status);
      console.error('   응답 데이터:', error.response?.data);
    } else if (error instanceof Error) {
      console.error('   오류 메시지:', error.message);
    }
    console.warn('   더미 데이터로 대체합니다.');
    // 오류 발생 시 더미 데이터 반환
    return generateDummyData(dataType, count);
  }
}

export function generateDummyDataDirect(dataType: DataType, count: number): string[] {
  return generateDummyData(dataType, count);
}

function generateDummyData(dataType: DataType, count: number): string[] {
  const generators: Record<DataType, (i: number) => string> = {
    name: (i) => `홍길동${i + 1}`,
    phone: (i) => `010-${String(1000 + i).padStart(4, '0')}-${String(i).padStart(4, '0')}`,
    email: (i) => `user${i + 1}@example.com`,
    address: (i) => `서울시 강남구 테헤란로 ${100 + i}`,
    id_number: (i) => `${900101 + i}-${1000000 + i}`,
    card_number: (i) => `${1234}-${5678}-${String(1000 + i).padStart(4, '0')}-${String(i).padStart(4, '0')}`,
    account: (i) => `${110}-${String(100000 + i).padStart(6, '0')}-${String(10000 + i).padStart(5, '0')}`,
    text: (i) => `샘플 텍스트 ${i + 1}`,
    date: (i) => {
      const date = new Date(2024, 0, 1 + i);
      return date.toISOString().split('T')[0];
    },
    number: (i) => String(1000 + i),
  };

  const generator = generators[dataType] || generators.text;
  return Array.from({ length: count }, (_, i) => generator(i));
}


