import axios from 'axios';
import { ProgrammingLanguage, Verdict } from '@prisma/client';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

export const JUDGE0_LANGUAGE_IDS: Record<ProgrammingLanguage, number> = {
  CPP: 54,    // C++ (GCC 9.2.0)
  JAVA: 62,   // Java (OpenJDK 13.0.1)
  PYTHON: 71, // Python (3.8.1)
};

export interface Judge0RunInput {
  sourceCode: string;
  language: ProgrammingLanguage;
  stdin?: string;
  cpuTimeLimitSec?: number;
  memoryLimitKb?: number;
}

export interface Judge0RunResult {
  verdict: Verdict;
  statusDescription: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  timeMs: number | null;
  memoryKb: number | null;
}

function encodeBase64(val: string): string {
  return Buffer.from(val, 'utf8').toString('base64');
}

function decodeBase64(val?: string | null): string {
  if (!val) return '';
  return Buffer.from(val, 'base64').toString('utf8');
}

export function normalizeOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trimEnd();
}

export function isJudge0Configured(): boolean {
  return Boolean(env.JUDGE0_API_URL && env.JUDGE0_API_URL.trim().length > 0);
}

function mapStatusToVerdict(statusId?: number): Verdict {
  if (statusId === 3) return 'ACCEPTED';
  if (statusId === 4) return 'WRONG_ANSWER';
  if (statusId === 5) return 'TIME_LIMIT_EXCEEDED';
  if (statusId === 6) return 'COMPILATION_ERROR';
  if (statusId && statusId >= 7 && statusId <= 12) return 'RUNTIME_ERROR';
  return 'INTERNAL_ERROR';
}

export async function executeWithJudge0(input: Judge0RunInput): Promise<Judge0RunResult> {
  if (!isJudge0Configured()) {
    throw new AppError(
      'Judge0 execution engine is not configured. Set JUDGE0_API_URL (and JUDGE0_API_KEY / JUDGE0_API_HOST for RapidAPI) in backend/.env.',
      503,
      'JUDGE0_NOT_CONFIGURED'
    );
  }

  const baseUrl = env.JUDGE0_API_URL.replace(/\/$/, '');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': 'CPVERSE/1.0',
  };
  if (env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = env.JUDGE0_API_KEY;
    headers['X-Auth-Token'] = env.JUDGE0_API_KEY;
  }
  if (env.JUDGE0_API_HOST) {
    headers['X-RapidAPI-Host'] = env.JUDGE0_API_HOST;
  }

  try {
    const createRes = await axios.post<{ token: string }>(
      `${baseUrl}/submissions?base64_encoded=true&wait=false`,
      {
        language_id: JUDGE0_LANGUAGE_IDS[input.language],
        source_code: encodeBase64(input.sourceCode),
        stdin: encodeBase64(input.stdin ?? ''),
        cpu_time_limit: input.cpuTimeLimitSec ?? 2.0,
        memory_limit: input.memoryLimitKb ?? 262144,
      },
      { headers, timeout: 10000 }
    );

    const token = createRes.data.token;
    if (!token) {
      throw new AppError('Judge0 did not return a submission token', 502, 'JUDGE0_ERROR');
    }

    const maxPolls = 20;
    for (let attempt = 0; attempt < maxPolls; attempt++) {
      const delayMs = attempt === 0 ? 350 : 750;
      await new Promise((r) => setTimeout(r, delayMs));

      const pollRes = await axios.get<{
        status?: { id?: number; description?: string };
        stdout?: string | null;
        stderr?: string | null;
        compile_output?: string | null;
        time?: string | null;
        memory?: number | null;
      }>(`${baseUrl}/submissions/${token}?base64_encoded=true`, {
        headers,
        timeout: 10000,
      });

      const statusId = pollRes.data.status?.id ?? 0;
      if (statusId > 2) {
        const stdout = decodeBase64(pollRes.data.stdout);
        const stderr = decodeBase64(pollRes.data.stderr);
        const compileOutput = decodeBase64(pollRes.data.compile_output);
        const timeSec = pollRes.data.time ? parseFloat(pollRes.data.time) : null;

        return {
          verdict: mapStatusToVerdict(statusId),
          statusDescription: pollRes.data.status?.description || 'Finished',
          stdout,
          stderr,
          compileOutput,
          timeMs: timeSec !== null && !Number.isNaN(timeSec) ? Math.round(timeSec * 1000) : null,
          memoryKb: pollRes.data.memory ?? null,
        };
      }
    }

    throw new AppError('Judge0 execution timed out while polling result', 504, 'JUDGE0_TIMEOUT');
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (axios.isAxiosError(err)) {
      throw new AppError(
        `Judge0 request failed: ${err.response?.statusText || err.message}`,
        502,
        'JUDGE0_ERROR'
      );
    }
    throw new AppError('Judge0 execution error', 502, 'JUDGE0_ERROR');
  }
}
