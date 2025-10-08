import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DataTable, DataType } from '@pii-masking/shared';
import { getTable, downloadTableCSV } from '../api/client';
import ColumnInspector from '../components/ColumnInspector';
import './TableView.css';

export default function TableView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [table, setTable] = useState<DataTable | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedColumn, setSelectedColumn] = useState<string | null>(null);

  const loadTable = async () => {
    if (!id) return;

    setLoading(true);
    try {
      const response = await getTable(id);
      if (response.success && response.table) {
        setTable(response.table);
      } else {
        alert('테이블을 불러올 수 없습니다: ' + response.error);
        navigate('/');
      }
    } catch (error) {
      console.error('테이블 로드 실패:', error);
      alert('테이블을 불러오는 중 오류가 발생했습니다');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTable();
  }, [id]);

  const handleColumnClick = (columnName: string) => {
    setSelectedColumn(columnName);
  };

  const handleDownload = async () => {
    if (!table) return;
    
    try {
      await downloadTableCSV(table.id, table.name);
    } catch (error) {
      alert('CSV 다운로드에 실패했습니다');
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="table-view-container">
        <div className="loading">로딩 중...</div>
      </div>
    );
  }

  if (!table) {
    return null;
  }

  return (
    <div className="table-view-container">
      <div className="table-view-header">
        <div className="header-left">
          <button className="btn-back" onClick={() => navigate('/')}>
            ← 목록으로
          </button>
          <h1>{table.name}</h1>
        </div>
        <div className="header-actions">
          <button className="btn-download" onClick={handleDownload}>
            💾 CSV 다운로드
          </button>
        </div>
      </div>

      <div className="table-view-content">
        <div className="table-wrapper">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="row-number-header">#</th>
                  {table.columns.map((col) => {
                    const schema = table.schemas[col];
                    const isMasked = schema?.isMasked;
                    const isSelected = selectedColumn === col;
                    return (
                      <th
                        key={col}
                        className={`
                          column-header
                          ${isMasked ? 'masked' : ''}
                          ${isSelected ? 'selected' : ''}
                        `}
                        onClick={() => handleColumnClick(col)}
                      >
                        <div className="column-header-content">
                          <span className="column-name">{col}</span>
                          {isMasked && (
                            <span className="masked-badge">🔒</span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, index) => (
                  <tr key={index}>
                    <td className="row-number">{index + 1}</td>
                    {table.columns.map((col) => {
                      const schema = table.schemas[col];
                      const isMasked = schema?.isMasked;
                      return (
                        <td
                          key={col}
                          className={isMasked ? 'masked-cell' : ''}
                        >
                          {row[col]}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <ColumnInspector
          table={table}
          selectedColumn={selectedColumn}
          onClose={() => setSelectedColumn(null)}
          onUpdate={loadTable}
        />
      </div>
    </div>
  );
}


