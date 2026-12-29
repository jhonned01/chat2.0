export function Logo({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      <path d="M6 20C6 11.7 12.7 5 21 5h3c8.3 0 15 6.7 15 15s-6.7 15-15 15h-7l-8 7v-10a15 15 0 0 1-3-12Z" fill="#ff7a59" />
      <path d="M42 26a13 13 0 0 1-2 7v9l-7-5h-5c-3 0-5.8-1-8-2.800h4c8.3 0 15.3-6 16-14 1.3 1.7 2 3.7 2 5.800Z" fill="#8b7bff" />
      <g fill="#1a1022"><circle cx="16" cy="20" r="2.3" /><circle cx="23" cy="20" r="2.3" /><circle cx="30" cy="20" r="2.3" /></g>
    </svg>
  );
}
