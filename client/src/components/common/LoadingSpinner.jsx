export default function LoadingSpinner({ message = "Loading…" }) {
  return (
    <div className="spinner-wrap">
      <div className="spinner" aria-label="Loading" />
      {message && <p className="spinner__msg">{message}</p>}
    </div>
  );
}
