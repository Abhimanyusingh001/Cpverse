import { Difficulty, PlatformSource } from '@prisma/client';

export interface SeedProblemInput {
  slug: string;
  title: string;
  platform: PlatformSource;
  isOwned: boolean;
  externalId?: string;
  externalUrl?: string;
  sourceAttribution: string;
  difficulty: Difficulty;
  rating?: number;
  tags: string[];
  topicSlug: string;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  timeLimitMs: number;
  memoryLimitMb: number;
  xpReward: number;
  starterCpp: string;
  starterJava: string;
  starterPython: string;
  testCases: Array<{
    input: string;
    expectedOutput: string;
    explanation?: string;
    isHidden: boolean;
  }>;
}

export const SEED_PROBLEMS: SeedProblemInput[] = [
  {
    slug: 'cosmic-two-sum-indices',
    title: 'Cosmic Pair Indices',
    platform: 'CPVERSE',
    isOwned: true,
    sourceAttribution: 'CPVERSE Original',
    difficulty: 'BEGINNER',
    rating: 800,
    tags: ['arrays', 'hashing'],
    topicSlug: 'hashing',
    statement:
      'Given an array of N integers and a target integer K, find two distinct 1-based indices i < j such that a[i] + a[j] = K. If multiple pairs exist, output the pair with the smallest j (and smallest i on tie). If no pair exists, output -1.',
    inputFormat: 'First line contains two integers N and K.\nSecond line contains N space-separated integers a[1..N].',
    outputFormat: 'Print two 1-based indices i and j separated by a space, or -1 if impossible.',
    constraints: '2 <= N <= 200000\n-10^9 <= a[i], K <= 10^9',
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    xpReward: 60,
    starterCpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    unordered_map<long long, int> seen;
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        if (seen.count(k - x)) {
            cout << seen[k - x] << " " << i << "\\n";
            return 0;
        }
        if (!seen.count(x)) seen[x] = i;
    }
    cout << -1 << "\\n";
    return 0;
}`,
    starterJava: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        long k = sc.nextLong();
        Map<Long, Integer> seen = new HashMap<>();
        for (int i = 1; i <= n; i++) {
            long x = sc.nextLong();
            if (seen.containsKey(k - x)) {
                System.out.println(seen.get(k - x) + " " + i);
                return;
            }
            seen.putIfAbsent(x, i);
        }
        System.out.println(-1);
    }
}`,
    starterPython: `import sys

def solve():
    data = sys.stdin.read().split()
    if not data:
        return
    n, k = int(data[0]), int(data[1])
    arr = list(map(int, data[2:2+n]))
    seen = {}
    for i, x in enumerate(arr, start=1):
        if (k - x) in seen:
            print(seen[k - x], i)
            return
        if x not in seen:
            seen[x] = i
    print(-1)

if __name__ == "__main__":
    solve()`,
    testCases: [
      { input: '4 9\n2 7 11 15\n', expectedOutput: '1 2', explanation: 'a[1] + a[2] = 2 + 7 = 9.', isHidden: false },
      { input: '5 10\n1 4 3 6 8\n', expectedOutput: '2 4', explanation: 'a[2] + a[4] = 4 + 6 = 10.', isHidden: false },
      { input: '3 100\n10 20 30\n', expectedOutput: '-1', isHidden: true },
      { input: '6 0\n-5 3 -3 5 2 1\n', expectedOutput: '2 3', isHidden: true },
    ],
  },
  {
    slug: 'nebula-max-subarray',
    title: 'Nebula Energy Surge',
    platform: 'CPVERSE',
    isOwned: true,
    sourceAttribution: 'CPVERSE Original',
    difficulty: 'EASY',
    rating: 1000,
    tags: ['arrays', 'dynamic-programming'],
    topicSlug: 'arrays',
    statement:
      'A starship logs energy deltas over N seconds. Determine the maximum possible total energy over any non-empty contiguous segment of seconds.',
    inputFormat: 'First line: integer N.\nSecond line: N integers representing energy deltas.',
    outputFormat: 'Single integer: maximum contiguous subarray sum.',
    constraints: '1 <= N <= 200000\n-10^9 <= a[i] <= 10^9',
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    xpReward: 75,
    starterCpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; cin >> n;
    long long best = LLONG_MIN, cur = 0;
    for (int i = 0; i < n; i++) {
        long long x; cin >> x;
        cur = max(x, cur + x);
        best = max(best, cur);
    }
    cout << best << "\\n";
}`,
    starterJava: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long best = Long.MIN_VALUE, cur = 0;
        for (int i = 0; i < n; i++) {
            long x = sc.nextLong();
            cur = Math.max(x, cur + x);
            best = Math.max(best, cur);
        }
        System.out.println(best);
    }
}`,
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
best = -10**18
cur = 0
for x in data[1:1+n]:
    cur = max(x, cur + x)
    best = max(best, cur)
print(best)`,
    testCases: [
      { input: '8\n-1 3 -2 5 3 -5 2 2\n', expectedOutput: '9', explanation: 'Subarray [3, -2, 5, 3] sums to 9.', isHidden: false },
      { input: '4\n-5 -2 -9 -3\n', expectedOutput: '-2', isHidden: false },
      { input: '5\n10 20 30 -5 15\n', expectedOutput: '70', isHidden: true },
    ],
  },
  {
    slug: 'warp-gate-binary-search',
    title: 'Warp Gate Threshold',
    platform: 'CPVERSE',
    isOwned: true,
    sourceAttribution: 'CPVERSE Original',
    difficulty: 'MEDIUM',
    rating: 1300,
    tags: ['binary-search', 'greedy'],
    topicSlug: 'binary-search',
    statement:
      'You have N cargo pods with weights w[1..N] that must be shipped sequentially within D days. Each day you load contiguous pods up to capacity C. Find the minimum ship capacity C required to ship all pods within D days.',
    inputFormat: 'First line: N and D.\nSecond line: N positive integers w[i].',
    outputFormat: 'Single integer: minimum capacity C.',
    constraints: '1 <= D <= N <= 100000\n1 <= w[i] <= 10^4',
    timeLimitMs: 1500,
    memoryLimitMb: 256,
    xpReward: 100,
    starterCpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, d; cin >> n >> d;
    vector<int> w(n);
    int lo = 0, hi = 0;
    for (int i = 0; i < n; i++) { cin >> w[i]; lo = max(lo, w[i]); hi += w[i]; }
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        int days = 1, cur = 0;
        for (int x : w) {
            if (cur + x > mid) { days++; cur = 0; }
            cur += x;
        }
        if (days <= d) hi = mid; else lo = mid + 1;
    }
    cout << lo << "\\n";
}`,
    starterJava: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt(), d = sc.nextInt();
        int[] w = new int[n];
        int lo = 0, hi = 0;
        for (int i = 0; i < n; i++) { w[i] = sc.nextInt(); lo = Math.max(lo, w[i]); hi += w[i]; }
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            int days = 1, cur = 0;
            for (int x : w) {
                if (cur + x > mid) { days++; cur = 0; }
                cur += x;
            }
            if (days <= d) hi = mid; else lo = mid + 1;
        }
        System.out.println(lo);
    }
}`,
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, d = data[0], data[1]
w = data[2:2+n]
lo, hi = max(w), sum(w)
while lo < hi:
    mid = (lo + hi) // 2
    days, cur = 1, 0
    for x in w:
        if cur + x > mid:
            days += 1
            cur = 0
        cur += x
    if days <= d:
        hi = mid
    else:
        lo = mid + 1
print(lo)`,
    testCases: [
      { input: '10 5\n1 2 3 4 5 6 7 8 9 10\n', expectedOutput: '15', isHidden: false },
      { input: '6 3\n3 2 2 4 1 4\n', expectedOutput: '6', isHidden: false },
      { input: '4 4\n10 20 30 40\n', expectedOutput: '40', isHidden: true },
    ],
  },
  {
    slug: 'quantum-bracket-validator',
    title: 'Quantum Bracket Matrix',
    platform: 'CPVERSE',
    isOwned: true,
    sourceAttribution: 'CPVERSE Original',
    difficulty: 'BEGINNER',
    rating: 900,
    tags: ['stacks', 'strings'],
    topicSlug: 'stacks',
    statement:
      'Given a string containing only (), [], and {}, determine whether the bracket sequence is validly nested and closed.',
    inputFormat: 'Single line containing bracket string S.',
    outputFormat: 'Print YES if balanced, otherwise NO.',
    constraints: '1 <= |S| <= 200000',
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    xpReward: 60,
    starterCpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    string s; cin >> s;
    string st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push_back(c);
        else {
            if (st.empty()) { cout << "NO\\n"; return 0; }
            char t = st.back(); st.pop_back();
            if ((c == ')' && t != '(') || (c == ']' && t != '[') || (c == '}' && t != '{')) {
                cout << "NO\\n"; return 0;
            }
        }
    }
    cout << (st.empty() ? "YES" : "NO") << "\\n";
}`,
    starterJava: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.next();
        Deque<Character> st = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '[' || c == '{') st.push(c);
            else {
                if (st.isEmpty()) { System.out.println("NO"); return; }
                char t = st.pop();
                if ((c == ')' && t != '(') || (c == ']' && t != '[') || (c == '}' && t != '{')) {
                    System.out.println("NO"); return;
                }
            }
        }
        System.out.println(st.isEmpty() ? "YES" : "NO");
    }
}`,
    starterPython: `s = input().strip()
pairs = {')': '(', ']': '[', '}': '{'}
st = []
ok = True
for c in s:
    if c in '([{':
        st.append(c)
    elif not st or st.pop() != pairs.get(c):
        ok = False
        break
print("YES" if ok and not st else "NO")`,
    testCases: [
      { input: '{[()()]}\n', expectedOutput: 'YES', isHidden: false },
      { input: '([)]\n', expectedOutput: 'NO', isHidden: false },
      { input: '(((\n', expectedOutput: 'NO', isHidden: true },
    ],
  },
  {
    slug: 'hyperdrive-shortest-route',
    title: 'Hyperdrive Shortest Route',
    platform: 'CPVERSE',
    isOwned: true,
    sourceAttribution: 'CPVERSE Original',
    difficulty: 'HARD',
    rating: 1600,
    tags: ['graphs', 'heaps'],
    topicSlug: 'graphs',
    statement:
      'There are N space stations connected by M directed hyperlanes with positive travel costs. Find the minimum travel cost from station 1 to station N, or print -1 if unreachable.',
    inputFormat: 'First line: N M.\nNext M lines: u v w (directed edge u -> v with weight w).',
    outputFormat: 'Minimum cost from 1 to N, or -1.',
    constraints: '2 <= N <= 100000\n1 <= M <= 200000\n1 <= w <= 10^9',
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    xpReward: 150,
    starterCpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m; cin >> n >> m;
    vector<vector<pair<int,long long>>> adj(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v; long long w; cin >> u >> v >> w;
        adj[u].push_back({v, w});
    }
    const long long INF = 4e18;
    vector<long long> dist(n + 1, INF);
    priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> pq;
    dist[1] = 0; pq.push({0, 1});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v]) { dist[v] = d + w; pq.push({dist[v], v}); }
        }
    }
    cout << (dist[n] == INF ? -1 : dist[n]) << "\\n";
}`,
    starterJava: `import java.io.*;
import java.util.*;
public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int n = Integer.parseInt(st.nextToken()), m = Integer.parseInt(st.nextToken());
        List<List<long[]>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int i = 0; i < m; i++) {
            st = new StringTokenizer(br.readLine());
            int u = Integer.parseInt(st.nextToken()), v = Integer.parseInt(st.nextToken());
            long w = Long.parseLong(st.nextToken());
            adj.get(u).add(new long[]{v, w});
        }
        long INF = Long.MAX_VALUE / 4;
        long[] dist = new long[n + 1];
        Arrays.fill(dist, INF);
        PriorityQueue<long[]> pq = new PriorityQueue<>(Comparator.comparingLong(a -> a[0]));
        dist[1] = 0; pq.offer(new long[]{0, 1});
        while (!pq.isEmpty()) {
            long[] cur = pq.poll();
            long d = cur[0]; int u = (int) cur[1];
            if (d > dist[u]) continue;
            for (long[] e : adj.get(u)) {
                int v = (int) e[0]; long w = e[1];
                if (d + w < dist[v]) { dist[v] = d + w; pq.offer(new long[]{dist[v], v}); }
            }
        }
        System.out.println(dist[n] == INF ? -1 : dist[n]);
    }
}`,
    starterPython: `import heapq, sys
data = sys.stdin.read().split()
n, m = int(data[0]), int(data[1])
adj = [[] for _ in range(n + 1)]
idx = 2
for _ in range(m):
    u, v, w = int(data[idx]), int(data[idx+1]), int(data[idx+2])
    idx += 3
    adj[u].append((v, w))
INF = 10**18
dist = [INF] * (n + 1)
dist[1] = 0
pq = [(0, 1)]
while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]: continue
    for v, w in adj[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))
print(-1 if dist[n] == INF else dist[n])`,
    testCases: [
      { input: '4 5\n1 2 4\n1 3 1\n3 2 2\n2 4 5\n3 4 10\n', expectedOutput: '8', explanation: '1 -> 3 -> 2 -> 4 costs 1 + 2 + 5 = 8.', isHidden: false },
      { input: '3 1\n1 2 5\n', expectedOutput: '-1', isHidden: false },
      { input: '5 6\n1 2 2\n2 3 3\n1 4 10\n3 5 1\n4 5 1\n2 5 100\n', expectedOutput: '6', isHidden: true },
    ],
  },
  {
    slug: 'chrono-knapsack-vault',
    title: 'Chrono Vault Knapsack',
    platform: 'CPVERSE',
    isOwned: true,
    sourceAttribution: 'CPVERSE Original',
    difficulty: 'MEDIUM',
    rating: 1400,
    tags: ['dynamic-programming'],
    topicSlug: 'dynamic-programming',
    statement:
      'You have N artifacts, each with weight w[i] and value v[i], and a quantum pack of capacity W. Maximize total value without exceeding W.',
    inputFormat: 'First line: N W.\nNext N lines: w[i] v[i].',
    outputFormat: 'Single integer: maximum total value.',
    constraints: '1 <= N <= 200\n1 <= W <= 10000',
    timeLimitMs: 1500,
    memoryLimitMb: 256,
    xpReward: 120,
    starterCpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int n, W; cin >> n >> W;
    vector<long long> dp(W + 1, 0);
    for (int i = 0; i < n; i++) {
        int w; long long v; cin >> w >> v;
        for (int c = W; c >= w; c--) dp[c] = max(dp[c], dp[c - w] + v);
    }
    cout << dp[W] << "\\n";
}`,
    starterJava: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt(), W = sc.nextInt();
        long[] dp = new long[W + 1];
        for (int i = 0; i < n; i++) {
            int w = sc.nextInt(); long v = sc.nextLong();
            for (int c = W; c >= w; c--) dp[c] = Math.max(dp[c], dp[c - w] + v);
        }
        System.out.println(dp[W]);
    }
}`,
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, W = data[0], data[1]
dp = [0] * (W + 1)
idx = 2
for _ in range(n):
    w, v = data[idx], data[idx+1]
    idx += 2
    for c in range(W, w - 1, -1):
        if dp[c - w] + v > dp[c]:
            dp[c] = dp[c - w] + v
print(dp[W])`,
    testCases: [
      { input: '3 8\n3 30\n4 50\n5 60\n', expectedOutput: '90', isHidden: false },
      { input: '4 5\n1 8\n2 4\n3 0\n2 5\n', expectedOutput: '17', isHidden: true },
    ],
  },
  {
    slug: 'orbital-distinct-window',
    title: 'Orbital Signal Window',
    platform: 'CPVERSE',
    isOwned: true,
    sourceAttribution: 'CPVERSE Original',
    difficulty: 'MEDIUM',
    rating: 1200,
    tags: ['sliding-window', 'hashing'],
    topicSlug: 'sliding-window',
    statement:
      'Given an array of N signal IDs, find the length of the longest contiguous subarray where all signal IDs are pairwise distinct.',
    inputFormat: 'First line: N.\nSecond line: N integers.',
    outputFormat: 'Maximum length of a subarray with all unique elements.',
    constraints: '1 <= N <= 200000\n1 <= a[i] <= 10^9',
    timeLimitMs: 1500,
    memoryLimitMb: 256,
    xpReward: 95,
    starterCpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; cin >> n;
    unordered_map<int,int> last;
    int l = 0, best = 0;
    for (int r = 0; r < n; r++) {
        int x; cin >> x;
        if (last.count(x)) l = max(l, last[x] + 1);
        last[x] = r;
        best = max(best, r - l + 1);
    }
    cout << best << "\\n";
}`,
    starterJava: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        Map<Integer, Integer> last = new HashMap<>();
        int l = 0, best = 0;
        for (int r = 0; r < n; r++) {
            int x = sc.nextInt();
            if (last.containsKey(x)) l = Math.max(l, last.get(x) + 1);
            last.put(x, r);
            best = Math.max(best, r - l + 1);
        }
        System.out.println(best);
    }
}`,
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
last = {}
l = best = 0
for r, x in enumerate(data[1:1+n]):
    if x in last:
        l = max(l, last[x] + 1)
    last[x] = r
    best = max(best, r - l + 1)
print(best)`,
    testCases: [
      { input: '8\n1 2 1 3 2 7 4 2\n', expectedOutput: '5', isHidden: false },
      { input: '4\n5 5 5 5\n', expectedOutput: '1', isHidden: true },
    ],
  },
  {
    slug: 'prime-beacon-count',
    title: 'Prime Beacon Counter',
    platform: 'CPVERSE',
    isOwned: true,
    sourceAttribution: 'CPVERSE Original',
    difficulty: 'EASY',
    rating: 1100,
    tags: ['number-theory'],
    topicSlug: 'number-theory',
    statement: 'Given an integer N, count how many prime numbers exist in the range [1, N].',
    inputFormat: 'Single integer N.',
    outputFormat: 'Number of primes <= N.',
    constraints: '1 <= N <= 1000000',
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    xpReward: 70,
    starterCpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int n; cin >> n;
    if (n < 2) { cout << 0 << "\\n"; return 0; }
    vector<bool> p(n + 1, true);
    p[0] = p[1] = false;
    for (int i = 2; i * i <= n; i++)
        if (p[i]) for (int j = i * i; j <= n; j += i) p[j] = false;
    cout << count(p.begin(), p.end(), true) << "\\n";
}`,
    starterJava: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        if (n < 2) { System.out.println(0); return; }
        boolean[] p = new boolean[n + 1];
        Arrays.fill(p, true);
        p[0] = p[1] = false;
        for (int i = 2; i * i <= n; i++)
            if (p[i]) for (int j = i * i; j <= n; j += i) p[j] = false;
        int c = 0; for (boolean b : p) if (b) c++;
        System.out.println(c);
    }
}`,
    starterPython: `n = int(input())
if n < 2:
    print(0)
else:
    p = bytearray([1]) * (n + 1)
    p[0] = p[1] = 0
    for i in range(2, int(n**0.5) + 1):
        if p[i]:
            p[i*i:n+1:i] = bytearray(len(range(i*i, n+1, i)))
    print(sum(p))`,
    testCases: [
      { input: '10\n', expectedOutput: '4', isHidden: false },
      { input: '100\n', expectedOutput: '25', isHidden: true },
    ],
  },
  // Curated External Problems (official links + attribution, never scraped)
  {
    slug: 'cf-4a-watermelon',
    title: 'Watermelon (Codeforces 4A)',
    platform: 'CODEFORCES',
    isOwned: false,
    externalId: '4A',
    externalUrl: 'https://codeforces.com/problemset/problem/4/A',
    sourceAttribution: 'Codeforces Public Problemset (External Link)',
    difficulty: 'BEGINNER',
    rating: 800,
    tags: ['math', 'brute-force'],
    topicSlug: 'number-theory',
    statement:
      'External Codeforces problem (800 rated). Open the official problem statement on Codeforces in a new tab, solve it, and track your practice or self-reported contest solve in CPVERSE.',
    inputFormat: 'Refer to the official Codeforces problem page.',
    outputFormat: 'Refer to the official Codeforces problem page.',
    constraints: 'External Judge (Codeforces)',
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    xpReward: 40,
    starterCpp: '// Solve on Codeforces: https://codeforces.com/problemset/problem/4/A\n',
    starterJava: '// Solve on Codeforces: https://codeforces.com/problemset/problem/4/A\n',
    starterPython: '# Solve on Codeforces: https://codeforces.com/problemset/problem/4/A\n',
    testCases: [],
  },
  {
    slug: 'cf-231a-team',
    title: 'Team (Codeforces 231A)',
    platform: 'CODEFORCES',
    isOwned: false,
    externalId: '231A',
    externalUrl: 'https://codeforces.com/problemset/problem/231/A',
    sourceAttribution: 'Codeforces Public Problemset (External Link)',
    difficulty: 'BEGINNER',
    rating: 800,
    tags: ['greedy', 'implementation'],
    topicSlug: 'arrays',
    statement:
      'Classic Codeforces Div.2 A implementation problem. Open on Codeforces to read the full statement and submit.',
    inputFormat: 'Refer to official Codeforces page.',
    outputFormat: 'Refer to official Codeforces page.',
    constraints: 'External Judge (Codeforces)',
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    xpReward: 40,
    starterCpp: '',
    starterJava: '',
    starterPython: '',
    testCases: [],
  },
  {
    slug: 'cses-1646-static-range-sum',
    title: 'Static Range Sum Queries (CSES 1646)',
    platform: 'CSES',
    isOwned: false,
    externalId: '1646',
    externalUrl: 'https://cses.fi/problemset/task/1646',
    sourceAttribution: 'CSES Problem Set (External Link)',
    difficulty: 'EASY',
    rating: 1000,
    tags: ['prefix-sums', 'arrays'],
    topicSlug: 'arrays',
    statement:
      'Essential prefix sum benchmark from the CSES Problem Set. Open CSES in a new tab to read and submit.',
    inputFormat: 'Refer to CSES task 1646.',
    outputFormat: 'Refer to CSES task 1646.',
    constraints: 'External Judge (CSES)',
    timeLimitMs: 1000,
    memoryLimitMb: 512,
    xpReward: 50,
    starterCpp: '',
    starterJava: '',
    starterPython: '',
    testCases: [],
  },
  {
    slug: 'atcoder-dp-a-frog1',
    title: 'Frog 1 (AtCoder Educational DP A)',
    platform: 'ATCODER',
    isOwned: false,
    externalId: 'dp_a',
    externalUrl: 'https://atcoder.jp/contests/dp/tasks/dp_a',
    sourceAttribution: 'AtCoder Educational DP Contest (External Link)',
    difficulty: 'EASY',
    rating: 1100,
    tags: ['dynamic-programming'],
    topicSlug: 'dynamic-programming',
    statement:
      'The iconic starter problem from AtCoder’s Educational DP Contest. Open AtCoder to read the statement and submit.',
    inputFormat: 'Refer to AtCoder dp_a.',
    outputFormat: 'Refer to AtCoder dp_a.',
    constraints: 'External Judge (AtCoder)',
    timeLimitMs: 2000,
    memoryLimitMb: 1024,
    xpReward: 65,
    starterCpp: '',
    starterJava: '',
    starterPython: '',
    testCases: [],
  },
  {
    slug: 'leetcode-two-sum',
    title: 'Two Sum (LeetCode #1)',
    platform: 'LEETCODE',
    isOwned: false,
    externalId: '1',
    externalUrl: 'https://leetcode.com/problems/two-sum/',
    sourceAttribution: 'LeetCode (External Reference)',
    difficulty: 'BEGINNER',
    rating: 850,
    tags: ['arrays', 'hashing'],
    topicSlug: 'hashing',
    statement:
      'Curated reference to LeetCode #1 for hash-map complement lookup practice. Open on LeetCode in a new tab.',
    inputFormat: 'Refer to LeetCode.',
    outputFormat: 'Refer to LeetCode.',
    constraints: 'External Judge (LeetCode)',
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    xpReward: 40,
    starterCpp: '',
    starterJava: '',
    starterPython: '',
    testCases: [],
  },
  {
    slug: 'codechef-luckfour',
    title: 'Lucky Four (CodeChef)',
    platform: 'CODECHEF',
    isOwned: false,
    externalId: 'LUCKFOUR',
    externalUrl: 'https://www.codechef.com/problems/LUCKFOUR',
    sourceAttribution: 'CodeChef Practice (External Reference)',
    difficulty: 'BEGINNER',
    rating: 800,
    tags: ['strings', 'math'],
    topicSlug: 'strings',
    statement:
      'Beginner digit-counting problem curated from CodeChef Practice. Open CodeChef in a new tab to attempt.',
    inputFormat: 'Refer to CodeChef.',
    outputFormat: 'Refer to CodeChef.',
    constraints: 'External Judge (CodeChef)',
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    xpReward: 35,
    starterCpp: '',
    starterJava: '',
    starterPython: '',
    testCases: [],
  },
];
