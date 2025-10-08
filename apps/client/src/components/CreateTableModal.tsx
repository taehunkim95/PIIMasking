import { useState } from 'react';
import { createTable } from '../api/client';
import './CreateTableModal.css';

interface CreateTableModalProps {
  onClose: () => void;
  onSuccess: (tableId: string) => void;
}

export default function CreateTableModal({
  onClose,
  onSuccess,
}: CreateTableModalProps) {
  const [name, setName] = useState('');
  const [csvData, setCsvData] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('테이블 이름을 입력하세요');
      return;
    }

    if (!csvData.trim()) {
      setError('CSV 데이터를 입력하세요');
      return;
    }

    setLoading(true);
    try {
      const response = await createTable({ name, csvData });
      if (response.success && response.table) {
        onSuccess(response.table.id);
      } else {
        setError(response.error || '테이블 생성에 실패했습니다');
      }
    } catch (err) {
      setError('서버와의 통신 중 오류가 발생했습니다');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvData(text);
    };
    reader.readAsText(file);
  };

  const sampleCSV = `이름,이메일,전화번호,주소
홍길동,hong@example.com,010-1234-5678,서울시 강남구
김철수,kim@example.com,010-2345-6789,서울시 서초구
이영희,lee@example.com,010-3456-7890,경기도 성남시`;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>새 데이터 테이블 생성</h2>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="table-name">테이블 이름</label>
            <input
              id="table-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 고객 데이터"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="csv-data">CSV 데이터</label>
            <div className="csv-input-options">
              <label className="file-upload-label">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  disabled={loading}
                />
                CSV 파일 업로드
              </label>
              <button
                type="button"
                className="btn-sample"
                onClick={() => setCsvData(sampleCSV)}
                disabled={loading}
              >
                샘플 데이터 사용
              </button>
            </div>
            <textarea
              id="csv-data"
              value={csvData}
              onChange={(e) => setCsvData(e.target.value)}
              placeholder="CSV 데이터를 입력하거나 파일을 업로드하세요"
              rows={10}
              disabled={loading}
            />
            <small className="hint">
              첫 번째 행은 컬럼 헤더로 사용됩니다
            </small>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              취소
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
            >
              {loading ? '생성 중...' : '생성'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


