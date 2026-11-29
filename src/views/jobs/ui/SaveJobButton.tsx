import { Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

type SaveJobButtonProps = {
  title: string;
  isSaved: boolean;
  isSaving: boolean;
  onToggle: () => void;
  className?: string;
};

export function SaveJobButton({ title, isSaved, isSaving, onToggle, className }: SaveJobButtonProps) {
  const action = isSaved ? 'Remove from saved' : 'Save';

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      aria-pressed={isSaved}
      aria-busy={isSaving}
      disabled={isSaving}
      aria-label={isSaving ? `Saving: ${title}` : `${action}: ${title}`}
      onClick={onToggle}
      className={className}
    >
      {isSaving ? (
        <Spinner className="size-[18px]" aria-hidden />
      ) : (
        <Bookmark className={cn('size-[18px]', isSaved && 'fill-primary text-primary')} aria-hidden />
      )}
    </Button>
  );
}
