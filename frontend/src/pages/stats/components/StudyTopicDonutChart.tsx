import type { StudyTopicStat } from '../../../types/stats';
import { formatDurationHoursMinutes } from '../stats-utils';

const TOPIC_COLORS = ['#0754D8', '#0D735A', '#BB6512', '#7047A8', '#317890', '#A23767'];

function groupTopicsForChart(topics: StudyTopicStat[]): StudyTopicStat[] {
  if (topics.length <= TOPIC_COLORS.length) {
    return topics;
  }
  const visibleCount = TOPIC_COLORS.length - 1;
  const primary = topics.slice(0, visibleCount);
  const otherMinutes = topics.slice(visibleCount).reduce((sum, topic) => sum + topic.minutes, 0);
  return [...primary, { taskId: '__other__', title: 'Khác', minutes: otherMinutes }];
}

export function StudyTopicDonutChart({ topics }: { topics?: StudyTopicStat[] }) {
  const groupedTopics = topics ? groupTopicsForChart(topics) : undefined;
  const total = groupedTopics?.reduce((minutes, topic) => minutes + topic.minutes, 0) ?? 0;
  let angle = 0;
  const segments = groupedTopics?.map((topic, index) => {
    const color = TOPIC_COLORS[index]!;
    const start = angle;
    angle += total ? (topic.minutes / total) * 360 : 0;
    return { topic, color, stop: `${color} ${start}deg ${Math.min(angle, 360)}deg` };
  });

  return (
    <figure
      aria-labelledby="study-topics-heading"
      className="min-w-0 rounded-xl border border-brand-borderDefault bg-white p-4 shadow-sm sm:p-5"
    >
      <figcaption
        id="study-topics-heading"
        className="font-heading text-lg font-bold text-brand-navy"
      >
        Theo đề tài học
      </figcaption>
      {total > 0 && segments ? (
        <>
          <div
            aria-hidden="true"
            className="mx-auto my-4 grid size-36 place-items-center rounded-full"
            style={{ background: `conic-gradient(${segments.map(({ stop }) => stop).join(', ')})` }}
          >
            <div className="grid size-28 place-content-center rounded-full bg-white px-2 text-center text-xs font-bold text-brand-navy">
              {formatDurationHoursMinutes(Math.round(total))}
            </div>
          </div>
          <ul className="divide-y divide-brand-borderDefault/60 text-sm text-brand-slate">
            {segments.map(({ topic, color }) => (
              <li key={topic.taskId ?? 'deleted'} className="flex items-start gap-2 py-2">
                <span
                  aria-hidden="true"
                  className="mt-1 size-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: color }}
                />
                <span className="min-w-0 flex-1 break-words">{topic.title}</span>
                <span className="shrink-0 text-right font-semibold text-brand-navy">
                  {topic.minutes < 1
                    ? '< 1 phút'
                    : formatDurationHoursMinutes(Math.round(topic.minutes))}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-sm text-brand-muted">
          {topics ? 'Tuần này chưa có buổi đã học.' : 'Chưa có dữ liệu phân bổ theo đề tài.'}
        </p>
      )}
    </figure>
  );
}
