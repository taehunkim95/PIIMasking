import { v4 as uuidv4 } from 'uuid';
import { DataTable, MappingTable, DataType, ColumnSchema } from '@pii-masking/shared';
import { storage } from './storage';
import { generateMockData, generateDummyDataDirect } from './openai';

export async function maskColumn(
  tableId: string,
  columnName: string,
  dataType: DataType,
  description: string,
  useAI: boolean
): Promise<{ table: DataTable; mappingTable: MappingTable }> {
  const table = storage.getTable(tableId);
  if (!table) {
    throw new Error('테이블을 찾을 수 없습니다');
  }

  if (!table.columns.includes(columnName)) {
    throw new Error('컬럼을 찾을 수 없습니다');
  }

  // 원본 데이터 추출 (중복 제거)
  const originalValues = Array.from(
    new Set(table.rows.map((row: Record<string, any>) => row[columnName]))
  ).filter(Boolean);

  // 가짜 데이터 생성 (AI 사용 여부에 따라)
  console.log(`\n📊 마스킹 요청: 컬럼="${columnName}", 타입=${dataType}, AI사용=${useAI}`);
  console.log(`   원본 데이터 개수: ${originalValues.length}개`);
  
  const maskedValues = useAI
    ? await generateMockData(dataType, description, originalValues.length)
    : generateDummyDataDirect(dataType, originalValues.length);
  
  console.log(`   마스킹된 데이터 생성 완료\n`);

  // 매핑 테이블 생성
  const mappings = originalValues.map((original, index) => ({
    original,
    masked: maskedValues[index] || original,
  }));

  const mappingTable: MappingTable = {
    id: uuidv4(),
    tableId,
    columnName,
    dataType,
    mappings,
    createdAt: new Date().toISOString(),
  };

  // 매핑 테이블 저장
  storage.saveMappingTable(mappingTable);

  // 데이터 마스킹 적용
  const mappingMap = new Map(mappings.map((m: { original: any; masked: any }) => [m.original, m.masked]));
  const maskedRows = table.rows.map((row: Record<string, any>) => ({
    ...row,
    [columnName]: mappingMap.get(row[columnName]) || row[columnName],
  }));

  // 스키마 업데이트
  const schema: ColumnSchema = {
    columnName,
    dataType,
    description,
    isMasked: true,
  };

  const updatedTable: DataTable = {
    ...table,
    rows: maskedRows,
    schemas: {
      ...table.schemas,
      [columnName]: schema,
    },
    updatedAt: new Date().toISOString(),
  };

  storage.saveTable(updatedTable);

  return { table: updatedTable, mappingTable };
}

export function unmaskColumn(
  tableId: string,
  columnName: string
): DataTable {
  const table = storage.getTable(tableId);
  if (!table) {
    throw new Error('테이블을 찾을 수 없습니다');
  }

  const mappingTable = storage.getMappingTable(tableId, columnName);
  if (!mappingTable) {
    throw new Error('매핑 테이블을 찾을 수 없습니다');
  }

  // 역매핑 (마스킹된 값 -> 원본 값)
  const reverseMappingMap = new Map(
    mappingTable.mappings.map((m: { original: any; masked: any }) => [m.masked, m.original])
  );

  const unmaskedRows = table.rows.map((row: Record<string, any>) => ({
    ...row,
    [columnName]: reverseMappingMap.get(row[columnName]) || row[columnName],
  }));

  // 스키마 업데이트
  const updatedSchemas = { ...table.schemas };
  if (updatedSchemas[columnName]) {
    updatedSchemas[columnName] = {
      ...updatedSchemas[columnName],
      isMasked: false,
    };
  }

  const updatedTable: DataTable = {
    ...table,
    rows: unmaskedRows,
    schemas: updatedSchemas,
    updatedAt: new Date().toISOString(),
  };

  storage.saveTable(updatedTable);

  return updatedTable;
}


