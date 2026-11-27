import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="mx-auto my-8 grid max-w-2xl gap-4 px-4">
      <title>Page not found · Todos</title>
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p>There's nothing at this address.</p>
      <Link to="/" className="text-blue-600 underline dark:text-blue-400">
        Back to your todos
      </Link>
    </main>
  );
}
