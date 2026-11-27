import { useLocation, useNavigate } from 'react-router';

export function useBackToList() {
  const navigate = useNavigate();
  const { search } = useLocation();
  return () => navigate({ pathname: '/', search });
}
