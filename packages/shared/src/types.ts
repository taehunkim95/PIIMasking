// 데이터 타입 정의
export type DataType = 
  | 'name'           // 이름
  | 'phone'          // 전화번호
  | 'email'          // 이메일
  | 'address'        // 주소
  | 'id_number'      // 주민등록번호
  | 'card_number'    // 카드번호
  | 'account'        // 계좌번호
  | 'text'           // 일반 텍스트
  | 'date'           // 날짜
  | 'number';        // 숫자

export const DataTypeLabels: Record<DataType, string> = {
  name: '이름',
  phone: '전화번호',
  email: '이메일',
  address: '주소',
  id_number: '주민등록번호',
  card_number: '카드번호',
  account: '계좌번호',
  text: '텍스트',
  date: '날짜',
  number: '숫자',
};

// 컬럼 스키마
export interface ColumnSchema {
  columnName: string;
  dataType: DataType;
  description: string;
  isMasked: boolean;
}

// 데이터 테이블
export interface DataTable {
  id: string;
  name: string;
  columns: string[];
  rows: Record<string, string>[];
  schemas: Record<string, ColumnSchema>;
  createdAt: string;
  updatedAt: string;
}

// 매핑 엔트리
export interface MappingEntry {
  original: string;
  masked: string;
}

// 매핑 테이블
export interface MappingTable {
  id: string;
  tableId: string;
  columnName: string;
  dataType: DataType;
  mappings: MappingEntry[];
  createdAt: string;
}

// API 요청/응답 타입
export interface CreateTableRequest {
  name: string;
  csvData: string;
}

export interface CreateTableResponse {
  success: boolean;
  table?: DataTable;
  error?: string;
}

export interface MaskColumnRequest {
  tableId: string;
  columnName: string;
  dataType: DataType;
  description: string;
  useAI: boolean;
}

export interface MaskColumnResponse {
  success: boolean;
  table?: DataTable;
  mappingTable?: MappingTable;
  error?: string;
}

export interface UnmaskColumnRequest {
  tableId: string;
  columnName: string;
}

export interface UnmaskColumnResponse {
  success: boolean;
  table?: DataTable;
  error?: string;
}

export interface GetTablesResponse {
  success: boolean;
  tables?: DataTable[];
  error?: string;
}

export interface GetTableResponse {
  success: boolean;
  table?: DataTable;
  error?: string;
}

export interface DeleteTableResponse {
  success: boolean;
  error?: string;
}


