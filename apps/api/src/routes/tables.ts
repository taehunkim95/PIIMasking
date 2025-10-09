import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import {
  CreateTableRequest,
  CreateTableResponse,
  GetTablesResponse,
  GetTableResponse,
  DeleteTableResponse,
  DataTable,
} from '@pii-masking/shared';
import { parseCSV, generateCSV } from '../utils/csv';
import { storage } from '../services/storage';

const router: Router = Router();

// 모든 테이블 조회
router.get('/', (_req: Request, res: Response) => {
  try {
    const tables = storage.getAllTables();
    const response: GetTablesResponse = {
      success: true,
      tables,
    };
    res.json(response);
  } catch (error) {
    const response: GetTablesResponse = {
      success: false,
      error: (error as Error).message,
    };
    res.status(500).json(response);
  }
});

// 특정 테이블 조회
router.get('/:id', (req: Request, res: Response): void => {
  try {
    const table = storage.getTable(req.params.id);
    if (!table) {
      const response: GetTableResponse = {
        success: false,
        error: '테이블을 찾을 수 없습니다',
      };
      res.status(404).json(response);
      return;
    }

    const response: GetTableResponse = {
      success: true,
      table,
    };
    res.json(response);
  } catch (error) {
    const response: GetTableResponse = {
      success: false,
      error: (error as Error).message,
    };
    res.status(500).json(response);
  }
});

// 새 테이블 생성
router.post('/', (req: Request, res: Response): void => {
  try {
    const { name, csvData } = req.body as CreateTableRequest;

    if (!name || !csvData) {
      const response: CreateTableResponse = {
        success: false,
        error: '이름과 CSV 데이터가 필요합니다',
      };
      res.status(400).json(response);
      return;
    }

    const rows = parseCSV(csvData);
    if (rows.length === 0) {
      const response: CreateTableResponse = {
        success: false,
        error: 'CSV 데이터가 비어있습니다',
      };
      res.status(400).json(response);
      return;
    }

    const columns = Object.keys(rows[0]);
    const table: DataTable = {
      id: uuidv4(),
      name,
      columns,
      rows,
      schemas: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    storage.saveTable(table);

    const response: CreateTableResponse = {
      success: true,
      table,
    };
    res.status(201).json(response);
  } catch (error) {
    const response: CreateTableResponse = {
      success: false,
      error: (error as Error).message,
    };
    res.status(500).json(response);
  }
});

// 테이블 삭제
router.delete('/:id', (req: Request, res: Response): void => {
  try {
    const deleted = storage.deleteTable(req.params.id);
    if (!deleted) {
      const response: DeleteTableResponse = {
        success: false,
        error: '테이블을 찾을 수 없습니다',
      };
      res.status(404).json(response);
      return;
    }

    const response: DeleteTableResponse = {
      success: true,
    };
    res.json(response);
  } catch (error) {
    const response: DeleteTableResponse = {
      success: false,
      error: (error as Error).message,
    };
    res.status(500).json(response);
  }
});

// CSV 다운로드
router.get('/:id/download', (req: Request, res: Response): void => {
  try {
    const table = storage.getTable(req.params.id);
    if (!table) {
      res.status(404).json({
        success: false,
        error: '테이블을 찾을 수 없습니다',
      });
      return;
    }

    const csv = generateCSV(table.rows);
    const filename = `${table.name}.csv`;

    // UTF-8 BOM 추가 (엑셀에서 한글 깨짐 방지)
    const csvWithBOM = '\uFEFF' + csv;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`
    );
    res.send(csvWithBOM);

    console.log(`📥 CSV 다운로드: ${filename}`);
  } catch (error) {
    console.error('CSV 다운로드 오류:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

export default router;


