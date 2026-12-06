import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Gamepad2,
  Play,
  Pause,
  RotateCcw,
  StepForward,
  CheckCircle2,
  Sparkles,
  SearchCheck,
  Share2,
  Cpu,
  BarChart2,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

type ArenaGameKey = 'BINARY_SEARCH' | 'GRAPH_QUEST' | 'DP_DUNGEON' | 'SORTING_ARENA';

async function awardArenaXp(
  game: ArenaGameKey,
  score: number,
  details: string,
  userPresent: boolean,
  toast: ReturnType<typeof useToast>['toast'],
  refreshUser: () => Promise<void>
) {
  if (!userPresent) {
    toast({ title: `Score: ${score}`, description: 'Sign in to bank XP and advance quests!', tone: 'info' });
    return;
  }
  try {
    const res = await api.post<{ xpAwarded: number; alreadyClaimedToday: boolean }>('/arena/complete', {
      game,
      score,
      details,
    });
    await refreshUser();
    toast({
      title: res.data.xpAwarded > 0 ? `Victory! +${res.data.xpAwarded} XP` : 'Challenge Cleared!',
      description: res.data.alreadyClaimedToday
        ? 'Daily XP cap for this Arena mode already claimed today — Quest progress updated.'
        : `Score ${score} recorded to your XP ledger.`,
      tone: 'success',
    });
  } catch (err) {
    toast({ title: 'Could not log arena XP', description: getApiErrorMessage(err), tone: 'error' });
  }
}

/* ==================== 1. BINARY SEARCH CHALLENGE ==================== */
function BinarySearchChallenge({ onWin }: { onWin: (score: number, info: string) => void }) {
  const [arr, setArr] = useState<number[]>([]);
  const [target, setTarget] = useState<number>(0);
  const [low, setLow] = useState(0);
  const [high, setHigh] = useState(0);
  const [steps, setSteps] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [won, setWon] = useState(false);
  const [hint, setHint] = useState('Click the exact midpoint index (floor((low + high) / 2))!');

  function newRound() {
    const len = 15;
    const nums: number[] = [];
    let cur = Math.floor(Math.random() * 6) + 2;
    for (let i = 0; i < len; i++) {
      nums.push(cur);
      cur += Math.floor(Math.random() * 8) + 2;
    }
    const tgt = nums[Math.floor(Math.random() * len)];
    setArr(nums);
    setTarget(tgt);
    setLow(0);
    setHigh(len - 1);
    setSteps(0);
    setMistakes(0);
    setWon(false);
    setHint('Click the midpoint element between [L..R] to halve the search space!');
  }

  useEffect(() => {
    newRound();
  }, []);

  const expectedMid = Math.floor((low + high) / 2);

  function handlePick(idx: number) {
    if (won || idx < low || idx > high) return;
    if (idx !== expectedMid) {
      setMistakes((m) => m + 1);
      setHint(`Not quite! Midpoint of [${low}, ${high}] is index ${expectedMid}.`);
      return;
    }

    const nextSteps = steps + 1;
    setSteps(nextSteps);
    if (arr[idx] === target) {
      setWon(true);
      const score = Math.max(120, 450 - nextSteps * 30 - mistakes * 40);
      setHint(`Found ${target} at index ${idx} in ${nextSteps} steps! Score: ${score}`);
      onWin(score, `${nextSteps} steps, ${mistakes} mistakes`);
    } else if (arr[idx] < target) {
      setLow(idx + 1);
      setHint(`${arr[idx]} < ${target}: discarded left half. Search [${idx + 1}..${high}].`);
    } else {
      setHigh(idx - 1);
      setHint(`${arr[idx]} > ${target}: discarded right half. Search [${low}..${idx - 1}].`);
    }
  }

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-cosmic-text">Binary Search Challenge</h2>
          <p className="text-xs text-cosmic-muted">{hint}</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge className="font-mono text-cosmic-gold border-cosmic-gold/30 bg-cosmic-gold/10">
            Target: {target}
          </Badge>
          <Badge className="font-mono text-cosmic-cyan">Steps: {steps}</Badge>
          <Badge className="font-mono text-cosmic-coral">Mistakes: {mistakes}</Badge>
          <Button size="sm" variant="outline" onClick={newRound}>
            <RotateCcw className="w-3.5 h-3.5" /> New Array
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-15 gap-2">
        {arr.map((val, idx) => {
          const inRange = idx >= low && idx <= high;
          const isFound = won && val === target;
          return (
            <button
              key={idx}
              onClick={() => handlePick(idx)}
              disabled={!inRange || won}
              className={`rounded-xl border p-2.5 text-center transition-all ${
                isFound
                  ? 'border-cosmic-emerald bg-cosmic-emerald/20 text-cosmic-emerald scale-105'
                  : inRange
                  ? 'border-cosmic-cyan/40 bg-cosmic-surface-2 text-cosmic-text hover:border-cosmic-cyan hover:scale-105 cursor-pointer'
                  : 'border-cosmic-border bg-cosmic-bg/40 text-cosmic-muted opacity-35'
              }`}
            >
              <div className="text-[10px] font-mono text-cosmic-muted">[{idx}]</div>
              <div className="font-mono font-bold text-sm mt-0.5">{val}</div>
              <div className="text-[10px] font-mono text-cosmic-purple h-3.5">
                {idx === low && idx === high ? 'L,R' : idx === low ? 'L' : idx === high ? 'R' : ''}
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/* ==================== 2. GRAPH QUEST ==================== */
const QUEST_NODES = [
  { id: 0, label: '0', x: 80, y: 120 },
  { id: 1, label: '1', x: 220, y: 50 },
  { id: 2, label: '2', x: 220, y: 190 },
  { id: 3, label: '3', x: 380, y: 50 },
  { id: 4, label: '4', x: 380, y: 190 },
  { id: 5, label: '5', x: 520, y: 120 },
];

const QUEST_EDGES = [
  { u: 0, v: 1, w: 4 },
  { u: 0, v: 2, w: 2 },
  { u: 1, v: 2, w: 1 },
  { u: 1, v: 3, w: 5 },
  { u: 2, v: 4, w: 7 },
  { u: 3, v: 4, w: 2 },
  { u: 3, v: 5, w: 3 },
  { u: 4, v: 5, w: 1 },
];

function GraphQuestGame({ onWin }: { onWin: (score: number, info: string) => void }) {
  const [mode, setMode] = useState<'BFS' | 'DFS' | 'SHORTEST'>('BFS');
  const [visitedOrder, setVisitedOrder] = useState<number[]>([0]);
  const [mistakes, setMistakes] = useState(0);
  const [shortestAnswer, setShortestAnswer] = useState('');
  const [statusMsg, setStatusMsg] = useState('Click nodes in valid BFS level order starting from Node 0 (tie-break smaller ID first).');

  // Precomputed canonical orders from node 0 (ascending neighbor order)
  const expectedBfs = [0, 1, 2, 3, 4, 5];
  const expectedDfs = [0, 1, 2, 4, 3, 5]; // 0->1->2->4->3->5
  // Shortest path 0->5: 0->2 (2) ->1 (3) ->3 (8) ->4 (10) ->5 (11) vs 0->1 (4)->3 (9)->5 (12) vs 0->2 (2)->4 (9)->5 (10)! Wait: 0->2 (2) + 2->4 (7) + 4->5 (1) = 10!

  function reset(nextMode = mode) {
    setMode(nextMode);
    setVisitedOrder([0]);
    setMistakes(0);
    setShortestAnswer('');
    if (nextMode === 'BFS') {
      setStatusMsg('BFS Challenge: Click nodes in BFS order from 0 (visit smaller neighbor IDs first).');
    } else if (nextMode === 'DFS') {
      setStatusMsg('DFS Challenge: Click nodes in DFS pre-order from 0 (smaller neighbor IDs first).');
    } else {
      setStatusMsg('Shortest Path Challenge: Compute minimum total edge weight from Node 0 to Node 5.');
    }
  }

  function clickNode(id: number) {
    if (mode === 'SHORTEST') return;
    if (visitedOrder.includes(id)) return;
    const expected = mode === 'BFS' ? expectedBfs : expectedDfs;
    const nextExpected = expected[visitedOrder.length];
    if (id === nextExpected) {
      const next = [...visitedOrder, id];
      setVisitedOrder(next);
      if (next.length === expected.length) {
        const score = Math.max(150, 400 - mistakes * 40);
        setStatusMsg(`${mode} Traversal Complete! Order: [${next.join(' -> ')}]`);
        onWin(score, `${mode} traversal`);
      } else {
        setStatusMsg(`Good! Next node after ${id}?`);
      }
    } else {
      setMistakes((m) => m + 1);
      setStatusMsg(`Node ${id} is not next in ${mode} (smaller-ID tie-break). Expected another neighbor.`);
    }
  }

  function checkShortest() {
    if (Number(shortestAnswer) === 10) {
      setVisitedOrder([0, 2, 4, 5]);
      setStatusMsg('Correct! Optimal path 0 → 2 → 4 → 5 has cost 2 + 7 + 1 = 10.');
      onWin(380, 'Dijkstra shortest path = 10');
    } else {
      setMistakes((m) => m + 1);
      setStatusMsg('Not the minimum path weight from 0 to 5. Check all paths through 2 and 4!');
    }
  }

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-cosmic-text">Graph Quest</h2>
          <p className="text-xs text-cosmic-muted">{statusMsg}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['BFS', 'DFS', 'SHORTEST'] as const).map((m) => (
            <Button
              key={m}
              size="sm"
              variant={mode === m ? 'cyan' : 'outline'}
              onClick={() => reset(m)}
            >
              {m === 'SHORTEST' ? 'Shortest Path' : `${m} Quest`}
            </Button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-cosmic-border bg-cosmic-bg/90 p-3 overflow-x-auto">
        <svg viewBox="0 0 600 240" className="w-full max-w-2xl mx-auto h-60">
          {QUEST_EDGES.map((e, i) => {
            const a = QUEST_NODES[e.u];
            const b = QUEST_NODES[e.v];
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            return (
              <g key={i}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="rgba(164,170,196,0.35)"
                  strokeWidth={2.5}
                />
                {mode === 'SHORTEST' && (
                  <g>
                    <circle cx={mx} cy={my} r={11} fill="#11162A" stroke="#39D5FF" strokeWidth={1} />
                    <text x={mx} y={my + 4} textAnchor="middle" fill="#FFC857" fontSize="11" fontFamily="JetBrains Mono">
                      {e.w}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {QUEST_NODES.map((n) => {
            const visitedIdx = visitedOrder.indexOf(n.id);
            const isVisited = visitedIdx !== -1;
            return (
              <g
                key={n.id}
                onClick={() => clickNode(n.id)}
                className="cursor-pointer"
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={24}
                  fill={isVisited ? '#9B5CFF' : '#11162A'}
                  stroke={isVisited ? '#2EE59D' : '#39D5FF'}
                  strokeWidth={2.5}
                />
                <text
                  x={n.x}
                  y={n.y + 5}
                  textAnchor="middle"
                  fill="#F4F5FF"
                  fontSize="14"
                  fontWeight="bold"
                  fontFamily="JetBrains Mono"
                >
                  {n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {mode === 'SHORTEST' ? (
        <div className="flex flex-wrap items-center gap-3">
          <Input
            type="number"
            placeholder="Shortest distance from 0 to 5..."
            value={shortestAnswer}
            onChange={(e) => setShortestAnswer(e.target.value)}
            className="max-w-xs font-mono"
          />
          <Button onClick={checkShortest}>Verify Shortest Path</Button>
        </div>
      ) : (
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-cosmic-cyan">Visited Path: [{visitedOrder.join(' → ')}]</span>
          <span className="text-cosmic-coral">Mistakes: {mistakes}</span>
        </div>
      )}
    </Card>
  );
}

/* ==================== 3. DP DUNGEON ==================== */
interface DpLevel {
  title: string;
  formula: string;
  rows: number;
  cols: number;
  grid: Array<Array<{ val: number; editable: boolean }>>;
}

const DP_LEVELS: DpLevel[] = [
  {
    title: 'Level 1: Unique Grid Paths (Move Right or Down)',
    formula: 'dp[r][c] = dp[r-1][c] + dp[r][c-1]',
    rows: 3,
    cols: 3,
    grid: [
      [{ val: 1, editable: false }, { val: 1, editable: false }, { val: 1, editable: false }],
      [{ val: 1, editable: false }, { val: 2, editable: true }, { val: 3, editable: true }],
      [{ val: 1, editable: false }, { val: 3, editable: true }, { val: 6, editable: true }],
    ],
  },
  {
    title: 'Level 2: Coin Change Ways (Coins: {1, 2}, Target 0..4)',
    formula: 'dp[amt] += dp[amt - coin]',
    rows: 2,
    cols: 5,
    grid: [
      [{ val: 1, editable: false }, { val: 1, editable: false }, { val: 1, editable: false }, { val: 1, editable: false }, { val: 1, editable: false }],
      [{ val: 1, editable: false }, { val: 1, editable: false }, { val: 2, editable: true }, { val: 2, editable: true }, { val: 3, editable: true }],
    ],
  },
  {
    title: 'Level 3: 0/1 Knapsack Row (Items: (w=2,v=3), (w=3,v=4), Cap 0..5)',
    formula: 'dp[i][w] = max(dp[i-1][w], dp[i-1][w-wi] + vi)',
    rows: 2,
    cols: 6,
    grid: [
      [{ val: 0, editable: false }, { val: 0, editable: false }, { val: 3, editable: false }, { val: 3, editable: false }, { val: 3, editable: false }, { val: 3, editable: false }],
      [{ val: 0, editable: false }, { val: 0, editable: false }, { val: 3, editable: false }, { val: 4, editable: true }, { val: 4, editable: true }, { val: 7, editable: true }],
    ],
  },
];

function DpDungeonGame({ onWin }: { onWin: (score: number, info: string) => void }) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const level = DP_LEVELS[levelIdx];

  function selectLevel(idx: number) {
    setLevelIdx(idx);
    setAnswers({});
    setFeedback(null);
  }

  function verifyGrid() {
    let allCorrect = true;
    let totalEditable = 0;
    level.grid.forEach((row, r) => {
      row.forEach((cell, c) => {
        if (cell.editable) {
          totalEditable += 1;
          if (Number(answers[`${r}-${c}`]) !== cell.val) {
            allCorrect = false;
          }
        }
      });
    });

    if (allCorrect) {
      const score = 200 + levelIdx * 100;
      setFeedback(`All ${totalEditable} transitions verified! +Score ${score}`);
      onWin(score, level.title);
    } else {
      setFeedback('Some transition cells are incorrect. Re-check the recurrence formula!');
    }
  }

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-cosmic-text">DP Dungeon</h2>
          <p className="text-xs text-cosmic-muted">{level.title}</p>
        </div>
        <div className="flex gap-2">
          {DP_LEVELS.map((lv, idx) => (
            <Button
              key={lv.title}
              size="sm"
              variant={idx === levelIdx ? 'primary' : 'outline'}
              onClick={() => selectLevel(idx)}
            >
              L{idx + 1}
            </Button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-cosmic-purple/30 bg-cosmic-purple/10 px-4 py-2.5 text-xs font-mono text-cosmic-purple">
        Recurrence: {level.formula}
      </div>

      <div className="space-y-2 overflow-x-auto">
        {level.grid.map((row, r) => (
          <div key={r} className="flex gap-2">
            {row.map((cell, c) => {
              const key = `${r}-${c}`;
              return (
                <div
                  key={key}
                  className={`w-16 h-16 rounded-xl border flex flex-col items-center justify-center ${
                    cell.editable
                      ? 'border-cosmic-cyan/50 bg-cosmic-surface-2'
                      : 'border-cosmic-border bg-cosmic-bg/70'
                  }`}
                >
                  <span className="text-[9px] font-mono text-cosmic-muted">
                    [{r},{c}]
                  </span>
                  {cell.editable ? (
                    <input
                      type="number"
                      value={answers[key] ?? ''}
                      onChange={(e) => setAnswers({ ...answers, [key]: e.target.value })}
                      placeholder="?"
                      className="w-12 text-center bg-transparent font-mono font-bold text-sm text-cosmic-cyan focus:outline-none"
                    />
                  ) : (
                    <span className="font-mono font-bold text-sm text-cosmic-text">{cell.val}</span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button onClick={verifyGrid}>
          <CheckCircle2 className="w-4 h-4" /> Validate Transitions
        </Button>
        {feedback && <span className="text-xs font-mono text-cosmic-gold">{feedback}</span>}
      </div>
    </Card>
  );
}

/* ==================== 4. SORTING ARENA ==================== */
type SortAlgo = 'BUBBLE' | 'SELECTION' | 'INSERTION' | 'MERGE' | 'QUICK';

interface SortFrame {
  arr: number[];
  active: number[];
  sorted: number[];
  comparisons: number;
  swaps: number;
}

function generateSortFrames(initial: number[], algo: SortAlgo): SortFrame[] {
  const a = [...initial];
  const frames: SortFrame[] = [{ arr: [...a], active: [], sorted: [], comparisons: 0, swaps: 0 }];
  let comparisons = 0;
  let swaps = 0;
  const sorted = new Set<number>();

  const push = (active: number[]) =>
    frames.push({ arr: [...a], active, sorted: Array.from(sorted), comparisons, swaps });

  if (algo === 'BUBBLE') {
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        comparisons++;
        push([j, j + 1]);
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          swaps++;
          push([j, j + 1]);
        }
      }
      sorted.add(a.length - i - 1);
    }
  } else if (algo === 'SELECTION') {
    for (let i = 0; i < a.length; i++) {
      let minIdx = i;
      for (let j = i + 1; j < a.length; j++) {
        comparisons++;
        push([minIdx, j]);
        if (a[j] < a[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [a[i], a[minIdx]] = [a[minIdx], a[i]];
        swaps++;
      }
      sorted.add(i);
      push([i]);
    }
  } else if (algo === 'INSERTION') {
    sorted.add(0);
    for (let i = 1; i < a.length; i++) {
      let j = i;
      while (j > 0) {
        comparisons++;
        push([j - 1, j]);
        if (a[j - 1] > a[j]) {
          [a[j - 1], a[j]] = [a[j], a[j - 1]];
          swaps++;
          push([j - 1, j]);
          j--;
        } else break;
      }
      sorted.add(i);
    }
  } else if (algo === 'MERGE') {
    const mergeSort = (l: number, r: number) => {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      mergeSort(l, m);
      mergeSort(m + 1, r);
      const left = a.slice(l, m + 1);
      const right = a.slice(m + 1, r + 1);
      let i = 0, j = 0, k = l;
      while (i < left.length && j < right.length) {
        comparisons++;
        if (left[i] <= right[j]) a[k++] = left[i++];
        else { a[k++] = right[j++]; swaps++; }
        push([k - 1]);
      }
      while (i < left.length) { a[k++] = left[i++]; push([k - 1]); }
      while (j < right.length) { a[k++] = right[j++]; push([k - 1]); }
    };
    mergeSort(0, a.length - 1);
    a.forEach((_, idx) => sorted.add(idx));
  } else {
    const quickSort = (l: number, r: number) => {
      if (l >= r) { if (l === r) sorted.add(l); return; }
      const pivot = a[r];
      let i = l;
      for (let j = l; j < r; j++) {
        comparisons++;
        push([j, r]);
        if (a[j] < pivot) {
          [a[i], a[j]] = [a[j], a[i]];
          swaps++;
          push([i, j]);
          i++;
        }
      }
      [a[i], a[r]] = [a[r], a[i]];
      swaps++;
      sorted.add(i);
      push([i]);
      quickSort(l, i - 1);
      quickSort(i + 1, r);
    };
    quickSort(0, a.length - 1);
  }

  frames.push({
    arr: [...a],
    active: [],
    sorted: a.map((_, idx) => idx),
    comparisons,
    swaps,
  });
  return frames;
}

function SortingArenaGame({ onWin }: { onWin: (score: number, info: string) => void }) {
  const [algo, setAlgo] = useState<SortAlgo>('QUICK');
  const [speedMs, setSpeedMs] = useState(140);
  const [playing, setPlaying] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [baseArray, setBaseArray] = useState<number[]>(() =>
    Array.from({ length: 18 }, () => Math.floor(Math.random() * 85) + 15)
  );
  const completedRef = useRef(false);

  const frames = useMemo(() => generateSortFrames(baseArray, algo), [baseArray, algo]);
  const frame = frames[Math.min(stepIdx, frames.length - 1)];

  useEffect(() => {
    if (!playing) return;
    if (stepIdx >= frames.length - 1) {
      setPlaying(false);
      if (!completedRef.current) {
        completedRef.current = true;
        onWin(250, `${algo} Sort (${frame.comparisons} comparisons)`);
      }
      return;
    }
    const timer = setTimeout(() => setStepIdx((s) => s + 1), speedMs);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, frames.length, speedMs, algo, frame.comparisons, onWin]);

  function resetArray(nextAlgo = algo) {
    setPlaying(false);
    setAlgo(nextAlgo);
    setStepIdx(0);
    completedRef.current = false;
    setBaseArray(Array.from({ length: 18 }, () => Math.floor(Math.random() * 85) + 15));
  }

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-cosmic-text">Sorting Arena Visualizer</h2>
          <p className="text-xs text-cosmic-muted font-mono">
            Step {stepIdx} / {frames.length - 1} • Comparisons: {frame.comparisons} • Swaps: {frame.swaps}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['BUBBLE', 'SELECTION', 'INSERTION', 'MERGE', 'QUICK'] as SortAlgo[]).map((alg) => (
            <Button
              key={alg}
              size="sm"
              variant={algo === alg ? 'cyan' : 'outline'}
              onClick={() => {
                setPlaying(false);
                setAlgo(alg);
                setStepIdx(0);
                completedRef.current = false;
              }}
            >
              {alg}
            </Button>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="primary" onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {playing ? 'Pause' : 'Play'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.min(frames.length - 1, s + 1));
            }}
          >
            <StepForward className="w-4 h-4" /> Step
          </Button>
          <Button size="sm" variant="ghost" onClick={() => resetArray()}>
            <RotateCcw className="w-4 h-4" /> Reset
          </Button>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-cosmic-muted">
          <span>Speed:</span>
          {[
            { label: 'Slow', ms: 380 },
            { label: '1x', ms: 160 },
            { label: '2x', ms: 70 },
            { label: 'Turbo', ms: 25 },
          ].map((sp) => (
            <button
              key={sp.label}
              onClick={() => setSpeedMs(sp.ms)}
              className={`px-2 py-1 rounded border ${
                speedMs === sp.ms
                  ? 'border-cosmic-purple bg-cosmic-purple/20 text-cosmic-purple'
                  : 'border-cosmic-border text-cosmic-muted'
              }`}
            >
              {sp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bars */}
      <div className="h-60 rounded-xl border border-cosmic-border bg-cosmic-bg/90 p-4 flex items-end gap-1.5">
        {frame.arr.map((val, idx) => {
          const isActive = frame.active.includes(idx);
          const isSorted = frame.sorted.includes(idx);
          const color = isActive
            ? 'bg-cosmic-coral'
            : isSorted
            ? 'bg-cosmic-emerald'
            : 'bg-gradient-to-t from-cosmic-purple to-cosmic-cyan';
          return (
            <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
              <span className="text-[10px] font-mono text-cosmic-muted hidden sm:block">{val}</span>
              <div
                className={`w-full rounded-t-md transition-all duration-100 ${color}`}
                style={{ height: `${val}%` }}
              />
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ==================== MAIN ARENA PAGE ==================== */
export function ArenaPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [activeGame, setActiveGame] = useState<ArenaGameKey>('BINARY_SEARCH');

  const handleWin = (game: ArenaGameKey) => (score: number, details: string) => {
    awardArenaXp(game, score, details, Boolean(user), toast, refreshUser);
  };

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-cosmic-coral">
            Interactive Algorithm Games
          </span>
          <h1 className="font-display text-3xl font-bold text-cosmic-text mt-1 flex items-center gap-2">
            <Gamepad2 className="w-7 h-7 text-cosmic-coral" /> Algorithm Arena
          </h1>
          <p className="text-sm text-cosmic-muted mt-1">
            Train algorithmic intuition interactively. Earn daily XP & advance Arena Quests on completion.
          </p>
        </div>
        <Badge className="font-mono text-cosmic-purple border-cosmic-purple/30 bg-cosmic-purple/10">
          <Sparkles className="w-3.5 h-3.5" /> Earn up to +50 XP / mode / day
        </Badge>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { key: 'BINARY_SEARCH' as const, title: 'Binary Search', icon: SearchCheck, color: 'text-cosmic-cyan' },
          { key: 'GRAPH_QUEST' as const, title: 'Graph Quest', icon: Share2, color: 'text-cosmic-purple' },
          { key: 'DP_DUNGEON' as const, title: 'DP Dungeon', icon: Cpu, color: 'text-cosmic-gold' },
          { key: 'SORTING_ARENA' as const, title: 'Sorting Arena', icon: BarChart2, color: 'text-cosmic-emerald' },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeGame === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveGame(tab.key)}
              className={`rounded-2xl border p-4 text-left transition-all ${
                active
                  ? 'border-cosmic-cyan bg-cosmic-surface shadow-glow-cyan'
                  : 'border-cosmic-border bg-cosmic-surface/70 hover:border-cosmic-cyan/40'
              }`}
            >
              <Icon className={`w-5 h-5 ${tab.color} mb-2`} />
              <div className="font-display font-semibold text-sm text-cosmic-text">{tab.title}</div>
            </button>
          );
        })}
      </div>

      {activeGame === 'BINARY_SEARCH' && <BinarySearchChallenge onWin={handleWin('BINARY_SEARCH')} />}
      {activeGame === 'GRAPH_QUEST' && <GraphQuestGame onWin={handleWin('GRAPH_QUEST')} />}
      {activeGame === 'DP_DUNGEON' && <DpDungeonGame onWin={handleWin('DP_DUNGEON')} />}
      {activeGame === 'SORTING_ARENA' && <SortingArenaGame onWin={handleWin('SORTING_ARENA')} />}
    </div>
  );
}
