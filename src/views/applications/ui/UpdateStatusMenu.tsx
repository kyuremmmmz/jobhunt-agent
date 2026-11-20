import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { APPLICATION_STAGES, isApplicationStage, stageLabel, type ApplicationStage } from '@/entities/application';

type UpdateStatusMenuProps = {
  stage: ApplicationStage;
  onChange: (stage: ApplicationStage) => void;
};

export function UpdateStatusMenu({ stage, onChange }: UpdateStatusMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="lg" className="flex-1">
          Update status
          <ChevronDown data-icon="inline-end" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="type-overline">Move to</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={stage} onValueChange={(value) => isApplicationStage(value) && onChange(value)}>
          {APPLICATION_STAGES.map((option) => (
            <DropdownMenuRadioItem key={option} value={option}>
              {stageLabel(option)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
