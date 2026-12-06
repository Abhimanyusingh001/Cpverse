import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, MessageSquare, Plus, Pin, Send, X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';

interface CommunityPayload {
  posts: Array<{
    id: string;
    category: string;
    title: string;
    content: string;
    tags: string[];
    isPinned: boolean;
    createdAt: string;
    author: { username: string };
    contest: { id: string; title: string } | null;
    comments: Array<{ id: string; content: string; author: { username: string } }>;
  }>;
  studyGroups: Array<{
    id: string;
    name: string;
    description: string;
    focusTopic: string;
    ownerUsername: string;
    membersCount: number;
    maxMembers: number;
    isMember: boolean;
  }>;
}

const CATEGORIES = [
  { key: 'ALL', label: 'All Threads' },
  { key: 'ANNOUNCEMENT', label: 'Announcements' },
  { key: 'UPCOMING_CONTEST', label: 'Upcoming Contests' },
  { key: 'POST_CONTEST', label: 'Post-Contest' },
  { key: 'EDITORIAL_THREAD', label: 'Editorial Threads' },
  { key: 'CHALLENGE', label: 'Community Challenges' },
];

export function CommunityPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [category, setCategory] = useState('ALL');
  const [postOpen, setPostOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const [postForm, setPostForm] = useState({
    category: 'POST_CONTEST',
    title: '',
    content: '',
    tags: 'contest, discussion',
  });

  const [groupForm, setGroupForm] = useState({
    name: '',
    focusTopic: '',
    description: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['community', category],
    queryFn: async () =>
      (await api.get<CommunityPayload>('/community', { params: { category } })).data,
  });

  const createPostMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post('/community/posts', {
          ...postForm,
          tags: postForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
        })
      ).data,
    onSuccess: () => {
      toast({ title: 'Thread published', tone: 'success' });
      setPostOpen(false);
      setPostForm({ category: 'POST_CONTEST', title: '', content: '', tags: 'contest' });
      queryClient.invalidateQueries({ queryKey: ['community'] });
    },
    onError: (err) => toast({ title: 'Failed to post', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const replyMutation = useMutation({
    mutationFn: async ({ postId, content }: { postId: string; content: string }) =>
      (await api.post(`/community/posts/${postId}/comments`, { content })).data,
    onSuccess: (_res, vars) => {
      setReplyDrafts((prev) => ({ ...prev, [vars.postId]: '' }));
      queryClient.invalidateQueries({ queryKey: ['community'] });
    },
  });

  const createGroupMutation = useMutation({
    mutationFn: async () => (await api.post('/community/groups', groupForm)).data,
    onSuccess: () => {
      toast({ title: 'Study group created', tone: 'success' });
      setGroupOpen(false);
      setGroupForm({ name: '', focusTopic: '', description: '' });
      queryClient.invalidateQueries({ queryKey: ['community'] });
    },
    onError: (err) => toast({ title: 'Could not create group', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const joinGroupMutation = useMutation({
    mutationFn: async (groupId: string) => (await api.post(`/community/groups/${groupId}/join`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['community'] }),
  });

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-cosmic-purple">
            Contest Community & Guilds
          </span>
          <h1 className="font-display text-3xl font-bold text-cosmic-text mt-1 flex items-center gap-2">
            <Users className="w-7 h-7 text-cosmic-purple" /> Community Hub
          </h1>
          <p className="text-sm text-cosmic-muted mt-1">
            Discuss upcoming & past contests, coordinate study groups, and collaborate on editorial threads.
          </p>
        </div>

        {user && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setGroupOpen(true)}>
              <Plus className="w-4 h-4" /> New Study Group
            </Button>
            <Button size="sm" onClick={() => setPostOpen(true)}>
              <Plus className="w-4 h-4" /> Start Thread
            </Button>
          </div>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            onClick={() => setCategory(c.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              category === c.key
                ? 'border-cosmic-cyan bg-cosmic-cyan/15 text-cosmic-cyan'
                : 'border-cosmic-border bg-cosmic-surface text-cosmic-muted hover:text-cosmic-text'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Threads */}
        <div className="lg:col-span-8 space-y-4">
          {isLoading ? (
            <Card className="p-8 text-center text-sm font-mono text-cosmic-muted">Loading threads...</Card>
          ) : (data?.posts ?? []).length === 0 ? (
            <Card className="p-8 text-center text-sm text-cosmic-muted">No discussions in this category yet.</Card>
          ) : (
            (data?.posts ?? []).map((post) => (
              <Card key={post.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge className="font-mono text-[10px] text-cosmic-cyan">{post.category}</Badge>
                    {post.isPinned && (
                      <Badge className="font-mono text-[10px] text-cosmic-gold border-cosmic-gold/40 bg-cosmic-gold/10">
                        <Pin className="w-3 h-3" /> Pinned
                      </Badge>
                    )}
                    {post.contest && (
                      <Link to={`/contests/${post.contest.id}`} className="text-xs text-cosmic-purple hover:underline">
                        {post.contest.title}
                      </Link>
                    )}
                  </div>
                  <Link to={`/u/${post.author.username}`} className="text-xs font-mono text-cosmic-muted hover:text-cosmic-cyan">
                    @{post.author.username}
                  </Link>
                </div>

                <h3 className="font-display font-semibold text-lg text-cosmic-text">{post.title}</h3>
                <p className="text-sm text-cosmic-muted whitespace-pre-line">{post.content}</p>

                {/* Replies */}
                <div className="pt-3 border-t border-cosmic-border space-y-2">
                  <div className="text-xs font-mono text-cosmic-muted flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> {post.comments.length} Replies
                  </div>
                  {post.comments.map((cm) => (
                    <div key={cm.id} className="rounded-lg bg-cosmic-surface-2 px-3 py-2 text-xs">
                      <span className="font-semibold text-cosmic-cyan mr-2">@{cm.author.username}:</span>
                      <span className="text-cosmic-text">{cm.content}</span>
                    </div>
                  ))}
                  {user && (
                    <div className="flex gap-2 pt-1">
                      <Input
                        placeholder="Add a reply..."
                        value={replyDrafts[post.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                      />
                      <Button
                        size="icon"
                        variant="secondary"
                        onClick={() => {
                          const content = (replyDrafts[post.id] || '').trim();
                          if (content.length >= 2) replyMutation.mutate({ postId: post.id, content });
                        }}
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Study Groups Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="p-5 space-y-4">
            <h2 className="font-display font-semibold text-lg text-cosmic-text">Study Groups</h2>
            <div className="space-y-3">
              {(data?.studyGroups ?? []).map((g) => (
                <div key={g.id} className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-cosmic-text">{g.name}</div>
                      <div className="text-[11px] font-mono text-cosmic-cyan">{g.focusTopic}</div>
                    </div>
                    <Badge className="font-mono text-[10px]">
                      {g.membersCount}/{g.maxMembers}
                    </Badge>
                  </div>
                  <p className="text-xs text-cosmic-muted">{g.description}</p>
                  {user && (
                    <Button
                      size="sm"
                      variant={g.isMember ? 'outline' : 'primary'}
                      className="w-full"
                      onClick={() => joinGroupMutation.mutate(g.id)}
                    >
                      {g.isMember ? 'Leave Group' : 'Join Study Group'}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Create Post Modal */}
      {postOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-cosmic-text">Start Discussion Thread</h2>
              <button onClick={() => setPostOpen(false)}><X className="w-5 h-5 text-cosmic-muted" /></button>
            </div>
            <select
              value={postForm.category}
              onChange={(e) => setPostForm({ ...postForm, category: e.target.value })}
              className="w-full h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-sm text-cosmic-text"
            >
              <option value="UPCOMING_CONTEST">Upcoming Contest</option>
              <option value="POST_CONTEST">Post-Contest Discussion</option>
              <option value="EDITORIAL_THREAD">Editorial Thread</option>
              <option value="CHALLENGE">Community Challenge</option>
              {user?.role === 'ADMIN' && <option value="ANNOUNCEMENT">Official Announcement</option>}
            </select>
            <Input
              placeholder="Thread title"
              value={postForm.title}
              onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
            />
            <Textarea
              rows={4}
              placeholder="Write your thoughts, analysis, or challenge..."
              value={postForm.content}
              onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setPostOpen(false)}>Cancel</Button>
              <Button onClick={() => createPostMutation.mutate()} disabled={createPostMutation.isPending}>
                Publish Thread
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Create Study Group Modal */}
      {groupOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-cosmic-text">Create Study Group</h2>
              <button onClick={() => setGroupOpen(false)}><X className="w-5 h-5 text-cosmic-muted" /></button>
            </div>
            <Input
              placeholder="Group Name"
              value={groupForm.name}
              onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
            />
            <Input
              placeholder="Focus Topic (e.g. Graphs, DP, Div.2)"
              value={groupForm.focusTopic}
              onChange={(e) => setGroupForm({ ...groupForm, focusTopic: e.target.value })}
            />
            <Textarea
              rows={3}
              placeholder="Schedule and goals..."
              value={groupForm.description}
              onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setGroupOpen(false)}>Cancel</Button>
              <Button onClick={() => createGroupMutation.mutate()} disabled={createGroupMutation.isPending}>
                Create Group
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
