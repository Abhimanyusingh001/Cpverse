import React, { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { useQuery } from '@tanstack/react-query';
import {
  Play,
  Send,
  RotateCcw,
  Maximize2,
  Minimize2,
  Terminal,
  AlertTriangle,
  CheckCircle2,
  Clock,
  History,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Input';

export type LanguageCode = 'CPP' | 'JAVA' | 'PYTHON';

export interface SampleCase {
  id: string;
  input: string;
  expectedOutput: string;
  explanation?: string | null;
}

export interface SubmissionRecord {
  id: string;
  language: LanguageCode;
  verdict: string;
  passedCases: number;
  totalCases: number;
  executionMs: number | null;
  isVerified: boolean;
  xpAwarded: number;
  createdAt: string;
  sourceCode: string;
}

const DEFAULT_TEMPLATES: Record<LanguageCode, string> = {
  CPP: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    
    // Write your solution here
    return 0;
}
`,
  JAVA: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        Scanner sc = new Scanner(System.in);
        // Write your solution here
    }
}
`,
  PYTHON: `import sys

def solve():
    data = sys.stdin.read().split()
    # Write your solution here
    pass

if __name__ == "__main__":
    solve()
`,
};

const MONACO_LANG_MAP: Record<LanguageCode, string> = {
  CPP: 'cpp',
  JAVA: 'java',
  PYTHON: 'python',
};

interface CodeWorkspaceProps {
  storageKey: string;
  problemId?: string;
  isOwnedProblem?: boolean;
  starterCodes?: Partial<Record<LanguageCode, string>>;
  sampleCases?: SampleCase[];
  submissions?: SubmissionRecord[];
  onSubmitCustom?: (payload: { language: LanguageCode; sourceCode: string }) => Promise<unknown>;
  onSubmissionSuccess?: () => void;
}

export function CodeWorkspace({
  storageKey,
  problemId,
  isOwnedProblem = false,
  starterCodes,
  sampleCases = [],
  submissions = [],
  onSubmitCustom,
  onSubmissionSuccess,
}: CodeWorkspaceProps) {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const { theme } = useTheme();

  const [language, setLanguage] = useState<LanguageCode>('CPP');
  const [editorTheme, setEditorTheme] = useState<'vs-dark' | 'light'>(
    theme === 'dark' ? 'vs-dark' : 'light'
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [editorHeightPct, setEditorHeightPct] = useState(62);
  const [consoleTab, setConsoleTab] = useState<'input' | 'samples' | 'output' | 'history'>(
    sampleCases.length > 0 ? 'samples' : 'input'
  );
  const [customInput, setCustomInput] = useState(sampleCases[0]?.input || '');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runResult, setRunResult] = useState<{
    verdict?: string;
    statusDescription?: string;
    stdout?: string;
    stderr?: string;
    compileOutput?: string;
    timeMs?: number | null;
    memoryKb?: number | null;
    passedCases?: number;
    totalCases?: number;
    xpAwarded?: number;
    failedCaseSummary?: {
      caseNumber: number;
      isHidden: boolean;
      input?: string;
      expectedOutput?: string;
      actualOutput?: string;
    };
    errorNotice?: string;
  } | null>(null);

  const { data: ideStatus } = useQuery({
    queryKey: ['ide-status'],
    queryFn: async () =>
      (
        await api.get<{ judge0Configured: boolean; setupGuide: string }>('/ide/status')
      ).data,
  });

  const getInitialCode = (lang: LanguageCode) => {
    const saved = localStorage.getItem(`cpverse_code_${storageKey}_${lang}`);
    if (saved !== null) return saved;
    const starter = starterCodes?.[lang];
    return starter && starter.trim().length > 0 ? starter : DEFAULT_TEMPLATES[lang];
  };

  const [code, setCode] = useState<string>(() => getInitialCode('CPP'));

  useEffect(() => {
    setCode(getInitialCode(language));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, storageKey]);

  useEffect(() => {
    if (sampleCases.length > 0 && !customInput) {
      setCustomInput(sampleCases[0].input);
    }
  }, [sampleCases, customInput]);

  function handleCodeChange(value: string | undefined) {
    const next = value ?? '';
    setCode(next);
    localStorage.setItem(`cpverse_code_${storageKey}_${language}`, next);
  }

  function resetToTemplate() {
    const starter = starterCodes?.[language];
    const template = starter && starter.trim().length > 0 ? starter : DEFAULT_TEMPLATES[language];
    setCode(template);
    localStorage.setItem(`cpverse_code_${storageKey}_${language}`, template);
    toast({ title: 'Reset code to starter template', tone: 'info' });
  }

  async function handleRun() {
    if (!user) {
      toast({ title: 'Sign in required to execute code', tone: 'error' });
      return;
    }
    setRunning(true);
    setConsoleTab('output');
    setRunResult(null);
    try {
      const res = await api.post<{
        result: {
          verdict: string;
          statusDescription: string;
          stdout: string;
          stderr: string;
          compileOutput: string;
          timeMs: number | null;
          memoryKb: number | null;
        };
      }>('/ide/run', {
        language,
        sourceCode: code,
        stdin: customInput,
      });
      setRunResult(res.data.result);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Execution failed');
      setRunResult({ errorNotice: msg });
      toast({ title: 'Execution unavailable', description: msg, tone: 'error' });
    } finally {
      setRunning(false);
    }
  }

  async function handleSubmit() {
    if (!user) {
      toast({ title: 'Sign in required to submit', tone: 'error' });
      return;
    }
    setSubmitting(true);
    setConsoleTab('output');
    setRunResult(null);
    try {
      if (onSubmitCustom) {
        const customRes = (await onSubmitCustom({ language, sourceCode: code })) as {
          submission?: typeof runResult;
        };
        if (customRes?.submission) setRunResult(customRes.submission);
        onSubmissionSuccess?.();
        return;
      }

      if (!problemId) return;
      const res = await api.post<{ result: NonNullable<typeof runResult> }>('/ide/submit', {
        problemId,
        language,
        sourceCode: code,
      });
      setRunResult(res.data.result);
      if (res.data.result.verdict === 'ACCEPTED') {
        toast({
          title: 'Accepted!',
          description: res.data.result.xpAwarded
            ? `All ${res.data.result.totalCases} test cases passed (+${res.data.result.xpAwarded} XP)`
            : `All ${res.data.result.totalCases} test cases passed!`,
          tone: 'success',
        });
      } else {
        toast({
          title: `Verdict: ${res.data.result.verdict}`,
          tone: 'error',
        });
      }
      await refreshUser();
      onSubmissionSuccess?.();
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Submission failed');
      setRunResult({ errorNotice: msg });
      toast({ title: 'Submission error', description: msg, tone: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`flex flex-col rounded-lg border border-cosmic-border bg-cosmic-surface overflow-hidden ${
        fullscreen ? 'fixed inset-3 z-50 shadow-2xl' : 'h-[650px]'
      }`}
    >
      {/* Toolbar */}
      <div className="px-4 py-2.5 border-b border-cosmic-border bg-cosmic-surface-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="h-8 rounded-lg border border-cosmic-border bg-cosmic-bg px-2.5 text-xs font-mono font-semibold text-cosmic-cyan"
          >
            <option value="CPP">C++ (GCC)</option>
            <option value="JAVA">Java (OpenJDK)</option>
            <option value="PYTHON">Python 3</option>
          </select>

          <select
            value={editorTheme}
            onChange={(e) => setEditorTheme(e.target.value as 'vs-dark' | 'light')}
            className="h-8 rounded-lg border border-cosmic-border bg-cosmic-bg px-2.5 text-xs text-cosmic-muted"
          >
            <option value="vs-dark">Cosmic Dark</option>
            <option value="light">Light Theme</option>
          </select>

          <Button size="sm" variant="ghost" onClick={resetToTemplate} title="Reset to template">
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setEditorHeightPct((p) => (p === 62 ? 78 : 62))}
            title="Toggle editor height"
          >
            <span className="text-[11px] font-mono">{editorHeightPct}%</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRun}
            disabled={running || submitting}
            title="Run with custom input (Ctrl/Cmd + Enter)"
          >
            <Play className="w-3.5 h-3.5 text-cosmic-cyan" />
            {running ? 'Running...' : 'Run'}
          </Button>

          {(isOwnedProblem || onSubmitCustom) && (
            <Button
              size="sm"
              variant="primary"
              onClick={handleSubmit}
              disabled={running || submitting}
              title="Judge against all test cases (Ctrl/Cmd + Shift + Enter)"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Judging...' : 'Submit'}
            </Button>
          )}

          <Button
            size="icon"
            variant="ghost"
            onClick={() => setFullscreen((v) => !v)}
            title="Toggle fullscreen"
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Judge0 Configuration Banner if not configured */}
      {ideStatus && !ideStatus.judge0Configured && (
        <div className="px-4 py-2 bg-cosmic-gold/10 border-b border-cosmic-gold/30 flex items-center gap-2 text-xs text-cosmic-gold">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong>Judge0 Setup Required:</strong> {ideStatus.setupGuide} Execution is never faked.
          </span>
        </div>
      )}

      {/* Monaco Editor Pane */}
      <div style={{ height: `${editorHeightPct}%` }} className="min-h-[220px] border-b border-cosmic-border">
        <Editor
          height="100%"
          language={MONACO_LANG_MAP[language]}
          theme={editorTheme}
          value={code}
          onChange={handleCodeChange}
          onMount={(editor, monaco) => {
            editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
              handleRun();
            });
            if (isOwnedProblem || onSubmitCustom) {
              editor.addCommand(
                monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
                () => {
                  handleSubmit();
                }
              );
            }
          }}
          options={{
            fontSize: 13.5,
            fontFamily: '"JetBrains Mono", monospace',
            minimap: { enabled: false },
            automaticLayout: true,
            scrollBeyondLastLine: false,
            tabSize: 4,
            padding: { top: 12 },
          }}
        />
      </div>

      {/* Console / Test Cases / History Pane */}
      <div style={{ height: `${100 - editorHeightPct}%` }} className="flex flex-col min-h-[180px] bg-cosmic-bg/70">
        <div className="px-3 py-1.5 border-b border-cosmic-border flex items-center gap-2 bg-cosmic-surface-2">
          {sampleCases.length > 0 && (
            <button
              onClick={() => setConsoleTab('samples')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                consoleTab === 'samples' ? 'bg-cosmic-cyan/15 text-cosmic-cyan' : 'text-cosmic-muted hover:text-cosmic-text'
              }`}
            >
              Sample Cases ({sampleCases.length})
            </button>
          )}
          <button
            onClick={() => setConsoleTab('input')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
              consoleTab === 'input' ? 'bg-cosmic-cyan/15 text-cosmic-cyan' : 'text-cosmic-muted hover:text-cosmic-text'
            }`}
          >
            Custom Input
          </button>
          <button
            onClick={() => setConsoleTab('output')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
              consoleTab === 'output' ? 'bg-cosmic-cyan/15 text-cosmic-cyan' : 'text-cosmic-muted hover:text-cosmic-text'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" /> Output Console
          </button>
          {submissions.length > 0 && (
            <button
              onClick={() => setConsoleTab('history')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                consoleTab === 'history' ? 'bg-cosmic-cyan/15 text-cosmic-cyan' : 'text-cosmic-muted hover:text-cosmic-text'
              }`}
            >
              <History className="w-3.5 h-3.5" /> History ({submissions.length})
            </button>
          )}
        </div>

        <div className="flex-1 p-3 overflow-y-auto text-xs">
          {consoleTab === 'input' && (
            <div className="space-y-1.5 h-full flex flex-col">
              <label className="text-[11px] font-mono text-cosmic-muted">Standard Input (stdin)</label>
              <Textarea
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                className="flex-1 font-mono text-xs min-h-[100px]"
                placeholder="Enter custom test input..."
              />
            </div>
          )}

          {consoleTab === 'samples' && (
            <div className="space-y-2.5">
              {sampleCases.map((sc, idx) => (
                <div
                  key={sc.id}
                  className="rounded-xl border border-cosmic-border bg-cosmic-surface p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-cosmic-cyan">Sample #{idx + 1}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setCustomInput(sc.input);
                        setConsoleTab('input');
                      }}
                    >
                      Load into Custom Input
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] font-mono text-cosmic-muted mb-1">INPUT</div>
                      <pre className="rounded bg-cosmic-bg p-2 font-mono text-[11px] whitespace-pre-wrap">{sc.input}</pre>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono text-cosmic-muted mb-1">EXPECTED OUTPUT</div>
                      <pre className="rounded bg-cosmic-bg p-2 font-mono text-[11px] whitespace-pre-wrap">{sc.expectedOutput}</pre>
                    </div>
                  </div>
                  {sc.explanation && <p className="text-[11px] text-cosmic-muted">{sc.explanation}</p>}
                </div>
              ))}
            </div>
          )}

          {consoleTab === 'output' && (
            <div className="space-y-3">
              {!runResult ? (
                <p className="text-cosmic-muted font-mono">
                  {running || submitting
                    ? 'Executing in Judge0 sandbox...'
                    : 'Click Run (Ctrl+Enter) or Submit to view telemetry.'}
                </p>
              ) : runResult.errorNotice ? (
                <div className="rounded-xl border border-cosmic-coral/40 bg-cosmic-coral/10 p-3 text-cosmic-coral">
                  {runResult.errorNotice}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      className={`font-mono ${
                        runResult.verdict === 'ACCEPTED'
                          ? 'border-cosmic-emerald/40 bg-cosmic-emerald/15 text-cosmic-emerald'
                          : 'border-cosmic-coral/40 bg-cosmic-coral/15 text-cosmic-coral'
                      }`}
                    >
                      {runResult.verdict === 'ACCEPTED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {runResult.verdict || runResult.statusDescription}
                    </Badge>
                    {runResult.totalCases !== undefined && (
                      <span className="font-mono text-cosmic-muted">
                        Passed {runResult.passedCases}/{runResult.totalCases} cases
                      </span>
                    )}
                    {runResult.timeMs !== null && runResult.timeMs !== undefined && (
                      <span className="font-mono text-cosmic-cyan inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {runResult.timeMs} ms
                      </span>
                    )}
                  </div>

                  {runResult.compileOutput && (
                    <div>
                      <div className="text-[10px] font-mono text-cosmic-coral mb-1">COMPILER OUTPUT</div>
                      <pre className="rounded bg-[#070914] p-2.5 font-mono text-cosmic-coral whitespace-pre-wrap">
                        {runResult.compileOutput}
                      </pre>
                    </div>
                  )}

                  {runResult.stderr && (
                    <div>
                      <div className="text-[10px] font-mono text-cosmic-coral mb-1">STDERR</div>
                      <pre className="rounded bg-[#070914] p-2.5 font-mono text-cosmic-coral whitespace-pre-wrap">
                        {runResult.stderr}
                      </pre>
                    </div>
                  )}

                  {runResult.stdout !== undefined && (
                    <div>
                      <div className="text-[10px] font-mono text-cosmic-muted mb-1">STDOUT</div>
                      <pre className="rounded bg-[#070914] p-2.5 font-mono text-cosmic-text whitespace-pre-wrap">
                        {runResult.stdout || '(empty)'}
                      </pre>
                    </div>
                  )}

                  {runResult.failedCaseSummary && (
                    <div className="rounded-xl border border-cosmic-coral/35 bg-cosmic-coral/5 p-3 space-y-1.5">
                      <div className="font-mono font-semibold text-cosmic-coral">
                        Failed on Test Case #{runResult.failedCaseSummary.caseNumber}{' '}
                        {runResult.failedCaseSummary.isHidden ? '(Hidden Test Case)' : '(Sample Case)'}
                      </div>
                      {!runResult.failedCaseSummary.isHidden && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                          <div>
                            <span className="text-cosmic-muted">Expected:</span>
                            <pre className="bg-cosmic-bg p-2 rounded mt-1">{runResult.failedCaseSummary.expectedOutput}</pre>
                          </div>
                          <div>
                            <span className="text-cosmic-muted">Actual:</span>
                            <pre className="bg-cosmic-bg p-2 rounded mt-1">{runResult.failedCaseSummary.actualOutput}</pre>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {consoleTab === 'history' && (
            <div className="space-y-2">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between rounded-xl border border-cosmic-border bg-cosmic-surface px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`font-mono font-semibold ${
                        sub.verdict === 'ACCEPTED'
                          ? 'text-cosmic-emerald'
                          : sub.verdict === 'SELF_REPORTED'
                          ? 'text-cosmic-gold'
                          : 'text-cosmic-coral'
                      }`}
                    >
                      {sub.verdict}
                    </span>
                    <span className="font-mono text-cosmic-muted">{sub.language}</span>
                    {sub.totalCases > 0 && (
                      <span className="font-mono text-cosmic-muted">
                        ({sub.passedCases}/{sub.totalCases})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setLanguage(sub.language);
                        setCode(sub.sourceCode);
                        toast({ title: 'Loaded submission into editor', tone: 'info' });
                      }}
                    >
                      Load Code
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
