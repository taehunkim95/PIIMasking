import axios, { AxiosInstance } from 'axios';
import { DataType } from '@pii-masking/shared';
import { z } from 'zod';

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

// Zod 스키마 정의
const MaskedDataSchema = z.object({
  masked_values: z.array(z.string()).describe('마스킹된 데이터 배열')
});

// OpenAI Structured Outputs용 JSON Schema (수동 정의)
const MaskedDataJsonSchema = {
  type: 'object',
  properties: {
    masked_values: {
      type: 'array',
      items: {
        type: 'string'
      },
      description: '마스킹된 데이터 배열'
    }
  },
  required: ['masked_values'],
  additionalProperties: false
} as const;

// Authorization 헤더 생성 (커스텀 API 사용 여부도 반환)
function createAuthHeader(): { authHeader: string | null; isCustomApi: boolean } {
  const apiKey = process.env.OPENAI_API_KEY;
  const systemCode = process.env.GPT_SYSTEM_CODE;
  const companyCode = process.env.GPT_COMPANY_CODE;

  if (!apiKey || apiKey.trim() === '') {
    return { authHeader: null, isCustomApi: false };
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

    return { authHeader: `Bearer ${base64Encoded}`, isCustomApi: true };
  }

  // 표준 OpenAI API 방식: 평문 API 키
  return { authHeader: `Bearer ${apiKey}`, isCustomApi: false };
}

// Axios 인스턴스 생성
function createGptClient(): { client: AxiosInstance; isCustomApi: boolean } | null {
  const apiUrl = process.env.GPT_API_URL || 'https://api.openai.com/v1/chat/completions';
  const { authHeader, isCustomApi } = createAuthHeader();

  if (!authHeader) {
    return null;
  }

  const client = axios.create({
    baseURL: apiUrl,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': authHeader,
    },
  });

  return { client, isCustomApi };
}

// 단일 배치를 처리하는 헬퍼 함수
async function generateMockDataBatch(
  gptClient: AxiosInstance,
  isCustomApi: boolean,
  dataType: DataType,
  description: string,
  batchValues: string[],
  batchIndex: number,
  startIndex: number
): Promise<string[]> {
  const count = batchValues.length;
  const batchLabel = `배치 #${batchIndex + 1}`;

  console.log(`\n🔹 ${batchLabel} 시작: ${count}개 항목 (인덱스 ${startIndex + 1}~${startIndex + count})`);
  console.log(`📝 ${batchLabel} 원본 데이터:`);
  batchValues.forEach((val, idx) => {
    console.log(`   [${startIndex + idx + 1}] ${val}`);
  });

  try {
    const originalDataList = batchValues.map((val, idx) => `${idx + 1}. ${val}`).join('\n');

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

**출력 형식 (반드시 다음 JSON 구조로만 응답):**
{
  "masked_values": ["첫번째 마스킹 결과", "두번째 마스킹 결과", "세번째 마스킹 결과"]
}`;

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
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'masked_data_response',
          schema: MaskedDataJsonSchema,
          strict: true
        }
      }
    };

    const response = await gptClient.post<GptResponse | string>('', requestBody);

    // 커스텀 API 여부에 따라 응답 파싱 방식 결정
    let content = '';
    if (isCustomApi) {
      content = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    } else {
      content = (response.data as GptResponse).choices?.[0]?.message?.content || '';
    }

    console.log(`\n🔍 ${batchLabel} 응답 (처음 300자):`);
    console.log(content.substring(0, 300));

    // Zod로 검증 및 파싱
    let lines: string[] = [];
    try {
      const parsed = JSON.parse(content);
      const validated = MaskedDataSchema.parse(parsed);
      lines = validated.masked_values;
      console.log(`✅ ${batchLabel} Zod 검증 성공: ${lines.length}개 항목 추출`);
    } catch (parseError) {
      console.warn(`⚠️  ${batchLabel} Zod 검증 실패, 폴백 파싱 시도`);

      try {
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed)) {
          lines = parsed;
          console.log(`📊 ${batchLabel} 배열 형식 파싱 성공: ${lines.length}개 항목`);
        } else {
          throw new Error('배열 형식이 아님');
        }
      } catch {
        lines = content
          .split('\n')
          .map(line => line.trim())
          .filter(line => line.length > 0);
        console.log(`📊 ${batchLabel} 줄바꿈 파싱 결과: ${lines.length}개 라인`);
      }
    }

    console.log(`\n🎭 ${batchLabel} 마스킹된 데이터:`);
    lines.forEach((val, idx) => {
      console.log(`   [${startIndex + idx + 1}] ${val}`);
    });

    // 요청한 개수만큼 반환
    if (lines.length < count) {
      console.warn(`⚠️  ${batchLabel}: 요청한 ${count}개보다 ${lines.length}개만 생성됨. 나머지는 더미 데이터로 채웁니다.`);
      const remaining = count - lines.length;
      const dummyData = generateDummyData(dataType, remaining);
      return [...lines, ...dummyData];
    }

    return lines.slice(0, count);
  } catch (error) {
    console.error(`❌ ${batchLabel} OpenAI API 오류:`, error);
    if (axios.isAxiosError(error)) {
      console.error('   상태 코드:', error.response?.status);
      console.error('   응답 데이터:', JSON.stringify(error.response?.data, null, 2));
    }
    console.warn(`   ${batchLabel} 더미 데이터로 대체합니다.`);
    return generateDummyData(dataType, count);
  }
}

export async function generateMockData(
  dataType: DataType,
  description: string,
  originalValues: string[]
): Promise<string[]> {
  const gptClientInfo = createGptClient();

  const count = originalValues.length;

  if (!gptClientInfo) {
    console.warn('⚠️  OpenAI API 키가 설정되지 않았습니다. 더미 데이터를 사용합니다.');
    console.warn('   API 키를 설정하려면: apps/api/.env 파일에 OPENAI_API_KEY를 추가하세요.');
    return generateDummyData(dataType, count);
  }

  const { client: gptClient, isCustomApi } = gptClientInfo;

  console.log(`\n🤖 OpenAI GPT를 사용하여 ${count}개의 ${dataType} 데이터 마스킹 중...`);
  console.log(`⚡ 병렬 처리 모드: 데이터를 2개 배치로 나눠서 처리합니다.`);

  try {
    // 데이터를 절반으로 나누기
    const midPoint = Math.ceil(count / 2);
    const firstHalf = originalValues.slice(0, midPoint);
    const secondHalf = originalValues.slice(midPoint);

    console.log(`\n📦 배치 분할 완료:`);
    console.log(`   배치 #1: ${firstHalf.length}개 항목 (1~${midPoint})`);
    console.log(`   배치 #2: ${secondHalf.length}개 항목 (${midPoint + 1}~${count})`);

    // 두 배치를 병렬로 처리
    const [firstResults, secondResults] = await Promise.all([
      generateMockDataBatch(gptClient, isCustomApi, dataType, description, firstHalf, 0, 0),
      generateMockDataBatch(gptClient, isCustomApi, dataType, description, secondHalf, 1, midPoint)
    ]);

    // 결과 취합
    const allResults = [...firstResults, ...secondResults];

    console.log(`\n✅ 병렬 처리 완료! 총 ${allResults.length}개의 마스킹된 데이터를 생성했습니다.`);
    console.log(`   배치 #1: ${firstResults.length}개`);
    console.log(`   배치 #2: ${secondResults.length}개`);

    return allResults;
  } catch (error) {
    console.error('❌ 병렬 처리 중 오류 발생:', error);
    if (error instanceof Error) {
      console.error('   오류 메시지:', error.message);
      console.error('   스택 트레이스:', error.stack);
    }
    console.warn('   더미 데이터로 대체합니다.');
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


