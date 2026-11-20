import { Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type SaveJobButtonProps = {
  title: string;
  isSaved: boolean;
  onToggle: () => void;
  className?: string;
};

export function SaveJobButton({ title, isSaved, onToggle, className }: SaveJobButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      aria-pressed={isSaved}
      aria-label={`${isSaved ? 'Remove from saved' : 'Save'}: ${title}`}
      onClick={onToggle}
      className={className}
    >
      <Bookmark className={cn('size-[18px]', isSaved && 'fill-primary text-primary')} aria-hidden />
    </Button>
  );
}
