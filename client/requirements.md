## Packages
recharts | For dashboard analytics and revenue charts
framer-motion | Smooth page transitions and UI animations
date-fns | Formatting dates for transactions and history
clsx | Utility for conditional classes
tailwind-merge | Utility for merging tailwind classes

## Notes
Tailwind Config - extend fontFamily:
fontFamily: {
  display: ["var(--font-display)"],
  body: ["var(--font-body)"],
}
Authentication uses JWT stored in localStorage.
Authorization header 'Bearer <token>' required for API requests.
