export default function Button({
  loading = false,
  loadingLabel,
  children,
  disabled,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={className}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : null}
      {loading ? loadingLabel || children : children}
    </button>
  )
}
