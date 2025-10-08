import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

export function parseCSV(csvData: string): Record<string, string>[] {
  try {
    const records = parse(csvData, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
    return records;
  } catch (error) {
    throw new Error('CSV 파싱 실패: ' + (error as Error).message);
  }
}

export function generateCSV(data: Record<string, string>[]): string {
  try {
    return stringify(data, {
      header: true,
      columns: data.length > 0 ? Object.keys(data[0]) : [],
    });
  } catch (error) {
    throw new Error('CSV 생성 실패: ' + (error as Error).message);
  }
}


