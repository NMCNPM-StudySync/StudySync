import { useEffect, useState } from 'react';
import { Button } from '../../components/ui';
import { apiClient, ApiError } from '../../services/apiClient';
import { groupService } from '../../services/groupService';
import type { GroupSummary } from '../../types/group';
import type { WeeklyStudyStatsResponse } from '../../types/stats';
import { KanbanProgressPanel } from './components/KanbanProgressPanel';
import { KpiSummaryCards } from './components/KpiSummaryCards';
import { QuickInsightsSection } from './components/QuickInsightsSection';
import { StatsEmptyState } from './components/StatsEmptyState';
import { StatsHeader } from './components/StatsHeader';
import { StatsSkeleton } from './components/StatsSkeleton';
import { StudyTopicDonutChart } from './components/StudyTopicDonutChart';
import { WeeklyStudyBarChart } from './components/WeeklyStudyBarChart';
import { formatWeekDateRange, getWeekBoundsWithOffset } from './stats-utils';
import { toUserErrorMessage } from '../../utils/api-error-message';

interface StatsResult {
  key: string;
  data?: WeeklyStudyStatsResponse;
  error?: string;
  groupUnavailable?: boolean;
}

export function StatsPage() {
  const [groups, setGroups] = useState<GroupSummary[] | null>(null);
  const [groupListError, setGroupListError] = useState(false);
  const [groupListRetry, setGroupListRetry] = useState(0);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [weekOffset, setWeekOffset] = useState(0);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<StatsResult | null>(null);
  const { from, to } = getWeekBoundsWithOffset(weekOffset);
  const fromIso = from.toISOString();
  const toIso = to.toISOString();
  const weekInfo = formatWeekDateRange(fromIso, toIso);
  const groupsReady = groups !== null;
  const groupId = groups?.find((group) => group.id === selectedGroupId)?.id ?? groups?.[0]?.id;
  const requestKey = JSON.stringify([fromIso, toIso, groupId, retry]);
  const current = result?.key === requestKey ? result : null;
  const stats = current?.data;

  useEffect(() => {
    let cancelled = false;
    groupService
      .list()
      .then((items) => {
        if (!cancelled) {
          setGroups(items);
          setGroupListError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGroups([]);
          setGroupListError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [groupListRetry]);

  useEffect(() => {
    if (!groupsReady) return;
    const controller = new AbortController();
    const { signal } = controller;
    const params = { from: fromIso, to: toIso };

    async function load() {
      try {
        let groupUnavailable = false;
        const response = await apiClient
          .get<WeeklyStudyStatsResponse>('/statistics/weekly', {
            params: groupId ? { ...params, groupId } : params,
            signal,
          })
          .catch((error: unknown) => {
            if (!signal.aborted && groupId && error instanceof ApiError && error.status === 403) {
              groupUnavailable = true;
              return apiClient.get<WeeklyStudyStatsResponse>('/statistics/weekly', {
                params,
                signal,
              });
            }
            throw error;
          });

        if (!signal.aborted) {
          setResult({ key: requestKey, data: response.data, groupUnavailable });
        }
      } catch (error: unknown) {
        if (!signal.aborted) {
          const message = toUserErrorMessage(
            error,
            'Không thể tải thống kê. Vui lòng kiểm tra kết nối và thử lại.',
            {
              networkMessage: 'Không thể tải thống kê. Vui lòng kiểm tra kết nối mạng và thử lại.',
              includePlainErrorMessage: true,
            },
          );
          setResult({ key: requestKey, error: message });
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [fromIso, toIso, groupId, groupsReady, requestKey]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 pb-10">
      <StatsHeader
        weekInfo={weekInfo}
        weekOffset={weekOffset}
        onWeekChange={(offset) => {
          setWeekOffset(offset);
          setRetry((value) => value + 1);
        }}
      />

      {current?.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-alertText/30 bg-brand-alert px-4 py-3 sm:px-5 sm:py-4 text-sm text-brand-alertText"
        >
          <span className="font-medium">{current.error}</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (groupListError) {
                setGroups(null);
                setGroupListRetry((value) => value + 1);
              }
              setRetry((value) => value + 1);
            }}
          >
            Thử lại
          </Button>
        </div>
      )}

      {!current && <StatsSkeleton />}

      {stats && (
        <>
          {stats.totalMinutes === 0 && (
            <StatsEmptyState hasPlan={stats.days.some((day) => (day.plannedMinutes ?? 0) > 0)} />
          )}
          <KpiSummaryCards stats={stats} />
          <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <WeeklyStudyBarChart days={stats.days} weekLabel={`tuần ${weekInfo.weekNumber}`} />
            </div>
            <StudyTopicDonutChart topics={stats.topics} />
          </div>
        </>
      )}

      {!current?.error && (
        <KanbanProgressPanel
          groups={groups}
          groupId={groupId}
          onGroupChange={(id) => {
            setSelectedGroupId(id);
            setRetry((value) => value + 1);
          }}
          progress={stats?.kanban}
          pending={!current}
          groupListError={groupListError}
          groupUnavailable={current?.groupUnavailable ?? false}
          onRetryGroups={() => {
            setGroups(null);
            setGroupListRetry((value) => value + 1);
            setRetry((value) => value + 1);
          }}
        />
      )}

      {stats && <QuickInsightsSection stats={stats} />}
    </div>
  );
}
