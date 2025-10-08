import {
  CreateTableRequest,
  CreateTableResponse,
  GetTablesResponse,
  GetTableResponse,
  DeleteTableResponse,
  MaskColumnRequest,
  MaskColumnResponse,
  UnmaskColumnRequest,
  UnmaskColumnResponse,
} from '@pii-masking/shared';

const API_BASE_URL = '/api';

export async function getTables(): Promise<GetTablesResponse> {
  const response = await fetch(`${API_BASE_URL}/tables`);
  return response.json();
}

export async function getTable(id: string): Promise<GetTableResponse> {
  const response = await fetch(`${API_BASE_URL}/tables/${id}`);
  return response.json();
}

export async function createTable(
  request: CreateTableRequest
): Promise<CreateTableResponse> {
  const response = await fetch(`${API_BASE_URL}/tables`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  return response.json();
}

export async function deleteTable(id: string): Promise<DeleteTableResponse> {
  const response = await fetch(`${API_BASE_URL}/tables/${id}`, {
    method: 'DELETE',
  });
  return response.json();
}

export async function maskColumn(
  request: MaskColumnRequest
): Promise<MaskColumnResponse> {
  const response = await fetch(`${API_BASE_URL}/masking/mask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  return response.json();
}

export async function unmaskColumn(
  request: UnmaskColumnRequest
): Promise<UnmaskColumnResponse> {
  const response = await fetch(`${API_BASE_URL}/masking/unmask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  return response.json();
}

export async function downloadTableCSV(tableId: string, tableName: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/tables/${tableId}/download`);
    
    if (!response.ok) {
      throw new Error('다운로드 실패');
    }
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tableName}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error('CSV 다운로드 오류:', error);
    throw error;
  }
}

export async function checkOpenAIStatus(): Promise<{
  success: boolean;
  hasApiKey: boolean;
  message: string;
}> {
  const response = await fetch(`${API_BASE_URL}/config/openai-status`);
  return response.json();
}


