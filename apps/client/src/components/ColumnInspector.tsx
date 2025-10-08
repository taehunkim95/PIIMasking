import { useState, useEffect } from 'react';
import { DataTable, DataType, DataTypeLabels } from '@pii-masking/shared';
import { maskColumn, unmaskColumn, checkOpenAIStatus } from '../api/client';
import './ColumnInspector.css';

interface ColumnInspectorProps {
  table: DataTable;
  selectedColumn: string | null;
  onClose: () => void;
  onUpdate: () => void;
}

export default function ColumnInspector({
  table,
  selectedColumn,
  onClose,
  onUpdate,
}: ColumnInspectorProps) {
  const [dataType, setDataType] = useState<DataType>('text');
  const [description, setDescription] = useState('');
  const [useAI, setUseAI] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);

  const schema = selectedColumn ? table.schemas[selectedColumn] : null;
  const isMasked = schema?.isMasked || false;

  useEffect(() => {
    // OpenAI API 키 상태 확인
    checkOpenAIStatus()
      .then((status) => {
        setHasApiKey(status.hasApiKey);
        if (!status.hasApiKey) {
          console.warn('OpenAI API 키가 설정되지 않았습니다:', status.message);
        }
      })
      .catch((error) => {
        console.error('API 상태 확인 실패:', error);
      });
  }, []);

  useEffect(() => {
    if (schema) {
      setDataType(schema.dataType);
      setDescription(schema.description || '');
    } else {
      setDataType('text');
      setDescription('');
      setUseAI(false);
    }
  }, [selectedColumn, schema]);

  if (!selectedColumn) {
    return (
      <div className="column-inspector empty">
        <div className="empty-message">
          <p>컬럼을 선택하세요</p>
          <small>컬럼 헤더를 클릭하면 마스킹 설정을 할 수 있습니다</small>
        </div>
      </div>
    );
  }

  const handleMask = async () => {
    if (!selectedColumn) return;

    setLoading(true);
    try {
      const response = await maskColumn({
        tableId: table.id,
        columnName: selectedColumn,
        dataType,
        description,
        useAI,
      });

      if (response.success) {
        alert('마스킹이 완료되었습니다!');
        onUpdate();
      } else {
        alert('마스킹 실패: ' + response.error);
      }
    } catch (error) {
      console.error('마스킹 실패:', error);
      alert('마스킹 중 오류가 발생했습니다');
    } finally {
      setLoading(false);
    }
  };

  const handleUnmask = async () => {
    if (!selectedColumn) return;

    if (!confirm('이 컬럼을 복호화하시겠습니까?')) return;

    setLoading(true);
    try {
      const response = await unmaskColumn({
        tableId: table.id,
        columnName: selectedColumn,
      });

      if (response.success) {
        alert('복호화가 완료되었습니다!');
        onUpdate();
      } else {
        alert('복호화 실패: ' + response.error);
      }
    } catch (error) {
      console.error('복호화 실패:', error);
      alert('복호화 중 오류가 발생했습니다');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="column-inspector">
      <div className="inspector-header">
        <h3>컬럼 설정</h3>
        <button className="btn-close" onClick={onClose}>
          ×
        </button>
      </div>

      <div className="inspector-body">
        <div className="info-section">
          <label>컬럼 이름</label>
          <div className="info-value">{selectedColumn}</div>
        </div>

        <div className="info-section">
          <label>상태</label>
          <div className={`status-badge ${isMasked ? 'masked' : 'original'}`}>
            {isMasked ? '🔒 마스킹됨' : '🔓 원본'}
          </div>
        </div>

        {isMasked && schema && (
          <>
            <div className="info-section">
              <label>데이터 타입</label>
              <div className="info-value">{DataTypeLabels[schema.dataType]}</div>
            </div>
            {schema.description && (
              <div className="info-section">
                <label>설명</label>
                <div className="info-value">{schema.description}</div>
              </div>
            )}
          </>
        )}

        {!isMasked && (
          <>
            <div className="form-group">
              <label htmlFor="data-type">데이터 타입</label>
              <select
                id="data-type"
                value={dataType}
                onChange={(e) => setDataType(e.target.value as DataType)}
                disabled={loading}
              >
                {(Object.keys(DataTypeLabels) as DataType[]).map((type) => (
                  <option key={type} value={type}>
                    {DataTypeLabels[type]}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <div className={`checkbox-wrapper ${!hasApiKey ? 'disabled' : ''}`}>
                <input
                  type="checkbox"
                  id="use-ai"
                  checked={useAI}
                  onChange={(e) => setUseAI(e.target.checked)}
                  disabled={loading || !hasApiKey}
                />
                <label htmlFor="use-ai" className="checkbox-label">
                  🤖 AI로 자동 채우기 (GPT)
                </label>
              </div>
              <small className="checkbox-hint">
                {!hasApiKey ? (
                  <span className="warning">
                    ⚠️ OpenAI API 키가 설정되지 않았습니다. 기본 더미 데이터를 사용합니다.
                  </span>
                ) : useAI ? (
                  'OpenAI GPT를 사용하여 실제 같은 데이터를 생성합니다'
                ) : (
                  '기본 더미 데이터를 사용합니다 (빠름)'
                )}
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="description">
                설명 {useAI && '(선택사항)'}
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  useAI
                    ? '더 정확한 AI 생성을 위해 설명을 추가하세요'
                    : '데이터에 대한 설명을 입력하세요'
                }
                rows={3}
                disabled={loading}
              />
              {useAI && (
                <small>
                  상세한 설명을 추가하면 더 정확한 목업 데이터가 생성됩니다
                </small>
              )}
            </div>
          </>
        )}

        <div className="sample-preview">
          <label>데이터 미리보기 (최대 5개)</label>
          <div className="sample-list">
            {table.rows.slice(0, 5).map((row, index) => (
              <div key={index} className="sample-item">
                {row[selectedColumn]}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="inspector-footer">
        {isMasked ? (
          <button
            className="btn-unmask"
            onClick={handleUnmask}
            disabled={loading}
          >
            {loading ? '처리 중...' : '복호화'}
          </button>
        ) : (
          <button
            className="btn-mask"
            onClick={handleMask}
            disabled={loading}
          >
            {loading ? '마스킹 중...' : '마스킹 진행'}
          </button>
        )}
      </div>
    </div>
  );
}


