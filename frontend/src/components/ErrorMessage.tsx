/** Announced to screen readers as soon as it appears. */
export function ErrorMessage({ message }: { message?: string | null }) {
  return message ? (
    <p className="text-sm text-red-600 dark:text-red-400" role="alert">
      {message}
    </p>
  ) : null;
}
