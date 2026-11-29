type SavedNoteChipProps = {
  pageName: string;
};

export function SavedNoteChip({ pageName }: SavedNoteChipProps) {
  return (
    <p className="w-fit max-w-full truncate rounded-full border bg-surface-subtle px-2 py-0.5 text-xs text-muted-foreground">
      Saved note → {pageName}
    </p>
  );
}
