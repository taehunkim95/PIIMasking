import { DataTable, MappingTable } from '@pii-masking/shared';
import * as fs from 'fs';
import * as path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const TABLES_FILE = path.join(DATA_DIR, 'tables.json');
const MAPPINGS_FILE = path.join(DATA_DIR, 'mappings.json');

// JSON 파일 기반 영속 스토리지
class Storage {
  private tables: Map<string, DataTable> = new Map();
  private mappingTables: Map<string, MappingTable[]> = new Map();

  constructor() {
    this.ensureDataDir();
    this.loadFromDisk();
  }

  // 데이터 디렉토리 생성
  private ensureDataDir(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  // 디스크에서 데이터 로드
  private loadFromDisk(): void {
    try {
      // 테이블 로드
      if (fs.existsSync(TABLES_FILE)) {
        const tablesData = JSON.parse(fs.readFileSync(TABLES_FILE, 'utf-8'));
        this.tables = new Map(Object.entries(tablesData));
        console.log(`✅ Loaded ${this.tables.size} tables from disk`);
      }

      // 매핑 테이블 로드
      if (fs.existsSync(MAPPINGS_FILE)) {
        const mappingsData = JSON.parse(fs.readFileSync(MAPPINGS_FILE, 'utf-8'));
        this.mappingTables = new Map(Object.entries(mappingsData));
        console.log(`✅ Loaded mapping tables for ${this.mappingTables.size} tables from disk`);
      }
    } catch (error) {
      console.error('❌ Error loading data from disk:', error);
    }
  }

  // 디스크에 데이터 저장
  private saveToDisk(): void {
    try {
      // 테이블 저장
      const tablesData = Object.fromEntries(this.tables);
      fs.writeFileSync(TABLES_FILE, JSON.stringify(tablesData, null, 2), 'utf-8');

      // 매핑 테이블 저장
      const mappingsData = Object.fromEntries(this.mappingTables);
      fs.writeFileSync(MAPPINGS_FILE, JSON.stringify(mappingsData, null, 2), 'utf-8');
    } catch (error) {
      console.error('❌ Error saving data to disk:', error);
    }
  }

  // 데이터 테이블
  saveTable(table: DataTable): void {
    this.tables.set(table.id, table);
    this.saveToDisk();
  }

  getTable(id: string): DataTable | undefined {
    return this.tables.get(id);
  }

  getAllTables(): DataTable[] {
    return Array.from(this.tables.values());
  }

  deleteTable(id: string): boolean {
    // 관련 매핑 테이블도 삭제
    this.mappingTables.delete(id);
    const result = this.tables.delete(id);
    this.saveToDisk();
    return result;
  }

  // 매핑 테이블
  saveMappingTable(mappingTable: MappingTable): void {
    const existing = this.mappingTables.get(mappingTable.tableId) || [];
    const index = existing.findIndex(
      (m) => m.columnName === mappingTable.columnName
    );

    if (index >= 0) {
      existing[index] = mappingTable;
    } else {
      existing.push(mappingTable);
    }

    this.mappingTables.set(mappingTable.tableId, existing);
    this.saveToDisk();
  }

  getMappingTable(tableId: string, columnName: string): MappingTable | undefined {
    const mappings = this.mappingTables.get(tableId);
    return mappings?.find((m) => m.columnName === columnName);
  }

  getAllMappingTables(tableId: string): MappingTable[] {
    return this.mappingTables.get(tableId) || [];
  }
}

export const storage = new Storage();


