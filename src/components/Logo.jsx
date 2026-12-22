export default function Logo({ variant = 'white', className = '' }) {
  const src = variant === 'black' ? './logo-black.png' : './logo-white.png'
  return <img className={`logo ${className}`} src={src} alt="TiFe '26" />
}
