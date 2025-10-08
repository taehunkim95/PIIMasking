import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import TableList from './pages/TableList';
import TableView from './pages/TableView';
import CreateTableModal from './components/CreateTableModal';
import './App.css';

function App() {
  const [showCreateModal, setShowCreateModal] = useState(false);

  return (
    <BrowserRouter>
      <div className="app">
        <Routes>
          <Route
            path="/"
            element={
              <TableList onCreateNew={() => setShowCreateModal(true)} />
            }
          />
          <Route path="/table/:id" element={<TableView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {showCreateModal && (
          <CreateTableModal
            onClose={() => setShowCreateModal(false)}
            onSuccess={(tableId) => {
              setShowCreateModal(false);
              window.location.href = `/table/${tableId}`;
            }}
          />
        )}
      </div>
    </BrowserRouter>
  );
}

export default App;

