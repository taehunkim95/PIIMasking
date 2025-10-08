import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable } from '@pii-masking/shared';
import { getTables, deleteTable } from '../api/client';
import './TableList.css';

interface TableListProps {
  onCreateNew: () => void;
}

export default function TableList({ onCreateNew }: TableListProps) {
  const [tables, setTables] = useState<DataTable[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadTables = async () => {
    setLoading(true);
    try {
      const response = await getTables();
      if (response.success && response.tables) {
        setTables(response.tables);
      }
    } catch (error) {
      console.error('테이블 로드 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`"${name}" 테이블을 삭제하시겠습니까?`)) {
      return;
    }

    try {
      const response = await deleteTable(id);
      if (response.success) {
        await loadTables();
      } else {
        alert('삭제 실패: ' + response.error);
      }
    } catch (error) {
      console.error('삭제 실패:', error);
      alert('삭제 중 오류가 발생했습니다');
    }
  };

  if (loading) {
    return (
      <div className="table-list-container">
        <div className="loading">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="table-list-container">
      <div className="table-list-header">
        <h1>데이터 테이블 목록</h1>
        <button className="btn-primary" onClick={onCreateNew}>
          + 새 데이터 테이블
        </button>
      </div>

      {tables.length === 0 ? (
        <div className="empty-state">
          <p>생성된 테이블이 없습니다</p>
          <button className="btn-primary" onClick={onCreateNew}>
            첫 번째 테이블 만들기
          </button>
        </div>
      ) : (
        <div className="table-grid">
          {tables.map((table) => (
            <div key={table.id} className="table-card">
              <div className="table-card-header">
                <h3>{table.name}</h3>
                <button
                  className="btn-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(table.id, table.name);
                  }}
                >
                  삭제
                </button>
              </div>
              <div className="table-card-body">
                <div className="table-info">
                  <span className="info-label">행 수:</span>
                  <span className="info-value">{table.rows.length}</span>
                </div>
                <div className="table-info">
                  <span className="info-label">열 수:</span>
                  <span className="info-value">{table.columns.length}</span>
                </div>
                <div className="table-info">
                  <span className="info-label">마스킹된 열:</span>
                  <span className="info-value">
                    {
                      Object.values(table.schemas).filter(
                        (s) => s.isMasked
                      ).length
                    }
                  </span>
                </div>
                <div className="table-info">
                  <span className="info-label">생성일:</span>
                  <span className="info-value">
                    {new Date(table.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <button
                className="btn-view"
                onClick={() => navigate(`/table/${table.id}`)}
              >
                테이블 보기
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


