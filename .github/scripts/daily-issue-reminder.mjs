#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

/**
 * Automated daily reminder script for StudySync GitHub Issues & PR Reviews.
 * Designed to run twice daily in GitHub Actions (08:30 & 20:00 UTC+7) or locally via --dry-run.
 * Uses only Node built-ins (Node 20+) and repository-scoped GITHUB_TOKEN (zero extra secrets required).
 */

const DEFAULT_REPO = 'NMCNPM-StudySync/StudySync';
const TZ_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const MEMBER_LOGINS = new Map([
  ['kiên', 'tkien-ngdinh'],
  ['tkien-ngdinh', 'tkien-ngdinh'],
  ['nhi', 'HuynhNhi-311'],
  ['huynhnhi-311', 'HuynhNhi-311'],
  ['thư h.a.', 'lehuynhanhhthu'],
  ['thư ha', 'lehuynhanhhthu'],
  ['lehuynhanhhthu', 'lehuynhanhhthu'],
  ['thư q.a.', 'matchalatte71'],
  ['thư qa', 'matchalatte71'],
  ['matchalatte71', 'matchalatte71'],
  ['hưng', 'Neqqipy'],
  ['neqqipy', 'Neqqipy'],
]);

const LOGIN_DISPLAY = new Map([
  ['tkien-ngdinh', 'Kiên'],
  ['HuynhNhi-311', 'Nhi'],
  ['lehuynhanhhthu', 'Thư H.A.'],
  ['matchalatte71', 'Thư Q.A.'],
  ['Neqqipy', 'Hưng'],
]);

function parseArgs(argv) {
  const opts = {
    repo: process.env.GITHUB_REPOSITORY || DEFAULT_REPO,
    dryRun: process.env.DRY_RUN === 'true',
    force: process.env.FORCE_REMINDER === 'true',
    includeBlocked: process.env.INCLUDE_BLOCKED === 'true',
    issueFilter: process.env.ISSUE_NUMBER ? Number(process.env.ISSUE_NUMBER) : null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--force') opts.force = true;
    else if (arg === '--include-blocked') opts.includeBlocked = true;
    else if (arg === '--repo' && argv[i + 1]) {
      opts.repo = argv[i + 1];
      i += 1;
    } else if (arg === '--issue' && argv[i + 1]) {
      opts.issueFilter = Number(argv[i + 1]);
      i += 1;
    }
  }
  return opts;
}

function resolveToken() {
  const envToken = process.env.GITHUB_TOKEN || process.env.GH_PROJECT_TOKEN;
  if (envToken) return envToken.trim();
  try {
    return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
  } catch {
    throw new Error('Missing GITHUB_TOKEN environment variable and gh auth token fallback failed.');
  }
}

async function githubGraphql(token, query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'StudySync-Daily-Reminder',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables }),
  });
  const payload = await res.json();
  if (!res.ok || payload.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(payload.errors || payload)}`);
  }
  return payload.data;
}

async function postIssueComment(token, repo, issueNumber, body) {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues/${issueNumber}/comments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'StudySync-Daily-Reminder',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ body }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to comment on #${issueNumber} (${res.status}): ${text}`);
  }
  return res.json();
}

function nowVietnam() {
  const utcMs = Date.now();
  const vn = new Date(utcMs + TZ_OFFSET_MS);
  const year = vn.getUTCFullYear();
  const month = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vn.getUTCDate()).padStart(2, '0');
  const hour = vn.getUTCHours();
  const minute = vn.getUTCMinutes();
  const dateIso = `${year}-${month}-${day}`;
  const dateDisplay = `${day}/${month}/${year}`;
  const slot = hour < 14 ? 'morning' : 'evening';
  const slotLabel = slot === 'morning' ? `Sáng ${dateDisplay}` : `Tối ${dateDisplay}`;
  return { utcMs, dateIso, dateDisplay, hour, minute, slot, slotLabel };
}

/**
 * Parse dd/mm/yyyy [HH:mm] from StudySync issue body into UTC ms timestamp (UTC+7 local).
 */
function parseVnDateTime(raw) {
  if (!raw) return null;
  const cleaned = raw.replace(/[*`]/g, '').trim();
  const dateMatch = cleaned.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!dateMatch) return null;
  const [, d, m, y] = dateMatch;
  const timeMatch = cleaned.match(/(\d{1,2}):(\d{2})/);
  const hh = timeMatch ? Number(timeMatch[1]) : 23;
  const mm = timeMatch ? Number(timeMatch[2]) : 59;
  const utcMs = Date.UTC(Number(y), Number(m) - 1, Number(d), hh, mm, 0) - TZ_OFFSET_MS;
  return {
    utcMs,
    dateIso: `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`,
    display: `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}${timeMatch ? ` ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}` : ''}`,
    raw: cleaned,
  };
}

function resolveMemberLogin(rawName) {
  if (!rawName) return null;
  const cleaned = rawName.replace(/[*`@()]/g, '').trim().toLowerCase();
  for (const [key, login] of MEMBER_LOGINS.entries()) {
    if (cleaned === key || cleaned.includes(key)) return login;
  }
  return null;
}

function extractScheduleMeta(body) {
  const text = (body || '').replace(/\r\n/g, '\n');
  const readBullet = (labelRegex) => {
    const m = text.match(new RegExp(`^-\\s*\\*\\*${labelRegex}\\*\\*\\s*(.+)$`, 'im'));
    return m ? m[1].replace(/[*`]/g, '').trim() : null;
  };
  const reviewerRaw =
    readBullet('Người review:') ||
    text.match(/^-\s*\[[ x]\]\s*Người review:\s*(.+)$/im)?.[1]?.trim() ||
    null;
  const submitRaw = readBullet('Hạn nộp bài(?: \\(Bắt buộc\\))?:');
  const doneRaw = readBullet('Hạn Done(?: task)?(?: \\(Bắt buộc\\))?:');
  const projectDateLine = text.match(/^-\s*\[[ x]\]\s*(?:Ngày )?Bắt đầu[^:\n]*:\s*([^,\n]+),\s*(.+)$/im);

  return {
    reviewerName: reviewerRaw ? reviewerRaw.replace(/[*`]/g, '').trim() : null,
    reviewerLogin: resolveMemberLogin(reviewerRaw),
    submitRaw,
    submitParsed: parseVnDateTime(submitRaw),
    doneRaw,
    doneParsed: parseVnDateTime(doneRaw) || parseVnDateTime(projectDateLine?.[2] ?? null),
    startParsed: parseVnDateTime(projectDateLine?.[1] ?? null),
  };
}

function formatRemaining(targetMs, nowMs) {
  if (!targetMs) return '';
  const diffHours = Math.round((targetMs - nowMs) / (60 * 60 * 1000));
  if (diffHours < 0) return `QUÁ HẠN ${Math.abs(diffHours)}h`;
  if (diffHours < 24) return `còn ${diffHours}h`;
  const days = Math.round(diffHours / 24);
  return `còn ${days} ngày`;
}

function isSubstantiveProductComment(comment, assigneeLogins) {
  const body = (comment.body || '').trim();
  if (!body || body.includes('<!-- studysync-reminder:')) return false;
  const author = comment.author?.login;
  if (!author || (assigneeLogins.length > 0 && !assigneeLogins.includes(author))) return false;
  const submissionHints = [
    /https?:\/\//i,
    /\bPR\s*#\d+/i,
    /\bđã\s+(?:nộp|hoàn thiện|cập nhật|ghi|gửi|lưu|tạo|mở|push)/i,
    /\b(?:link|docs\.google|spreadsheets|figma|biên bản|test-report)/i,
  ];
  return body.length >= 40 && submissionHints.some((re) => re.test(body));
}

function findLinkedPRs(issueNumber, pullRequests) {
  const matches = [];
  const issueRefRegex = new RegExp(`(^|[^0-9])#${issueNumber}(?![0-9])`);
  for (const pr of pullRequests) {
    const closes = (pr.closingIssuesReferences?.nodes || []).some((n) => n.number === issueNumber);
    const inText = issueRefRegex.test(pr.title || '') || issueRefRegex.test(pr.body || '');
    if (closes || inText) matches.push(pr);
  }
  return matches.sort((a, b) => b.number - a.number);
}

/**
 * Evaluate issue workflow status against PRs, reviews, and submission comments:
 * returns { category, summary, prSummary, actions[] } or null if no reminder is needed.
 */
function evaluateIssue(issue, linkedPRs, now, meta) {
  const assignees = (issue.assignees?.nodes || []).map((a) => a.login);
  const primaryAssignee = assignees[0] || null;
  const reviewer = meta.reviewerLogin;
  const openPRs = linkedPRs.filter((pr) => pr.state === 'OPEN');
  const mergedPRs = linkedPRs.filter((pr) => pr.state === 'MERGED');
  const submissionComments = (issue.comments?.nodes || []).filter((c) => isSubstantiveProductComment(c, assignees));

  // Case 1: Open PR exists -> inspect review & changes requested status
  if (openPRs.length > 0) {
    const pr = openPRs[0];
    const reviews = pr.reviews?.nodes || [];
    const prComments = (pr.comments?.nodes || []).filter((c) => !(c.body || '').includes('<!-- studysync-reminder:'));
    const latestCommitAt = pr.commits?.nodes?.[0]?.commit?.committedDate
      ? Date.parse(pr.commits.nodes[0].commit.committedDate)
      : Date.parse(pr.createdAt);

    const reviewerFeedbacks = [
      ...reviews.filter((r) => (!reviewer || r.author?.login === reviewer) && r.state !== 'DISMISSED'),
      ...prComments.filter((c) => reviewer && c.author?.login === reviewer && (c.body || '').trim().length >= 30),
    ].sort((a, b) => Date.parse(b.submittedAt || b.createdAt) - Date.parse(a.submittedAt || a.createdAt));

    const approvedByReviewer = reviews.some((r) => (!reviewer || r.author?.login === reviewer) && r.state === 'APPROVED');
    if (approvedByReviewer || pr.reviewDecision === 'APPROVED') {
      return {
        category: 'READY_TO_MERGE',
        headline: `PR #${pr.number} đã duyệt, cần merge & đóng Issue`,
        assigneeAction: `Kiểm tra CI xanh, merge #${pr.number} vào main và đóng Issue #${issue.number}.`,
        reviewerAction: `Đã duyệt #${pr.number}, hỗ trợ xác nhận merge nếu cần.`,
        pr,
      };
    }

    const latestFeedback = reviewerFeedbacks[0];
    if (latestFeedback) {
      const feedbackAt = Date.parse(latestFeedback.submittedAt || latestFeedback.createdAt);
      const assigneePushedAfterFeedback = latestCommitAt > feedbackAt + 60 * 1000;
      if (!assigneePushedAfterFeedback) {
        return {
          category: 'CHANGES_REQUESTED',
          headline: `PR #${pr.number} cần sửa theo review`,
          assigneeAction: `Push commit sửa góp ý trên #${pr.number} (CI xanh) trước hạn nộp.`,
          reviewerAction: `Chờ bản sửa #${pr.number} để rà soát và duyệt merge trước hạn Done.`,
          pr,
        };
      }
      return {
        category: 'WAITING_REREVIEW',
        headline: `PR #${pr.number} đã push sửa mới, chờ re-review`,
        assigneeAction: `Theo dõi kết quả re-review trên #${pr.number} và đảm bảo CI xanh.`,
        reviewerAction: `Kiểm tra lại commit mới trên #${pr.number}, đẩy review chi tiết hoặc merge.`,
        pr,
      };
    }

    // Open PR exists, NO detailed review or reviewer comment yet
    const requestedLogins = (pr.reviewRequests?.nodes || []).map((r) => r.requestedReviewer?.login).filter(Boolean);
    const mismatchHint =
      reviewer && !requestedLogins.includes(reviewer) ? ` (chưa gắn @${reviewer})` : '';
    return {
      category: 'WAITING_REVIEW',
      headline: `PR #${pr.number} chờ review chi tiết${mismatchHint}`,
      assigneeAction: `Đã mở #${pr.number}, theo dõi phản hồi và sửa ngay nếu có góp ý.`,
      reviewerAction: `Mở #${pr.number} kiểm tra chi tiết & đẩy review/merge trước hạn Done.`,
      pr,
    };
  }

  // Case 2: Merged PR exists OR Assignee left substantive deliverable comment on Issue -> needs reviewer verification/closing
  if (mergedPRs.length > 0 || submissionComments.length > 0) {
    const lastSub = submissionComments[submissionComments.length - 1];
    const lastSubAt = lastSub ? Date.parse(lastSub.createdAt) : 0;
    const reviewerIssueComment = (issue.comments?.nodes || []).find(
      (c) => reviewer && c.author?.login === reviewer && Date.parse(c.createdAt) > lastSubAt && !(c.body || '').includes('<!-- studysync-reminder:'),
    );
    const sourceText = mergedPRs.length > 0 ? `PR #${mergedPRs[0].number} đã merge` : 'Đã nộp sản phẩm trên Issue';
    if (!reviewerIssueComment) {
      return {
        category: 'WAITING_REVIEW_ISSUE',
        headline: `${sourceText}, chờ xác nhận để đóng Issue`,
        assigneeAction: primaryAssignee
          ? 'Kiểm tra đủ tiêu chí hoàn thành và đóng Issue nếu đã xong.'
          : 'Kiểm tra lại minh chứng nộp trên Issue.',
        reviewerAction: 'Kiểm tra sản phẩm đã nộp, xác nhận đạt hoặc góp ý để đóng Issue.',
        pr: mergedPRs[0] || null,
      };
    }
    return {
      category: 'READY_TO_CLOSE',
      headline: 'Đã nộp và có phản hồi review, cần đóng Issue',
      assigneeAction: 'Hoàn tất xác nhận cuối và đóng Issue.',
      reviewerAction: 'Xác nhận lần cuối để đóng Issue.',
      pr: mergedPRs[0] || null,
    };
  }

  // Case 3: Todo / Not started -> No open/merged PR and no submission comment yet
  return {
    category: 'TODO_NOT_SUBMITTED',
    headline: 'Chưa thấy PR hoặc comment sản phẩm',
    assigneeAction: `Mở PR gắn \`Closes #${issue.number}\` (hoặc comment link sản phẩm) trước hạn nộp.`,
    reviewerAction: 'Chuẩn bị review ngay khi có bản nộp để kịp hạn Done.',
    pr: null,
  };
}

function formatMention(login, fallbackName) {
  if (!login) return fallbackName || 'Chưa gán';
  const display = LOGIN_DISPLAY.get(login);
  return display ? `${display} (@${login})` : `@${login}`;
}

function buildPrefix(issueNumber, category, meta, nowMs) {
  const isReviewTurn = [
    'WAITING_REVIEW',
    'WAITING_REREVIEW',
    'WAITING_REVIEW_ISSUE',
    'READY_TO_MERGE',
    'READY_TO_CLOSE',
  ].includes(category);
  const roleLabel = isReviewTurn ? 'Nhắc review' : 'Nhắc việc';
  const relevantMs = isReviewTurn
    ? meta.doneParsed?.utcMs ?? null
    : meta.submitParsed?.utcMs ?? meta.doneParsed?.utcMs ?? null;

  let urgencyTag = '';
  if (relevantMs) {
    const diffHours = (relevantMs - nowMs) / (60 * 60 * 1000);
    if (diffHours < 0) urgencyTag = ' - QUÁ HẠN';
    else if (diffHours <= 36) urgencyTag = ' - SẮP DEADLINE';
  }
  return `[${roleLabel} #${issueNumber}${urgencyTag}]`;
}

function buildReminderComment(issue, evalResult, meta, now) {
  const assignees = (issue.assignees?.nodes || []).map((a) => a.login);
  const assigneeMention = assignees.length
    ? assignees.map((l) => formatMention(l)).join(', ')
    : 'Chưa gán';
  const reviewerMention = formatMention(meta.reviewerLogin, meta.reviewerName);

  const urgencySubmit = meta.submitParsed ? formatRemaining(meta.submitParsed.utcMs, now.utcMs) : '';
  const urgencyDone = meta.doneParsed ? formatRemaining(meta.doneParsed.utcMs, now.utcMs) : '';
  const timeParts = [];
  if (meta.submitRaw && !/đã nộp/i.test(meta.submitRaw)) {
    timeParts.push(`Nộp: \`${meta.submitRaw}${urgencySubmit ? ` (${urgencySubmit})` : ''}\``);
  }
  const doneText = meta.doneParsed
    ? `${meta.doneParsed.display}${urgencyDone ? ` (${urgencyDone})` : ''}`
    : meta.doneRaw;
  if (doneText) timeParts.push(`Done: \`${doneText}\``);
  const deadlineSummary = timeParts.length ? ` — ${timeParts.join(' | ')}` : '';

  const prefix = buildPrefix(issue.number, evalResult.category, meta, now.utcMs);
  const marker = `<!-- studysync-reminder:${now.dateIso}:${now.slot} -->`;
  const lines = [
    marker,
    `**${prefix}** ${evalResult.headline}${deadlineSummary}`,
    `- ${assigneeMention}: ${evalResult.assigneeAction}`,
  ];
  if (reviewerMention !== 'Chưa gán') {
    lines.push(`- ${reviewerMention} *(Review)*: ${evalResult.reviewerAction}`);
  }
  return lines.join('\n');
}

function alreadyRemindedInSlot(issue, dateIso, slot) {
  const marker = `<!-- studysync-reminder:${dateIso}:${slot} -->`;
  return (issue.comments?.nodes || []).some((c) => (c.body || '').includes(marker));
}

function appendJobSummary(markdown) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;
  appendFileSync(summaryPath, markdown + '\n', 'utf8');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const [owner, name] = opts.repo.split('/');
  const token = resolveToken();
  const now = nowVietnam();

  const query = `
    query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        issues(first: 100, states: OPEN, orderBy: { field: CREATED_AT, direction: ASC }) {
          nodes {
            number
            title
            url
            body
            assignees(first: 5) { nodes { login } }
            milestone { title }
            blockedBy(first: 20) { nodes { number state title } }
            comments(last: 30) {
              nodes {
                author { login }
                body
                createdAt
              }
            }
          }
        }
        pullRequests(first: 60, states: [OPEN, MERGED], orderBy: { field: UPDATED_AT, direction: DESC }) {
          nodes {
            number
            title
            url
            body
            state
            createdAt
            reviewDecision
            author { login }
            closingIssuesReferences(first: 10) { nodes { number } }
            reviewRequests(first: 10) {
              nodes {
                requestedReviewer {
                  ... on User { login }
                }
              }
            }
            reviews(last: 20) {
              nodes {
                author { login }
                state
                body
                submittedAt
              }
            }
            comments(last: 20) {
              nodes {
                author { login }
                body
                createdAt
              }
            }
            commits(last: 1) {
              nodes {
                commit { committedDate }
              }
            }
          }
        }
      }
    }
  `;

  const data = await githubGraphql(token, query, { owner, name });
  const issues = data.repository.issues.nodes;
  const pullRequests = data.repository.pullRequests.nodes;

  const summaryRows = [];
  let remindedCount = 0;
  let skippedBlocked = 0;
  let skippedFuture = 0;
  let skippedAlreadySlot = 0;

  console.log(`Repo: ${opts.repo} | VN Time: ${now.slotLabel} (${now.dateIso} ${String(now.hour).padStart(2, '0')}:${String(now.minute).padStart(2, '0')})`);
  console.log(`Mode: ${opts.dryRun ? 'DRY-RUN' : 'LIVE COMMENT'} | Open Issues: ${issues.length} | Open/Merged PRs checked: ${pullRequests.length}\n`);

  for (const issue of issues) {
    if (opts.issueFilter && issue.number !== opts.issueFilter) continue;

    const meta = extractScheduleMeta(issue.body);
    const openBlockers = (issue.blockedBy?.nodes || []).filter((b) => b.state === 'OPEN');

    if (!opts.includeBlocked && openBlockers.length > 0 && !opts.issueFilter) {
      skippedBlocked += 1;
      summaryRows.push(`| #${issue.number} | Bỏ qua (đang bị chặn bởi ${openBlockers.map((b) => `#${b.number}`).join(', ')}) | — |`);
      continue;
    }

    const dueSoonOrStarted =
      !meta.startParsed ||
      meta.startParsed.dateIso <= now.dateIso ||
      (meta.doneParsed && meta.doneParsed.utcMs - now.utcMs <= 2 * DAY_MS);

    if (!dueSoonOrStarted && !opts.issueFilter) {
      skippedFuture += 1;
      summaryRows.push(`| #${issue.number} | Bỏ qua (chưa đến ngày bắt đầu ${meta.startParsed.display}) | — |`);
      continue;
    }

    if (!opts.force && alreadyRemindedInSlot(issue, now.dateIso, now.slot)) {
      skippedAlreadySlot += 1;
      summaryRows.push(`| #${issue.number} | Đã nhắc trong buổi ${now.slotLabel} | — |`);
      continue;
    }

    const linkedPRs = findLinkedPRs(issue.number, pullRequests);
    const evalResult = evaluateIssue(issue, linkedPRs, now, meta);
    const commentBody = buildReminderComment(issue, evalResult, meta, now);

    if (opts.dryRun) {
      console.log(`==================== [DRY-RUN] ISSUE #${issue.number} (${evalResult.category}) ====================`);
      console.log(commentBody);
      console.log('');
      remindedCount += 1;
      summaryRows.push(`| #${issue.number} | [DRY-RUN] ${evalResult.category} | ${(issue.assignees?.nodes || []).map((a) => a.login).join(', ')} / ${meta.reviewerLogin || '?'} |`);
    } else {
      await postIssueComment(token, opts.repo, issue.number, commentBody);
      console.log(`[COMMENTED] #${issue.number} (${evalResult.category})`);
      remindedCount += 1;
      summaryRows.push(`| #${issue.number} | Đã comment (${evalResult.category}) | ${(issue.assignees?.nodes || []).map((a) => a.login).join(', ')} / ${meta.reviewerLogin || '?'} |`);
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  console.log(
    `\nSummary: reminded=${remindedCount}, skippedBlocked=${skippedBlocked}, skippedFuture=${skippedFuture}, skippedAlreadyInSlot=${skippedAlreadySlot}`,
  );

  appendJobSummary([
    `## StudySync Daily Reminder — ${now.slotLabel} (${opts.dryRun ? 'DRY-RUN' : 'LIVE'})`,
    '',
    `- Reminded: **${remindedCount}** | Skipped (blocked): **${skippedBlocked}** | Skipped (future): **${skippedFuture}** | Already reminded this slot: **${skippedAlreadySlot}**`,
    '',
    '| Issue | Kết quả | Assignee / Reviewer |',
    '|---|---|---|',
    ...summaryRows,
  ].join('\n'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
