// Shared feedback messages used by every page.

export function Loading() {
  return <p className="loading">Loading...</p>;
}

export function ErrorMessage({ message }) {
  if (!message) return null;
  return <div className="alert alert-error" role="alert">{message}</div>;
}

export function Success({ message }) {
  if (!message) return null;
  return <div className="alert alert-success" role="status">{message}</div>;
}
