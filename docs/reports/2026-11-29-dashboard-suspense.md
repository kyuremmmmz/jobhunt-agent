# Dashboard Suspense fix — report

**Summary:** `/dashboard` was a blocking route. `useDashboard` reads
`Date.now()` (once, in a `useState` initializer) inside a Client Component
with no `<Suspense>` above it, so Next could not prerender a shell. The page
is now a Server Component that wraps the client content in `<Suspense>`, with
the existing skeleton as the fallback.

## Files

```text
src/views/dashboard/ui/
├── DashboardPage.tsx      # now a Server Component: <Suspense fallback={<DashboardSkeleton />}>
└── DashboardContent.tsx   # renamed from DashboardPage.tsx; same client code, function renamed
```

## Most important code

### `src/views/dashboard/ui/DashboardPage.tsx:5` — the boundary

```tsx
export function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
```

This follows the "wrap from a Server Component parent" pattern in the Next
docs. The skeleton is deterministic (no clock reads), so it can sit in the
prerendered shell, and it matches the final layout, so nothing jumps when the
real content swaps in. The app shell (sidebar, top bar) stays outside the
boundary, so the shell is never empty.

### `src/views/dashboard/hooks/useDashboard.ts:12` — unchanged on purpose

```ts
const [now] = useState(() => Date.now());
```

The docs' gotcha says to capture the time once in a `useState` initializer so
client re-renders don't read a new value. That's already true here. It also
stops the Convex query from resubscribing on every render.

## Verified

- `compile_route /dashboard` (Next dev MCP) → no issues
- `get_compilation_issues` → none
- `npx tsc --noEmit` → only the old `.next/` errors
- `npx eslint src/views/dashboard` → clean
- `npm test` → 60/60
- **Not yet verified in a browser:** installing `agent-browser` was blocked,
  and `/dashboard` redirects signed-out requests to sign-in.

## For you

- Reload `/dashboard` while signed in. The Insight should be gone from the dev
  overlay, the skeleton should flash, and then the real dashboard should appear.
- Not committed yet. The current branch is `feat/freehire-ingestion`, which
  is unrelated work.
