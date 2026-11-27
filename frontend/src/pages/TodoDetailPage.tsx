import { useOutletContext, useParams } from 'react-router';
import { TodoDetail } from '../components/TodoDetail';
import { useBackToList } from '../hooks/useBackToList';
import type { TodosOutletContext } from './TodosPage';

export function TodoDetailPage() {
  const { id = '' } = useParams();
  const { refreshKey, update } = useOutletContext<TodosOutletContext>();
  const backToList = useBackToList();

  return (
    <TodoDetail key={id} id={id} refreshKey={refreshKey} onUpdate={update} onClose={backToList} />
  );
}
