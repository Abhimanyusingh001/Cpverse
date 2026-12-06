import { Difficulty } from '@prisma/client';

export interface SeedTopicInput {
  slug: string;
  title: string;
  category: string;
  summary: string;
  difficulty: Difficulty;
  orderIndex: number;
  xpReward: number;
  posX: number;
  posY: number;
  prerequisiteSlugs: string[];
  icon: string;
  estimatedMinutes: number;
  lesson: {
    title: string;
    easyExplanation: string;
    detailedConcept: string;
    patterns: Array<{ name: string; description: string; whenToUse: string }>;
    cppCode: string;
    javaCode: string;
    pythonCode: string;
    timeComplexity: string;
    spaceComplexity: string;
    sourceLinks: Array<{ label: string; url: string; source: string }>;
  };
}

export const SEED_TOPICS: SeedTopicInput[] = [
  {
    slug: 'arrays',
    title: 'Arrays & Prefix Sums',
    category: 'Foundations',
    summary: 'Contiguous memory indexing, prefix sums, difference arrays, and Kadane’s maximum subarray.',
    difficulty: 'BEGINNER',
    orderIndex: 1,
    xpReward: 80,
    posX: 400,
    posY: 40,
    prerequisiteSlugs: [],
    icon: 'LayoutGrid',
    estimatedMinutes: 35,
    lesson: {
      title: 'Arrays, Prefix Sums & Subarray Tricks',
      easyExplanation:
        'An array stores items side-by-side in memory so you can jump to any index in O(1). Prefix sums precompute running totals so any range sum [L, R] answers in O(1).',
      detailedConcept:
        'Because contiguous arrays enjoy CPU cache locality, linear scans are extraordinarily fast. For static range queries, construct pref[i+1] = pref[i] + arr[i]; then sum(L, R) = pref[R+1] - pref[L]. For range updates followed by a final read, use a difference array where diff[L] += val and diff[R+1] -= val.',
      patterns: [
        { name: 'Prefix Sum Array', description: 'Answer range sum queries in O(1) after O(n) precomputation.', whenToUse: 'Static arrays with repeated subarray sum queries.' },
        { name: 'Kadane’s Algorithm', description: 'Track best subarray ending at current index.', whenToUse: 'Maximum contiguous subarray sum in O(n).' },
      ],
      cppCode: `#include <bits/stdc++.h>
using namespace std;

int maxSubarraySum(const vector<int>& a) {
    int best = a[0], cur = 0;
    for (int x : a) {
        cur = max(x, cur + x);
        best = max(best, cur);
    }
    return best;
}`,
      javaCode: `public class ArrayPatterns {
    public static int maxSubarraySum(int[] a) {
        int best = a[0], cur = 0;
        for (int x : a) {
            cur = Math.max(x, cur + x);
            best = Math.max(best, cur);
        }
        return best;
    }
}`,
      pythonCode: `def max_subarray_sum(a: list[int]) -> int:
    best = a[0]
    cur = 0
    for x in a:
        cur = max(x, cur + x)
        best = max(best, cur)
    return best`,
      timeComplexity: 'O(N) build & scan, O(1) range sum query',
      spaceComplexity: 'O(N) for prefix array, O(1) for Kadane',
      sourceLinks: [
        { label: 'CP-Algorithms: Prefix Sums & RMQ Intro', url: 'https://cp-algorithms.com/', source: 'CP-Algorithms' },
        { label: 'CSES Static Range Sum Queries', url: 'https://cses.fi/problemset/task/1646', source: 'CSES' },
      ],
    },
  },
  {
    slug: 'strings',
    title: 'Strings & Rolling Hash',
    category: 'Foundations',
    summary: 'Character frequency maps, palindromes, KMP prefix function, and polynomial rolling hashes.',
    difficulty: 'BEGINNER',
    orderIndex: 2,
    xpReward: 90,
    posX: 160,
    posY: 160,
    prerequisiteSlugs: ['arrays'],
    icon: 'Type',
    estimatedMinutes: 40,
    lesson: {
      title: 'String Manipulation & Pattern Matching',
      easyExplanation:
        'Strings are arrays of characters. Counting characters in a 26-letter frequency table solves anagrams and permutations in linear time.',
      detailedConcept:
        'Beyond basic character counting, competitive programming relies on two core string engines: KMP (computing the longest proper prefix-suffix array pi[] in O(N)) and Polynomial Rolling Hash (mapping substrings to integers mod 1e9+7 for O(1) equality checks).',
      patterns: [
        { name: 'Frequency Array (26 ints)', description: 'Map ASCII lowercase chars to indices 0..25.', whenToUse: 'Anagrams, character counts, pangram checks.' },
        { name: 'KMP Prefix Function', description: 'Avoid re-checking matched characters on mismatch.', whenToUse: 'Exact substring search in O(N + M).' },
      ],
      cppCode: `vector<int> prefixFunction(const string& s) {
    int n = s.size();
    vector<int> pi(n, 0);
    for (int i = 1; i < n; i++) {
        int j = pi[i - 1];
        while (j > 0 && s[i] != s[j]) j = pi[j - 1];
        if (s[i] == s[j]) j++;
        pi[i] = j;
    }
    return pi;
}`,
      javaCode: `public static int[] prefixFunction(String s) {
    int n = s.length();
    int[] pi = new int[n];
    for (int i = 1; i < n; i++) {
        int j = pi[i - 1];
        while (j > 0 && s.charAt(i) != s.charAt(j)) j = pi[j - 1];
        if (s.charAt(i) == s.charAt(j)) j++;
        pi[i] = j;
    }
    return pi;
}`,
      pythonCode: `def prefix_function(s: str) -> list[int]:
    pi = [0] * len(s)
    for i in range(1, len(s)):
        j = pi[i - 1]
        while j > 0 and s[i] != s[j]:
            j = pi[j - 1]
        if s[i] == s[j]:
            j += 1
        pi[i] = j
    return pi`,
      timeComplexity: 'O(N)',
      spaceComplexity: 'O(N)',
      sourceLinks: [
        { label: 'CP-Algorithms: Prefix Function (KMP)', url: 'https://cp-algorithms.com/string/prefix-function.html', source: 'CP-Algorithms' },
      ],
    },
  },
  {
    slug: 'hashing',
    title: 'Hashing & Frequency Maps',
    category: 'Foundations',
    summary: 'Hash tables, complement lookups, prefix-sum + map subarray counting, and collision defense.',
    difficulty: 'BEGINNER',
    orderIndex: 3,
    xpReward: 90,
    posX: 400,
    posY: 160,
    prerequisiteSlugs: ['arrays'],
    icon: 'Hash',
    estimatedMinutes: 35,
    lesson: {
      title: 'O(1) Average Lookups with Hash Maps',
      easyExplanation:
        'A hash map converts any key (number, string, pair) into a bucket index so you can check if you have seen a value before in O(1) expected time.',
      detailedConcept:
        'Combining prefix sums with a hash map unlocks counting subarrays with sum K: as you iterate, count how many previous prefix sums equal (currentPrefix - K). Note: in C++ on Codeforces, use splitmix64 custom hash with unordered_map to prevent anti-hash blowups.',
      patterns: [
        { name: 'Complement Lookup', description: 'Check if (target - x) exists in seen map.', whenToUse: 'Two Sum, pair difference, zero-sum pairs.' },
        { name: 'Prefix Sum + Hash Map', description: 'Store frequency of each prefix sum seen so far.', whenToUse: 'Count subarrays summing to K even with negatives.' },
      ],
      cppCode: `int countSubarraysWithSumK(const vector<int>& nums, int k) {
    unordered_map<long long, int> freq;
    freq[0] = 1;
    long long pref = 0;
    int ans = 0;
    for (int x : nums) {
        pref += x;
        if (freq.count(pref - k)) ans += freq[pref - k];
        freq[pref]++;
    }
    return ans;
}`,
      javaCode: `public static int countSubarraysWithSumK(int[] nums, int k) {
    Map<Long, Integer> freq = new HashMap<>();
    freq.put(0L, 1);
    long pref = 0;
    int ans = 0;
    for (int x : nums) {
        pref += x;
        ans += freq.getOrDefault(pref - k, 0);
        freq.put(pref, freq.getOrDefault(pref, 0) + 1);
    }
    return ans;
}`,
      pythonCode: `from collections import defaultdict

def count_subarrays_with_sum_k(nums: list[int], k: int) -> int:
    freq = defaultdict(int)
    freq[0] = 1
    pref = ans = 0
    for x in nums:
        pref += x
        ans += freq[pref - k]
        freq[pref] += 1
    return ans`,
      timeComplexity: 'O(N) average',
      spaceComplexity: 'O(N)',
      sourceLinks: [
        { label: 'CSES Subarray Sums II', url: 'https://cses.fi/problemset/task/1661', source: 'CSES' },
      ],
    },
  },
  {
    slug: 'two-pointers',
    title: 'Two Pointers',
    category: 'Linear Patterns',
    summary: 'Converging pointers on sorted arrays, partitioning, and fast-slow cycle detection.',
    difficulty: 'EASY',
    orderIndex: 4,
    xpReward: 100,
    posX: 640,
    posY: 160,
    prerequisiteSlugs: ['arrays'],
    icon: 'GitCompareArrows',
    estimatedMinutes: 35,
    lesson: {
      title: 'Two Pointers & Monotonic Shrinking',
      easyExplanation:
        'Instead of nested loops checking every pair (O(N^2)), two pointers move monotonically across sorted or structured data in O(N).',
      detailedConcept:
        'Use opposite-end pointers (l = 0, r = n - 1) on sorted arrays when increasing l increases sum and decreasing r decreases sum. Use same-direction pointers when maintaining a valid contiguous segment or removing duplicates in-place.',
      patterns: [
        { name: 'Opposite Ends', description: 'Move left or right inward based on comparison with target.', whenToUse: 'Sorted 2-Sum, 3-Sum, container with most water.' },
        { name: 'Fast & Slow Pointers', description: 'Advance one pointer twice as fast as the other.', whenToUse: 'Cycle detection, finding middle elements.' },
      ],
      cppCode: `bool twoSumSorted(const vector<int>& a, int target) {
    int l = 0, r = (int)a.size() - 1;
    while (l < r) {
        long long s = (long long)a[l] + a[r];
        if (s == target) return true;
        if (s < target) l++;
        else r--;
    }
    return false;
}`,
      javaCode: `public static boolean twoSumSorted(int[] a, int target) {
    int l = 0, r = a.length - 1;
    while (l < r) {
        long s = (long) a[l] + a[r];
        if (s == target) return true;
        if (s < target) l++;
        else r--;
    }
    return false;
}`,
      pythonCode: `def two_sum_sorted(a: list[int], target: int) -> bool:
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target:
            return True
        if s < target:
            l += 1
        else:
            r -= 1
    return False`,
      timeComplexity: 'O(N) after sorting',
      spaceComplexity: 'O(1)',
      sourceLinks: [
        { label: 'CSES Sum of Two Values', url: 'https://cses.fi/problemset/task/1640', source: 'CSES' },
      ],
    },
  },
  {
    slug: 'sliding-window',
    title: 'Sliding Window',
    category: 'Linear Patterns',
    summary: 'Fixed and variable-size windows for longest/shortest valid subarrays and substrings.',
    difficulty: 'EASY',
    orderIndex: 5,
    xpReward: 110,
    posX: 640,
    posY: 290,
    prerequisiteSlugs: ['two-pointers', 'hashing'],
    icon: 'PanelLeftClose',
    estimatedMinutes: 40,
    lesson: {
      title: 'Fixed & Dynamic Sliding Windows',
      easyExplanation:
        'A sliding window maintains a subarray [L..R]. Expand R to include new elements, and shrink L from the left whenever the window breaks a rule.',
      detailedConcept:
        'Every element enters the window once (R++) and leaves at most once (L++), guaranteeing O(N) total work. Combine with a hash map or deque to maintain distinct character counts or rolling window maximums.',
      patterns: [
        { name: 'At-Most / Valid Window', description: 'Expand right, while invalid shrink left, update max length.', whenToUse: 'Longest substring with at most K distinct chars.' },
        { name: 'Fixed Window', description: 'Add a[r], remove a[r - k] once r >= k.', whenToUse: 'Max sum or average of size K.' },
      ],
      cppCode: `int longestUniqueSubstring(const string& s) {
    vector<int> last(256, -1);
    int best = 0, l = 0;
    for (int r = 0; r < (int)s.size(); r++) {
        l = max(l, last[(unsigned char)s[r]] + 1);
        last[(unsigned char)s[r]] = r;
        best = max(best, r - l + 1);
    }
    return best;
}`,
      javaCode: `public static int longestUniqueSubstring(String s) {
    int[] last = new int[256];
    Arrays.fill(last, -1);
    int best = 0, l = 0;
    for (int r = 0; r < s.length(); r++) {
        l = Math.max(l, last[s.charAt(r)] + 1);
        last[s.charAt(r)] = r;
        best = Math.max(best, r - l + 1);
    }
    return best;
}`,
      pythonCode: `def longest_unique_substring(s: str) -> int:
    last = {}
    best = l = 0
    for r, ch in enumerate(s):
        if ch in last:
            l = max(l, last[ch] + 1)
        last[ch] = r
        best = max(best, r - l + 1)
    return best`,
      timeComplexity: 'O(N)',
      spaceComplexity: 'O(min(N, Alphabet))',
      sourceLinks: [
        { label: 'GeeksforGeeks: Window Sliding Technique', url: 'https://www.geeksforgeeks.org/window-sliding-technique/', source: 'GeeksforGeeks' },
      ],
    },
  },
  {
    slug: 'binary-search',
    title: 'Binary Search',
    category: 'Divide & Conquer',
    summary: 'Monotonic predicates, lower/upper bounds, and binary search on the answer space.',
    difficulty: 'EASY',
    orderIndex: 6,
    xpReward: 120,
    posX: 400,
    posY: 290,
    prerequisiteSlugs: ['arrays'],
    icon: 'SearchCheck',
    estimatedMinutes: 45,
    lesson: {
      title: 'Binary Search & Parametric Search on Answer',
      easyExplanation:
        'Whenever answers go from False, False, True, True (or vice versa), binary search cuts the search space in half each step.',
      detailedConcept:
        'Beyond searching sorted arrays, competitive programmers use Binary Search on the Answer: instead of optimizing directly, write a predicate ok(mid) that checks if answer mid is feasible in O(N), then find the boundary in O(N log Range).',
      patterns: [
        { name: 'Lower / Upper Bound', description: 'Find first index >= target or > target.', whenToUse: 'Sorted arrays, frequency counts.' },
        { name: 'Binary Search on Answer', description: 'Minimize max or maximize min over monotonic feasibility.', whenToUse: 'Aggressive cows, ship capacity, Koko eating bananas.' },
      ],
      cppCode: `int lowerBound(const vector<int>& a, int target) {
    int l = 0, r = (int)a.size();
    while (l < r) {
        int mid = l + (r - l) / 2;
        if (a[mid] >= target) r = mid;
        else l = mid + 1;
    }
    return l;
}`,
      javaCode: `public static int lowerBound(int[] a, int target) {
    int l = 0, r = a.length;
    while (l < r) {
        int mid = l + (r - l) / 2;
        if (a[mid] >= target) r = mid;
        else l = mid + 1;
    }
    return l;
}`,
      pythonCode: `def lower_bound(a: list[int], target: int) -> int:
    l, r = 0, len(a)
    while l < r:
        mid = (l + r) // 2
        if a[mid] >= target:
            r = mid
        else:
            l = mid + 1
    return l`,
      timeComplexity: 'O(log N) search, O(N log Range) on answer',
      spaceComplexity: 'O(1)',
      sourceLinks: [
        { label: 'CP-Algorithms: Binary Search', url: 'https://cp-algorithms.com/num_methods/binary_search.html', source: 'CP-Algorithms' },
      ],
    },
  },
  {
    slug: 'recursion',
    title: 'Recursion & Divide-Conquer',
    category: 'Divide & Conquer',
    summary: 'Call stacks, base cases, recurrence trees, fast exponentiation, and merge sort.',
    difficulty: 'EASY',
    orderIndex: 7,
    xpReward: 110,
    posX: 160,
    posY: 290,
    prerequisiteSlugs: ['strings'],
    icon: 'Repeat',
    estimatedMinutes: 40,
    lesson: {
      title: 'Recursive Decomposition & Call Stack Thinking',
      easyExplanation:
        'Recursion solves a big problem by trusting the same function to solve a smaller subproblem until it hits a simple base case.',
      detailedConcept:
        'Always define three things: (1) State parameters, (2) Base case termination, and (3) State transition. Divide-and-conquer splits work into independent subproblems (like Merge Sort or binary exponentiation) and merges results.',
      patterns: [
        { name: 'Binary Exponentiation', description: 'Compute a^b mod m in O(log b) recursive/iterative steps.', whenToUse: 'Modular powers, matrix exponentiation.' },
        { name: 'Divide & Merge', description: 'Split range [L, R] at mid and combine counts.', whenToUse: 'Inversion count, merge sort.' },
      ],
      cppCode: `long long modPow(long long a, long long b, long long mod) {
    if (b == 0) return 1;
    long long half = modPow(a, b / 2, mod);
    long long res = (half * half) % mod;
    if (b & 1) res = (res * (a % mod)) % mod;
    return res;
}`,
      javaCode: `public static long modPow(long a, long b, long mod) {
    if (b == 0) return 1;
    long half = modPow(a, b / 2, mod);
    long res = (half * half) % mod;
    if ((b & 1) == 1) res = (res * (a % mod)) % mod;
    return res;
}`,
      pythonCode: `def mod_pow(a: int, b: int, mod: int) -> int:
    if b == 0:
        return 1
    half = mod_pow(a, b // 2, mod)
    res = (half * half) % mod
    if b & 1:
        res = (res * (a % mod)) % mod
    return res`,
      timeComplexity: 'O(log B) for binary exponentiation',
      spaceComplexity: 'O(log B) call stack',
      sourceLinks: [
        { label: 'CP-Algorithms: Binary Exponentiation', url: 'https://cp-algorithms.com/algebra/binary-exp.html', source: 'CP-Algorithms' },
      ],
    },
  },
  {
    slug: 'backtracking',
    title: 'Backtracking',
    category: 'Search & Combinatorics',
    summary: 'Decision trees, choose-explore-unchoose state restoration, subsets, permutations, and pruning.',
    difficulty: 'MEDIUM',
    orderIndex: 8,
    xpReward: 130,
    posX: 160,
    posY: 420,
    prerequisiteSlugs: ['recursion'],
    icon: 'GitBranch',
    estimatedMinutes: 50,
    lesson: {
      title: 'State-Space Search & Constraint Pruning',
      easyExplanation:
        'Backtracking tries one choice, explores deeper, and undoes the choice before trying the next branch—like navigating a maze with breadcrumbs.',
      detailedConcept:
        'Essential for generating combinations, permutations, N-Queens, and Sudoku solvers. Bound exponential complexity using early pruning (feasibility checks before recursing).',
      patterns: [
        { name: 'Choose-Explore-Unchoose', description: 'Mutate shared state before recursion, revert immediately after.', whenToUse: 'Subsets, permutations, combination sum.' },
      ],
      cppCode: `void genSubsets(int idx, vector<int>& nums, vector<int>& cur, vector<vector<int>>& out) {
    if (idx == (int)nums.size()) {
        out.push_back(cur);
        return;
    }
    genSubsets(idx + 1, nums, cur, out);
    cur.push_back(nums[idx]);
    genSubsets(idx + 1, nums, cur, out);
    cur.pop_back();
}`,
      javaCode: `public static void genSubsets(int idx, int[] nums, List<Integer> cur, List<List<Integer>> out) {
    if (idx == nums.length) {
        out.add(new ArrayList<>(cur));
        return;
    }
    genSubsets(idx + 1, nums, cur, out);
    cur.add(nums[idx]);
    genSubsets(idx + 1, nums, cur, out);
    cur.remove(cur.size() - 1);
}`,
      pythonCode: `def gen_subsets(nums: list[int]) -> list[list[int]]:
    out, cur = [], []
    def dfs(i: int):
        if i == len(nums):
            out.append(cur.copy())
            return
        dfs(i + 1)
        cur.append(nums[i])
        dfs(i + 1)
        cur.pop()
    dfs(0)
    return out`,
      timeComplexity: 'O(N * 2^N) for subsets',
      spaceComplexity: 'O(N) recursion stack',
      sourceLinks: [
        { label: 'CSES Creating Strings', url: 'https://cses.fi/problemset/task/1622', source: 'CSES' },
      ],
    },
  },
  {
    slug: 'linked-lists',
    title: 'Linked Lists',
    category: 'Linear Structures',
    summary: 'Singly/doubly linked nodes, dummy heads, in-place reversal, and Floyd’s cycle finder.',
    difficulty: 'EASY',
    orderIndex: 9,
    xpReward: 100,
    posX: 400,
    posY: 420,
    prerequisiteSlugs: ['two-pointers'],
    icon: 'Link2',
    estimatedMinutes: 35,
    lesson: {
      title: 'Pointer Rewiring & Floyd’s Tortoise-Hare',
      easyExplanation:
        'A linked list stores each item in a node pointing to the next node, making O(1) insertion and deletion possible when you hold the node pointer.',
      detailedConcept:
        'Always use a dummy sentinel node when the head itself may change (merging lists, deleting nodes). Reversing a list iteratively uses three pointers: prev, curr, next.',
      patterns: [
        { name: 'In-Place Reversal', description: 'Flip next pointers iteratively in O(1) extra space.', whenToUse: 'Reverse linked list, palindrome list, k-group reversal.' },
        { name: 'Dummy Head Sentinel', description: 'Attach a fake node before head to eliminate edge cases.', whenToUse: 'Merge sorted lists, remove N-th from end.' },
      ],
      cppCode: `struct ListNode { int val; ListNode* next; };

ListNode* reverseList(ListNode* head) {
    ListNode *prev = nullptr, *curr = head;
    while (curr) {
        ListNode* nxt = curr->next;
        curr->next = prev;
        prev = curr;
        curr = nxt;
    }
    return prev;
}`,
      javaCode: `public static ListNode reverseList(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        ListNode nxt = curr.next;
        curr.next = prev;
        prev = curr;
        curr = nxt;
    }
    return prev;
}`,
      pythonCode: `def reverse_list(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`,
      timeComplexity: 'O(N)',
      spaceComplexity: 'O(1)',
      sourceLinks: [
        { label: 'VisuAlgo Linked List Visualizer', url: 'https://visualgo.net/en/list', source: 'VisuAlgo' },
      ],
    },
  },
  {
    slug: 'stacks',
    title: 'Stacks & Monotonic Stack',
    category: 'Linear Structures',
    summary: 'LIFO evaluation, balanced parentheses, next greater element, and histogram largest rectangle.',
    difficulty: 'MEDIUM',
    orderIndex: 10,
    xpReward: 125,
    posX: 640,
    posY: 420,
    prerequisiteSlugs: ['arrays', 'sliding-window'],
    icon: 'Layers',
    estimatedMinutes: 45,
    lesson: {
      title: 'Monotonic Stacks for Nearest Greater/Smaller',
      easyExplanation:
        'A monotonic stack keeps elements strictly increasing or decreasing. When a new element breaks the order, pop elements—that moment reveals their nearest greater or smaller neighbor!',
      detailedConcept:
        'Each index is pushed once and popped at most once, so finding Next Greater Element for every element takes O(N) instead of O(N^2).',
      patterns: [
        { name: 'Monotonic Decreasing Stack', description: 'Pop smaller items when a larger item arrives.', whenToUse: 'Next greater element, daily temperatures, stock span.' },
      ],
      cppCode: `vector<int> nextGreater(const vector<int>& a) {
    int n = a.size();
    vector<int> ans(n, -1);
    stack<int> st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && a[st.top()] < a[i]) {
            ans[st.top()] = a[i];
            st.pop();
        }
        st.push(i);
    }
    return ans;
}`,
      javaCode: `public static int[] nextGreater(int[] a) {
    int n = a.length;
    int[] ans = new int[n];
    Arrays.fill(ans, -1);
    Deque<Integer> st = new ArrayDeque<>();
    for (int i = 0; i < n; i++) {
        while (!st.isEmpty() && a[st.peek()] < a[i]) {
            ans[st.pop()] = a[i];
        }
        st.push(i);
    }
    return ans;
}`,
      pythonCode: `def next_greater(a: list[int]) -> list[int]:
    ans = [-1] * len(a)
    st = []
    for i, x in enumerate(a):
        while st and a[st[-1]] < x:
            ans[st.pop()] = x
        st.append(i)
    return ans`,
      timeComplexity: 'O(N)',
      spaceComplexity: 'O(N)',
      sourceLinks: [
        { label: 'CSES Nearest Smaller Values', url: 'https://cses.fi/problemset/task/1645', source: 'CSES' },
      ],
    },
  },
  {
    slug: 'queues',
    title: 'Queues & Monotonic Deque',
    category: 'Linear Structures',
    summary: 'FIFO buffers, circular queues, BFS frontiers, and O(N) sliding window maximum via deque.',
    difficulty: 'EASY',
    orderIndex: 11,
    xpReward: 110,
    posX: 860,
    posY: 420,
    prerequisiteSlugs: ['sliding-window'],
    icon: 'ArrowRightLeft',
    estimatedMinutes: 35,
    lesson: {
      title: 'Queues & Sliding Window Extremum with Deque',
      easyExplanation:
        'A queue serves items First-In, First-Out (FIFO). A double-ended queue (deque) lets you pop from both ends to track the maximum of a sliding window in O(1) amortized per step.',
      detailedConcept:
        'Keep candidate indices in decreasing value order inside a deque. Pop stale indices (<= i - k) from the front and dominated smaller values from the back.',
      patterns: [
        { name: 'Monotonic Deque', description: 'Maintain decreasing values inside window [i-k+1, i].', whenToUse: 'Sliding window maximum/minimum in O(N).' },
      ],
      cppCode: `vector<int> slidingWindowMax(const vector<int>& a, int k) {
    deque<int> dq;
    vector<int> res;
    for (int i = 0; i < (int)a.size(); i++) {
        if (!dq.empty() && dq.front() <= i - k) dq.pop_front();
        while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back();
        dq.push_back(i);
        if (i >= k - 1) res.push_back(a[dq.front()]);
    }
    return res;
}`,
      javaCode: `public static int[] slidingWindowMax(int[] a, int k) {
    Deque<Integer> dq = new ArrayDeque<>();
    int[] res = new int[a.length - k + 1];
    for (int i = 0; i < a.length; i++) {
        if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();
        while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();
        dq.offerLast(i);
        if (i >= k - 1) res[i - k + 1] = a[dq.peekFirst()];
    }
    return res;
}`,
      pythonCode: `from collections import deque

def sliding_window_max(a: list[int], k: int) -> list[int]:
    dq, res = deque(), []
    for i, x in enumerate(a):
        if dq and dq[0] <= i - k:
            dq.popleft()
        while dq and a[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if i >= k - 1:
            res.append(a[dq[0]])
    return res`,
      timeComplexity: 'O(N)',
      spaceComplexity: 'O(K)',
      sourceLinks: [
        { label: 'CP-Algorithms: Minimum Stack / Queue', url: 'https://cp-algorithms.com/data_structures/stack_queue_modification.html', source: 'CP-Algorithms' },
      ],
    },
  },
  {
    slug: 'trees',
    title: 'Trees & Traversals',
    category: 'Hierarchical Structures',
    summary: 'DFS traversals, BFS level order, tree diameter, subtree sizes, and lowest common ancestor.',
    difficulty: 'MEDIUM',
    orderIndex: 12,
    xpReward: 140,
    posX: 400,
    posY: 560,
    prerequisiteSlugs: ['recursion', 'queues'],
    icon: 'Network',
    estimatedMinutes: 55,
    lesson: {
      title: 'Binary Trees, General Trees & Subtree DP',
      easyExplanation:
        'A tree is a connected acyclic graph. Every node has one parent (except root), making recursive DFS cleanly aggregate child answers upward.',
      detailedConcept:
        'Compute height, diameter, and subtree sizes in a single post-order DFS. For general competitive programming trees (adjacency lists), pass parent p in dfs(u, p) instead of needing a visited array.',
      patterns: [
        { name: 'Tree DFS (u, parent)', description: 'Pass parent to avoid cycling back up.', whenToUse: 'Tree diameter, subtree sizes, centroid, tree DP.' },
      ],
      cppCode: `int subtreeSize(int u, int p, const vector<vector<int>>& adj, vector<int>& sz) {
    sz[u] = 1;
    for (int v : adj[u]) {
        if (v != p) sz[u] += subtreeSize(v, u, adj, sz);
    }
    return sz[u];
}`,
      javaCode: `public static int subtreeSize(int u, int p, List<List<Integer>> adj, int[] sz) {
    sz[u] = 1;
    for (int v : adj.get(u)) {
        if (v != p) sz[u] += subtreeSize(v, u, adj, sz);
    }
    return sz[u];
}`,
      pythonCode: `def subtree_size(u: int, p: int, adj: list[list[int]], sz: list[int]) -> int:
    sz[u] = 1
    for v in adj[u]:
        if v != p:
            sz[u] += subtree_size(v, u, adj, sz)
    return sz[u]`,
      timeComplexity: 'O(N)',
      spaceComplexity: 'O(N)',
      sourceLinks: [
        { label: 'CSES Tree Algorithms', url: 'https://cses.fi/problemset/list/', source: 'CSES' },
      ],
    },
  },
  {
    slug: 'bst',
    title: 'Binary Search Trees',
    category: 'Hierarchical Structures',
    summary: 'BST invariant, inorder sorted traversal, validation, kth smallest, and balanced trees.',
    difficulty: 'MEDIUM',
    orderIndex: 13,
    xpReward: 130,
    posX: 160,
    posY: 690,
    prerequisiteSlugs: ['trees', 'binary-search'],
    icon: 'GitFork',
    estimatedMinutes: 45,
    lesson: {
      title: 'BST Invariants & Ordered Queries',
      easyExplanation:
        'In a Binary Search Tree, everything in the left subtree is smaller than the node, and everything in the right subtree is larger.',
      detailedConcept:
        'An inorder traversal (Left -> Root -> Right) visits BST keys in sorted order. Validate a BST by propagating tight (minBound, maxBound) intervals down the recursion.',
      patterns: [
        { name: 'Bounds Validation', description: 'Pass (low, high) allowable range down recursive calls.', whenToUse: 'Validate BST, construct from preorder.' },
      ],
      cppCode: `struct TreeNode { int val; TreeNode *left, *right; };

bool isValidBST(TreeNode* root, long long lo = LLONG_MIN, long long hi = LLONG_MAX) {
    if (!root) return true;
    if (root->val <= lo || root->val >= hi) return false;
    return isValidBST(root->left, lo, root->val) && isValidBST(root->right, root->val, hi);
}`,
      javaCode: `public static boolean isValidBST(TreeNode root, long lo, long hi) {
    if (root == null) return true;
    if (root.val <= lo || root.val >= hi) return false;
    return isValidBST(root.left, lo, root.val) && isValidBST(root.right, root.val, hi);
}`,
      pythonCode: `def is_valid_bst(root, lo=float('-inf'), hi=float('inf')) -> bool:
    if not root:
        return True
    if not (lo < root.val < hi):
        return False
    return is_valid_bst(root.left, lo, root.val) and is_valid_bst(root.right, root.val, hi)`,
      timeComplexity: 'O(N) traversal, O(H) search',
      spaceComplexity: 'O(H) height',
      sourceLinks: [
        { label: 'VisuAlgo BST Visualization', url: 'https://visualgo.net/en/bst', source: 'VisuAlgo' },
      ],
    },
  },
  {
    slug: 'heaps',
    title: 'Heaps & Priority Queues',
    category: 'Hierarchical Structures',
    summary: 'Min/max binary heaps, Top-K selection, K-way merge, and two-heap running median.',
    difficulty: 'MEDIUM',
    orderIndex: 14,
    xpReward: 135,
    posX: 400,
    posY: 690,
    prerequisiteSlugs: ['trees'],
    icon: 'Triangle',
    estimatedMinutes: 45,
    lesson: {
      title: 'Priority Queues & Top-K / Running Median',
      easyExplanation:
        'A heap always keeps the smallest (or largest) element on top in O(log N) insertion and removal.',
      detailedConcept:
        'Maintain a min-heap of size K to find the K-th largest element in streaming data, or pair a max-heap (lower half) with a min-heap (upper half) to answer running medians in O(log N) per number.',
      patterns: [
        { name: 'Two Heaps Median', description: 'Balance max-heap of smaller half and min-heap of larger half.', whenToUse: 'Streaming median queries.' },
        { name: 'Top-K Min-Heap', description: 'Keep heap size <= K; top is the K-th largest.', whenToUse: 'K largest elements, K closest points.' },
      ],
      cppCode: `int kthLargest(const vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<int>> pq;
    for (int x : nums) {
        pq.push(x);
        if ((int)pq.size() > k) pq.pop();
    }
    return pq.top();
}`,
      javaCode: `public static int kthLargest(int[] nums, int k) {
    PriorityQueue<Integer> pq = new PriorityQueue<>();
    for (int x : nums) {
        pq.offer(x);
        if (pq.size() > k) pq.poll();
    }
    return pq.peek();
}`,
      pythonCode: `import heapq

def kth_largest(nums: list[int], k: int) -> int:
    pq = []
    for x in nums:
        heapq.heappush(pq, x)
        if len(pq) > k:
            heapq.heappop(pq)
    return pq[0]`,
      timeComplexity: 'O(N log K)',
      spaceComplexity: 'O(K)',
      sourceLinks: [
        { label: 'VisuAlgo Binary Heap', url: 'https://visualgo.net/en/heap', source: 'VisuAlgo' },
      ],
    },
  },
  {
    slug: 'graphs',
    title: 'Graphs, BFS, DFS & Dijkstra',
    category: 'Graph Theory',
    summary: 'Adjacency lists, connected components, topological sort, DSU, and Dijkstra shortest paths.',
    difficulty: 'HARD',
    orderIndex: 15,
    xpReward: 180,
    posX: 640,
    posY: 690,
    prerequisiteSlugs: ['trees', 'heaps'],
    icon: 'Share2',
    estimatedMinutes: 70,
    lesson: {
      title: 'Graph Traversal & Shortest Path Engines',
      easyExplanation:
        'Graphs model networks of nodes and edges. BFS finds shortest paths when edges have equal weight; Dijkstra uses a priority queue when edges have positive weights.',
      detailedConcept:
        'Master adjacency lists, BFS level layers, DFS cycle detection, Kahn’s topological sort for DAGs, Disjoint Set Union (DSU) for dynamic connectivity, and Dijkstra O((V+E) log V) for weighted shortest paths.',
      patterns: [
        { name: 'Dijkstra Priority Queue', description: 'Greedily relax minimum-distance unsettled vertex.', whenToUse: 'Single-source shortest path with non-negative weights.' },
        { name: 'BFS Grid / Graph', description: 'Explore layer by layer from source(s).', whenToUse: 'Unweighted shortest paths, multi-source spread.' },
      ],
      cppCode: `vector<long long> dijkstra(int n, int src, const vector<vector<pair<int,int>>>& adj) {
    const long long INF = 4e18;
    vector<long long> dist(n, INF);
    priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> pq;
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}`,
      javaCode: `public static long[] dijkstra(int n, int src, List<List<int[]>> adj) {
    long[] dist = new long[n];
    Arrays.fill(dist, Long.MAX_VALUE / 4);
    PriorityQueue<long[]> pq = new PriorityQueue<>(Comparator.comparingLong(a -> a[0]));
    dist[src] = 0;
    pq.offer(new long[]{0, src});
    while (!pq.isEmpty()) {
        long[] cur = pq.poll();
        long d = cur[0]; int u = (int) cur[1];
        if (d > dist[u]) continue;
        for (int[] e : adj.get(u)) {
            int v = e[0], w = e[1];
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.offer(new long[]{dist[v], v});
            }
        }
    }
    return dist;
}`,
      pythonCode: `import heapq

def dijkstra(n: int, src: int, adj: list[list[tuple[int, int]]]) -> list[int]:
    INF = 10**18
    dist = [INF] * n
    dist[src] = 0
    pq = [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(pq, (dist[v], v))
    return dist`,
      timeComplexity: 'O((V + E) log V)',
      spaceComplexity: 'O(V + E)',
      sourceLinks: [
        { label: 'CP-Algorithms: Dijkstra Algorithm', url: 'https://cp-algorithms.com/graph/dijkstra_sparse.html', source: 'CP-Algorithms' },
        { label: 'CSES Shortest Routes I', url: 'https://cses.fi/problemset/task/1671', source: 'CSES' },
      ],
    },
  },
  {
    slug: 'greedy',
    title: 'Greedy Algorithms',
    category: 'Optimization',
    summary: 'Interval scheduling, exchange arguments, Huffman-style merging, and sorting criteria.',
    difficulty: 'MEDIUM',
    orderIndex: 16,
    xpReward: 130,
    posX: 860,
    posY: 560,
    prerequisiteSlugs: ['stacks', 'heaps'],
    icon: 'Zap',
    estimatedMinutes: 45,
    lesson: {
      title: 'Greedy Choice Property & Exchange Arguments',
      easyExplanation:
        'A greedy algorithm makes the locally best decision right now—such as always picking the interval that finishes earliest—when doing so never hurts the global optimum.',
      detailedConcept:
        'Always verify greedy ideas with an exchange argument: suppose an optimal solution differs from your greedy choice; show you can swap the greedy item in without worsening the score.',
      patterns: [
        { name: 'Earliest Finish Time', description: 'Sort intervals by end time ascending.', whenToUse: 'Maximum non-overlapping intervals.' },
      ],
      cppCode: `int maxNonOverlapping(vector<pair<int,int>>& iv) {
    sort(iv.begin(), iv.end(), [](auto& a, auto& b) { return a.second < b.second; });
    int cnt = 0, lastEnd = INT_MIN;
    for (auto& [l, r] : iv) {
        if (l >= lastEnd) { cnt++; lastEnd = r; }
    }
    return cnt;
}`,
      javaCode: `public static int maxNonOverlapping(int[][] iv) {
    Arrays.sort(iv, Comparator.comparingInt(a -> a[1]));
    int cnt = 0, lastEnd = Integer.MIN_VALUE;
    for (int[] seg : iv) {
        if (seg[0] >= lastEnd) { cnt++; lastEnd = seg[1]; }
    }
    return cnt;
}`,
      pythonCode: `def max_non_overlapping(intervals: list[tuple[int, int]]) -> int:
    intervals.sort(key=lambda x: x[1])
    cnt, last_end = 0, -10**18
    for l, r in intervals:
        if l >= last_end:
            cnt += 1
            last_end = r
    return cnt`,
      timeComplexity: 'O(N log N)',
      spaceComplexity: 'O(1) extra',
      sourceLinks: [
        { label: 'CSES Movie Festival', url: 'https://cses.fi/problemset/task/1629', source: 'CSES' },
      ],
    },
  },
  {
    slug: 'dynamic-programming',
    title: 'Dynamic Programming',
    category: 'Optimization',
    summary: 'Memoization, tabulation, 0/1 Knapsack, LIS, Grid DP, and state compression.',
    difficulty: 'HARD',
    orderIndex: 17,
    xpReward: 200,
    posX: 400,
    posY: 830,
    prerequisiteSlugs: ['backtracking', 'greedy'],
    icon: 'Cpu',
    estimatedMinutes: 80,
    lesson: {
      title: 'States, Transitions & Tabulation Mastery',
      easyExplanation:
        'Dynamic Programming remembers answers to overlapping subproblems so you never compute the same state twice.',
      detailedConcept:
        'Design every DP in 4 steps: (1) Define dp[state] clearly in English, (2) Write the recurrence transition, (3) Set base cases, and (4) Choose topological order (or memoized recursion). Watch for 1D rolling-array space optimization in Knapsack and Grid DP.',
      patterns: [
        { name: '0/1 Knapsack', description: 'Iterate weight backwards to reuse 1D dp array.', whenToUse: 'Subset sum, partition equal subset, bounded budgets.' },
        { name: 'LIS (Patience Sorting)', description: 'Maintain tails[] with binary search for O(N log N).', whenToUse: 'Longest increasing subsequence.' },
      ],
      cppCode: `int knapsack01(int W, const vector<int>& wt, const vector<int>& val) {
    vector<int> dp(W + 1, 0);
    for (size_t i = 0; i < wt.size(); i++) {
        for (int w = W; w >= wt[i]; w--) {
            dp[w] = max(dp[w], dp[w - wt[i]] + val[i]);
        }
    }
    return dp[W];
}`,
      javaCode: `public static int knapsack01(int W, int[] wt, int[] val) {
    int[] dp = new int[W + 1];
    for (int i = 0; i < wt.length; i++) {
        for (int w = W; w >= wt[i]; w--) {
            dp[w] = Math.max(dp[w], dp[w - wt[i]] + val[i]);
        }
    }
    return dp[W];
}`,
      pythonCode: `def knapsack_01(W: int, wt: list[int], val: list[int]) -> int:
    dp = [0] * (W + 1)
    for w_i, v_i in zip(wt, val):
        for w in range(W, w_i - 1, -1):
            dp[w] = max(dp[w], dp[w - w_i] + v_i)
    return dp[W]`,
      timeComplexity: 'O(N * W) for Knapsack',
      spaceComplexity: 'O(W) with rolling array',
      sourceLinks: [
        { label: 'CSES Dynamic Programming Section', url: 'https://cses.fi/problemset/list/', source: 'CSES' },
      ],
    },
  },
  {
    slug: 'bit-manipulation',
    title: 'Bit Manipulation',
    category: 'Math & Low-Level',
    summary: 'XOR properties, bitmasks, subset iteration, Brian Kernighan popcount, and bitmask DP.',
    difficulty: 'MEDIUM',
    orderIndex: 18,
    xpReward: 140,
    posX: 640,
    posY: 830,
    prerequisiteSlugs: ['hashing'],
    icon: 'Binary',
    estimatedMinutes: 45,
    lesson: {
      title: 'Bitwise Identities & Subset Bitmasks',
      easyExplanation:
        'Each integer is a compact array of 32 or 64 bits. Operations like &, |, ^, and << manipulate entire sets in a single CPU cycle.',
      detailedConcept:
        'Key identities: x ^ x = 0, x & (x - 1) clears the lowest set bit, and x & -x isolates the lowest set bit. Represent subsets of N <= 20 items as integers from 0 to (1 << N) - 1.',
      patterns: [
        { name: 'XOR Cancellation', description: 'Pairs cancel out leaving the unique element.', whenToUse: 'Single number, missing number, XOR prefix queries.' },
        { name: 'Bitmask Enumeration', description: 'Iterate mask from 0 to (1<<n)-1.', whenToUse: 'Small N subset DP, TSP.' },
      ],
      cppCode: `int singleNumber(const vector<int>& a) {
    int xr = 0;
    for (int x : a) xr ^= x;
    return xr;
}`,
      javaCode: `public static int singleNumber(int[] a) {
    int xr = 0;
    for (int x : a) xr ^= x;
    return xr;
}`,
      pythonCode: `def single_number(a: list[int]) -> int:
    xr = 0
    for x in a:
        xr ^= x
    return xr`,
      timeComplexity: 'O(N)',
      spaceComplexity: 'O(1)',
      sourceLinks: [
        { label: 'CP-Algorithms: Bit Manipulation', url: 'https://cp-algorithms.com/algebra/bit-manipulation.html', source: 'CP-Algorithms' },
      ],
    },
  },
  {
    slug: 'number-theory',
    title: 'Number Theory',
    category: 'Math & Low-Level',
    summary: 'Euclidean GCD, Sieve of Eratosthenes, modular inverse (Fermat), and combinatorics nCr.',
    difficulty: 'HARD',
    orderIndex: 19,
    xpReward: 170,
    posX: 860,
    posY: 830,
    prerequisiteSlugs: ['recursion', 'bit-manipulation'],
    icon: 'Sigma',
    estimatedMinutes: 60,
    lesson: {
      title: 'Primes, Sieves & Modular Arithmetic',
      easyExplanation:
        'Number theory powers modular arithmetic in competitive programming so huge counts fit safely under 10^9 + 7.',
      detailedConcept:
        'Use Euclid’s gcd(a, b) in O(log min(a,b)), Sieve of Eratosthenes in O(N log log N) to find all primes up to N, and Fermat’s Little Theorem a^(MOD-2) mod MOD for modular division when MOD is prime.',
      patterns: [
        { name: 'Sieve of Eratosthenes', description: 'Mark multiples starting from p*p.', whenToUse: 'Prime queries up to 10^7.' },
        { name: 'Precomputed Factorials + InvFact', description: 'Answer nCr mod P in O(1) after O(N) setup.', whenToUse: 'Combinatorics counting.' },
      ],
      cppCode: `vector<bool> sieve(int n) {
    vector<bool> isPrime(n + 1, true);
    isPrime[0] = isPrime[1] = false;
    for (int p = 2; p * p <= n; p++) {
        if (isPrime[p]) {
            for (int m = p * p; m <= n; m += p) isPrime[m] = false;
        }
    }
    return isPrime;
}`,
      javaCode: `public static boolean[] sieve(int n) {
    boolean[] isPrime = new boolean[n + 1];
    Arrays.fill(isPrime, true);
    isPrime[0] = isPrime[1] = false;
    for (int p = 2; p * p <= n; p++) {
        if (isPrime[p]) {
            for (int m = p * p; m <= n; m += p) isPrime[m] = false;
        }
    }
    return isPrime;
}`,
      pythonCode: `def sieve(n: int) -> list[bool]:
    is_prime = [True] * (n + 1)
    is_prime[0] = is_prime[1] = False
    p = 2
    while p * p <= n:
        if is_prime[p]:
            for m in range(p * p, n + 1, p):
                is_prime[m] = False
        p += 1
    return is_prime`,
      timeComplexity: 'O(N log log N) for Sieve',
      spaceComplexity: 'O(N)',
      sourceLinks: [
        { label: 'CP-Algorithms: Sieve of Eratosthenes', url: 'https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html', source: 'CP-Algorithms' },
      ],
    },
  },
];
