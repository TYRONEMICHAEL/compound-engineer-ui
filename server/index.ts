import { Codex } from '@openai/codex-sdk';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const codex = new Codex();
const threads = new Map<string, ReturnType<Codex['startThread']>>();

type PhaseKey = 'plan' | 'build' | 'review' | 'feedback';
type TaskStatus = 'todo' | 'in_progress' | 'done' | 'blocked';
type Task = {
  id: string;
  title: string;
  status: TaskStatus;
  details?: string;
  dependsOn?: string[];
};
type Ticket = {
  id: string;
  project: string;
  status: string;
  updatedAt: string;
  title: string;
  summary?: string;
};

const linearTickets: Ticket[] = [
  {
    id: 'LIN-101',
    project: 'DEMO',
    status: 'PLAN',
    updatedAt: 'Today',
    title: 'To-do List App (Phase I)',
    summary: 'Draft a plan + tasks for a minimal to-do list app.'
  },
  {
    id: 'LIN-102',
    project: 'MCP',
    status: 'REVIEW',
    updatedAt: 'Yesterday',
    title: 'Agent Workflow: Plan → Build',
    summary: 'Show how plan output feeds into build prompts.'
  },
  {
    id: 'LIN-103',
    project: 'CORE',
    status: 'BUILD',
    updatedAt: 'Jan 31',
    title: 'Settings Panel Polish',
    summary: 'Refine settings UI layout and copy.'
  },
  {
    id: 'LIN-104',
    project: 'GROWTH',
    status: 'PLAN',
    updatedAt: 'Jan 29',
    title: 'Onboarding Checklist',
    summary: 'Plan a lightweight onboarding checklist.'
  }
];

const phasePolicies: Record<PhaseKey, string> = {
  plan: [
    'PHASE: PLAN',
    'Rules:',
    '- Provide a plan only. Do not propose or perform file edits.',
    '- Do not run commands or change the environment.',
    '- Ask clarifying questions if needed.',
    '',
    'Output format:',
    '- Write a Markdown plan.',
    '- End with a fenced JSON code block containing a top-level "tasks" array.',
    '- Each task: { "id", "title", "status", "details"?, "dependsOn"? }.',
    '- Status must be one of: todo, in_progress, done, blocked.'
  ].join('\n'),
  build: [
    'PHASE: BUILD',
    'Rules:',
    '- You may propose implementation steps and code changes.',
    '- Be explicit about files and changes.',
    '- Avoid unnecessary refactors.',
    '',
    'Output format:',
    '- Provide a short summary of what the script does.',
    '- Then output ONE runnable script in a fenced code block.',
    '- Use bash or javascript. Do not include multiple code blocks.',
    '- The script must be safe: no network calls, no destructive file operations.'
  ].join('\n'),
  review: [
    'PHASE: REVIEW',
    'Rules:',
    '- Provide a review only. Do not propose or perform file edits.',
    '- Call out risks, regressions, and missing tests.',
    '- Ask for clarification if something is ambiguous.',
    '',
    'Output format:',
    '- Use short bullet points under headings: Risks, Missing Tests, Constraints.'
  ].join('\n'),
  feedback: [
    'PHASE: FEEDBACK',
    'Rules:',
    '- Summarize outcomes and next steps.',
    '- Do not propose or perform file edits or run commands.',
    '',
    'Output format:',
    '- Provide a compact "Do / Don’t" list of constraints for future work.'
  ].join('\n')
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

const jsonResponse = (data: unknown, init: ResponseInit = {}) => {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders,
      ...init.headers
    }
  });
};

const errorResponse = (message: string, status = 400) => {
  return jsonResponse({ error: message }, { status });
};

const extractLastJsonBlock = (text: string) => {
  const regex = /```json\s*([\s\S]*?)\s*```/g;
  let match: RegExpExecArray | null = null;
  let lastMatch: RegExpExecArray | null = null;
  while ((match = regex.exec(text)) !== null) {
    lastMatch = match;
  }
  if (!lastMatch) return null;
  return {
    jsonText: lastMatch[1],
    start: lastMatch.index,
    end: lastMatch.index + lastMatch[0].length
  };
};

const extractLastCodeBlock = (text: string, allowed: string[]) => {
  const regex = /```([a-zA-Z0-9_-]+)?\s*([\s\S]*?)\s*```/g;
  let match: RegExpExecArray | null = null;
  let lastMatch: { language: string; code: string; start: number; end: number } | null = null;
  while ((match = regex.exec(text)) !== null) {
    const language = (match[1] || '').toLowerCase();
    if (!allowed.includes(language)) continue;
    lastMatch = {
      language,
      code: match[2],
      start: match.index,
      end: match.index + match[0].length
    };
  }
  return lastMatch;
};

const normalizeTasks = (value: unknown): Task[] | null => {
  if (!value || typeof value !== 'object') return null;
  const tasksValue = (value as { tasks?: unknown }).tasks;
  if (!Array.isArray(tasksValue)) return null;

  const allowedStatuses = new Set<TaskStatus>(['todo', 'in_progress', 'done', 'blocked']);
  const normalized: Task[] = [];
  let index = 1;

  for (const raw of tasksValue) {
    if (!raw || typeof raw !== 'object') continue;
    const task = raw as Partial<Task>;
    if (typeof task.title !== 'string' || task.title.trim() === '') continue;

    const status = typeof task.status === 'string' && allowedStatuses.has(task.status as TaskStatus)
      ? (task.status as TaskStatus)
      : 'todo';
    const id = typeof task.id === 'string' && task.id.trim() !== '' ? task.id : `T${index}`;

    const details = typeof task.details === 'string' ? task.details : undefined;
    const dependsOn = Array.isArray(task.dependsOn)
      ? task.dependsOn.filter((dep) => typeof dep === 'string')
      : undefined;

    normalized.push({
      id,
      title: task.title,
      status,
      ...(details ? { details } : {}),
      ...(dependsOn ? { dependsOn } : {})
    });

    index += 1;
  }

  return normalized;
};

const truncate = (text: string, max = 2500) => {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
};

const runScript = async (script: string, language: string) => {
  const safeScript = script.trim();
  if (safeScript.length === 0) {
    throw new Error('Script is empty.');
  }
  if (safeScript.length > 10000) {
    throw new Error('Script too large.');
  }

  const isBash = ['bash', 'sh'].includes(language);
  const extension = isBash ? 'sh' : 'js';
  const filename = path.join('/tmp', `codex-demo-${crypto.randomUUID()}.${extension}`);

  await fs.writeFile(filename, safeScript, 'utf8');

  const cmd = isBash ? ['bash', filename] : ['bun', filename];
  const proc = Bun.spawn({
    cmd,
    stdout: 'pipe',
    stderr: 'pipe'
  });

  const timeoutMs = 5000;
  const timeout = setTimeout(() => {
    proc.kill();
  }, timeoutMs);

  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text()
  ]);

  clearTimeout(timeout);

  try {
    await fs.unlink(filename);
  } catch {
    // ignore cleanup errors
  }

  return {
    stdout: stdout.trim(),
    stderr: stderr.trim()
  };
};

Bun.serve({
  port: 8787,
  fetch: async (request) => {
    const { pathname } = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (pathname === '/api/health') {
      return jsonResponse({ ok: true });
    }

    if (pathname === '/api/linear/tickets' && request.method === 'GET') {
      return jsonResponse({ tickets: linearTickets });
    }

    if (pathname === '/api/linear/sync' && request.method === 'POST') {
      let payload: { ticketId?: string; planMarkdown?: string; tasks?: Task[] };
      try {
        payload = await request.json();
      } catch {
        return errorResponse('Invalid JSON payload.');
      }
      if (!payload.ticketId || !payload.planMarkdown) {
        return errorResponse('ticketId and planMarkdown are required.');
      }
      console.log('Stub sync to Linear:', {
        ticketId: payload.ticketId,
        taskCount: Array.isArray(payload.tasks) ? payload.tasks.length : 0
      });
      return jsonResponse({ ok: true, ticketId: payload.ticketId });
    }

    if (pathname === '/api/run-script' && request.method === 'POST') {
      let payload: { script?: string; language?: string };
      try {
        payload = await request.json();
      } catch {
        return errorResponse('Invalid JSON payload.');
      }
      const script = payload.script?.toString() ?? '';
      const language = (payload.language ?? '').toString().toLowerCase();
      if (!script) return errorResponse('Script is required.');
      if (!['bash', 'sh', 'javascript', 'js', 'node'].includes(language)) {
        return errorResponse('Unsupported script language.');
      }

      try {
        const result = await runScript(script, language);
        return jsonResponse({ ok: true, ...result });
      } catch (error) {
        console.error('Script run failed:', error);
        return errorResponse('Script run failed.', 500);
      }
    }

    if (pathname === '/api/run' && request.method === 'POST') {
      let payload: {
        prompt?: string;
        threadId?: string;
        phase?: string;
        planContext?: { planMarkdown?: string; tasks?: Task[]; constraints?: string | null };
      };
      try {
        payload = await request.json();
      } catch {
        return errorResponse('Invalid JSON payload.');
      }

      const prompt = payload.prompt?.trim();
      if (!prompt) {
        return errorResponse('Prompt is required.');
      }

      const phaseRaw = payload.phase?.toLowerCase() ?? 'plan';
      if (!['plan', 'build', 'review', 'feedback'].includes(phaseRaw)) {
        return errorResponse('Invalid phase.');
      }
      const phase = phaseRaw as PhaseKey;
      let framedPrompt = `${phasePolicies[phase]}\n\nUser request:\n${prompt}`;
      if (phase === 'build' && payload.planContext?.planMarkdown) {
        const planMarkdown = truncate(payload.planContext.planMarkdown);
        const tasks = Array.isArray(payload.planContext.tasks) ? payload.planContext.tasks : [];
        const tasksJson = truncate(JSON.stringify({ tasks }, null, 2));
        const constraints = payload.planContext.constraints
          ? truncate(payload.planContext.constraints)
          : '';
        framedPrompt = `${phasePolicies[phase]}\n\nPlan context (from Phase I):\n${planMarkdown}\n\nTasks:\n${tasksJson}${
          constraints ? `\n\nConstraints:\n${constraints}` : ''
        }\n\nUser request:\n${prompt}`;
      }

      let threadId = payload.threadId;
      let thread = threadId ? threads.get(threadId) : undefined;

      if (!thread && threadId) {
        try {
          thread = codex.resumeThread(threadId);
          threads.set(threadId, thread);
        } catch {
          threadId = undefined;
        }
      }

      if (!thread) {
        threadId = crypto.randomUUID();
        thread = codex.startThread({
          skipGitRepoCheck: true
        });
        threads.set(threadId, thread);
      }

      try {
        const turn = await thread.run(framedPrompt);
        const rawResponse = typeof turn.finalResponse === 'string' ? turn.finalResponse : '';
        let responseText = rawResponse;
        let parsedTasks: Task[] | null = null;
        let script: string | null = null;
        let scriptLanguage: string | null = null;

        if (phase === 'plan') {
          const lastBlock = extractLastJsonBlock(rawResponse);
          if (lastBlock) {
            responseText = `${rawResponse.slice(0, lastBlock.start)}${rawResponse.slice(lastBlock.end)}`.trim();
            try {
              const parsed = JSON.parse(lastBlock.jsonText) as unknown;
              parsedTasks = normalizeTasks(parsed);
            } catch {
              parsedTasks = null;
            }
          }
        }

        if (phase === 'build') {
          const lastBlock = extractLastCodeBlock(rawResponse, ['bash', 'sh', 'javascript', 'js', 'node']);
          if (lastBlock) {
            responseText = `${rawResponse.slice(0, lastBlock.start)}${rawResponse.slice(lastBlock.end)}`.trim();
            script = lastBlock.code.trim();
            scriptLanguage = lastBlock.language;
          }
        }

        return jsonResponse({
          threadId,
          response: responseText,
          phase,
          ...(phase === 'plan' ? { tasks: parsedTasks } : {}),
          ...(phase === 'build' ? { script, scriptLanguage } : {})
        });
      } catch (error) {
        console.error('Codex run failed:', error);
        return errorResponse('Codex run failed. Check server logs.', 500);
      }
    }

    return errorResponse('Not found', 404);
  }
});

if (!process.env.CODEX_API_KEY) {
  console.warn('Missing CODEX_API_KEY. Create a .env file with your Codex API key.');
}

console.log('Codex server listening on http://localhost:8787');
