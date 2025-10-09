import { Router, Request, Response } from 'express';
import {
  MaskColumnRequest,
  MaskColumnResponse,
  UnmaskColumnRequest,
  UnmaskColumnResponse,
} from '@pii-masking/shared';
import { maskColumn, unmaskColumn } from '../services/masking';

const router: Router = Router();

// 컬럼 마스킹
router.post('/mask', async (req: Request, res: Response): Promise<void> => {
  try {
    const { tableId, columnName, dataType, description, useAI } =
      req.body as MaskColumnRequest;

    if (!tableId || !columnName || !dataType) {
      const response: MaskColumnResponse = {
        success: false,
        error: '필수 파라미터가 누락되었습니다',
      };
      res.status(400).json(response);
      return;
    }

    const { table, mappingTable } = await maskColumn(
      tableId,
      columnName,
      dataType,
      description,
      useAI ?? false
    );

    const response: MaskColumnResponse = {
      success: true,
      table,
      mappingTable,
    };
    res.json(response);
  } catch (error) {
    const response: MaskColumnResponse = {
      success: false,
      error: (error as Error).message,
    };
    res.status(500).json(response);
  }
});

// 컬럼 복호화
router.post('/unmask', (req: Request, res: Response): void => {
  try {
    const { tableId, columnName } = req.body as UnmaskColumnRequest;

    if (!tableId || !columnName) {
      const response: UnmaskColumnResponse = {
        success: false,
        error: '필수 파라미터가 누락되었습니다',
      };
      res.status(400).json(response);
      return;
    }

    const table = unmaskColumn(tableId, columnName);

    const response: UnmaskColumnResponse = {
      success: true,
      table,
    };
    res.json(response);
  } catch (error) {
    const response: UnmaskColumnResponse = {
      success: false,
      error: (error as Error).message,
    };
    res.status(500).json(response);
  }
});

export default router;


