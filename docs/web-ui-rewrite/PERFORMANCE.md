# Performance Plan

Snapshot: preview d3530cc. No comparable production measurements exist; a successful build is not performance evidence.

Current stack includes Next App Router, Roboto Flex/Mono, self-hosted Material Symbols, Tailwind and the MCU expressive theme generator; the app also retains Supabase, Firebase, Cloudinary, Brandfetch, Nager.Date and Lucide on secondary screens. Route JS/CSS, startup requests and Core Web Vitals have not been measured.

Measure comparable builds: LCP/INP/CLS on login/dashboard/list/form/settings; per-route JS/CSS transfer and gzip; startup/third-party requests; font/image shifts; Brandfetch fallback; realistic list/realtime render cost; low-end Android and throttled CPU/network.

Keep icon imports tree-shakeable, split only noncritical code, avoid expensive blur/continuous animation, animate transform/opacity, cancel stale search, virtualize only when measured and size images/fonts to avoid shifts. Record comparisons under matching conditions.
