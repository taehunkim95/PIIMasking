import { DataTable, MappingTable } from '@pii-masking/shared';

// 간단한 인메모리 스토리지 (실제 프로덕션에서는 데이터베이스 사용)
class Storage {
  private tables: Map<string, DataTable> = new Map();
  private mappingTables: Map<string, MappingTable[]> = new Map();

  // 데이터 테이블
  saveTable(table: DataTable): void {
    this.tables.set(table.id, table);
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
    return this.tables.delete(id);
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


