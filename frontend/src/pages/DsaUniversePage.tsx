import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { CheckCircle2, Lock, Unlock, Compass, List, Network } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Badge, DifficultyBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface TopicItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  difficulty: string;
  orderIndex: number;
  xpReward: number;
  posX: number;
  posY: number;
  prerequisiteSlugs: string[];
  estimatedMinutes: number;
  completed: boolean;
  unlocked: boolean;
}

function TopicFlowNode({ data }: NodeProps<Node<{ topic: TopicItem }>>) {
  const { topic } = data;
  const borderClass = topic.completed
    ? 'border-cosmic-emerald shadow-[0_0_20px_rgba(46,229,157,0.2)]'
    : topic.unlocked
    ? 'border-cosmic-cyan shadow-glow-cyan'
    : 'border-cosmic-border opacity-75';

  return (
    <div
      className={`w-56 rounded-2xl border-2 bg-cosmic-surface p-3.5 transition-all hover:scale-[1.03] cursor-pointer ${borderClass}`}
    >
      <Handle type="target" position={Position.Top} className="!bg-cosmic-cyan !w-2.5 !h-2.5" />
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-cosmic-muted">
          {topic.category}
        </span>
        {topic.completed ? (
          <CheckCircle2 className="w-4 h-4 text-cosmic-emerald shrink-0" />
        ) : topic.unlocked ? (
          <Unlock className="w-4 h-4 text-cosmic-cyan shrink-0" />
        ) : (
          <Lock className="w-4 h-4 text-cosmic-muted shrink-0" />
        )}
      </div>
      <div className="font-display font-semibold text-sm text-cosmic-text leading-snug">
        {topic.title}
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <DifficultyBadge difficulty={topic.difficulty} />
        <span className="text-[11px] font-mono font-semibold text-cosmic-purple">
          +{topic.xpReward} XP
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-cosmic-purple !w-2.5 !h-2.5" />
    </div>
  );
}

const nodeTypes = { topicNode: TopicFlowNode };

export function DsaUniversePage() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'map' | 'grid'>('map');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['topics'],
    queryFn: async () => (await api.get<{ topics: TopicItem[] }>('/topics')).data,
  });

  const topics = data?.topics ?? [];
  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(topics.map((t) => t.category)))],
    [topics]
  );

  const filteredTopics = useMemo(
    () => (selectedCategory === 'ALL' ? topics : topics.filter((t) => t.category === selectedCategory)),
    [topics, selectedCategory]
  );

  const completedCount = topics.filter((t) => t.completed).length;

  const { nodes, edges } = useMemo(() => {
    const flowNodes: Node<{ topic: TopicItem }>[] = filteredTopics.map((t) => ({
      id: t.slug,
      type: 'topicNode',
      position: { x: t.posX, y: t.posY },
      data: { topic: t },
    }));

    const visibleSlugs = new Set(filteredTopics.map((t) => t.slug));
    const flowEdges: Edge[] = [];
    for (const t of filteredTopics) {
      for (const prereq of t.prerequisiteSlugs) {
        if (!visibleSlugs.has(prereq)) continue;
        flowEdges.push({
          id: `${prereq}->${t.slug}`,
          source: prereq,
          target: t.slug,
          animated: t.unlocked && !t.completed,
          style: {
            stroke: t.completed ? '#2EE59D' : t.unlocked ? '#39D5FF' : 'rgba(164,170,196,0.3)',
            strokeWidth: 2,
          },
        });
      }
    }

    return { nodes: flowNodes, edges: flowEdges };
  }, [filteredTopics]);

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-cosmic-cyan">
            <Compass className="w-3.5 h-3.5" /> Interactive Skill Constellation
          </div>
          <h1 className="font-display text-3xl font-bold text-cosmic-text mt-1">
            DSA Universe ({topics.length} Core Topics)
          </h1>
          <p className="text-sm text-cosmic-muted mt-1">
            Click any node to read explanations, C++/Java/Python code patterns, practice problems, and unlock downstream topics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge className="font-mono text-cosmic-emerald border-cosmic-emerald/35 bg-cosmic-emerald/10 px-3 py-1">
            {completedCount} / {topics.length} Mastered
          </Badge>
          <div className="inline-flex rounded-xl border border-cosmic-border bg-cosmic-surface p-1">
            <button
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'map' ? 'bg-cosmic-cyan text-[#090B18]' : 'text-cosmic-muted hover:text-cosmic-text'
              }`}
            >
              <Network className="w-3.5 h-3.5" /> Constellation Map
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'grid' ? 'bg-cosmic-cyan text-[#090B18]' : 'text-cosmic-muted hover:text-cosmic-text'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Grid View
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              selectedCategory === cat
                ? 'border-cosmic-purple bg-cosmic-purple/20 text-cosmic-text'
                : 'border-cosmic-border bg-cosmic-surface text-cosmic-muted hover:text-cosmic-text'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Card className="h-[580px] flex items-center justify-center text-sm font-mono text-cosmic-muted">
          Charting DSA star map...
        </Card>
      ) : viewMode === 'map' ? (
        <Card className="p-0 overflow-hidden h-[640px] border-cosmic-cyan/30">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.35}
            maxZoom={1.5}
            onNodeClick={(_evt, node) => navigate(`/dsa-universe/${node.id}`)}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="rgba(164, 170, 196, 0.14)" gap={24} />
            <Controls className="!bg-cosmic-surface !border-cosmic-border !text-cosmic-text" />
            <MiniMap
              nodeColor={(n) => {
                const topic = (n.data as { topic?: TopicItem })?.topic;
                if (topic?.completed) return '#2EE59D';
                if (topic?.unlocked) return '#39D5FF';
                return '#525b7a';
              }}
              maskColor="rgba(9, 11, 24, 0.75)"
              className="!bg-cosmic-surface !border-cosmic-border"
            />
          </ReactFlow>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTopics.map((t) => (
            <Card key={t.id} className="flex flex-col justify-between hover:border-cosmic-cyan/40">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase text-cosmic-cyan">{t.category}</span>
                  <span className="text-xs font-mono text-cosmic-purple">+{t.xpReward} XP</span>
                </div>
                <h3 className="font-display font-semibold text-lg text-cosmic-text">{t.title}</h3>
                <p className="text-xs text-cosmic-muted leading-relaxed">{t.summary}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-cosmic-border flex items-center justify-between">
                <DifficultyBadge difficulty={t.difficulty} />
                <Link to={`/dsa-universe/${t.slug}`}>
                  <Button size="sm" variant={t.completed ? 'secondary' : 'primary'}>
                    {t.completed ? 'Review' : t.unlocked ? 'Learn' : 'Preview'}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
