import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Terminal } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { CodeWorkspace, SubmissionRecord } from '@/components/CodeWorkspace';
import { Card } from '@/components/ui/Card';

export function IdePage() {
  const { user } = useAuth();

  const { data } = useQuery({
    queryKey: ['my-submissions'],
    queryFn: async () => (await api.get<{ submissions: SubmissionRecord[] }>('/ide/submissions')).data,
    enabled: Boolean(user),
  });

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-cosmic-cyan">
            Monaco Sandbox
          </span>
          <h1 className="font-display text-2xl font-bold text-cosmic-text flex items-center gap-2">
            <Terminal className="w-6 h-6 text-cosmic-cyan" /> CPVERSE Online Coding IDE
          </h1>
        </div>
        <p className="text-xs text-cosmic-muted font-mono">
          Shortcuts: Ctrl/Cmd + Enter to Run • Auto-saved per language in browser
        </p>
      </div>

      <CodeWorkspace
        storageKey="standalone_sandbox"
        submissions={data?.submissions ?? []}
      />

      <Card className="p-4 text-xs text-cosmic-muted">
        Code execution is routed strictly through the CPVERSE backend to Judge0. Never runs untrusted user code on the app server.
      </Card>
    </div>
  );
}
