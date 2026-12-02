# External link dialog — report
**Summary:** Clicking a link in an AI chat reply now opens our own "Open external link?" dialog, styled like the
other app dialogs, instead of streamdown's built-in one. It names the site in bold, shows the full address,
and has Copy link (with "Copied" / "Couldn't copy" feedback) and Open link buttons.

## Files
```text
src/
├── components/ai-elements/message.tsx   # passes linkSafety.renderModal → ExternalLinkDialog
├── shared/
│   ├── ui/ExternalLinkDialog.tsx        # new: the dialog (domain-free, so it lives in the shared kit)
│   ├── ui/index.ts                      # exports ExternalLinkDialog
│   ├── hooks/useCopyText.ts             # new: clipboard copy + 2s "copied/failed" status
│   ├── lib/linkHostname.ts              # new: "https://www.linkedin.com/…" → "linkedin.com", null if unparsable
│   └── lib/linkHostname.test.ts         # new: 4 cases
docs/reports/2026-11-30-external-link-dialog.md
```

## Most important code
### `src/components/ai-elements/message.tsx:335` — the hook-in point
```tsx
const linkSafety: MessageResponseProps["linkSafety"] = {
  enabled: true,
  renderModal: (props) => <ExternalLinkDialog {...props} />,
};
// <Streamdown … linkSafety={linkSafety} {...props} />
```
Defined at module level so the memoized `MessageResponse` doesn't get a new object every render. It sits
**before** `{...props}`, so a caller can still pass its own `linkSafety` (for example `{ enabled: false }`).

### `src/shared/ui/ExternalLinkDialog.tsx:35` — open, then close
```tsx
function open() {
  onConfirm(); // streamdown's: window.open(url, "_blank", "noreferrer")
  onClose();
}
```
Streamdown's `onConfirm` only opens the tab, so the dialog closes itself afterward. Escape, the backdrop,
and the X call `onClose` through `onOpenChange`.

### `src/shared/hooks/useCopyText.ts:21` — clipboard can fail
`navigator.clipboard.writeText` throws on insecure origins or when permission is denied. The hook catches
the error and shows "Couldn't copy" instead of failing silently. The reset timer is cleared on unmount.

### `src/shared/lib/linkHostname.ts:2` — untrusted URL from model output
`new URL()` throws on bad input. The helper returns `null`, and the dialog then says "a website". The full
URL is always shown with `break-all`, so a long or misleading address stays readable.

## Verified
- `npx tsc --noEmit -p .` → no errors in the touched files
- `npx eslint <touched files>` → clean
- `npx vitest run src/shared/lib/linkHostname.test.ts` → 4/4 passed
- `wc -l` → ExternalLinkDialog 66 lines, useCopyText 31 lines
- Browser check (2026-12-02, headless Chromium via Playwright against `next dev`): the real
  `MessageResponse` was rendered on a temporary public page (deleted afterwards), since /chat needs
  sign-in. Light and dark at 1280px and 375px all look right: the hostname is shown, the long URL
  wraps, and the buttons stack on mobile. Open link → new tab and the dialog closes. Escape closes it.
  Copy link → label "Copied", clipboard has the full URL. No page errors.

## For you
- Optional: click one real AI link in /chat while signed in. The same component was checked outside chat.
- A half-typed `linkSafety={{ enabled: true,  }}` had appeared after `{...props}` while I was editing. It
  duplicated the prop and would have overridden the custom dialog, so I removed it.
- Optional: skip the dialog for trusted sites by adding `onLinkCheck` (returning true opens the link
  without asking).
