import { useEffect, useState } from 'preact/hooks';
import type { HarnessEvent } from '@harness/protocol';
import { useStore, refreshTimeline, relativeTime, selectSession, set } from '../store.js';

const SOURCES = ['betterstack', 'sentry', 'meticulous', 'harness', 'sdk'] as const;
const SEVERITIES = ['critical', 'warning', 'info'] as const;

function summarise(e: HarnessEvent): string {
  const p = e.payload as Record<string, unknown>;
  switch (e.type) {
    case 'incident.created':
      return `${String(p.monitorName ?? 'monitor')} — ${String(p.cause ?? '')}`;
    case 'issue.seen':
      return `${String(p.title ?? 'issue')} (${String(p.count ?? 0)} events)`;
    case 'testrun.finished':
      return `test run ${String(p.id ?? '')} ${String(p.status ?? '')} on ${String(p.branch ?? '')}`;
    case 'triage.result':
      return `classified as ${String(p.classification)} — ${String(p.summary ?? '').slice(0, 120)}`;
    case 'oncall.note':
      return `infrastructure note — ${String(p.summary ?? '').slice(0, 120)}`;
    case 'oncall.shadow.suppressed':
      return 'shadow mode: a draft pull request was suppressed';
    case 'oncall.fix.shadow':
      return `shadow mode: fix written, ${(p.files as unknown[] | undefined)?.length ?? 0} file(s), no pull request`;
    case 'oncall.fix.draft_pr':
      return 'draft pull request opened';
    case 'integration.tested':
      return `${String(p.id)} tested — ${String(p.detail ?? '')}`;
    case 'poller.error':
      return `${String(p.source)} poller failed: ${String(p.message ?? '')}`;
    case 'incident.deduped':
      return `repeat of ${String(p.monitorKey ?? '')} within the dedupe window, skipped`;
    case 'session.created':
      return `session started in ${String(p.project ?? '')}`;
    default:
      return JSON.stringify(p).slice(0, 140);
  }
}

export function Timeline() {
  const events = useStore((s) => s.timeline);
  const loaded = useStore((s) => s.timelineLoaded);
  const [sources, setSources] = useState<string[]>([]);
  const [severities, setSeverities] = useState<string[]>([]);

  useEffect(() => { void refreshTimeline(sources, severities); }, [sources.join(), severities.join()]);

  const toggle = (list: string[], v: string, setter: (x: string[]) => void) =>
    setter(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div class="pad wide" data-testid="timeline">
      <div class="filters">
        <span style="font-size:11px;color:var(--text-faint);text-transform:uppercase;letter-spacing:.06em">Source</span>
        {SOURCES.map((s) => (
          <button class={`f ${sources.includes(s) ? 'on' : ''}`} key={s}
                  data-testid={`filter-source-${s}`}
                  onClick={() => toggle(sources, s, setSources)}>{s}</button>
        ))}
        <span style="width:10px" />
        <span style="font-size:11px;color:var(--text-faint);text-transform:uppercase;letter-spacing:.06em">Severity</span>
        {SEVERITIES.map((s) => (
          <button class={`f ${severities.includes(s) ? 'on' : ''}`} key={s}
                  data-testid={`filter-sev-${s}`}
                  onClick={() => toggle(severities, s, setSeverities)}>{s}</button>
        ))}
        <span class="spacer" />
        <button class="btn sm ghost" onClick={() => void refreshTimeline(sources, severities)}>Refresh</button>
      </div>

      {events.length === 0 && !loaded ? (
        <div class="empty-state" data-testid="timeline-loading">
          <h3>Loading…</h3>
        </div>
      ) : events.length === 0 ? (
        <div class="empty-state" data-testid="timeline-empty">
          <h3>Nothing on the timeline yet</h3>
          <div>Connect a source, or set one to demo data, and events will land here.</div>
        </div>
      ) : (
        <table class="grid">
          <thead>
            <tr>
              <th style="width:90px">When</th>
              <th style="width:100px">Source</th>
              <th style="width:130px">Type</th>
              <th>What happened</th>
              <th style="width:70px" />
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} data-testid="timeline-row" data-type={e.type} data-source={e.source}>
                <td style="color:var(--text-faint);white-space:nowrap">{relativeTime(e.occurredAt)}</td>
                <td>
                  <span class="chip">{e.source}</span>
                  {e.demo ? <span class="chip demo" style="margin-left:4px">demo</span> : null}
                </td>
                <td>
                  {e.severity ? <span class={`pill ${e.severity}`}>{e.severity}</span> : null}
                  <div class="mono" style="font-size:11px;color:var(--text-dim);margin-top:2px">{e.type}</div>
                </td>
                <td>{summarise(e)}</td>
                <td style="white-space:nowrap">
                  {e.url ? <a href={e.url} target="_blank" rel="noreferrer">open</a> : null}
                  {e.sessionId ? (
                    <a href="#" style="margin-left:8px" onClick={(ev) => {
                      ev.preventDefault();
                      set({ view: 'sessions' });
                      void selectSession(e.sessionId);
                    }}>session</a>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
