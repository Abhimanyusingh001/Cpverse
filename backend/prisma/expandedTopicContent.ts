import type { SeedTopicInput } from './seedTopics';

type TopicContent = Omit<
  SeedTopicInput,
  'orderIndex' | 'xpReward' | 'posX' | 'posY' | 'icon' | 'estimatedMinutes'
>;

const LICENSE_LINK = {
  label: 'CC BY-SA 4.0 — attribution and ShareAlike',
  url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  source: 'CP-Algorithms; adapted and rewritten for CPVerse under CC BY-SA 4.0',
};

function topic(
  orderIndex: number,
  content: TopicContent
): SeedTopicInput {
  return {
    ...content,
    orderIndex,
    xpReward: 130 + (orderIndex % 5) * 10,
    posX: 120 + ((orderIndex - 20) % 5) * 300,
    posY: 1000 + Math.floor((orderIndex - 20) / 5) * 220,
    icon: 'Code2',
    estimatedMinutes: 55,
  };
}

function lesson(
  articleLabel: string,
  articleUrl: string,
  sourceLinks: TopicContent['lesson']['sourceLinks'] = []
) {
  return {
    sourceLinks: [
      { label: articleLabel, url: articleUrl, source: 'CP-Algorithms' },
      LICENSE_LINK,
      ...sourceLinks,
    ],
  };
}

const cppOnly = {
  javaCode: '// This lesson provides a C++17 reference implementation.',
  pythonCode: '# This lesson provides a C++17 reference implementation.',
};

export const CPALGO_TOPIC_ADDITIONS: SeedTopicInput[] = [
  topic(20, {
    slug: 'sorting',
    title: 'Sorting & Order Statistics',
    category: 'Foundations',
    summary: 'Comparison sorting, strict weak ordering, inversion counting, coordinate compression, and selection.',
    difficulty: 'BEGINNER',
    prerequisiteSlugs: ['arrays'],
    lesson: {
      title: 'Sorting as a Problem-Solving Tool',
      easyExplanation:
        'Sorting puts values into a known order. Once ordered, many tasks become scans: duplicates become adjacent, intervals can be scheduled, and binary search becomes valid. Use C++ sort for ordinary ordering; use a custom algorithm only when its extra structure solves a real need.',
      detailedConcept:
        'Why and when: sort when order exposes a monotone decision or simplifies pair/interval relationships. Intuition: an unordered collection hides neighbors; sorting makes related values neighbors. Steps: choose a strict ordering, sort, then scan adjacent items or binary-search the result. Pseudocode: sort(a); answer = identity; for each item x in a: update answer from x and the previous state. Dry run: sorting [4,1,3,1] gives [1,1,3,4]; adjacent comparison detects one duplicate pair, and lower_bound(3) returns index 2. C++ sort is introsort with O(N log N) worst-case comparisons; stable_sort preserves the original order of equivalent items and uses O(N) extra memory. Edge cases: duplicates, empty/singleton input, integer overflow in comparators, and strict weak ordering (never use <= in a comparator). Applications: interval scheduling, sweep-line event order, compression, and greedy proofs. Related: binary search, inversions, heaps, and order-statistic selection.',
      patterns: [
        { name: 'Sort then scan', description: 'Sort once and inspect neighbors or maintain a running boundary.', whenToUse: 'Duplicate detection, interval scheduling, and grouping equal values.' },
        { name: 'Coordinate compression', description: 'Sort unique values and replace each value with its rank.', whenToUse: 'Large or negative values must index a Fenwick or segment tree.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

long long countInversions(vector<int> a) {
    vector<int> tmp(a.size());
    function<long long(int,int)> solve = [&](int l, int r) -> long long {
        if (r - l <= 1) return 0;
        int m = l + (r - l) / 2;
        long long ans = solve(l, m) + solve(m, r);
        int i = l, j = m, k = l;
        while (i < m && j < r) {
            if (a[i] <= a[j]) tmp[k++] = a[i++];
            else {
                tmp[k++] = a[j++];
                ans += m - i;
            }
        }
        while (i < m) tmp[k++] = a[i++];
        while (j < r) tmp[k++] = a[j++];
        copy(tmp.begin() + l, tmp.begin() + r, a.begin() + l);
        return ans;
    };
    return solve(0, static_cast<int>(a.size()));
}`,
      ...cppOnly,
      timeComplexity: 'O(N log N) for sorting and inversion count',
      spaceComplexity: 'O(N) temporary storage for merge counting',
      ...lesson('Binary Search', 'https://cp-algorithms.com/num_methods/binary_search.html'),
    },
  }),
  topic(21, {
    slug: 'disjoint-set-union',
    title: 'Disjoint Set Union',
    category: 'Data Structures',
    summary: 'Maintain dynamic connected components with path compression and union by size.',
    difficulty: 'MEDIUM',
    prerequisiteSlugs: ['arrays'],
    lesson: {
      title: 'DSU: Merge Components and Find Representatives',
      easyExplanation:
        'A disjoint-set union structure tracks groups that never overlap. It answers “are these connected?” and merges groups quickly, making it a natural fit for Kruskal’s minimum spanning tree and incremental connectivity.',
      detailedConcept:
        'Intuition: each component is represented by a rooted parent tree; its root is the representative. find(x) follows parents to the root and compresses the traversed path. unite(a,b) finds both roots and attaches the smaller tree under the larger, keeping trees shallow. Pseudocode: find(x): if parent[x] != x, parent[x] = find(parent[x]); return parent[x]. unite(a,b): ra=find(a), rb=find(b); if equal return false; attach smaller root to larger; update size; return true. Dry run: initially {1},{2},{3},{4}; unite(1,2), unite(3,4), unite(2,3) leaves one component, so find(1)==find(4). With both optimizations, a sequence of operations costs amortized O(alpha(N)), where inverse Ackermann alpha grows so slowly it is at most a tiny constant for practical input sizes. Edge cases: repeated union, isolated vertices, and indexing conventions. Applications: Kruskal, connectivity under edge additions, cycle detection, and offline grouping. It does not support arbitrary deletions; use rollback DSU or a different structure for that. Related: MST, offline dynamic connectivity, and DSU on tree (a separate technique).',
      patterns: [
        { name: 'Path compression', description: 'Rewrite parent links to point closer to the component root during find.', whenToUse: 'Many repeated connectivity queries.' },
        { name: 'Union by size', description: 'Attach the smaller component tree below the larger one.', whenToUse: 'Keep tree height low while joining components.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> parent, size;
    explicit DSU(int n) : parent(n), size(n, 1) {
        iota(parent.begin(), parent.end(), 0);
    }
    int find(int v) {
        return parent[v] == v ? v : parent[v] = find(parent[v]);
    }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        return true;
    }
};`,
      ...cppOnly,
      timeComplexity: 'Amortized O(alpha(N)) per operation',
      spaceComplexity: 'O(N)',
      ...lesson('Disjoint Set Union', 'https://cp-algorithms.com/data_structures/disjoint_set_union.html'),
    },
  }),
  topic(22, {
    slug: 'fenwick-tree',
    title: 'Fenwick Tree',
    category: 'Data Structures',
    summary: 'Point updates and prefix/range sums in logarithmic time using binary-indexed blocks.',
    difficulty: 'MEDIUM',
    prerequisiteSlugs: ['arrays'],
    lesson: {
      title: 'Fenwick Tree for Prefix Aggregates',
      easyExplanation:
        'A Fenwick tree stores overlapping power-of-two-sized blocks. A small number of blocks cover any prefix, so point updates and prefix-sum queries take O(log N) time with a compact array.',
      detailedConcept:
        'The low bit of i, written i & -i, is the size of the block represented at index i (using 1-based internal indices). Update walks upward by adding lowbit(i); query walks downward by subtracting lowbit(i). Pseudocode: add(i,delta): while i<=n: bit[i]+=delta; i+=lowbit(i). prefix(i): sum=0; while i>0: sum+=bit[i]; i-=lowbit(i). Range [l,r] is prefix(r)-prefix(l-1). Dry run for values [2,1,4,3]: prefix(3) visits cells 3 and 2, yielding 4+3=7; adding 5 at position 2 changes the covering blocks, so prefix(3)=12. This version assumes an additive group for range subtraction; minimum queries need restricted updates or a different structure. Edge cases: convert zero-based input exactly once, do not call add(0), and use 64-bit sums when totals can overflow int. Applications: inversion counting, frequency/order statistics, and offline sweeps. Related: segment trees and coordinate compression.',
      patterns: [
        { name: 'Prefix sum', description: 'Accumulate disjoint Fenwick blocks while clearing the lowest set bit.', whenToUse: 'Prefix sums with interleaved point updates.' },
        { name: 'Frequency order statistics', description: 'Store value frequencies and binary-lift to find the k-th present value.', whenToUse: 'Dynamic multiset counts after coordinate compression.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

struct Fenwick {
    int n;
    vector<long long> bit;
    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}
    void add(int i, long long delta) {
        for (; i <= n; i += i & -i) bit[i] += delta;
    }
    long long prefixSum(int i) const {
        long long sum = 0;
        for (; i > 0; i -= i & -i) sum += bit[i];
        return sum;
    }
    long long rangeSum(int l, int r) const {
        return prefixSum(r) - prefixSum(l - 1);
    }
};`,
      ...cppOnly,
      timeComplexity: 'O(log N) per point update or prefix/range query',
      spaceComplexity: 'O(N)',
      ...lesson('Fenwick Tree', 'https://cp-algorithms.com/data_structures/fenwick.html'),
    },
  }),
  topic(23, {
    slug: 'segment-tree',
    title: 'Segment Tree',
    category: 'Data Structures',
    summary: 'Support range queries and point updates by combining values over recursively split intervals.',
    difficulty: 'MEDIUM',
    prerequisiteSlugs: ['arrays', 'recursion'],
    lesson: {
      title: 'Segment Trees and Associative Merge Operations',
      easyExplanation:
        'A segment tree stores summaries for array intervals. Each parent combines the summaries of its two children, allowing a query or a point change to visit only logarithmically many nodes.',
      detailedConcept:
        'Choose a node summary and a merge operation that is associative; for range sum, merge is addition and the identity is 0. Recursively split [l,r) until leaves represent single elements. Pseudocode: build(node,l,r); update descends to the leaf and recomputes ancestors; query returns identity for disjoint ranges, the stored value for full cover, and merges partial answers. Dry run: for [5,2,7,1], query [1,3) combines [1,2) sum 2 and [2,3) sum 7 to return 9. A point update changes one leaf and O(log N) ancestors. Complexity is O(log N) per query/update and O(N) storage (4N is a safe recursive allocation). Edge cases: define half-open versus closed ranges consistently, use the correct identity, and do not assume every operation supports lazy propagation. Lazy range updates require a compatible mapping from updates to summaries and careful tag composition. Applications: range sums/minima, first position meeting a condition, and interval updates. Related: Fenwick trees, sparse tables, and segment-tree beats.',
      patterns: [
        { name: 'Monoid range query', description: 'Store an associative summary and its identity at each node.', whenToUse: 'Range queries with point modifications.' },
        { name: 'Lazy propagation', description: 'Defer a range update on a fully covered node and push it only when descending.', whenToUse: 'Range updates plus range queries, when update and merge algebra are compatible.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

struct SegTree {
    int n;
    vector<long long> tree;
    explicit SegTree(const vector<int>& a) : n((int)a.size()), tree(4 * max(1, (int)a.size())) {
        if (n) build(1, 0, n, a);
    }
    void build(int v, int l, int r, const vector<int>& a) {
        if (r - l == 1) { tree[v] = a[l]; return; }
        int m = l + (r - l) / 2;
        build(v * 2, l, m, a); build(v * 2 + 1, m, r, a);
        tree[v] = tree[v * 2] + tree[v * 2 + 1];
    }
    void setValue(int pos, int value, int v, int l, int r) {
        if (r - l == 1) { tree[v] = value; return; }
        int m = l + (r - l) / 2;
        if (pos < m) setValue(pos, value, v * 2, l, m);
        else setValue(pos, value, v * 2 + 1, m, r);
        tree[v] = tree[v * 2] + tree[v * 2 + 1];
    }
    long long sum(int ql, int qr, int v, int l, int r) const {
        if (qr <= l || r <= ql) return 0;
        if (ql <= l && r <= qr) return tree[v];
        int m = l + (r - l) / 2;
        return sum(ql, qr, v * 2, l, m) + sum(ql, qr, v * 2 + 1, m, r);
    }
};`,
      ...cppOnly,
      timeComplexity: 'O(N) build; O(log N) point update and range query',
      spaceComplexity: 'O(N)',
      ...lesson('Segment Tree', 'https://cp-algorithms.com/data_structures/segment_tree.html'),
    },
  }),
  topic(24, {
    slug: 'sparse-table',
    title: 'Sparse Table',
    category: 'Data Structures',
    summary: 'Precompute power-of-two interval summaries for static range minimum/maximum queries.',
    difficulty: 'MEDIUM',
    prerequisiteSlugs: ['arrays', 'binary-search'],
    lesson: {
      title: 'Sparse Tables for Immutable Range Queries',
      easyExplanation:
        'A sparse table precomputes answers for every interval whose length is a power of two. Two overlapping blocks answer an arbitrary range minimum in constant time because minimum is idempotent.',
      detailedConcept:
        'Let st[k][i] summarize the interval starting at i with length 2^k. Build st[0][i]=a[i], then st[k][i]=min(st[k-1][i],st[k-1][i+2^(k-1)]). For inclusive [l,r], let k=floor(log2(r-l+1)); answer=min(st[k][l],st[k][r-2^k+1]). The blocks may overlap, which is safe for min because min(x,x)=x. Dry run [8,3,6,2,7], query [1,4] has length 4 and k=2; the two length-4 blocks both cover the minimum 2, so answer=2. Build O(N log N), query O(1), memory O(N log N). This overlap trick is not valid for sum, since overlapping elements would be counted twice; use disjoint decomposition or a segment/Fenwick tree instead. Edge cases include empty ranges, logs for N=0, and table bounds near the end. Applications: static RMQ, LCA reductions, and range gcd. Related: segment trees and idempotent operations.',
      patterns: [
        { name: 'Overlapping-block RMQ', description: 'Combine two length-2^k intervals that cover the query.', whenToUse: 'Immutable array with min, max, or gcd queries.' },
        { name: 'Disjoint sparse table', description: 'Precompute directional aggregates to answer arbitrary associative operations.', whenToUse: 'Static range queries for operations that are not idempotent.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

struct SparseMin {
    vector<vector<int>> st;
    vector<int> log2;
    explicit SparseMin(const vector<int>& a) {
        int n = (int)a.size();
        log2.assign(n + 1, 0);
        for (int i = 2; i <= n; ++i) log2[i] = log2[i / 2] + 1;
        if (!n) return;
        st.assign(log2[n] + 1, vector<int>(n));
        st[0] = a;
        for (int k = 1; k < (int)st.size(); ++k)
            for (int i = 0; i + (1 << k) <= n; ++i)
                st[k][i] = min(st[k - 1][i], st[k - 1][i + (1 << (k - 1))]);
    }
    int query(int l, int r) const { // inclusive, requires 0 <= l <= r < n
        int k = log2[r - l + 1];
        return min(st[k][l], st[k][r - (1 << k) + 1]);
    }
};`,
      ...cppOnly,
      timeComplexity: 'O(N log N) build; O(1) per idempotent query',
      spaceComplexity: 'O(N log N)',
      ...lesson('Sparse Table', 'https://cp-algorithms.com/data_structures/sparse-table.html'),
    },
  }),
  topic(25, {
    slug: 'graph-traversal',
    title: 'BFS, DFS & Graph Traversals',
    category: 'Graph Theory',
    summary: 'Represent graphs with adjacency lists and traverse components, levels, and reachability.',
    difficulty: 'BEGINNER',
    prerequisiteSlugs: ['arrays', 'queues'],
    lesson: {
      title: 'Breadth-First and Depth-First Search',
      easyExplanation:
        'A graph traversal marks vertices so each is processed once. BFS explores by distance layers; DFS follows one route deeply before backtracking. Together they solve reachability, components, and many structural graph tasks.',
      detailedConcept:
        'Store each edge in adjacency lists; for an undirected edge add both directions. BFS marks a vertex when enqueuing it, preventing duplicate queue entries, and records the first distance and parent. DFS can use recursion or an explicit stack; iterative DFS avoids call-stack overflow on long paths. Pseudocode BFS(s): mark s, push s; while queue not empty: pop u; for each unvisited v adjacent to u: mark v, dist[v]=dist[u]+1, push v. Dry run on 1-2,1-3,2-4: BFS from 1 visits 1,2,3,4 and assigns dist[4]=2; DFS may visit 1,2,4,3 depending on neighbor order. Both run O(V+E). Edge cases: disconnected graphs require starting from every unvisited vertex; self-loops and parallel edges are valid; directed edges must not be inserted backwards. Applications: unweighted shortest paths, flood fill, bipartite checking, components, and topological algorithms. Related: Dijkstra for nonnegative weights, SCC, and low-link DFS.',
      patterns: [
        { name: 'BFS layers', description: 'Use a FIFO queue and assign distance on first discovery.', whenToUse: 'Shortest path in an unweighted graph or minimum number of moves.' },
        { name: 'Connected components', description: 'Start a traversal at every vertex not yet visited.', whenToUse: 'Count or label components in an undirected graph.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

vector<int> bfsDistances(const vector<vector<int>>& graph, int source) {
    vector<int> dist(graph.size(), -1);
    queue<int> q;
    dist[source] = 0;
    q.push(source);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : graph[u]) {
            if (dist[v] != -1) continue;
            dist[v] = dist[u] + 1;
            q.push(v);
        }
    }
    return dist;
}`,
      ...cppOnly,
      timeComplexity: 'O(V + E)',
      spaceComplexity: 'O(V + E) for graph and traversal state',
      ...lesson('Breadth-First Search', 'https://cp-algorithms.com/graph/breadth-first-search.html', [
        { label: 'Depth-First Search', url: 'https://cp-algorithms.com/graph/depth-first-search.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(26, {
    slug: 'shortest-paths',
    title: 'Shortest Paths',
    category: 'Graph Theory',
    summary: 'Choose BFS, 0-1 BFS, Dijkstra, Bellman–Ford, or Floyd–Warshall from the edge-weight model.',
    difficulty: 'HARD',
    prerequisiteSlugs: ['graph-traversal', 'heaps'],
    lesson: {
      title: 'Shortest-Path Algorithms by Weight Constraints',
      easyExplanation:
        'There is no single shortest-path algorithm for every graph. Unweighted edges call for BFS; weights 0 or 1 call for a deque; arbitrary nonnegative weights call for Dijkstra; negative edges require Bellman–Ford or another suitable method.',
      detailedConcept:
        'All these methods repeatedly relax edges: if dist[u]+w improves dist[v], update dist[v]. Dijkstra finalizes the smallest unsettled distance and is correct only when edge weights are nonnegative. Pseudocode: initialize dist[s]=0 and others=INF; push (0,s); pop minimum; skip stale entries; relax outgoing edges and push improved pairs. Dry run s->a(4), s->b(1), b->a(2): queue first sees a=4,b=1; processing b improves a to 3; the stale a=4 entry is ignored and final a=3. With a binary heap this is O((V+E)log V). Bellman–Ford takes O(VE) and can detect reachable negative cycles after V-1 rounds; 0-1 BFS takes O(V+E); Floyd–Warshall takes O(V^3) for all pairs. Guard INF addition and store distances in 64-bit integers. Applications: route planning, state graphs, arbitrage/negative-cycle analysis, and all-pairs queries. Related: DAG shortest paths, Johnson reweighting, and minimum-cost flow.',
      patterns: [
        { name: 'Dijkstra with stale-entry check', description: 'Use a min-priority queue and ignore entries whose distance is no longer current.', whenToUse: 'Single-source shortest paths with nonnegative weights.' },
        { name: '0-1 BFS', description: 'Push zero-weight relaxations to the deque front and weight-one relaxations to the back.', whenToUse: 'Every edge weight is exactly 0 or 1.' },
        { name: 'Bellman–Ford', description: 'Relax all edges V-1 times and check one more round for a reachable negative cycle.', whenToUse: 'Negative edge weights or negative-cycle detection.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;
using Edge = pair<int, long long>;

vector<long long> dijkstra(const vector<vector<Edge>>& graph, int source) {
    const long long INF = numeric_limits<long long>::max() / 4;
    vector<long long> dist(graph.size(), INF);
    priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> pq;
    dist[source] = 0;
    pq.push({0, source});
    while (!pq.empty()) {
        auto [du, u] = pq.top(); pq.pop();
        if (du != dist[u]) continue;
        for (auto [v, w] : graph[u]) {
            if (du + w < dist[v]) {
                dist[v] = du + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}`,
      ...cppOnly,
      timeComplexity: 'Dijkstra O((V + E) log V); other variants depend on constraints',
      spaceComplexity: 'O(V + E)',
      ...lesson('Dijkstra', 'https://cp-algorithms.com/graph/dijkstra.html', [
        { label: 'Bellman–Ford', url: 'https://cp-algorithms.com/graph/bellman_ford.html', source: 'CP-Algorithms' },
        { label: '0-1 BFS', url: 'https://cp-algorithms.com/graph/01_bfs.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(27, {
    slug: 'minimum-spanning-tree',
    title: 'Minimum Spanning Trees',
    category: 'Graph Theory',
    summary: 'Connect every vertex at minimum total edge weight using Kruskal or Prim.',
    difficulty: 'MEDIUM',
    prerequisiteSlugs: ['disjoint-set-union', 'shortest-paths'],
    lesson: {
      title: 'Kruskal’s Algorithm and the Cut Property',
      easyExplanation:
        'A spanning tree connects all vertices without cycles. A minimum spanning tree (MST) is a spanning tree with the least sum of edge weights. Kruskal sorts edges and accepts an edge only when it joins two previously separate components.',
      detailedConcept:
        'The safe-edge intuition comes from the cut property: for any cut separating vertices into two sets, a lightest edge crossing that cut belongs to some MST. Kruskal processes edges in nondecreasing weight order and DSU detects cycles. Pseudocode: sort edges; for each (w,u,v), if unite(u,v), add w; stop after V-1 accepted edges. Dry run: edges (1,2,1),(2,3,2),(1,3,5) accept the first two; the third closes a cycle and is rejected, giving weight 3. Complexity O(E log E), dominated by sorting. If fewer than V-1 edges are accepted, the graph is disconnected and no spanning tree exists (the chosen edges form a minimum spanning forest). Negative weights are allowed. Edge cases: parallel edges, self-loops, and disconnected input. Applications: network design, clustering, and bottleneck connectivity. Prim grows a tree from a start vertex and is often convenient with adjacency lists. Related: DSU, second-best MST, and the difference between shortest-path trees and minimum spanning trees.',
      patterns: [
        { name: 'Kruskal + DSU', description: 'Sort edges and join endpoints only when their components differ.', whenToUse: 'Sparse graph; edge list is already available.' },
        { name: 'Prim + priority queue', description: 'Repeatedly add the cheapest edge leaving the current tree.', whenToUse: 'Adjacency-list representation or dense graph variants.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;
struct DSU {
    vector<int> p, sz;
    DSU(int n) : p(n), sz(n, 1) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        p[b] = a; sz[a] += sz[b]; return true;
    }
};
struct Edge { int u, v; long long w; };
long long kruskal(int n, vector<Edge> edges) {
    sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) { return a.w < b.w; });
    DSU dsu(n);
    long long total = 0;
    int used = 0;
    for (const auto& e : edges) if (dsu.unite(e.u, e.v)) {
        total += e.w;
        if (++used == n - 1) break;
    }
    if (used != n - 1) throw invalid_argument("graph is disconnected");
    return total;
}`,
      ...cppOnly,
      timeComplexity: 'O(E log E)',
      spaceComplexity: 'O(V + E)',
      ...lesson('Kruskal', 'https://cp-algorithms.com/graph/mst_kruskal.html', [
        { label: 'Prim', url: 'https://cp-algorithms.com/graph/mst_prim.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(28, {
    slug: 'scc-and-bridges',
    title: 'SCCs, Bridges & Articulation Points',
    category: 'Graph Theory',
    summary: 'Find directed strongly connected components and critical edges or vertices in undirected graphs.',
    difficulty: 'EXPERT',
    prerequisiteSlugs: ['graph-traversal'],
    lesson: {
      title: 'Low-Link Structure: Components and Critical Connections',
      easyExplanation:
        'A strongly connected component is a maximal directed region where every vertex can reach every other. In an undirected graph, a bridge is an edge whose removal disconnects its component, while an articulation point is a vertex whose removal does so.',
      detailedConcept:
        'Kosaraju finds SCCs with two DFS passes: record vertices by finishing time in the original graph, then process reverse finishing order on the transposed graph; each reverse-graph DFS is one SCC. For undirected bridges, DFS timestamps tin[v] and low[v] track the earliest ancestor reachable from a subtree using tree edges plus at most one back edge. A DFS tree edge (v,to) is a bridge exactly when low[to] > tin[v]. An articulation root needs at least two DFS children; a non-root v is a cut vertex if some child has low[child] >= tin[v]. Dry run on a path 1-2-3: each tree edge has low[child]=tin[child], so both edges are bridges and vertex 2 is an articulation point. Complexity O(V+E). Handle disconnected graphs and distinguish the parent edge by edge ID, not only parent vertex, when parallel edges exist. Applications: condensation DAGs, dependency analysis, network resilience, and 2-SAT. Related: DFS, topological order, low-link values, and strong orientation.',
      patterns: [
        { name: 'Kosaraju two-pass SCC', description: 'Finish-time order in G, then component traversals in reversed G.', whenToUse: 'SCC decomposition with a simple implementation and memory for the transpose.' },
        { name: 'Low-link DFS', description: 'Propagate the minimum reachable entry time from each subtree.', whenToUse: 'Bridges and articulation points in undirected graphs.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

vector<vector<int>> stronglyConnectedComponents(const vector<vector<int>>& g) {
    int n = g.size();
    vector<vector<int>> rg(n), components;
    for (int u = 0; u < n; ++u) for (int v : g[u]) rg[v].push_back(u);
    vector<char> seen(n, false);
    vector<int> order;
    function<void(int)> dfs1 = [&](int u) {
        seen[u] = true;
        for (int v : g[u]) if (!seen[v]) dfs1(v);
        order.push_back(u);
    };
    for (int u = 0; u < n; ++u) if (!seen[u]) dfs1(u);
    fill(seen.begin(), seen.end(), false);
    function<void(int, vector<int>&)> dfs2 = [&](int u, vector<int>& comp) {
        seen[u] = true; comp.push_back(u);
        for (int v : rg[u]) if (!seen[v]) dfs2(v, comp);
    };
    reverse(order.begin(), order.end());
    for (int u : order) if (!seen[u]) {
        components.emplace_back();
        dfs2(u, components.back());
    }
    return components;
}`,
      ...cppOnly,
      timeComplexity: 'O(V + E)',
      spaceComplexity: 'O(V + E)',
      ...lesson('Strongly Connected Components', 'https://cp-algorithms.com/graph/strongly-connected-components.html', [
        { label: 'Bridge Search', url: 'https://cp-algorithms.com/graph/bridge-searching.html', source: 'CP-Algorithms' },
        { label: 'Articulation Points', url: 'https://cp-algorithms.com/graph/cutpoints.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(29, {
    slug: 'lowest-common-ancestor',
    title: 'Lowest Common Ancestor',
    category: 'Tree Algorithms',
    summary: 'Answer ancestor and path queries with binary lifting on a rooted tree.',
    difficulty: 'HARD',
    prerequisiteSlugs: ['trees', 'binary-search'],
    lesson: {
      title: 'LCA with Binary Lifting',
      easyExplanation:
        'The lowest common ancestor of u and v is the deepest vertex that is an ancestor of both. Binary lifting stores each vertex’s 2^k-th ancestor, so moving up large distances and finding the shared ancestor take logarithmic time.',
      detailedConcept:
        'Root the tree and compute depth[v] and up[v][k], where up[v][k] is the ancestor 2^k edges above v. First lift the deeper query vertex until depths match. If they differ, examine k from large to small and lift both whenever their 2^k ancestors differ; their parent is then the LCA. Pseudocode: lift(v,d); if u==v return u; for k descending: if up[u][k]!=up[v][k], set both to those ancestors; return parent[u]. Dry run: rooted tree 1->{2,3}, 2->{4,5}; LCA(4,5)=2 because after equalizing depths, both children lift to 2. Preprocessing O(N log N), each query O(log N), memory O(N log N). Edge cases: define the root’s parent as itself, size the table to cover maximum depth, and use a forest-aware component check if the input is not one tree. Applications: tree path queries and distance(u,v)=depth[u]+depth[v]-2*depth[lca]. Related: Euler tours + RMQ, Tarjan offline LCA, and heavy-light decomposition.',
      patterns: [
        { name: 'Lift by bits', description: 'Apply precomputed 2^k ancestor jumps for each set bit of the distance.', whenToUse: 'k-th ancestor queries or depth equalization.' },
        { name: 'LCA path distance', description: 'Use depths and the LCA to compute the number or weighted sum of edges on a path.', whenToUse: 'Many static path-distance queries on a tree.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

struct LCA {
    int n, LOG;
    vector<int> depth;
    vector<vector<int>> up;
    LCA(const vector<vector<int>>& g, int root = 0) : n(g.size()), LOG(1), depth(n, 0) {
        while ((1 << LOG) <= max(1, n)) ++LOG;
        up.assign(LOG, vector<int>(n, root));
        vector<int> parent(n, -1), order{root};
        parent[root] = root;
        for (int i = 0; i < (int)order.size(); ++i) {
            int u = order[i];
            for (int v : g[u]) if (parent[v] == -1) {
                parent[v] = u; depth[v] = depth[u] + 1; order.push_back(v);
            }
        }
        up[0] = parent;
        for (int k = 1; k < LOG; ++k)
            for (int v = 0; v < n; ++v) up[k][v] = up[k - 1][up[k - 1][v]];
    }
    int lift(int v, int d) const {
        for (int k = 0; k < LOG; ++k) if (d & (1 << k)) v = up[k][v];
        return v;
    }
    int query(int a, int b) const {
        if (depth[a] < depth[b]) swap(a, b);
        a = lift(a, depth[a] - depth[b]);
        if (a == b) return a;
        for (int k = LOG - 1; k >= 0; --k)
            if (up[k][a] != up[k][b]) { a = up[k][a]; b = up[k][b]; }
        return up[0][a];
    }
};`,
      ...cppOnly,
      timeComplexity: 'O(N log N) preprocessing; O(log N) per query',
      spaceComplexity: 'O(N log N)',
      ...lesson('Lowest Common Ancestor', 'https://cp-algorithms.com/graph/lca_binary_lifting.html'),
    },
  }),
  topic(30, {
    slug: 'dp-optimizations',
    title: 'Dynamic Programming Optimizations',
    category: 'Dynamic Programming',
    summary: 'Reduce transition costs with divide-and-conquer optimization and Knuth optimization under proven conditions.',
    difficulty: 'EXPERT',
    prerequisiteSlugs: ['dynamic-programming', 'binary-search'],
    lesson: {
      title: 'Monotone Optima and Divide-and-Conquer DP',
      easyExplanation:
        'Some dynamic programs have a transition that checks every previous state, producing O(KN²) work. If the best predecessor moves only forward as the target index increases, divide-and-conquer can compute each layer in O(N log N).',
      detailedConcept:
        'For a recurrence dp[g][i]=min over j<i of prev[j]+cost(j,i), define opt[g][i] as the smallest minimizing j. Divide-and-conquer optimization is valid only when opt[g][i] is nondecreasing in i; prove this from the cost structure (often via quadrangle inequality), do not assume it from examples. Pseudocode for a layer: solve(L,R,optL,optR); at mid scan j in [optL,min(mid-1,optR)], record best; recurse left with [optL,bestJ], right with [bestJ,optR]. Dry run: with convex partition cost, if state i=6 chooses j=3, later states cannot be searched from earlier candidates if monotonicity holds; the recursion reuses that boundary. Complexity O(N log N) per layer with this straightforward scan, versus O(N²); some formulations can reach O(N) per layer. Knuth optimization is a different, stronger method for interval DP with a quadrangle inequality and monotone opt bounds, often reducing O(N³) to O(N²). Edge cases: impossible states, ties (choose a consistent extremum), and invalid bounds. Applications: partitioning arrays, optimal merge/interval DP, and clustering. Related: convex hull trick, Li Chao tree, SMAWK, and Knuth optimization.',
      patterns: [
        { name: 'Divide-and-conquer DP', description: 'Recursively compute a midpoint while restricting candidate optima using monotonicity.', whenToUse: 'Layered DP whose optimal predecessor index is nondecreasing.' },
        { name: 'Knuth optimization', description: 'Restrict interval-DP optima using opt[l][r-1] <= opt[l][r] <= opt[l+1][r].', whenToUse: 'Interval recurrence satisfying the specific quadrangle and monotonicity conditions.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;
using ll = long long;
const ll INF = (1LL << 62);

// prev[j] + cost(j, i); valid only when optimal j is monotone in i.
void computeLayer(int left, int right, int optLeft, int optRight,
                  const vector<ll>& prev, vector<ll>& cur,
                  const vector<ll>& prefix) {
    if (left > right) return;
    int mid = left + (right - left) / 2;
    pair<ll,int> best{INF, -1};
    for (int j = optLeft; j <= min(mid - 1, optRight); ++j) {
        if (prev[j] == INF) continue;
        ll segmentSum = prefix[mid] - prefix[j];
        ll candidate = prev[j] + segmentSum * segmentSum;
        if (candidate < best.first) best = {candidate, j};
    }
    cur[mid] = best.first;
    int opt = best.second == -1 ? optLeft : best.second;
    computeLayer(left, mid - 1, optLeft, opt, prev, cur, prefix);
    computeLayer(mid + 1, right, opt, optRight, prev, cur, prefix);
}`,
      ...cppOnly,
      timeComplexity: 'O(N log N) per layer for the shown divide-and-conquer recurrence',
      spaceComplexity: 'O(N) per DP layer, plus O(log N) recursion depth',
      ...lesson('Divide and Conquer DP Optimization', 'https://cp-algorithms.com/dynamic_programming/divide-and-conquer-dp.html', [
        { label: 'Knuth Optimization', url: 'https://cp-algorithms.com/dynamic_programming/knuth-optimization.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(31, {
    slug: 'combinatorics',
    title: 'Combinatorics & Counting',
    category: 'Math & Low-Level',
    summary: 'Count arrangements with binomial coefficients, factorials, modular inverses, and inclusion-exclusion.',
    difficulty: 'MEDIUM',
    prerequisiteSlugs: ['number-theory'],
    lesson: {
      title: 'Binomial Coefficients and Modular Counting',
      easyExplanation:
        'The binomial coefficient C(n,k) counts ways to choose k objects from n when order does not matter. In programming problems, counts grow quickly, so modular arithmetic and precomputed factorials are common.',
      detailedConcept:
        'The identity C(n,k)=n!/(k!(n-k)!) follows by counting ordered selections and dividing by the k! and (n-k)! internal orders. Under a prime modulus p with n<p, division means multiplying by modular inverses: invFact[x]=(fact[x])^(p-2) mod p by Fermat’s little theorem. Pseudocode: precompute fact[i]=fact[i-1]*i mod p; compute invFact[n]; walk downward invFact[i-1]=invFact[i]*i; answer=fact[n]*invFact[k]*invFact[n-k]. Dry run C(5,2)=120/(2*6)=10; modulo a large prime the same modular expression yields 10. Precompute O(N), answer O(1). The inverse formula is invalid when factorial contains a factor of p; for n>=p use Lucas theorem or a suitable prime-power method. Edge cases k<0, k>n, p constraints, and product overflow before reduction matter. Applications: paths in grids, subset selection, probability, and counting partitions. Related: Catalan numbers, inclusion-exclusion, stars and bars, and generating functions.',
      patterns: [
        { name: 'Factorial and inverse factorial tables', description: 'Precompute factorial products and modular inverses for repeated queries.', whenToUse: 'Many nCr queries with maximum n below a prime modulus.' },
        { name: 'Inclusion-exclusion', description: 'Add and subtract counts of intersections to remove overcounted objects.', whenToUse: 'Count objects satisfying several “avoid this property” constraints.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;
using ll = long long;

struct Combinations {
    static constexpr ll MOD = 1'000'000'007;
    vector<ll> fact, invFact;
    static ll modPow(ll a, ll e) {
        ll result = 1;
        for (; e; e >>= 1, a = a * a % MOD)
            if (e & 1) result = result * a % MOD;
        return result;
    }
    explicit Combinations(int n) : fact(n + 1, 1), invFact(n + 1, 1) {
        if (n >= MOD) throw invalid_argument("requires n < MOD");
        for (int i = 1; i <= n; ++i) fact[i] = fact[i - 1] * i % MOD;
        invFact[n] = modPow(fact[n], MOD - 2);
        for (int i = n; i > 0; --i) invFact[i - 1] = invFact[i] * i % MOD;
    }
    ll choose(int n, int k) const {
        if (k < 0 || k > n) return 0;
        return fact[n] * invFact[k] % MOD * invFact[n - k] % MOD;
    }
};`,
      ...cppOnly,
      timeComplexity: 'O(N) precomputation; O(1) per nCr query',
      spaceComplexity: 'O(N)',
      ...lesson('Binomial Coefficients', 'https://cp-algorithms.com/combinatorics/binomial-coefficients.html', [
        { label: 'Inclusion-Exclusion', url: 'https://cp-algorithms.com/combinatorics/inclusion-exclusion.html', source: 'CP-Algorithms' },
        { label: 'Catalan Numbers', url: 'https://cp-algorithms.com/combinatorics/catalan-numbers.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(32, {
    slug: 'advanced-strings',
    title: 'String Algorithms: Z, Trie & Suffix Array',
    category: 'String Processing',
    summary: 'Linear-time pattern matching, prefix structure, multi-pattern tries, and suffix ordering.',
    difficulty: 'HARD',
    prerequisiteSlugs: ['strings', 'arrays'],
    lesson: {
      title: 'Linear-Time Pattern Matching with the Z-Function',
      easyExplanation:
        'The Z-function at position i is the length of the longest prefix of the string that also begins at i. It reuses a known matching interval, so every character is compared only a small number of times overall.',
      detailedConcept:
        'Maintain a half-open interval [l,r) whose substring equals the prefix. For each i, if i<r initialize z[i]=min(r-i,z[i-l]); then extend while s[z[i]]==s[i+z[i]], and update [l,r) if the match reaches farther. Pseudocode follows exactly those steps. To find pattern p in text t, compute Z(p + delimiter + t), where delimiter is not in the alphabet; every text position with z>=|p| is a match. Dry run on "aaaaa": z[1]=4, z[2]=3, z[3]=2, z[4]=1; the maintained interval prevents rescanning the repeated run. Time O(N), extra space O(N). Edge cases: choose a truly absent delimiter or use an integer sequence encoding, define z[0] consistently, and handle an empty pattern explicitly. A trie shares prefixes among many patterns; Aho–Corasick adds failure links for multi-pattern search. A suffix array orders all suffixes and supports substring-related queries with LCP data. Applications include exact matching, borders, periodicity, and repeated substrings. Related: KMP prefix function, rolling hash, suffix array/tree/automaton, and Manacher.',
      patterns: [
        { name: 'Z pattern search', description: 'Run the Z algorithm on pattern + separator + text.', whenToUse: 'Find all exact occurrences of one pattern in a text.' },
        { name: 'Trie / Aho–Corasick', description: 'Share prefixes and use failure links to search many patterns in one scan.', whenToUse: 'Dictionary lookup or many patterns against a large text.' },
        { name: 'Suffix array + LCP', description: 'Sort suffixes lexicographically and compare adjacent common prefixes.', whenToUse: 'Substring order, distinct substrings, or repeated-substring tasks.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

vector<int> zFunction(const string& s) {
    int n = (int)s.size();
    vector<int> z(n);
    for (int i = 1, l = 0, r = 0; i < n; ++i) {
        if (i < r) z[i] = min(r - i, z[i - l]);
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) ++z[i];
        if (i + z[i] > r) { l = i; r = i + z[i]; }
    }
    return z;
}`,
      ...cppOnly,
      timeComplexity: 'O(N) for the Z-function; suffix arrays typically O(N log N)',
      spaceComplexity: 'O(N)',
      ...lesson('Z-Function', 'https://cp-algorithms.com/string/z-function.html', [
        { label: 'Suffix Array', url: 'https://cp-algorithms.com/string/suffix-array.html', source: 'CP-Algorithms' },
        { label: 'Aho–Corasick', url: 'https://cp-algorithms.com/string/aho_corasick.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(33, {
    slug: 'computational-geometry',
    title: 'Computational Geometry',
    category: 'Geometry',
    summary: 'Use orientation and robust predicates for segment tests, polygon area, convex hulls, and distances.',
    difficulty: 'HARD',
    prerequisiteSlugs: ['arrays', 'sorting'],
    lesson: {
      title: 'Orientation, Segment Intersection & Convex Hull',
      easyExplanation:
        'Geometry algorithms often reduce shapes to a few exact predicates. The cross product tells whether three points turn left, turn right, or are collinear; that orientation test is the foundation of segment intersection and convex hull construction.',
      detailedConcept:
        'For points a,b,c, cross(b-a,c-a)>0 means a counter-clockwise turn, <0 clockwise, and 0 collinear. Segment intersection combines orientation tests with bounding-box checks for collinear cases. The monotone-chain convex hull sorts points and builds lower and upper chains, removing the last point while the turn is not the desired strict convex turn. Pseudocode: sort unique points; for each point, pop while cross(last2,last,p)<=0; append; repeat in reverse for upper chain; remove duplicate endpoints. Dry run on square corners plus an interior point: sorted scan removes the interior point because it creates a non-left turn in one chain; the resulting hull has four corners. Complexity O(N log N), mainly sorting. Edge cases: duplicate points, all-collinear input, whether boundary-collinear points belong in the hull, and overflow in coordinate products. Use 128-bit intermediates when coordinate bounds can make 64-bit products unsafe. Applications: convex hull, polygon area, line/segment intersection, and farthest-pair geometry. Related: sweep line, rotating calipers, Minkowski sum, and half-plane intersection.',
      patterns: [
        { name: 'Orientation predicate', description: 'Evaluate the sign of a 2D cross product.', whenToUse: 'Left/right turns, point-on-line checks, and segment intersection.' },
        { name: 'Monotone chain hull', description: 'Build lower and upper convex chains after sorting points.', whenToUse: 'Convex hull of a set of planar points in O(N log N).' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;
using i128 = __int128_t;
struct Point {
    long long x, y;
    bool operator<(const Point& other) const {
        return tie(x, y) < tie(other.x, other.y);
    }
    bool operator==(const Point& other) const { return x == other.x && y == other.y; }
};
i128 cross(Point a, Point b, Point c) {
    return ((i128)b.x - a.x) * ((i128)c.y - a.y)
         - ((i128)b.y - a.y) * ((i128)c.x - a.x);
}
vector<Point> convexHull(vector<Point> p) {
    sort(p.begin(), p.end());
    p.erase(unique(p.begin(), p.end()), p.end());
    if (p.size() <= 1) return p;
    vector<Point> h;
    for (Point x : p) {
        while (h.size() >= 2 && cross(h[h.size()-2], h.back(), x) <= 0) h.pop_back();
        h.push_back(x);
    }
    size_t lowerSize = h.size();
    for (int i = (int)p.size() - 2; i >= 0; --i) {
        while (h.size() > lowerSize && cross(h[h.size()-2], h.back(), p[i]) <= 0) h.pop_back();
        h.push_back(p[i]);
    }
    h.pop_back();
    return h;
}`,
      ...cppOnly,
      timeComplexity: 'O(N log N)',
      spaceComplexity: 'O(N)',
      ...lesson('Basic Geometry', 'https://cp-algorithms.com/geometry/basic-geometry.html', [
        { label: 'Convex Hull', url: 'https://cp-algorithms.com/geometry/convex-hull.html', source: 'CP-Algorithms' },
        { label: 'Segment Intersection', url: 'https://cp-algorithms.com/geometry/check-segments-intersection.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(34, {
    slug: 'network-flow',
    title: 'Maximum Flow & Bipartite Matching',
    category: 'Graph Theory',
    summary: 'Model capacity constraints with residual edges; use Dinic for general maximum-flow problems.',
    difficulty: 'EXPERT',
    prerequisiteSlugs: ['graph-traversal'],
    lesson: {
      title: 'Residual Graphs and Dinic’s Algorithm',
      easyExplanation:
        'A flow sends units from a source to a sink without exceeding edge capacities or violating conservation at intermediate vertices. Residual edges represent how much more flow can be sent—or undone—along each direction.',
      detailedConcept:
        'Each original edge u->v with capacity c has a reverse residual edge v->u initially 0. An augmenting path sends its bottleneck amount, reducing forward residual capacity and increasing reverse capacity. Dinic repeatedly builds a BFS level graph, then uses DFS to send a blocking flow along edges that advance exactly one level. Pseudocode: while BFS reaches sink: reset current-edge pointers; repeatedly DFS(s,INF) until no flow remains. Dry run: a path with capacities 3 and 2 can send 2 units; the residual capacities become 1 and 0, and reverse edges record the ability to reroute. Dinic is O(V²E) in general and much faster on many structured graphs; for unit-capacity bipartite graphs, specialized bounds apply. Edge cases: use 64-bit capacity totals, add reverse edges with correct indices, and distinguish unreachable sink from zero extra flow. Bipartite matching is a unit-capacity flow network: source-to-left, left-to-right, right-to-sink. Applications: assignment, edge-disjoint paths, and min-cut. Related: max-flow/min-cut theorem, matching, circulation with demands, and min-cost flow.',
      patterns: [
        { name: 'Residual graph', description: 'Store paired forward/reverse edges and update both capacities after augmenting.', whenToUse: 'Any flow algorithm that may need to reroute earlier choices.' },
        { name: 'Bipartite matching as flow', description: 'Connect source to left vertices, candidate pairs, then right vertices to sink.', whenToUse: 'Maximum assignment between two disjoint sets.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;
using ll = long long;

struct Dinic {
    struct Edge { int to, rev; ll cap; };
    int n;
    vector<vector<Edge>> g;
    vector<int> level, it;
    explicit Dinic(int n) : n(n), g(n), level(n), it(n) {}
    void addEdge(int u, int v, ll cap) {
        Edge a{v, (int)g[v].size(), cap};
        Edge b{u, (int)g[u].size(), 0};
        g[u].push_back(a); g[v].push_back(b);
    }
    bool bfs(int s, int t) {
        fill(level.begin(), level.end(), -1);
        queue<int> q; level[s] = 0; q.push(s);
        while (!q.empty()) {
            int u = q.front(); q.pop();
            for (const auto& e : g[u]) if (e.cap > 0 && level[e.to] == -1) {
                level[e.to] = level[u] + 1; q.push(e.to);
            }
        }
        return level[t] != -1;
    }
    ll dfs(int u, int t, ll flow) {
        if (u == t || flow == 0) return flow;
        for (int& i = it[u]; i < (int)g[u].size(); ++i) {
            Edge& e = g[u][i];
            if (e.cap == 0 || level[e.to] != level[u] + 1) continue;
            ll pushed = dfs(e.to, t, min(flow, e.cap));
            if (!pushed) continue;
            e.cap -= pushed; g[e.to][e.rev].cap += pushed;
            return pushed;
        }
        return 0;
    }
    ll maxFlow(int s, int t) {
        ll flow = 0;
        while (bfs(s, t)) {
            fill(it.begin(), it.end(), 0);
            while (ll pushed = dfs(s, t, numeric_limits<ll>::max())) flow += pushed;
        }
        return flow;
    }
};`,
      ...cppOnly,
      timeComplexity: 'Dinic O(V²E) general bound',
      spaceComplexity: 'O(V + E)',
      ...lesson('Dinic’s Algorithm', 'https://cp-algorithms.com/graph/dinic.html', [
        { label: 'Bipartite Matching', url: 'https://cp-algorithms.com/graph/kuhn_maximum_bipartite_matching.html', source: 'CP-Algorithms' },
        { label: 'Minimum-Cost Flow', url: 'https://cp-algorithms.com/graph/min_cost_flow.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(35, {
    slug: 'fft-and-polynomials',
    title: 'FFT & Polynomial Multiplication',
    category: 'Advanced Algorithms',
    summary: 'Transform polynomial coefficients to pointwise products and recover their convolution efficiently.',
    difficulty: 'EXPERT',
    prerequisiteSlugs: ['number-theory', 'recursion'],
    lesson: {
      title: 'Fast Fourier Transform for Convolution',
      easyExplanation:
        'Multiplying two polynomials directly costs quadratic time because every coefficient pair contributes to a result. The FFT changes representation so multiplication becomes pointwise, then transforms back to obtain all pairwise sums.',
      detailedConcept:
        'For coefficient arrays a and b, their product coefficient c[k]=sum(i+j=k) a[i]b[j] is a convolution. Pad both arrays with zeros to a power of two at least |a|+|b|-1. The Cooley–Tukey FFT recursively separates even and odd indices, combines them using roots of unity, multiplies transformed values pointwise, then applies the inverse transform and divides by the padded length. Pseudocode: FFT(A); FFT(B); C[i]=A[i]*B[i]; inverseFFT(C). Dry run: [1,2] * [3,4] yields [3,10,8]: the middle coefficient is 1*4+2*3. Complexity O(N log N), versus O(N²). Floating-point roundoff can corrupt large integer coefficients; use suitable number-theoretic transforms under compatible primes or multiple moduli with CRT when exactness is required. Edge cases: choose enough padding to avoid cyclic convolution, handle empty polynomials, and round only when error bounds justify it. Applications: large integer multiplication, pair-sum counts, and polynomial products. Related: NTT, CRT, generating functions, and formal power series.',
      patterns: [
        { name: 'Convolution', description: 'Transform, multiply pointwise, and inverse-transform coefficient arrays.', whenToUse: 'All pairwise sums/products are needed and the input is large.' },
        { name: 'Number-theoretic transform', description: 'Perform the same divide-and-conquer transform modulo an NTT-friendly prime.', whenToUse: 'Exact modular coefficients where floating-point error is unacceptable.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;
using cd = complex<double>;
const double PI = acos(-1.0);

void fft(vector<cd>& a, bool invert) {
    int n = (int)a.size();
    for (int i = 1, j = 0; i < n; ++i) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    for (int len = 2; len <= n; len <<= 1) {
        double angle = 2 * PI / len * (invert ? -1 : 1);
        cd root(cos(angle), sin(angle));
        for (int i = 0; i < n; i += len) {
            cd w(1);
            for (int j = 0; j < len / 2; ++j) {
                cd u = a[i + j], v = a[i + j + len / 2] * w;
                a[i + j] = u + v; a[i + j + len / 2] = u - v;
                w *= root;
            }
        }
    }
    if (invert) for (cd& x : a) x /= n;
}

vector<long long> multiplyPolynomials(const vector<int>& a, const vector<int>& b) {
    if (a.empty() || b.empty()) return {};
    int n = 1;
    while (n < (int)a.size() + (int)b.size() - 1) n <<= 1;
    vector<cd> fa(n), fb(n);
    for (int i = 0; i < (int)a.size(); ++i) fa[i] = a[i];
    for (int i = 0; i < (int)b.size(); ++i) fb[i] = b[i];
    fft(fa, false); fft(fb, false);
    for (int i = 0; i < n; ++i) fa[i] *= fb[i];
    fft(fa, true);
    vector<long long> result(a.size() + b.size() - 1);
    for (int i = 0; i < (int)result.size(); ++i)
        result[i] = llround(fa[i].real());
    return result;
}`,
      ...cppOnly,
      timeComplexity: 'O(N log N) for padded length N',
      spaceComplexity: 'O(N)',
      ...lesson('Fast Fourier Transform', 'https://cp-algorithms.com/algebra/fft.html'),
    },
  }),
  topic(36, {
    slug: 'suffix-arrays',
    title: 'Suffix Arrays & LCP',
    category: 'String Processing',
    summary: 'Order all suffixes of a string and use longest-common-prefix data for substring queries.',
    difficulty: 'EXPERT',
    prerequisiteSlugs: ['advanced-strings', 'sorting'],
    lesson: {
      title: 'Suffix Array by Doubling',
      easyExplanation:
        'A suffix array stores starting positions of a string’s suffixes in lexicographic order. Once suffixes are sorted, substring comparisons and repeated-substring questions can be reduced to neighboring suffixes and their longest common prefixes.',
      detailedConcept:
        'The doubling method first sorts suffixes by their first character, then repeatedly sorts by a pair of ranks: rank at position i and rank i+len characters later. Each round doubles the compared prefix length until all suffixes have distinct ranks. Pseudocode: initialize suffix positions; for len=1,2,4,... sort by (rank[i], rank[i+len] or -1); assign new ranks; stop when ranks are unique. Dry run on "banana": initial equal-character groups split further as ranks include 1,2,4-character prefixes, eventually giving suffix order [5,3,1,0,4,2] for the full string including the empty/terminator convention; implementations must state whether a sentinel suffix is included. This comparison-sort version costs O(N log²N); counting/radix sorting each round reduces it to O(N log N). Kasai’s algorithm builds LCP of adjacent suffixes in O(N). Edge cases: repeated characters, empty strings, sentinel ordering, and byte/alphabet assumptions. Applications: distinct substrings, repeated patterns, and substring search. Related: suffix tree, suffix automaton, Z/KMP, and rolling hash.',
      patterns: [
        { name: 'Doubling ranks', description: 'Sort suffixes by pairs of ranks representing twice as much prefix.', whenToUse: 'Build a suffix array without a suffix-tree implementation.' },
        { name: 'LCP + suffix array', description: 'Use longest common prefixes between adjacent suffixes to count or locate repeats.', whenToUse: 'Distinct substrings and longest repeated-substring tasks.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

vector<int> suffixArray(const string& s) {
    int n = (int)s.size();
    vector<int> sa(n), rank(n), nextRank(n);
    iota(sa.begin(), sa.end(), 0);
    for (int i = 0; i < n; ++i) rank[i] = (unsigned char)s[i];
    for (int len = 1; len < n; len <<= 1) {
        sort(sa.begin(), sa.end(), [&](int a, int b) {
            if (rank[a] != rank[b]) return rank[a] < rank[b];
            int ra = a + len < n ? rank[a + len] : -1;
            int rb = b + len < n ? rank[b + len] : -1;
            return ra < rb;
        });
        if (n) nextRank[sa[0]] = 0;
        for (int i = 1; i < n; ++i) {
            int a = sa[i - 1], b = sa[i];
            bool different = rank[a] != rank[b]
                || (a + len < n ? rank[a + len] : -1)
                != (b + len < n ? rank[b + len] : -1);
            nextRank[b] = nextRank[a] + different;
        }
        rank.swap(nextRank);
        if (n && rank[sa.back()] == n - 1) break;
    }
    return sa;
}`,
      ...cppOnly,
      timeComplexity: 'O(N log² N) for comparison-sort doubling',
      spaceComplexity: 'O(N)',
      ...lesson('Suffix Array', 'https://cp-algorithms.com/string/suffix-array.html', [
        { label: 'Suffix Automaton', url: 'https://cp-algorithms.com/string/suffix-automaton.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(37, {
    slug: 'modular-number-theory',
    title: 'Extended Euclid, Inverses & CRT',
    category: 'Math & Low-Level',
    summary: 'Solve linear congruences and combine pairwise-coprime modular conditions safely.',
    difficulty: 'HARD',
    prerequisiteSlugs: ['number-theory'],
    lesson: {
      title: 'Extended Euclid and the Chinese Remainder Theorem',
      easyExplanation:
        'The ordinary Euclidean algorithm finds a gcd. Extended Euclid also finds coefficients x and y such that ax+by=gcd(a,b); these coefficients provide modular inverses and help combine congruences.',
      detailedConcept:
        'An inverse of a modulo m exists exactly when gcd(a,m)=1; extended Euclid finds x with ax+my=1, so x mod m is the inverse. For pairwise-coprime moduli, the Chinese Remainder Theorem gives one residue modulo their product. To combine x≡a (mod m) and x≡b (mod n), compute t=(b-a)*inverse(m mod n) mod n, then x=a+m*t. Dry run x≡2 mod 3 and x≡3 mod 5: inverse(3 mod 5)=2, t=(3-2)*2=2, x=2+3*2=8; indeed 8 leaves remainders 2 and 3. Pseudocode: solve inverse with extended gcd; fold congruences while multiplying the accumulated modulus. Complexity O(log M) per inverse and O(K log M) for K congruences. This simple CRT implementation requires pairwise-coprime moduli and a product fitting the chosen integer type. Generalized CRT must check compatibility using gcd(m,n). Edge cases: negative residues, modulus 1, noninvertible values, and overflow. Applications: modular systems, periodic schedules, and number-theory constructions. Related: Fermat inverses, linear Diophantine equations, and Garner’s algorithm.',
      patterns: [
        { name: 'Extended Euclid', description: 'Return gcd and Bézout coefficients for two integers.', whenToUse: 'Modular inverse, linear Diophantine equations, and generalized CRT.' },
        { name: 'Pairwise-coprime CRT', description: 'Merge congruences one at a time using the inverse of the accumulated modulus.', whenToUse: 'Reconstruct a value from independent modular remainders.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;
using ll = long long;
using i128 = __int128_t;

ll extGcd(ll a, ll b, ll& x, ll& y) {
    if (b == 0) { x = 1; y = 0; return a; }
    ll x1, y1;
    ll g = extGcd(b, a % b, x1, y1);
    x = y1;
    y = x1 - (a / b) * y1;
    return g;
}
ll modInverse(ll a, ll mod) {
    ll x, y;
    ll g = extGcd(a, mod, x, y);
    if (g != 1) throw invalid_argument("inverse does not exist");
    return (x % mod + mod) % mod;
}
pair<ll,ll> crtCoprime(const vector<pair<ll,ll>>& equations) {
    i128 residue = 0, modulus = 1;
    for (auto [a, m] : equations) {
        if (m <= 0) throw invalid_argument("moduli must be positive");
        ll currentMod = (ll)(modulus % m);
        ll inv = modInverse(currentMod, m);
        ll delta = ((a - (ll)(residue % m)) % m + m) % m;
        ll step = (ll)((i128)delta * inv % m);
        residue += modulus * step;
        modulus *= m; // The product must fit in signed 64-bit output.
        residue %= modulus;
    }
    return {(ll)residue, (ll)modulus};
}`,
      ...cppOnly,
      timeComplexity: 'O(K log M) for K pairwise-coprime congruences',
      spaceComplexity: 'O(1) auxiliary space',
      ...lesson('Extended Euclidean Algorithm', 'https://cp-algorithms.com/algebra/extended-euclid-algorithm.html', [
        { label: 'Chinese Remainder Theorem', url: 'https://cp-algorithms.com/algebra/chinese-remainder-theorem.html', source: 'CP-Algorithms' },
        { label: 'Modular Inverse', url: 'https://cp-algorithms.com/algebra/module-inverse.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(38, {
    slug: 'linear-algebra',
    title: 'Linear Algebra & Gaussian Elimination',
    category: 'Math & Low-Level',
    summary: 'Solve systems of linear equations, detect inconsistency, and reason about rank over the reals or a field.',
    difficulty: 'HARD',
    prerequisiteSlugs: ['number-theory', 'arrays'],
    lesson: {
      title: 'Gaussian Elimination with Pivoting',
      easyExplanation:
        'A system of linear equations can be written as an augmented matrix. Elementary row operations preserve its solutions; elimination transforms the matrix into a form where variables can be solved from pivots.',
      detailedConcept:
        'For each column, choose a remaining row with the largest absolute coefficient as pivot, swap it into place, and eliminate that variable from lower rows. Back-substitute after reaching row-echelon form. Pseudocode: pivot=argmax(abs(A[r][col])); if pivot is nearly zero, skip the free column; otherwise normalize/eliminate and record the pivot. Dry run x+y=5 and x-y=1: subtracting the second row from the first gives 2y=4, so y=2 and x=3. Floating-point elimination takes O(N³) time and O(N²) storage; partial pivoting improves numerical stability but does not remove all conditioning problems. Count pivots to determine rank; a zero-coefficient row with nonzero right side means no solution, while free variables mean infinitely many solutions. For modular systems, use a prime field and modular inverses rather than floating-point epsilon. Applications: probability systems, geometry, XOR systems over GF(2), and determinant/rank tasks. Related: Gaussian elimination over finite fields and matrix exponentiation.',
      patterns: [
        { name: 'Partial pivoting', description: 'Choose the largest-magnitude available pivot in the current column.', whenToUse: 'Reduce numerical error in floating-point elimination.' },
        { name: 'Rank and consistency', description: 'Inspect pivot columns and zero rows after elimination.', whenToUse: 'Determine whether a system has zero, one, or multiple solutions.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

// Solves an n x n system A*x=b; returns false unless the solution is unique.
bool gaussianSolve(vector<vector<double>> a, vector<double> b, vector<double>& x) {
    const double EPS = 1e-10;
    int n = (int)a.size();
    for (int col = 0; col < n; ++col) {
        int pivot = col;
        for (int row = col + 1; row < n; ++row)
            if (abs(a[row][col]) > abs(a[pivot][col])) pivot = row;
        if (abs(a[pivot][col]) < EPS) return false;
        swap(a[pivot], a[col]); swap(b[pivot], b[col]);
        for (int row = col + 1; row < n; ++row) {
            double factor = a[row][col] / a[col][col];
            for (int j = col; j < n; ++j) a[row][j] -= factor * a[col][j];
            b[row] -= factor * b[col];
        }
    }
    x.assign(n, 0);
    for (int i = n - 1; i >= 0; --i) {
        double rhs = b[i];
        for (int j = i + 1; j < n; ++j) rhs -= a[i][j] * x[j];
        x[i] = rhs / a[i][i];
    }
    return true;
}`,
      ...cppOnly,
      timeComplexity: 'O(N³)',
      spaceComplexity: 'O(N²)',
      ...lesson('Gaussian Elimination', 'https://cp-algorithms.com/linear_algebra/linear-system-gauss.html', [
        { label: 'Gaussian Determinant', url: 'https://cp-algorithms.com/linear_algebra/determinant-gauss.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(39, {
    slug: 'game-theory',
    title: 'Game Theory: Nim & Grundy Numbers',
    category: 'Combinatorics',
    summary: 'Classify impartial games by winning states and combine independent subgames with XOR.',
    difficulty: 'HARD',
    prerequisiteSlugs: ['bit-manipulation', 'dynamic-programming'],
    lesson: {
      title: 'Sprague–Grundy Theory',
      easyExplanation:
        'In an impartial game, players have the same legal moves and no hidden information. A position is winning if it has a move to a losing position; Grundy numbers encode this recursively and turn sums of games into a nim-sum.',
      detailedConcept:
        'For a position with reachable successor Grundy values S, its Grundy number is mex(S), the smallest nonnegative integer absent from S. Terminal states have Grundy 0. A position is losing exactly when its Grundy value is 0; for independent subgames, XOR their Grundy values. Pseudocode: process states in reverse dependency order; collect grundy[next]; set grundy[state]=mex(collection). Dry run for a one-pile Nim game with 3 stones and moves removing 1 or 2: g(0)=0, g(1)=1, g(2)=2, g(3)=mex({2,1})=0, so that position is losing for the player to move. Complexity is O(states × moves) plus mex bookkeeping. Edge cases: cycles require a well-founded game model or cycle analysis, and misidentifying legal moves changes the result. Applications: subtraction games, board games, and XOR-composition of independent components. Related: bitwise XOR, dynamic programming, and impartial-game strategy.',
      patterns: [
        { name: 'Nim-sum', description: 'XOR the sizes/Grundy values of independent heaps or components.', whenToUse: 'Determine winning positions in a disjoint sum of impartial games.' },
        { name: 'Mex recurrence', description: 'Take the minimum excluded successor Grundy number.', whenToUse: 'Analyze finite acyclic impartial games with explicit moves.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

int grundySubtractionGame(int stones, const vector<int>& moves) {
    vector<int> grundy(stones + 1, 0);
    for (int x = 1; x <= stones; ++x) {
        vector<char> reachable(moves.size() + 1, false);
        for (int move : moves)
            if (move <= x && grundy[x - move] < (int)reachable.size())
                reachable[grundy[x - move]] = true;
        while (grundy[x] < (int)reachable.size() && reachable[grundy[x]])
            ++grundy[x];
    }
    return grundy[stones];
}`,
      ...cppOnly,
      timeComplexity: 'O(S × M) for S pile sizes and M legal move sizes',
      spaceComplexity: 'O(S + M)',
      ...lesson('Sprague-Grundy Theorem and Nim', 'https://cp-algorithms.com/game_theory/sprague-grundy-nim.html'),
    },
  }),
  topic(40, {
    slug: 'sqrt-decomposition',
    title: 'Square-Root Decomposition',
    category: 'Data Structures',
    summary: 'Partition an array into blocks to trade a small amount of query work for simple updates.',
    difficulty: 'MEDIUM',
    prerequisiteSlugs: ['arrays'],
    lesson: {
      title: 'Block Decomposition for Range Queries',
      easyExplanation:
        'Instead of storing a full tree of intervals, split an array into blocks of about √N elements. A range query scans the two partial boundary blocks and reads whole-block summaries in between.',
      detailedConcept:
        'For block size B≈√N, maintain one aggregate per block. A range sum [l,r] scans elements until l reaches a block boundary, adds complete block sums, then scans the remaining tail. A point addition updates one value and its block sum. Pseudocode: while l<=r and l%B!=0, add a[l++]; while l+B-1<=r, add block[l/B], l+=B; finish remaining elements. Dry run with B=3, query [1,7] scans index 1 and 2, takes full block [3,5], then scans 6 and 7. Both operations take O(√N) with B near √N; memory O(N). The best B may depend on the ratio of updates to queries and hardware/cache behavior. Edge cases: last partial block, negative indices, and inclusive/half-open range conventions. Applications: range sums/minima, Mo’s offline algorithm, and block-based lazy updates. Related: Fenwick and segment trees provide logarithmic operations with more structure; sqrt decomposition is often easier to adapt.',
      patterns: [
        { name: 'Block aggregate', description: 'Store a summary for each contiguous block and scan only partial blocks.', whenToUse: 'Moderate constraints or custom operations where a tree is awkward.' },
        { name: 'Mo’s algorithm', description: 'Sort offline range queries by block order and move endpoints incrementally.', whenToUse: 'Range queries with a cheap add/remove operation and no online requirement.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

struct SqrtSum {
    int n, blockSize;
    vector<long long> a, block;
    explicit SqrtSum(vector<long long> values)
        : n(values.size()), blockSize(max(1, (int)sqrt(max(1, (int)values.size())))),
          a(move(values)), block((n + blockSize - 1) / blockSize, 0) {
        for (int i = 0; i < n; ++i) block[i / blockSize] += a[i];
    }
    void add(int i, long long delta) {
        a[i] += delta; block[i / blockSize] += delta;
    }
    long long rangeSum(int l, int r) const { // inclusive
        long long answer = 0;
        while (l <= r && l % blockSize != 0) answer += a[l++];
        while (l + blockSize - 1 <= r) {
            answer += block[l / blockSize];
            l += blockSize;
        }
        while (l <= r) answer += a[l++];
        return answer;
    }
};`,
      ...cppOnly,
      timeComplexity: 'O(√N) per point update or range query',
      spaceComplexity: 'O(N)',
      ...lesson('Sqrt Decomposition', 'https://cp-algorithms.com/data_structures/sqrt_decomposition.html'),
    },
  }),
  topic(41, {
    slug: 'heavy-light-decomposition',
    title: 'Heavy-Light Decomposition',
    category: 'Tree Algorithms',
    summary: 'Split tree paths into logarithmically many chains to answer path queries with a segment tree.',
    difficulty: 'EXPERT',
    prerequisiteSlugs: ['trees', 'segment-tree'],
    lesson: {
      title: 'Tree Paths as Heavy Chains',
      easyExplanation:
        'Heavy-light decomposition chooses one large child at each vertex as heavy. Any root-to-leaf path crosses only logarithmically many light edges, so a tree path can be reduced to a small number of contiguous array ranges.',
      detailedConcept:
        'First DFS computes parent, depth, subtree size, and the largest-subtree child heavy[v]. A second DFS assigns each vertex a chain head and a base-array position, visiting the heavy child in the same chain. To query path u-v, while heads differ, process the deeper chain segment [pos[head[u]],pos[u]] and move u to parent[head[u]]; once heads match, process the remaining range between the two positions. Pseudocode: decompose; build a segment tree over vertex values in base order; repeatedly consume the deeper chain. Dry run on a root-to-leaf path with no light edge uses one range; a path that crosses two light edges uses three chain ranges. Preprocessing O(N); a path query uses O(log N) ranges, each segment query O(log N), for O(log² N) total. Edge cases: vertex values versus edge values require different LCA-endpoint handling; ensure every vertex receives one position and avoid recursive stack overflow on huge chains. Applications: path sums/min/max and subtree queries. Related: segment tree, binary lifting, and centroid decomposition.',
      patterns: [
        { name: 'Heavy child', description: 'Select the child with the largest subtree to continue the current chain.', whenToUse: 'Guarantee only O(log N) light-edge transitions on a root path.' },
        { name: 'Path decomposition', description: 'Consume one contiguous base-array range per chain crossed.', whenToUse: 'Online path queries with an associative segment-tree aggregate.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

struct HLD {
    int n, timer = 0;
    vector<vector<int>> g;
    vector<int> parent, depth, size, heavy, head, pos;
    explicit HLD(vector<vector<int>> graph)
        : n(graph.size()), g(move(graph)), parent(n, -1), depth(n), size(n),
          heavy(n, -1), head(n), pos(n) {}
    int dfsSize(int u, int p) {
        parent[u] = p; size[u] = 1;
        int largest = 0;
        for (int v : g[u]) if (v != p) {
            depth[v] = depth[u] + 1;
            int childSize = dfsSize(v, u);
            size[u] += childSize;
            if (childSize > largest) largest = childSize, heavy[u] = v;
        }
        return size[u];
    }
    void decompose(int u, int chainHead) {
        head[u] = chainHead; pos[u] = timer++;
        if (heavy[u] != -1) decompose(heavy[u], chainHead);
        for (int v : g[u])
            if (v != parent[u] && v != heavy[u]) decompose(v, v);
    }
    void build(int root = 0) { dfsSize(root, root); decompose(root, root); }
    template<class QueryRange>
    auto pathQuery(int u, int v, QueryRange queryRange) const {
        using Result = decltype(queryRange(0, 0));
        Result answer{};
        while (head[u] != head[v]) {
            if (depth[head[u]] < depth[head[v]]) swap(u, v);
            answer += queryRange(pos[head[u]], pos[u]);
            u = parent[head[u]];
        }
        if (depth[u] > depth[v]) swap(u, v);
        answer += queryRange(pos[u], pos[v]);
        return answer;
    }
};`,
      ...cppOnly,
      timeComplexity: 'O(N) decomposition; O(log² N) path query with a segment tree',
      spaceComplexity: 'O(N), plus the range-query structure',
      ...lesson('Heavy-Light Decomposition', 'https://cp-algorithms.com/graph/hld.html', [
        { label: 'Centroid Decomposition', url: 'https://cp-algorithms.com/graph/centroid_decomposition.html', source: 'CP-Algorithms' },
      ]),
    },
  }),
  topic(42, {
    slug: 'two-sat',
    title: '2-SAT & Implication Graphs',
    category: 'Graph Theory',
    summary: 'Reduce Boolean clauses of two literals to strongly connected components.',
    difficulty: 'EXPERT',
    prerequisiteSlugs: ['scc-and-bridges', 'bit-manipulation'],
    lesson: {
      title: 'Solve 2-SAT with Strongly Connected Components',
      easyExplanation:
        'A 2-SAT formula is an AND of clauses, each containing at most two literals. Each clause creates implications; if a variable and its negation end up in the same strongly connected component, neither truth assignment can satisfy the formula.',
      detailedConcept:
        'The clause (a OR b) is equivalent to (!a implies b) and (!b implies a). Build a directed implication graph with one node for each literal and compute SCCs. If x and !x share an SCC, the formula is impossible. Otherwise, SCC topological order determines a valid assignment. Pseudocode: add both implications for every clause; compute SCC ids; reject any variable with id(x)==id(!x); assign each variable according to the relative component order. Dry run for (x OR y) AND (!x OR y): implications force y true; the graph’s SCC order yields x false, y true, satisfying both clauses. Kosaraju or Tarjan runs O(V+E), which is O(number of variables + clauses). Edge cases: consistently map literal signs to nodes, handle zero clauses/variables, and test the assignment against clauses while debugging. Applications: scheduling constraints, implication puzzles, and boolean consistency. Related: SCC condensation DAG, Horn-SAT, and general SAT (which is not solved this way).',
      patterns: [
        { name: 'Clause to implications', description: '(a OR b) becomes (!a -> b) and (!b -> a).', whenToUse: 'Translate pairwise Boolean constraints into a directed graph.' },
        { name: 'SCC contradiction check', description: 'A variable and its negation in one SCC imply mutual reachability and contradiction.', whenToUse: 'Determine satisfiability of a 2-CNF formula.' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

struct TwoSAT {
    int n;
    vector<vector<int>> g, rg;
    explicit TwoSAT(int variables) : n(variables), g(2 * n), rg(2 * n) {}
    int literal(int x) const { // signed 1-based variable: +i is true, -i is false
        int v = abs(x) - 1;
        return 2 * v + (x < 0);
    }
    void implication(int a, int b) {
        g[a].push_back(b); rg[b].push_back(a);
    }
    void addClause(int a, int b) {
        int x = literal(a), y = literal(b);
        implication(x ^ 1, y);
        implication(y ^ 1, x);
    }
    optional<vector<bool>> solve() const {
        vector<char> seen(2 * n, false);
        vector<int> order, comp(2 * n, -1);
        function<void(int)> dfs1 = [&](int u) {
            seen[u] = true;
            for (int v : g[u]) if (!seen[v]) dfs1(v);
            order.push_back(u);
        };
        for (int u = 0; u < 2 * n; ++u) if (!seen[u]) dfs1(u);
        function<void(int,int)> dfs2 = [&](int u, int id) {
            comp[u] = id;
            for (int v : rg[u]) if (comp[v] == -1) dfs2(v, id);
        };
        int id = 0;
        for (int i = 2 * n - 1; i >= 0; --i)
            if (comp[order[i]] == -1) dfs2(order[i], id++);
        vector<bool> value(n);
        for (int v = 0; v < n; ++v) {
            if (comp[2 * v] == comp[2 * v + 1]) return nullopt;
            value[v] = comp[2 * v] > comp[2 * v + 1];
        }
        return value;
    }
};`,
      ...cppOnly,
      timeComplexity: 'O(V + E), linear in variables and clauses',
      spaceComplexity: 'O(V + E)',
      ...lesson('2-SAT', 'https://cp-algorithms.com/graph/2SAT.html'),
    },
  }),
];

export const CPALGO_LESSON_EXPANSIONS: Record<
  string,
  Partial<SeedTopicInput['lesson']>
> = {
  arrays: {
    detailedConcept:
      'A prefix array P with P[0]=0 and P[i+1]=P[i]+a[i] makes any inclusive range sum [l,r] equal P[r+1]-P[l]. This is the additive-group idea: remove the contribution before l. For range additions followed by a final array, use a difference array: add x at l and subtract x at r+1, then prefix-scan. Dry run for [3,-2,5]: P=[0,3,1,6], so sum indices 1..2 is P[3]-P[1]=3. Kadane’s recurrence bestEnding=max(a[i],bestEnding+a[i]) handles all-negative arrays when initialized from the first element. Pseudocode for static range sums: build P once; answer each query by one subtraction. Edge cases: half-open versus inclusive ranges, empty arrays, and 64-bit overflow. Applications include subarray sums, range updates, 2D prefix sums, and maximum subarrays. Related: Fenwick trees and segment trees when updates interleave with queries.',
  },
  strings: {
    detailedConcept:
      'For exact pattern matching, KMP preprocesses the prefix function pi[i], the longest proper prefix of s[0..i] that is also a suffix. On mismatch, pi tells how far the current matched prefix can fall back without rescanning text. Pseudocode: compute pi for pattern; scan text while maintaining matched length j; on mismatch set j=pi[j-1]; on match increment j; report and fall back after a full match. Example pattern "aba" has pi=[0,0,1]; in "ababa", matches begin at 0 and 2 because the final a can be reused as the start of the next match. Runtime O(N+M), memory O(M). Handle empty patterns and ensure j is reset after reporting overlapping matches. Rolling hashes instead map substrings to modular fingerprints and require collision awareness; Z-function is another linear exact-matching route. Applications: periods, borders, repeated substrings, and text search.',
  },
  hashing: {
    detailedConcept:
      'A hash table offers expected O(1) insertion and lookup, not a worst-case guarantee; collision strategy and adversarial inputs matter. For subarray sum K, let prefix be the sum through the current index. Any earlier prefix equal to prefix-K starts a valid subarray, so store frequencies and seed freq[0]=1. Dry run [1,2,1], K=3: prefixes 1,3,4; at 3 find previous 0, and at 4 find previous 1, giving two ranges. Pseudocode: for x, update prefix; add freq[prefix-K] to answer; increment freq[prefix]. Edge cases include repeated prefixes, negative values, and count overflow. For contest hash hardening, randomized hashing can mitigate crafted collisions but is not a proof of worst-case behavior. Related: sorting-based maps, coordinate compression, and rolling string hashes.',
  },
  'two-pointers': {
    detailedConcept:
      'Two pointers are correct when moving one pointer discards a region that cannot contain a better answer. In a sorted two-sum scan, if a[l]+a[r] is too small, every pair using l and an index <=r is also too small, so increment l; if too large, decrement r. Dry run [1,3,6,9], target 10: (1,9)=10 succeeds; for target 8, (1,9)>8 then (1,6)<8, so no pair exists. Pseudocode: while l<r, compare the sum and discard one endpoint. Sorting usually costs O(N log N); the scan is O(N). Sliding windows are a related pattern for monotone validity, while fast/slow pointers detect cycles. Negative values can invalidate many variable-window sum arguments. Watch duplicate handling, endpoint equality, and integer overflow.',
  },
  'binary-search': {
    detailedConcept:
      'Binary search is best understood as finding the boundary of a monotone predicate. For first true, maintain a known-false left boundary and known-true right boundary; while they differ by more than one, test the midpoint and replace the boundary that has the same predicate value. This invariant proves the answer remains enclosed and guarantees logarithmic iterations. Dry run on [1,2,2,2,5] for first value >=2 narrows to index 1, not an arbitrary matching duplicate. “Binary search on answer” uses the same idea when feasibility changes monotonically with a numeric candidate. Edge cases: establish valid sentinels, use overflow-safe midpoint l+(r-l)/2, and decide behavior when no answer exists. Floating-point searches need an iteration or precision criterion. Applications: lower_bound, capacity/minimum-time optimization, and monotone feasibility. Related: ternary search for unimodal functions and parametric search.',
  },
  trees: {
    detailedConcept:
      'A tree is a connected acyclic graph: there is exactly one simple path between any two vertices, and an N-vertex tree has N-1 edges. Rooting it turns parent/child relations into a traversal order. In DFS, skip the parent edge, process children, and combine child answers after returning; this postorder pattern computes subtree sizes and many tree DP states. Dry run: if root 1 has children 2 and 3, and 2 has child 4, sizes are sz[4]=1, sz[2]=2, sz[3]=1, sz[1]=4. Iterative traversals avoid recursion-depth failures on long chains. Edge cases: N=1, adjacency indexing, and distinguishing a tree from a forest. Applications: subtree queries, diameter, Euler tours, LCA, and rerooting DP. Related: binary lifting, heavy-light decomposition, and centroid decomposition.',
  },
  graphs: {
    detailedConcept:
      'Choose a graph representation that matches the workload: adjacency lists use O(V+E) space and are standard for sparse graphs; matrices use O(V²) space and allow constant-time edge lookup. BFS gives shortest paths only when every edge has equal cost. Dijkstra requires nonnegative weights; a negative edge can invalidate its “settled distance is final” argument. Bellman–Ford handles negative edges and detects reachable negative cycles; Floyd–Warshall handles all pairs in O(V³). Dry run weighted edges s-a=5, s-b=1, b-a=2: Dijkstra improves a from 5 to 3 via b. Iterate all components when graph connectivity is unknown. Applications: reachability, dependency ordering, routes, and network optimization. Related: SCCs, MSTs, flows, and shortest-path DAGs.',
  },
  'dynamic-programming': {
    detailedConcept:
      'A DP state must fully summarize the past needed to make future decisions. State design checklist: define dp in one sentence, derive transitions from the final decision, state base cases, select a topological evaluation order, and prove that every transition references a solved state. For 0/1 knapsack, dp[w] is the best value achievable within capacity w; iterate w downward so an item cannot be reused in the same round. Dry run with one item (weight 2,value 3): capacity 4 receives value 3, not 6, because descending order reads the previous layer. Complexity is number of states times transition work. Edge cases: impossible states need INF or negative infinity, not a plausible score; modulo counts need consistent reduction. Related: memoization, bitmask DP, digit DP, and monotone transition optimizations.',
  },
  'number-theory': {
    detailedConcept:
      'Euclid’s algorithm uses gcd(a,b)=gcd(b,a mod b), reducing the second argument until it is zero; the nonzero value is the gcd. Modular arithmetic is arithmetic over remainders: addition and multiplication can be reduced after each operation, but division requires a modular inverse. For prime p and a not divisible by p, Fermat gives a^(p-2) as the inverse of a modulo p. Dry run gcd(30,18): (30,18)->(18,12)->(12,6)->(6,0), so gcd=6. The sieve marks multiples beginning at p² because smaller composite multiples have already been marked. Edge cases: negative inputs to gcd, modulus zero, non-prime moduli, and products overflowing before `% mod`. Applications include divisibility, prime queries, combinatorics, and modular DP. Related: extended Euclid, CRT, factorization, and primitive roots.',
  },
  'sliding-window': {
    detailedConcept:
      'A sliding window maintains a contiguous interval while its endpoints move only forward. For a fixed-size window, add the entering item and remove the departing item. For a variable-size window, expand until a condition holds, then shrink while it remains valid. Dry run on "abca": tracking last positions lets the left boundary jump past the earlier a, so the longest distinct-character window is "bca" of length 3. Pseudocode: for each right endpoint, incorporate its value; while invalid, remove the leftmost value and increment left; update the best answer. Each endpoint moves at most N times, so a valid monotone window is O(N). The crucial precondition is that shrinking can restore validity predictably; with negative numbers, a sum threshold is not generally monotone, so prefix sums and other techniques may be needed. Handle empty input, repeated values, and whether window endpoints are inclusive. Applications: longest unique substring, at-most-K distinct values, and fixed-width extrema. Related: two pointers, prefix sums, and monotonic deque.',
  },
  recursion: {
    detailedConcept:
      'A recursive function must make progress toward a base case, and each call must represent a smaller subproblem. Before coding, state what the function returns, prove the base cases, and ensure the recurrence covers every case exactly once. Fast exponentiation illustrates divide and conquer: a^n=(a^(n/2))², with one extra factor when n is odd. Dry run 3^5: compute 3^2, square to 3^4, then multiply by 3 to get 243; only O(log n) multiplications are needed. Recursion depth is logarithmic here but can be linear for DFS on a path, risking stack overflow. Use iterative evaluation when depth is large. Watch signed overflow in multiplication and negative exponents. Applications include tree traversals, merge sort, exponentiation, and backtracking. Related: recurrence analysis, memoization, and divide-and-conquer DP.',
  },
  backtracking: {
    detailedConcept:
      'Backtracking explores a decision tree and undoes each choice before trying another branch. Define the partial state, enumerate legal next choices, prune only when a branch cannot lead to a valid answer, and restore every modified field on return. For subsets of [a,b], the first decision excludes or includes a; recursively doing the same for b yields {},{b},{a},{a,b}. There are 2^N subsets, so output-sensitive exponential time is unavoidable when every answer must be printed. Useful pruning includes exceeding a capacity, violating a partial constraint, or using a symmetry-breaking order. Edge cases: duplicate input values can create duplicate outputs, and careless state restoration leaks choices between branches. Applications include permutations, combinations, constraint puzzles, and small-N exact search. Related: bitmask enumeration, branch and bound, and dynamic programming when many search paths reach the same state.',
  },
  'linked-lists': {
    detailedConcept:
      'A linked list stores each value with a pointer to the next node, so insertion after a known node is O(1), but finding the k-th element is O(N). Reversal is pointer rewiring: save next, point current to previous, then advance both pointers. Dry run A->B->C: start prev=null; redirect A to null; redirect B to A; redirect C to B; the new head is C. A dummy sentinel simplifies operations at the head because every insertion has a predecessor. Floyd’s cycle detection advances slow by one and fast by two; if a cycle exists they eventually meet. Edge cases include empty and one-node lists, freeing allocated nodes, and never reading next after losing the original pointer. Linked lists are useful when stable node references and local insertion matter, but arrays usually have better cache locality. Related: queues, stacks, and tortoise-and-hare cycle finding.',
  },
  stacks: {
    detailedConcept:
      'A stack is last-in, first-out: push and pop act on one end. A monotonic stack keeps values or indices in sorted order; when a new value violates that order, popped elements have just found their next greater/smaller boundary. Pseudocode for next greater: scan left to right; while stack top value < current, answer[top]=current and pop; push current index. Dry run [2,1,3]: 3 resolves both 1 and 2 as their next greater element. Every index is pushed and popped at most once, so the scan is O(N). Store indices when distance or range boundaries are needed; choose strict versus non-strict comparison deliberately to handle duplicates. Applications include histogram maximum area, expression parsing, and nearest smaller elements. Related: monotonic deque, Cartesian trees, and amortized analysis.',
  },
  queues: {
    detailedConcept:
      'A queue is first-in, first-out and supports constant-time insertion at the back and removal from the front. BFS uses it to process vertices in nondecreasing distance order. A deque supports both ends; in a monotonic deque for window maximum, remove expired indices from the front and dominated values from the back. Dry run [1,3,2,5] with window size 3: after processing 1,3,2 the deque holds indices for values 3,2; adding 5 removes both from the back, and the maximum is 5. Each index enters and leaves at most once, giving O(N) total work. Store indices, not just values, so expiration and duplicate handling are unambiguous. Applications include BFS, 0-1 BFS, task scheduling, and sliding-window extrema. Related: stack, deque, and priority queue.',
  },
  bst: {
    detailedConcept:
      'A binary search tree maintains an ordering invariant: keys in the left subtree precede the node and keys in the right subtree follow it. Inorder traversal therefore visits keys in sorted order. Search, insertion, and deletion take O(h), where h is the tree height; this is O(log N) only when the tree is balanced, and can degrade to O(N) after adversarial insertion order. Dry run inserting 4,2,6,5 places 5 in the left subtree of 6; inorder traversal returns 2,4,5,6. Decide a consistent policy for duplicate keys and be careful when deleting a node with two children. Use a self-balancing tree such as std::set/map for guaranteed logarithmic operations rather than assuming a plain BST stays balanced. Applications include ordered sets and predecessor/successor queries. Related: treaps, AVL/red-black trees, coordinate compression, and heaps (which provide only an extremum efficiently).',
  },
  heaps: {
    detailedConcept:
      'A binary heap is a complete binary tree stored in an array with a parent-child ordering invariant. A min-heap exposes the smallest item at the top; insertion and removal restore order in O(log N), while reading the top is O(1). Dry run pushing 7,2,5 moves 2 to the root; popping it replaces the root with the last element and sifts down. A heap does not provide efficient search for arbitrary values or sorted iteration. For Dijkstra, push improved distances and skip stale entries when popped; decrease-key is not required. Edge cases include tie-breaking with pairs, comparator direction in priority_queue, and lazy-deletion memory growth. Applications: top-K, k-way merge, event simulation, and shortest paths. Related: sorting, selection, and two-heap running median.',
  },
  greedy: {
    detailedConcept:
      'Greedy algorithms commit to a locally attractive choice and never revisit it. The hard part is proving that choice safe, usually with an exchange argument or a cut/stays-ahead proof. For maximum non-overlapping intervals, sort by finishing time and choose the next interval whose start is at least the last chosen finish. If an optimal schedule starts with a later-finishing interval, replace it with the greedy one; all later intervals remain feasible, so the replacement cannot reduce the number selected. Sorting plus scanning costs O(N log N). Dry run [1,4],[2,3],[3,5]: choose [2,3], then [3,5], obtaining two intervals. Clarify whether touching endpoints are allowed and handle equal finishes consistently. A plausible local rule is not a proof; counterexamples often expose failure. Applications: interval scheduling, Huffman coding, and MST cut choices. Related: exchange arguments, matroids, and dynamic programming when greedy fails.',
  },
  'bit-manipulation': {
    detailedConcept:
      'Bit operations treat an integer as a compact set of flags. For a mask, bit i is selected when mask & (1ULL<<i) is nonzero; setting, clearing, and toggling use OR, AND with complement, and XOR. The identity x&(x-1) clears the least significant set bit, which supports population counting and subset iteration. Dry run mask 13 (1101₂): clearing its lowest set bit gives 12 (1100₂), then 8, then 0, so it has three set bits. Enumerating all subsets of N elements costs O(2^N), appropriate only for small N. Use unsigned fixed-width values for shifts, ensure the shift count is below the type width, and avoid shifting signed 1 into its sign bit. Applications include subset DP, parity, XOR tricks, and compact state sets. Related: Grundy nim-sums, SOS DP, and submask enumeration.',
  },
};

export function cpAlgorithmsAttribution(slug: string) {
  const refs: Record<string, { label: string; url: string }> = {
    arrays: { label: 'RMQ and Static Range Queries (related technique)', url: 'https://cp-algorithms.com/sequences/rmq.html' },
    strings: { label: 'Prefix Function (KMP)', url: 'https://cp-algorithms.com/string/prefix-function.html' },
    hashing: { label: 'String Hashing', url: 'https://cp-algorithms.com/string/string-hashing.html' },
    'two-pointers': { label: 'Related technique: Binary Search', url: 'https://cp-algorithms.com/num_methods/binary_search.html' },
    'sliding-window': { label: 'Sliding-window Minimum with a Monotonic Queue', url: 'https://cp-algorithms.com/data_structures/stack_queue_modification.html' },
    'binary-search': { label: 'Binary Search', url: 'https://cp-algorithms.com/num_methods/binary_search.html' },
    recursion: { label: 'Binary Exponentiation', url: 'https://cp-algorithms.com/algebra/binary-exp.html' },
    backtracking: { label: 'Generating Combinations', url: 'https://cp-algorithms.com/combinatorics/generating_combinations.html' },
    'linked-lists': { label: 'Tortoise and Hare', url: 'https://cp-algorithms.com/others/tortoise_and_hare.html' },
    stacks: { label: 'Minimum Stack / Queue', url: 'https://cp-algorithms.com/data_structures/stack_queue_modification.html' },
    queues: { label: 'Minimum Stack / Queue', url: 'https://cp-algorithms.com/data_structures/stack_queue_modification.html' },
    trees: { label: 'Lowest Common Ancestor', url: 'https://cp-algorithms.com/graph/lca.html' },
    bst: { label: 'Treap', url: 'https://cp-algorithms.com/data_structures/treap.html' },
    heaps: { label: 'Dijkstra on Sparse Graphs', url: 'https://cp-algorithms.com/graph/dijkstra_sparse.html' },
    graphs: { label: 'Breadth-First Search', url: 'https://cp-algorithms.com/graph/breadth-first-search.html' },
    greedy: { label: 'Scheduling Jobs on One Machine', url: 'https://cp-algorithms.com/schedules/schedule_one_machine.html' },
    'dynamic-programming': { label: 'Introduction to Dynamic Programming', url: 'https://cp-algorithms.com/dynamic_programming/intro-to-dp.html' },
    'bit-manipulation': { label: 'Bit Manipulation', url: 'https://cp-algorithms.com/algebra/bit-manipulation.html' },
    'number-theory': { label: 'Euclidean Algorithm', url: 'https://cp-algorithms.com/algebra/euclid-algorithm.html' },
  };
  const ref = refs[slug];
  if (!ref) return [];
  return [
    { label: ref.label, url: ref.url, source: 'CP-Algorithms' },
    LICENSE_LINK,
  ];
}
