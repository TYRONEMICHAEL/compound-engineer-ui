import React, { useEffect, useMemo, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const customStyles = {
  root: {
    '--bg-color': '#273024',
    '--bg-lighter': '#2E392B',
    '--text-color': '#F0F2F0',
    '--text-muted': '#9CA899',
    '--border-color': 'rgba(240, 242, 240, 0.2)',
    '--accent-color': '#F0F2F0',
    '--radius-pill': '999px',
    '--radius-sm': '4px',
    '--space-xs': '4px',
    '--space-sm': '12px',
    '--space-md': '24px',
    '--space-lg': '32px',
    '--space-xl': '64px',
    '--font-family': "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    '--font-size-base': '14px',
    '--font-size-lg': '18px',
    '--font-size-xl': '24px'
  } as React.CSSProperties
};

type Ticket = {
  id: string;
  project: string;
  status: string;
  updatedAt: string;
  title: string;
  summary?: string;
};

type Message = {
  meta: 'SYSTEM' | 'YOU';
  content?: React.ReactNode;
  raw?: string;
};

type TaskStatus = 'todo' | 'in_progress' | 'done' | 'blocked';
type Task = {
  id: string;
  title: string;
  status: TaskStatus;
  details?: string;
  dependsOn?: string[];
};

type BuildScript = {
  language: string;
  code: string;
};

type BuildEvent = {
  id: string;
  label: string;
  status: 'pending' | 'done';
};

type PlanStatus = 'ready' | 'blocked';

type NavItemProps = {
  item: Ticket;
  isActive: boolean;
  onClick: () => void;
};

const NavItem = ({ item, isActive, onClick }: NavItemProps) => {
  return (
    <li
      className={`nav-item ${isActive ? 'active' : ''}`}
      onClick={onClick}
      style={{
        padding: 'var(--space-md)',
        borderBottom: '1px solid var(--border-color)',
        cursor: 'pointer',
        transition: 'background 0.2s',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-sm)',
        backgroundColor: isActive ? 'rgba(255,255,255,0.05)' : 'transparent'
      }}
      onMouseEnter={(e) => {
        if (!isActive) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.03)';
      }}
      onMouseLeave={(e) => {
        if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr auto',
          gap: 'var(--space-sm)'
        }}
      >
        <span
          style={{
            fontSize: '11px',
            fontWeight: 500,
            lineHeight: 1.4,
            color: 'var(--text-muted)'
          }}
        >
          {item.project} · {item.status}
        </span>
        <span
          style={{
            fontFamily: "'SF Mono', 'Monaco', monospace",
            fontSize: '12px',
            color: 'var(--text-muted)'
          }}
        >
          {item.updatedAt}
        </span>
      </div>
      <div
        style={{
          fontSize: '16px',
          lineHeight: 1.4
        }}
      >
        {item.title}
      </div>
    </li>
  );
};

type MessageBlockProps = {
  meta: string;
  content?: React.ReactNode;
  raw?: string;
  isUser: boolean;
};

const MessageBlock = ({ meta, content, raw }: MessageBlockProps) => {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '100px 1fr',
        gap: 'var(--space-md)',
        paddingBottom: 'var(--space-lg)',
        borderBottom: '1px solid rgba(255,255,255,0.05)'
      }}
    >
      <div
        style={{
          fontSize: '11px',
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          paddingTop: '4px'
        }}
      >
        {meta}
      </div>
      <div
        style={{
          fontSize: '15px',
          lineHeight: 1.6,
          color: '#E0E2E0'
        }}
      >
        {raw ? (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children }) => <p style={{ margin: '0 0 12px' }}>{children}</p>,
              ul: ({ children }) => <ul style={{ margin: '0 0 12px', paddingLeft: '20px' }}>{children}</ul>,
              ol: ({ children }) => <ol style={{ margin: '0 0 12px', paddingLeft: '20px' }}>{children}</ol>,
              li: ({ children }) => <li style={{ marginBottom: '6px' }}>{children}</li>,
              code: ({ children }) => (
                <code
                  style={{
                    fontFamily: "'SF Mono', 'Monaco', monospace",
                    background: 'rgba(0,0,0,0.2)',
                    padding: '2px 6px',
                    borderRadius: '4px'
                  }}
                >
                  {children}
                </code>
              )
            }}
          >
            {raw}
          </ReactMarkdown>
        ) : (
          content
        )}
      </div>
    </div>
  );
};

type WorkflowPhaseToggleProps = {
  phases: string[];
  activePhase: number;
  onPhaseChange: (index: number) => void;
  enabled?: boolean[];
};

const WorkflowPhaseToggle = ({ phases, activePhase, onPhaseChange, enabled }: WorkflowPhaseToggleProps) => {
  return (
    <div
      style={{
        display: 'flex',
        gap: '1px',
        background: 'var(--border-color)',
        padding: 0,
        borderRadius: 'var(--radius-pill)',
        overflow: 'hidden',
        border: '1px solid var(--border-color)'
      }}
    >
      {phases.map((phase, index) => {
        const isEnabled = enabled ? enabled[index] !== false : true;
        return (
          <div
            key={phase}
            onClick={() => {
              if (isEnabled) onPhaseChange(index);
            }}
            style={{
              background: activePhase === index ? 'var(--text-color)' : 'var(--bg-color)',
              padding: '8px 24px',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              cursor: isEnabled ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s',
              color: activePhase === index ? 'var(--bg-color)' : 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: activePhase === index ? 500 : 400,
              opacity: isEnabled ? 1 : 0.45
            }}
            onMouseEnter={(e) => {
              if (activePhase !== index && isEnabled) e.currentTarget.style.color = 'var(--text-color)';
            }}
            onMouseLeave={(e) => {
              if (activePhase !== index && isEnabled) e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            {phase}
          </div>
        );
      })}
    </div>
  );
};

const phases = ['1. Plan', '2. Build', '3. Review'];
const phaseKeys = ['plan', 'build', 'review'] as const;
type PhaseKey = (typeof phaseKeys)[number];
const phaseLabels: Record<PhaseKey, string> = {
  plan: 'Plan',
  build: 'Build',
  review: 'Review'
};

const createEmptyMessagesByPhase = (): Record<PhaseKey, Message[]> => ({
  plan: [],
  build: [],
  review: []
});

const extractPlanQuestions = (markdown: string): string[] => {
  const lines = markdown.split('\n');
  const questions: string[] = [];
  let inQuestions = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^#{1,6}\s*questions/i.test(line) || /^\*\*questions\*\*/i.test(line) || /^questions:/i.test(line)) {
      inQuestions = true;
      continue;
    }
    if (inQuestions) {
      if (/^#{1,6}\s+\w+/i.test(line)) break;
      if (line === '') continue;
      const trimmed = line.replace(/^\s*[-*]\s*/, '').trim();
      if (trimmed) questions.push(trimmed);
    }
  }

  return questions;
};

const Dashboard = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [activePhase, setActivePhase] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [messagesByTicket, setMessagesByTicket] = useState<Record<string, Record<PhaseKey, Message[]>>>({});
  const [threadIdsByTicket, setThreadIdsByTicket] = useState<Record<string, Partial<Record<PhaseKey, string>>>>({});
  const [planMarkdownByTicket, setPlanMarkdownByTicket] = useState<Record<string, string | null>>({});
  const [planTasksByTicket, setPlanTasksByTicket] = useState<Record<string, Task[]>>({});
  const [planStatusByTicket, setPlanStatusByTicket] = useState<Record<string, PlanStatus>>({});
  const [planQuestionsByTicket, setPlanQuestionsByTicket] = useState<Record<string, string[]>>({});
  const [planApprovedByTicket, setPlanApprovedByTicket] = useState<Record<string, boolean>>({});
  const [buildScriptByTicket, setBuildScriptByTicket] = useState<Record<string, BuildScript | null>>({});
  const [previousBuildScriptByTicket, setPreviousBuildScriptByTicket] = useState<Record<string, BuildScript | null>>(
    {}
  );
  const [buildSummaryByTicket, setBuildSummaryByTicket] = useState<Record<string, string>>({});
  const [buildOutputByTicket, setBuildOutputByTicket] = useState<Record<string, string>>({});
  const [buildEventsByTicket, setBuildEventsByTicket] = useState<Record<string, BuildEvent[]>>({});
  const [reviewNotesByTicket, setReviewNotesByTicket] = useState<Record<string, string | null>>({});
  const [reviewNoteByTicket, setReviewNoteByTicket] = useState<Record<string, string>>({});
  const [ticketClosedByTicket, setTicketClosedByTicket] = useState<Record<string, boolean>>({});
  const [isSending, setIsSending] = useState(false);
  const [sendingPhase, setSendingPhase] = useState<PhaseKey | null>(null);

  const activePhaseKey = phaseKeys[activePhase];
  const activeTicket = tickets.find((ticket) => ticket.id === activeTicketId) ?? null;
  const activeMessagesByPhase =
    (activeTicketId && messagesByTicket[activeTicketId]) || createEmptyMessagesByPhase();
  const messages = activeMessagesByPhase[activePhaseKey];
  const planMarkdown = activeTicketId ? planMarkdownByTicket[activeTicketId] ?? null : null;
  const planTasks = activeTicketId ? planTasksByTicket[activeTicketId] ?? [] : [];
  const planStatus = activeTicketId ? planStatusByTicket[activeTicketId] ?? 'blocked' : 'blocked';
  const planQuestions = activeTicketId ? planQuestionsByTicket[activeTicketId] ?? [] : [];
  const planApproved = activeTicketId ? planApprovedByTicket[activeTicketId] ?? false : false;
  const buildScript = activeTicketId ? buildScriptByTicket[activeTicketId] ?? null : null;
  const previousBuildScript = activeTicketId ? previousBuildScriptByTicket[activeTicketId] ?? null : null;
  const buildSummary = activeTicketId ? buildSummaryByTicket[activeTicketId] ?? '' : '';
  const buildOutput = activeTicketId ? buildOutputByTicket[activeTicketId] ?? '' : '';
  const buildEvents = activeTicketId ? buildEventsByTicket[activeTicketId] ?? [] : [];
  const reviewNotes = activeTicketId ? reviewNotesByTicket[activeTicketId] ?? null : null;
  const reviewNote = activeTicketId ? reviewNoteByTicket[activeTicketId] ?? '' : '';
  const isClosed = activeTicketId ? ticketClosedByTicket[activeTicketId] ?? false : false;

  const phaseEnabled: Record<PhaseKey, boolean> = {
    plan: true,
    build: !!planApproved && planStatus === 'ready',
    review: !!buildScript
  };
  const phaseEnabledList = phaseKeys.map((key) => phaseEnabled[key]);

  const canSend = useMemo(
    () =>
      inputValue.trim().length > 0 &&
      !isSending &&
      !!activeTicketId &&
      activePhaseKey === 'plan' &&
      phaseEnabled[phaseKeys[activePhase]] &&
      !isClosed,
    [inputValue, isSending, activeTicketId, activePhase, phaseEnabled, activePhaseKey, isClosed]
  );

  useEffect(() => {
    let isCancelled = false;
    const loadTickets = async () => {
      try {
        const response = await fetch('/api/linear/tickets');
        if (!response.ok) {
          throw new Error('Failed to load tickets');
        }
        const data = (await response.json()) as { tickets: Ticket[] };
        if (isCancelled) return;
        setTickets(data.tickets);
        setActiveTicketId((prev) => prev ?? data.tickets[0]?.id ?? null);
      } catch (error) {
        console.error(error);
      } finally {
        if (!isCancelled) setTicketsLoading(false);
      }
    };
    loadTickets();
    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeTicketId) return;
    setActivePhase(0);
    setMessagesByTicket((prev) => {
      if (prev[activeTicketId]) return prev;
      return { ...prev, [activeTicketId]: createEmptyMessagesByPhase() };
    });
    setThreadIdsByTicket((prev) => {
      if (prev[activeTicketId]) return prev;
      return { ...prev, [activeTicketId]: {} };
    });
    setBuildEventsByTicket((prev) => {
      if (prev[activeTicketId]) return prev;
      return { ...prev, [activeTicketId]: [] };
    });
    setPreviousBuildScriptByTicket((prev) => {
      if (prev[activeTicketId]) return prev;
      return { ...prev, [activeTicketId]: null };
    });
    setBuildSummaryByTicket((prev) => {
      if (prev[activeTicketId]) return prev;
      return { ...prev, [activeTicketId]: '' };
    });
    setPlanStatusByTicket((prev) => {
      if (prev[activeTicketId]) return prev;
      return { ...prev, [activeTicketId]: 'blocked' };
    });
    setPlanQuestionsByTicket((prev) => {
      if (prev[activeTicketId]) return prev;
      return { ...prev, [activeTicketId]: [] };
    });
    setReviewNoteByTicket((prev) => {
      if (prev[activeTicketId]) return prev;
      return { ...prev, [activeTicketId]: '' };
    });
    setTicketClosedByTicket((prev) => {
      if (prev[activeTicketId]) return prev;
      return { ...prev, [activeTicketId]: false };
    });
  }, [activeTicketId]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isSending || !activeTicketId || isClosed) return;

    const userText = inputValue.trim();
    const phaseKey = phaseKeys[activePhase];
    if (!phaseEnabled[phaseKey]) return;
    setMessagesByTicket((prev) => {
      const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
      return {
        ...prev,
        [activeTicketId]: {
          ...existing,
          [phaseKey]: [
            ...existing[phaseKey],
            {
              meta: 'YOU',
              raw: userText
            }
          ]
        }
      };
    });
    setInputValue('');
    setIsSending(true);
    setSendingPhase(phaseKey);

    try {
      const planContext =
        phaseKey === 'build' && planMarkdown
          ? {
              planMarkdown,
              tasks: planTasks
            }
          : undefined;

      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userText,
          threadId: threadIdsByTicket[activeTicketId]?.[phaseKey],
          phase: phaseKey,
          planContext
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Request failed: ${response.status} ${errorText}`);
      }

      const data = (await response.json()) as {
        threadId: string;
        response: string;
        tasks?: Task[] | null;
        script?: string | null;
        scriptLanguage?: string | null;
      };
      setThreadIdsByTicket((prev) => ({
        ...prev,
        [activeTicketId]: { ...(prev[activeTicketId] ?? {}), [phaseKey]: data.threadId }
      }));
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            [phaseKey]: [
              ...existing[phaseKey],
              {
                meta: 'SYSTEM',
                raw: data.response
              }
            ]
          }
        };
      });

      if (phaseKey === 'plan') {
        setPlanMarkdownByTicket((prev) => ({ ...prev, [activeTicketId]: data.response }));
        if (Array.isArray(data.tasks)) {
          setPlanTasksByTicket((prev) => ({ ...prev, [activeTicketId]: data.tasks ?? [] }));
        }
        const questions = extractPlanQuestions(data.response);
        setPlanQuestionsByTicket((prev) => ({ ...prev, [activeTicketId]: questions }));
        setPlanStatusByTicket((prev) => ({
          ...prev,
          [activeTicketId]: questions.length > 0 ? 'blocked' : 'ready'
        }));
        setPlanApprovedByTicket((prev) => ({ ...prev, [activeTicketId]: false }));
        setBuildScriptByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
        setPreviousBuildScriptByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
        setBuildSummaryByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
        setBuildOutputByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
        setBuildEventsByTicket((prev) => ({ ...prev, [activeTicketId]: [] }));
        setReviewNotesByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
        setReviewNoteByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
      }
      if (phaseKey === 'build' && data.script && data.scriptLanguage) {
        setBuildScriptByTicket((prev) => ({
          ...prev,
          [activeTicketId]: {
            language: data.scriptLanguage ?? 'bash',
            code: data.script
          }
        }));
      }
      if (phaseKey === 'review') {
        setReviewNotesByTicket((prev) => ({ ...prev, [activeTicketId]: data.response }));
      }
    } catch (error) {
      console.error(error);
      if (activeTicketId) {
        setBuildOutputByTicket((prev) => ({ ...prev, [activeTicketId]: 'Script run failed.' }));
      }
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            [phaseKey]: [
              ...existing[phaseKey],
              {
                meta: 'SYSTEM',
                raw: 'Something went wrong. Check the server logs and browser console.'
              }
            ]
          }
        };
      });
    } finally {
      if (activeTicketId) {
        markBuildEventsDone(activeTicketId);
      }
      setIsSending(false);
      setSendingPhase(null);
    }
  };

  const handleSyncToLinear = async () => {
    if (!activeTicketId || !planMarkdown) return;
    const phaseKey = activePhaseKey;
    try {
      const response = await fetch('/api/linear/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: activeTicketId,
          planMarkdown,
          tasks: planTasks
        })
      });
      if (!response.ok) throw new Error('Sync failed');
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            [phaseKey]: [
              ...existing[phaseKey],
              {
                meta: 'SYSTEM',
                raw: 'Plan synced to Linear (stub).'
              }
            ]
          }
        };
      });
    } catch (error) {
      console.error(error);
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            [phaseKey]: [
              ...existing[phaseKey],
              {
                meta: 'SYSTEM',
                raw: 'Failed to sync plan to Linear.'
              }
            ]
          }
        };
      });
    }
  };

  const handleApprovePlan = () => {
    if (!activeTicketId) return;
    if (planStatus !== 'ready') return;
    setPlanApprovedByTicket((prev) => ({ ...prev, [activeTicketId]: true }));
    setMessagesByTicket((prev) => {
      const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
      return {
        ...prev,
        [activeTicketId]: {
          ...existing,
          plan: [
            ...existing.plan,
            {
              meta: 'SYSTEM',
              raw: 'Plan approved. Build phase unlocked.'
            }
          ]
        }
      };
    });
    setActivePhase(1);
    handleGenerateBuild();
  };

  const handleReopenPlan = () => {
    if (!activeTicketId) return;
    setPlanApprovedByTicket((prev) => ({ ...prev, [activeTicketId]: false }));
    setPlanStatusByTicket((prev) => ({ ...prev, [activeTicketId]: 'blocked' }));
    setPlanQuestionsByTicket((prev) => ({ ...prev, [activeTicketId]: [] }));
    setBuildScriptByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
    setPreviousBuildScriptByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
    setBuildSummaryByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
    setBuildOutputByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
    setBuildEventsByTicket((prev) => ({ ...prev, [activeTicketId]: [] }));
    setReviewNotesByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
    setThreadIdsByTicket((prev) => ({
      ...prev,
      [activeTicketId]: { ...(prev[activeTicketId] ?? {}), build: undefined, review: undefined }
    }));
    setMessagesByTicket((prev) => {
      const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
      return {
        ...prev,
        [activeTicketId]: {
          ...existing,
          plan: [
            ...existing.plan,
            {
              meta: 'SYSTEM',
              raw: 'Plan reopened. Update the plan and re-approve to continue.'
            }
          ]
        }
      };
    });
    setActivePhase(0);
  };

  const appendBuildEvent = (ticketId: string, event: BuildEvent) => {
    setBuildEventsByTicket((prev) => ({
      ...prev,
      [ticketId]: [...(prev[ticketId] ?? []), event]
    }));
  };

  const markBuildEventsDone = (ticketId: string) => {
    setBuildEventsByTicket((prev) => ({
      ...prev,
      [ticketId]: (prev[ticketId] ?? []).map((event) => ({ ...event, status: 'done' }))
    }));
  };

  const handleGenerateBuild = async () => {
    if (!activeTicketId || !planMarkdown || isSending || isClosed) return;
    setIsSending(true);
    setSendingPhase('build');
    setBuildEventsByTicket((prev) => ({ ...prev, [activeTicketId]: [] }));
    setBuildOutputByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
    setReviewNotesByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
    setReviewNoteByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
    appendBuildEvent(activeTicketId, {
      id: crypto.randomUUID(),
      label: 'Build started',
      status: 'pending'
    });
    appendBuildEvent(activeTicketId, {
      id: crypto.randomUUID(),
      label: 'Generating script',
      status: 'pending'
    });

    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'Generate the build script for this plan.',
          threadId: threadIdsByTicket[activeTicketId]?.build,
          phase: 'build',
          planContext: {
            planMarkdown,
            tasks: planTasks
          }
        })
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Request failed: ${response.status} ${errorText}`);
      }
      const data = (await response.json()) as {
        threadId: string;
        response: string;
        script?: string | null;
        scriptLanguage?: string | null;
      };

      const existingScript = buildScriptByTicket[activeTicketId] ?? null;
      if (existingScript) {
        setPreviousBuildScriptByTicket((prev) => ({ ...prev, [activeTicketId]: existingScript }));
      }

      setThreadIdsByTicket((prev) => ({
        ...prev,
        [activeTicketId]: { ...(prev[activeTicketId] ?? {}), build: data.threadId }
      }));
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            build: [
              ...existing.build,
              {
                meta: 'SYSTEM',
                raw: data.response || 'Build draft generated.'
              }
            ]
          }
        };
      });

      setBuildSummaryByTicket((prev) => ({ ...prev, [activeTicketId]: data.response || '' }));
      if (data.script && data.scriptLanguage) {
        setBuildScriptByTicket((prev) => ({
          ...prev,
          [activeTicketId]: {
            language: data.scriptLanguage ?? 'bash',
            code: data.script
          }
        }));
      }
      appendBuildEvent(activeTicketId, {
        id: crypto.randomUUID(),
        label: 'Build complete',
        status: 'done'
      });
      markBuildEventsDone(activeTicketId);
    } catch (error) {
      console.error(error);
      appendBuildEvent(activeTicketId, {
        id: crypto.randomUUID(),
        label: 'Build failed',
        status: 'done'
      });
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            build: [
              ...existing.build,
              {
                meta: 'SYSTEM',
                raw: 'Build failed. Check server logs.'
              }
            ]
          }
        };
      });
    } finally {
      setIsSending(false);
      setSendingPhase(null);
    }
  };

  const handleGenerateReview = async () => {
    if (!activeTicketId || !buildScript || isSending || isClosed) return;
    setIsSending(true);
    setSendingPhase('review');
    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Review this build script and produce Risks, Missing Tests, and Constraints.\n\n\`\`\`\n${buildScript.code}\n\`\`\``,
          threadId: threadIdsByTicket[activeTicketId]?.review,
          phase: 'review'
        })
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Request failed: ${response.status} ${errorText}`);
      }
      const data = (await response.json()) as { threadId: string; response: string };
      setThreadIdsByTicket((prev) => ({
        ...prev,
        [activeTicketId]: { ...(prev[activeTicketId] ?? {}), review: data.threadId }
      }));
      setReviewNotesByTicket((prev) => ({ ...prev, [activeTicketId]: data.response }));
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            review: [
              ...existing.review,
              {
                meta: 'SYSTEM',
                raw: data.response
              }
            ]
          }
        };
      });
    } catch (error) {
      console.error(error);
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            review: [
              ...existing.review,
              {
                meta: 'SYSTEM',
                raw: 'Review failed. Check server logs.'
              }
            ]
          }
        };
      });
    } finally {
      setIsSending(false);
      setSendingPhase(null);
    }
  };

  useEffect(() => {
    if (activePhaseKey !== 'review') return;
    if (!activeTicketId || !buildScript) return;
    if (isClosed) return;
    if (reviewNotes) return;
    handleGenerateReview();
  }, [activePhaseKey, activeTicketId, buildScript, reviewNotes, isClosed]);

  const handleApplyReviewToPlan = async () => {
    if (!activeTicketId || !planMarkdown || isClosed) return;
    if (!reviewNotes && !reviewNote.trim()) return;

    setIsSending(true);
    setSendingPhase('plan');
    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Update the plan using the review findings and user feedback.\n\nCurrent plan:\n${planMarkdown}\n\nReview findings:\n${reviewNotes ?? 'None'}\n\nUser feedback:\n${reviewNote.trim() || 'None'}\n\nReturn an updated plan with tasks.`,
          threadId: threadIdsByTicket[activeTicketId]?.plan,
          phase: 'plan'
        })
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Request failed: ${response.status} ${errorText}`);
      }
      const data = (await response.json()) as { threadId: string; response: string; tasks?: Task[] | null };

      setThreadIdsByTicket((prev) => ({
        ...prev,
        [activeTicketId]: { ...(prev[activeTicketId] ?? {}), plan: data.threadId }
      }));
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            plan: [
              ...existing.plan,
              {
                meta: 'SYSTEM',
                raw: data.response
              }
            ]
          }
        };
      });
      setPlanMarkdownByTicket((prev) => ({ ...prev, [activeTicketId]: data.response }));
      if (Array.isArray(data.tasks)) {
        setPlanTasksByTicket((prev) => ({ ...prev, [activeTicketId]: data.tasks ?? [] }));
      }
      const questions = extractPlanQuestions(data.response);
      setPlanQuestionsByTicket((prev) => ({ ...prev, [activeTicketId]: questions }));
      setPlanStatusByTicket((prev) => ({
        ...prev,
        [activeTicketId]: questions.length > 0 ? 'blocked' : 'ready'
      }));
      setPlanApprovedByTicket((prev) => ({ ...prev, [activeTicketId]: false }));
      setBuildScriptByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
      setPreviousBuildScriptByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
      setBuildSummaryByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
      setBuildOutputByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
      setBuildEventsByTicket((prev) => ({ ...prev, [activeTicketId]: [] }));
      setReviewNotesByTicket((prev) => ({ ...prev, [activeTicketId]: null }));
      setReviewNoteByTicket((prev) => ({ ...prev, [activeTicketId]: '' }));
      setActivePhase(0);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSending(false);
      setSendingPhase(null);
    }
  };

  const handleCommitReview = () => {
    if (!activeTicketId) return;
    setTicketClosedByTicket((prev) => ({ ...prev, [activeTicketId]: true }));
    setMessagesByTicket((prev) => {
      const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
      return {
        ...prev,
        [activeTicketId]: {
          ...existing,
          review: [
            ...existing.review,
            {
              meta: 'SYSTEM',
              raw: 'Review committed. Ticket closed.'
            }
          ]
        }
      };
    });
  };
  const handleRunScript = async () => {
    if (!activeTicketId || !buildScript || isClosed) return;
    try {
      const response = await fetch('/api/run-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          script: buildScript.code,
          language: buildScript.language
        })
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Run failed');
      }
      const data = (await response.json()) as { ok: boolean; stdout?: string; stderr?: string };
      const output = [
        data.stdout ? `STDOUT:\n${data.stdout}` : '',
        data.stderr ? `STDERR:\n${data.stderr}` : ''
      ]
        .filter(Boolean)
        .join('\n\n');
      setBuildOutputByTicket((prev) => ({ ...prev, [activeTicketId]: output }));
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            build: [
              ...existing.build,
              {
                meta: 'SYSTEM',
                raw: output ? `\`\`\`\n${output}\n\`\`\`` : 'Script completed with no output.'
              }
            ]
          }
        };
      });
    } catch (error) {
      console.error(error);
      setMessagesByTicket((prev) => {
        const existing = prev[activeTicketId] ?? createEmptyMessagesByPhase();
        return {
          ...prev,
          [activeTicketId]: {
            ...existing,
            build: [
              ...existing.build,
              {
                meta: 'SYSTEM',
                raw: 'Script run failed. Check server logs.'
              }
            ]
          }
        };
      });
    }
  };

  const statusStyles: Record<TaskStatus, { label: string; color: string; background: string }> = {
    todo: { label: 'Todo', color: '#E6E8E6', background: 'rgba(230, 232, 230, 0.12)' },
    in_progress: { label: 'In Progress', color: '#F0F2F0', background: 'rgba(240, 242, 240, 0.2)' },
    done: { label: 'Done', color: '#273024', background: '#F0F2F0' },
    blocked: { label: 'Blocked', color: '#F0F2F0', background: 'rgba(239, 93, 93, 0.2)' }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (activePhaseKey === 'plan') {
        handleSendMessage();
      }
    }
  };

  return (
    <div
      style={{
        ...customStyles.root,
        display: 'grid',
        gridTemplateColumns: '320px 1fr',
        height: '100vh',
        backgroundColor: 'var(--bg-color)',
        color: 'var(--text-color)',
        fontFamily: 'var(--font-family)',
        fontSize: 'var(--font-size-base)',
        overflow: 'hidden'
      }}
    >
      <nav
        style={{
          backgroundColor: 'var(--bg-color)',
          borderRight: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto'
        }}
      >
        <div
          style={{
            padding: 'var(--space-md)',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span
            style={{
              fontSize: '11px',
              fontWeight: 500,
              lineHeight: 1.4,
              color: 'var(--text-muted)'
            }}
          >
            LINEAR MCP
          </span>
          <span
            style={{
              fontSize: '20px',
              letterSpacing: '-0.03em'
            }}
          >
            Connected
          </span>
        </div>

        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {ticketsLoading ? (
            <li style={{ padding: 'var(--space-md)', color: 'var(--text-muted)' }}>Loading tickets…</li>
          ) : tickets.length === 0 ? (
            <li style={{ padding: 'var(--space-md)', color: 'var(--text-muted)' }}>No tickets found.</li>
          ) : (
            tickets.map((ticket) => (
              <NavItem
                key={ticket.id}
                item={{
                  ...ticket,
                  status: ticketClosedByTicket[ticket.id] ? 'CLOSED' : ticket.status
                }}
                isActive={activeTicketId === ticket.id}
                onClick={() => setActiveTicketId(ticket.id)}
              />
            ))
          )}
        </ul>

        <div style={{ marginTop: 'auto', padding: '24px' }}>
          <button
            style={{
              width: '100%',
              background: 'transparent',
              border: '1px solid var(--border-color)',
              color: 'var(--text-color)',
              borderRadius: 'var(--radius-pill)',
              padding: '8px 20px',
              fontSize: '12px',
              cursor: 'not-allowed',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap',
              opacity: 0.6
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--text-color)')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
            disabled
          >
            New Ticket (Stub)
          </button>
        </div>
      </nav>

      <main
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          backgroundColor: 'var(--bg-color)',
          minHeight: 0
        }}
      >
        <header
          style={{
            padding: 'var(--space-md) var(--space-lg)',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 500,
                lineHeight: 1.4,
                color: 'var(--text-muted)',
                marginBottom: '4px'
              }}
            >
              ACTIVE TICKET
            </span>
            <span
              style={{
                fontSize: '16px',
                lineHeight: 1.4
              }}
            >
              {activeTicket?.title ?? 'Select a ticket'}
            </span>
          </div>

          <WorkflowPhaseToggle
            phases={phases}
            activePhase={activePhase}
            onPhaseChange={setActivePhase}
            enabled={phaseEnabledList}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 500,
                lineHeight: 1.4,
                color: 'var(--text-muted)',
                marginRight: '12px'
              }}
            >
              PROJECT: {activeTicket?.project ?? '—'}
            </span>
            {isClosed ? (
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: 'var(--text-color)',
                  color: 'var(--bg-color)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}
              >
                Closed
              </span>
            ) : null}
            {activePhaseKey !== 'plan' && activeTicketId && !isClosed ? (
              <button
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-color)',
                  borderRadius: 'var(--radius-pill)',
                  padding: '8px 16px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--text-color)')}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
                onClick={handleReopenPlan}
              >
                Reopen Plan
              </button>
            ) : null}
            <button
              style={{
                background: 'transparent',
                border: '1px solid var(--border-color)',
                color: 'var(--text-color)',
                borderRadius: 'var(--radius-pill)',
                padding: '8px 20px',
                fontSize: '12px',
                cursor: planMarkdown ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap',
                opacity: planMarkdown ? 1 : 0.6
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--text-color)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
              onClick={handleSyncToLinear}
              disabled={!planMarkdown}
            >
              {planMarkdown ? 'Sync Plan to Linear' : 'Sync Plan (No Plan)'}
            </button>
          </div>
        </header>

        <div
          style={{
            flexGrow: 1,
            minHeight: 0,
            height: '100%',
            overflow: 'hidden',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 320px',
            gap: 'var(--space-lg)',
            padding: 'var(--space-lg)'
          }}
        >
          <div style={{ overflowY: 'auto', minHeight: 0, height: '100%' }}>
            <div
              style={{
                maxWidth: '900px',
                margin: '0 auto',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-lg)',
                paddingBottom: 'var(--space-lg)'
              }}
            >
              {!activeTicketId ? (
                <MessageBlock meta="SYSTEM" raw="Select a ticket from the Linear list to start." isUser={false} />
              ) : activePhaseKey === 'plan' ? (
                <>
                  {isClosed ? (
                    <div
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        padding: '12px 16px',
                        background: 'rgba(0,0,0,0.15)',
                        fontSize: '13px',
                        color: 'var(--text-muted)'
                      }}
                    >
                      Ticket closed. Plan is read-only.
                    </div>
                  ) : null}
                  {planTasks.length > 0 && !planApproved && planStatus === 'ready' ? (
                    <div
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        padding: '12px 16px',
                        background: 'rgba(0,0,0,0.15)',
                        fontSize: '13px',
                        color: 'var(--text-muted)'
                      }}
                    >
                      Plan looks ready. Approve the plan to unlock Build.
                    </div>
                  ) : null}
                  {messages.length === 0 ? (
                    <MessageBlock meta="SYSTEM" raw="Start a new plan by sending a prompt." isUser={false} />
                  ) : (
                    messages.map((message, index) => (
                      <MessageBlock
                        key={`${message.meta}-${index}`}
                        meta={message.meta}
                        content={message.content}
                        raw={message.raw}
                        isUser={message.meta === 'YOU'}
                      />
                    ))
                  )}
                  {isSending && sendingPhase === 'plan' ? (
                    <MessageBlock meta="SYSTEM" raw="Thinking…" isUser={false} />
                  ) : null}
                </>
              ) : activePhaseKey === 'build' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>BUILD WORKSPACE</div>
                      <div style={{ fontSize: '18px' }}>Build Draft</div>
                    </div>
                    <button
                      onClick={handleGenerateBuild}
                      disabled={!planApproved || isSending || isClosed}
                      style={{
                        background: 'transparent',
                        color: 'var(--text-color)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-pill)',
                        padding: '6px 14px',
                        fontSize: '11px',
                        cursor: planApproved && !isSending && !isClosed ? 'pointer' : 'not-allowed',
                        opacity: planApproved && !isSending && !isClosed ? 1 : 0.5
                      }}
                    >
                      {isSending && sendingPhase === 'build'
                        ? 'Building…'
                        : buildScript
                        ? 'Rebuild'
                        : 'Generate Build Draft'}
                    </button>
                  </div>

                  {isClosed ? (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Ticket is closed. Reopen the plan to make changes.
                    </div>
                  ) : null}

                  {!planApproved ? (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Approve the plan to unlock Build.
                    </div>
                  ) : null}

                  {buildSummary ? (
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{buildSummary}</div>
                  ) : (
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      Build output will appear here once generated.
                    </div>
                  )}

                  {buildEvents.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {buildEvents.map((event) => (
                        <div
                          key={event.id}
                          style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: '6px' }}
                        >
                          <span
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '999px',
                              background: event.status === 'done' ? 'var(--text-color)' : 'var(--text-muted)',
                              marginTop: '6px'
                            }}
                          />
                          {event.label}
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                      Script Draft
                    </div>
                    {buildScript ? (
                      <pre
                        style={{
                          whiteSpace: 'pre-wrap',
                          fontSize: '12px',
                          background: 'rgba(0,0,0,0.2)',
                          padding: '12px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)'
                        }}
                      >
                        {buildScript.code}
                      </pre>
                    ) : (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        No build draft yet.
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <button
                      onClick={handleRunScript}
                      disabled={!buildScript || isClosed}
                      style={{
                        background: 'var(--text-color)',
                        color: 'var(--bg-color)',
                        border: '1px solid var(--text-color)',
                        borderRadius: 'var(--radius-pill)',
                        padding: '6px 14px',
                        fontSize: '11px',
                        cursor: buildScript && !isClosed ? 'pointer' : 'not-allowed',
                        opacity: buildScript && !isClosed ? 1 : 0.5
                      }}
                    >
                      Run Script
                    </button>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Output appears below after execution.
                    </span>
                  </div>

                  {buildOutput ? (
                    <pre
                      style={{
                        whiteSpace: 'pre-wrap',
                        fontSize: '12px',
                        background: 'rgba(0,0,0,0.2)',
                        padding: '12px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      {buildOutput}
                    </pre>
                  ) : null}
                </div>
              ) : activePhaseKey === 'review' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>REVIEW WORKSPACE</div>
                      <div style={{ fontSize: '18px' }}>Build Review</div>
                    </div>
                    <button
                      onClick={handleGenerateReview}
                      disabled={!buildScript || isSending || isClosed}
                      style={{
                        background: 'transparent',
                        color: 'var(--text-color)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-pill)',
                        padding: '6px 14px',
                        fontSize: '11px',
                        cursor: buildScript && !isSending && !isClosed ? 'pointer' : 'not-allowed',
                        opacity: buildScript && !isSending && !isClosed ? 1 : 0.5
                      }}
                    >
                      {isSending && sendingPhase === 'review' ? 'Reviewing…' : 'Generate Review'}
                    </button>
                  </div>

                  {isClosed ? (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Ticket is closed. Reopen the plan to continue.
                    </div>
                  ) : null}

                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Diff</div>
                    {previousBuildScript && buildScript ? (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '12px'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                            Previous
                          </div>
                          <pre
                            style={{
                              whiteSpace: 'pre-wrap',
                              fontSize: '11px',
                              background: 'rgba(0,0,0,0.2)',
                              padding: '10px',
                              borderRadius: '6px',
                              border: '1px solid var(--border-color)',
                              maxHeight: '240px',
                              overflow: 'auto'
                            }}
                          >
                            {previousBuildScript.code}
                          </pre>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                            Current
                          </div>
                          <pre
                            style={{
                              whiteSpace: 'pre-wrap',
                              fontSize: '11px',
                              background: 'rgba(0,0,0,0.2)',
                              padding: '10px',
                              borderRadius: '6px',
                              border: '1px solid var(--border-color)',
                              maxHeight: '240px',
                              overflow: 'auto'
                            }}
                          >
                            {buildScript.code}
                          </pre>
                        </div>
                      </div>
                    ) : buildScript ? (
                      <pre
                        style={{
                          whiteSpace: 'pre-wrap',
                          fontSize: '11px',
                          background: 'rgba(0,0,0,0.2)',
                          padding: '10px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)'
                        }}
                      >
                        {buildScript.code}
                      </pre>
                    ) : (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        No build script available yet.
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                      Review Notes
                    </div>
                    {reviewNotes ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          p: ({ children }) => <p style={{ margin: '0 0 8px' }}>{children}</p>,
                          ul: ({ children }) => <ul style={{ margin: '0 0 8px', paddingLeft: '18px' }}>{children}</ul>,
                          li: ({ children }) => <li style={{ marginBottom: '4px' }}>{children}</li>
                        }}
                      >
                        {reviewNotes}
                      </ReactMarkdown>
                    ) : (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Generate a review to populate findings.
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                      Your Note
                    </div>
                    <textarea
                      value={reviewNote}
                      onChange={(e) =>
                        activeTicketId
                          ? setReviewNoteByTicket((prev) => ({
                              ...prev,
                              [activeTicketId]: e.target.value
                            }))
                          : undefined
                      }
                      placeholder="Add your note to refine the plan..."
                      style={{
                        width: '100%',
                        minHeight: '90px',
                        background: 'transparent',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        padding: '10px',
                        color: 'var(--text-color)',
                        fontFamily: 'var(--font-family)',
                        fontSize: '12px',
                        resize: 'vertical'
                      }}
                    />
                    <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                      <button
                        onClick={handleApplyReviewToPlan}
                        disabled={(!reviewNotes && !reviewNote.trim()) || isClosed}
                        style={{
                          background: 'var(--text-color)',
                          color: 'var(--bg-color)',
                          border: '1px solid var(--text-color)',
                          borderRadius: 'var(--radius-pill)',
                          padding: '6px 14px',
                          fontSize: '11px',
                          cursor: (reviewNotes || reviewNote.trim()) && !isClosed ? 'pointer' : 'not-allowed',
                          opacity: (reviewNotes || reviewNote.trim()) && !isClosed ? 1 : 0.6
                        }}
                      >
                        Apply Review to Plan
                      </button>
                      <button
                        onClick={handleCommitReview}
                        disabled={!reviewNotes || isClosed}
                        style={{
                          background: 'transparent',
                          color: 'var(--text-color)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-pill)',
                          padding: '6px 14px',
                          fontSize: '11px',
                          cursor: reviewNotes && !isClosed ? 'pointer' : 'not-allowed',
                          opacity: reviewNotes && !isClosed ? 1 : 0.6
                        }}
                      >
                        Commit Review
                      </button>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Sends review + note back into Plan.
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Select a phase to continue.
                </div>
              )}
            </div>
          </div>

          <aside
            style={{
              borderLeft: '1px solid var(--border-color)',
              paddingLeft: 'var(--space-lg)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-md)',
              overflowY: 'auto',
              minHeight: 0
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Plan Tasks
              </span>
              <span style={{ fontSize: '16px' }}>Phase I Tasks</span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {activeTicket ? `${activeTicket.id} · ${activeTicket.project}` : 'No ticket selected'}
              </span>
            </div>

            {isClosed ? (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Ticket closed. Viewing only.
              </div>
            ) : null}

            {planTasks.length > 0 && !planApproved ? (
              <button
                onClick={handleApprovePlan}
                disabled={planStatus !== 'ready' || isClosed}
                style={{
                  alignSelf: 'flex-start',
                  background: 'var(--text-color)',
                  color: 'var(--bg-color)',
                  border: '1px solid var(--text-color)',
                  borderRadius: 'var(--radius-pill)',
                  padding: '6px 14px',
                  fontSize: '11px',
                  cursor: planStatus === 'ready' && !isClosed ? 'pointer' : 'not-allowed',
                  opacity: planStatus === 'ready' && !isClosed ? 1 : 0.6
                }}
              >
                {isClosed ? 'Ticket Closed' : planStatus === 'ready' ? 'Approve Plan' : 'Plan Blocked'}
              </button>
            ) : null}
            {planApproved ? (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Plan approved ✓</div>
            ) : null}
            {planStatus === 'blocked' && planQuestions.length > 0 ? (
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  padding: '10px',
                  background: 'rgba(0,0,0,0.2)'
                }}
              >
                <div style={{ fontSize: '11px', textTransform: 'uppercase', marginBottom: '6px' }}>
                  Plan Blocked: Questions
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px' }}>
                  {planQuestions.map((question, index) => (
                    <li key={`${question}-${index}`} style={{ marginBottom: '4px' }}>
                      {question}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {planTasks.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                No tasks yet. Generate a plan in Phase 1.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {planTasks.slice(0, 15).map((task) => (
                  <div
                    key={task.id}
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      background: 'rgba(0,0,0,0.15)',
                      opacity: planStatus === 'blocked' || isClosed ? 0.5 : 1
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{task.id}</span>
                      <span
                        style={{
                          fontSize: '11px',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          color: statusStyles[task.status].color,
                          background: statusStyles[task.status].background,
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em'
                        }}
                      >
                        {statusStyles[task.status].label}
                      </span>
                    </div>
                    <div style={{ fontSize: '14px' }}>{task.title}</div>
                    {task.details ? (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{task.details}</div>
                    ) : null}
                  </div>
                ))}
                {planTasks.length > 15 ? (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    +{planTasks.length - 15} more
                  </div>
                ) : null}
              </div>
            )}

            <div style={{ height: '1px', background: 'var(--border-color)', margin: '8px 0' }} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Workflow Status
              </span>
              {[
                {
                  label: 'Plan',
                  done: planApproved,
                  hint: planApproved ? 'Approved' : planStatus === 'blocked' ? 'Blocked' : 'Ready'
                },
                { label: 'Build', done: !!buildScript, hint: buildScript ? 'Draft ready' : 'Not built' },
                { label: 'Review', done: !!reviewNotes, hint: reviewNotes ? 'Review complete' : 'Not reviewed' },
                { label: 'Status', done: isClosed, hint: isClosed ? 'Closed' : 'Open' }
              ].map((row) => (
                <div
                  key={row.label}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
                >
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{row.label}</span>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: row.done ? 'var(--text-color)' : 'rgba(240, 242, 240, 0.12)',
                      color: row.done ? 'var(--bg-color)' : 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em'
                    }}
                  >
                    {row.hint}
                  </span>
                </div>
              ))}
              {buildOutput ? (
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Last run output captured.
                </div>
              ) : null}
            </div>
          </aside>
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border-color)',
            padding: 'var(--space-md) var(--space-lg)',
            display: 'flex',
            justifyContent: 'center',
            background: 'var(--bg-color)'
          }}
        >
          {activePhaseKey === 'plan' ? (
            <div
              style={{
                maxWidth: '900px',
                width: '100%',
                position: 'relative',
                display: 'flex',
                gap: 'var(--space-sm)'
              }}
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  activeTicketId
                    ? `(${phaseLabels[activePhaseKey]}) Send a message or proceed to the next phase...`
                    : 'Select a ticket to start planning...'
                }
                disabled={!activeTicketId || isClosed}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-pill)',
                  padding: '12px 24px',
                  color: 'var(--text-color)',
                  fontFamily: 'var(--font-family)',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--text-color)')}
                onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
              />
              <button
                onClick={handleSendMessage}
                disabled={!canSend}
                style={{
                  position: 'absolute',
                  right: '6px',
                  top: '6px',
                  padding: '6px 16px',
                  background: 'var(--text-color)',
                  color: 'var(--bg-color)',
                  border: '1px solid var(--text-color)',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '12px',
                  cursor: canSend ? 'pointer' : 'not-allowed',
                  transition: 'all 0.2s',
                  whiteSpace: 'nowrap',
                  opacity: canSend ? 1 : 0.6
                }}
              >
                {isSending ? 'Sending' : 'Send'}
              </button>
            </div>
          ) : (
            <div
              style={{
                maxWidth: '900px',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                justifyContent: 'space-between'
              }}
            >
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {activePhaseKey === 'build'
                  ? 'Build actions are available in the workspace.'
                  : 'Review actions are available in the workspace.'}
              </span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

const App = () => {
  return (
    <Router basename="/">
      <Routes>
        <Route path="/" element={<Dashboard />} />
      </Routes>
    </Router>
  );
};

export default App;
