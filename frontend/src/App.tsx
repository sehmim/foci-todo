import { Route, Routes } from 'react-router';
import { NotFoundPage } from './pages/NotFoundPage';
import { TodoDetailPage } from './pages/TodoDetailPage';
import { TodosPage } from './pages/TodosPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<TodosPage />}>
        <Route path="todos/:id" element={<TodoDetailPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
