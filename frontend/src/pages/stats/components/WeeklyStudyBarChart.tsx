import type { DayStudyStat } from '../../../types/stats';
import { DAY_OF_WEEK_NAMES, formatDateToDayMonth } from '../stats-utils';

export interface WeeklyStudyBarChartProps {
  days: DayStudyStat[];
  weekLabel?: string;
}

export function WeeklyStudyBarChart({ days, weekLabel }: WeeklyStudyBarChartProps) {
  const hasPlan = days.some((day) => day.plannedMinutes !== undefined);
  const max = Math.max(0, ...days.map((day) => Math.max(day.minutes, day.plannedMinutes ?? 0)));
  const yMax = Math.max(120, Math.ceil(max / 60) * 60);
  const ticks = [yMax, yMax / 2, 0];

  return (
    <figure
      aria-labelledby="weekly-study-heading"
      className="rounded-xl border border-brand-borderDefault bg-white p-4 shadow-sm sm:p-5"
    >
      <figcaption>
        <h2 id="weekly-study-heading" className="font-heading text-lg font-bold text-brand-navy">
          Dự kiến và thực tế mỗi ngày{weekLabel ? ` · ${weekLabel}` : ''}
        </h2>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-brand-slate">
          {hasPlan && (
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-3 rounded-sm bg-brand-borderDefault" />
              Dự kiến
            </li>
          )}
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-3 rounded-sm bg-brand-primary" />
            Thực tế
          </li>
        </ul>
      </figcaption>

      <div aria-hidden="true" className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
        <div className="flex h-40 flex-col justify-between text-right text-xs text-brand-muted">
          {ticks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
        <div className="relative">
          <div className="pointer-events-none absolute inset-x-0 top-0 flex h-40 flex-col justify-between">
            {ticks.map((tick) => (
              <div key={tick} className="border-b border-dashed border-brand-borderDefault" />
            ))}
          </div>
          <div className="relative grid grid-cols-7 gap-1 sm:gap-3">
            {days.map((day) => (
              <div key={day.date} className="min-w-0 text-center text-[10px] sm:text-xs">
                <div className="flex h-40 items-end justify-center gap-0.5 sm:gap-1">
                  {hasPlan && (
                    <div
                      className="w-2/5 max-w-6 rounded-t-sm bg-brand-borderDefault"
                      style={{ height: `${((day.plannedMinutes ?? 0) / yMax) * 100}%` }}
                    />
                  )}
                  <div
                    className="w-2/5 max-w-6 rounded-t-sm bg-brand-primary"
                    style={{ height: `${(day.minutes / yMax) * 100}%` }}
                  />
                </div>
                <div className="mt-2 font-semibold text-brand-navy">
                  {DAY_OF_WEEK_NAMES[day.dayOfWeek]?.short}
                </div>
                <div className="text-brand-muted">{formatDateToDayMonth(day.date)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-4 border-t border-brand-borderDefault pt-3 text-sm text-brand-slate">
        <summary className="cursor-pointer font-semibold text-brand-primary">
          Số liệu từng ngày
        </summary>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full text-left text-xs">
            <caption className="sr-only">Số phút học từng ngày trong tuần</caption>
            <thead className="text-brand-muted">
              <tr>
                <th scope="col" className="py-2 pr-3">
                  Ngày
                </th>
                {hasPlan && (
                  <th scope="col" className="pr-3 whitespace-nowrap">
                    Dự kiến (phút)
                  </th>
                )}
                <th scope="col" className="whitespace-nowrap">
                  Thực tế (phút)
                </th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.date} className="border-t border-brand-borderDefault/50">
                  <th scope="row" className="py-2 pr-3 font-medium whitespace-nowrap">
                    {DAY_OF_WEEK_NAMES[day.dayOfWeek]?.full} · {formatDateToDayMonth(day.date)}
                  </th>
                  {hasPlan && <td className="pr-3">{day.plannedMinutes ?? 0}</td>}
                  <td>{day.minutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
