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
  count: number
): Promise<string[]> {
  const gptClient = createGptClient();

  if (!gptClient) {
    console.warn('⚠️  OpenAI API 키가 설정되지 않았습니다. 더미 데이터를 사용합니다.');
    console.warn('   API 키를 설정하려면: apps/api/.env 파일에 OPENAI_API_KEY를 추가하세요.');
    return generateDummyData(dataType, count);
  }

  console.log(`🤖 OpenAI GPT를 사용하여 ${count}개의 ${dataType} 데이터 생성 중...`);

  try {
    const prompt = `다음 조건에 맞는 가짜 데이터를 ${count}개 생성해주세요:
- 데이터 타입: ${dataType}
- 설명: ${description}
- 요구사항:
  * 실제 같지만 완전히 가짜인 데이터
  * 각 데이터는 줄바꿈으로 구분
  * 추가 설명이나 번호 없이 순수 데이터만
  * 한국어 데이터 (이름, 주소 등)

예시 형식:
홍길동
김철수
이영희`;

    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: '당신은 테스트용 가짜 데이터를 생성하는 전문가입니다. 실제 같지만 완전히 가짜인 데이터를 생성합니다.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ];

    const requestBody = {
      model: 'gpt-3.5-turbo',
      messages,
      temperature: 0.8,
      max_tokens: 1000,
    };

    const response = await gptClient.post<GptResponse>('', requestBody);

    const content = response.data.choices?.[0]?.message?.content || '';
    const lines = content
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    console.log(`✅ OpenAI가 ${lines.length}개의 데이터를 생성했습니다.`);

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


