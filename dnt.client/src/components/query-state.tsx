export function QueryState({
  loading,
  error,
  empty,
  children,
}: {
  loading: boolean;
  error: Error | null;
  empty: boolean;
  children: React.ReactNode;
}): React.JSX.Element {
  if (loading) return <p role="status">Loading data…</p>;
  if (error) return <div role="alert">Unable to load data: {error.message}</div>;
  if (empty) return <p>No data available for this filter.</p>;
  return <>{children}</>;
}
