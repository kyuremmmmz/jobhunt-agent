import { formatMonthDay } from '@/shared/lib/date';

type DateTileProps = {
  date: string;
  timeZone: string;
};

export function DateTile({ date, timeZone }: DateTileProps) {
  const { month, day } = formatMonthDay(date, timeZone);
  return (
    <time
      dateTime={date}
      className="grid w-11 shrink-0 place-items-center rounded-lg border bg-surface-subtle py-1.5"
    >
      <span className="type-overline">
        {month}
      </span>
      <span className="text-[15px]/[22px] font-semibold tabular-nums">{day}</span>
    </time>
  );
}
