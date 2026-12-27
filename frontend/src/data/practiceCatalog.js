// Curated static catalog for AurixCareer Practice workspace.
// Note: Company tags and company prep lists are curated study guides — NOT verified interview leaks.

export const COMPANY_LIST = [
  'Amazon',
  'Google',
  'Microsoft',
  'TCS',
  'Infosys',
  'Wipro',
  'Accenture',
  'Capgemini',
  'Cognizant',
]

// Deterministic hash (stable across renders & refreshes)
export const hashString = (str = '') => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export const getCuratedCompanyTags = (problem) => {
  if (Array.isArray(problem.companies) && problem.companies.length > 0) {
    return problem.companies
  }
  const h = hashString(`${problem.id}:${problem.topic || ''}`)
  const count = (h % 2) + 2 // 2 or 3 curated tags
  const picked = []
  for (let i = 0; i < COMPANY_LIST.length && picked.length < count; i++) {
    const idx = (h + i * 3) % COMPANY_LIST.length
    const name = COMPANY_LIST[idx]
    if (!picked.includes(name)) picked.push(name)
  }
  return picked
}

export const getDailyChallengeForDate = (problems, dateKey) => {
  if (!problems || problems.length === 0) return null
  const idx = hashString(`daily-${dateKey}`) % problems.length
  return problems[idx]
}

export const getRecentDateKeys = (todayKey, count = 7) => {
  const keys = []
  const base = new Date(`${todayKey}T00:00:00`)
  for (let i = 0; i < count; i++) {
    const d = new Date(base)
    d.setDate(d.getDate() - i)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    keys.push({
      dateKey: `${y}-${m}-${day}`,
      label: i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    })
  }
  return keys
}

// ---------------------------------------------------------------------------
// Programming Languages Practice Catalog (Java, Python, C, C++, JavaScript)
// ---------------------------------------------------------------------------
export const LANGUAGE_CATALOG = [
  {
    id: 'java',
    name: 'Java',
    short: 'JV',
    accent: 'text-orange-400 bg-orange-500/10 border-orange-500/25',
    sandboxUrl: 'https://www.onlinegdb.com/online_java_compiler',
    items: [
      { id: 'java-b1', level: 'Beginner', type: 'Syntax', title: 'Variables, Data Types & Type Casting', prompt: 'Declare primitive types and demonstrate widening vs narrowing casting without losing precision unexpectedly.', starter: 'public class Main {\n  public static void main(String[] args) {\n    int a = 42;\n    double b = a;\n    System.out.println(b);\n  }\n}' },
      { id: 'java-b2', level: 'Beginner', type: 'Challenge', title: 'Palindrome String Checker', prompt: 'Write a method isPalindrome(String s) ignoring case and spaces.', starter: 'static boolean isPalindrome(String s) {\n  // Two-pointer check\n  return false;\n}' },
      { id: 'java-i1', level: 'Intermediate', type: 'Challenge', title: 'Frequency Map with HashMap', prompt: 'Count word frequencies in a sentence and print entries sorted by count descending.', starter: 'import java.util.*;\n// Use Map.merge and stream sorting' },
      { id: 'java-i2', level: 'Intermediate', type: 'Interview', title: 'equals() vs == and hashCode() Contract', prompt: 'Explain why overriding equals() requires overriding hashCode(), especially when storing keys in HashMap/HashSet.', answer: '== compares object references for non-primitives; equals() compares logical equality. Two equal objects MUST return the same hashCode() so hash-based collections place them in the same bucket.' },
      { id: 'java-a1', level: 'Advanced', type: 'Interview', title: 'ConcurrentHashMap vs SynchronizedMap', prompt: 'How does ConcurrentHashMap achieve better throughput under concurrent reads/writes in Java 8+?', answer: 'It uses fine-grained CAS operations and per-bin synchronized locks (only locking a single bucket on collision) and lock-free volatile reads, instead of locking the entire map.' },
      { id: 'java-a2', level: 'Advanced', type: 'Challenge', title: 'Implement Thread-Safe Singleton', prompt: 'Write a lazy thread-safe Singleton using double-checked locking with volatile.', starter: 'class Singleton {\n  private static volatile Singleton instance;\n  private Singleton() {}\n  // getInstance()\n}' },
    ],
  },
  {
    id: 'python',
    name: 'Python',
    short: 'PY',
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/25',
    sandboxUrl: 'https://www.onlinegdb.com/online_python_compiler',
    items: [
      { id: 'py-b1', level: 'Beginner', type: 'Syntax', title: 'List Comprehensions & Slicing', prompt: 'Generate squares of even numbers from 1..20 using a single list comprehension, then reverse with slicing.', starter: 'evens_sq = [x * x for x in range(1, 21) if x % 2 == 0]\nprint(evens_sq[::-1])' },
      { id: 'py-b2', level: 'Beginner', type: 'Challenge', title: 'Anagram Grouping', prompt: 'Group a list of words into anagram buckets using defaultdict.', starter: 'from collections import defaultdict\n\ndef group_anagrams(words):\n    pass' },
      { id: 'py-i1', level: 'Intermediate', type: 'Interview', title: 'Mutable Default Argument Pitfall', prompt: 'Why is def add(x, arr=[]): risky in Python and how do you fix it?', answer: 'Default arguments are evaluated once at function definition time, so subsequent calls share the same list. Use arr=None and initialize arr = [] inside the function body.' },
      { id: 'py-i2', level: 'Intermediate', type: 'Challenge', title: 'Custom Timing Decorator', prompt: 'Write a decorator @timed that prints how long a function call takes using time.perf_counter().', starter: 'import time\nfrom functools import wraps\n\ndef timed(fn):\n    pass' },
      { id: 'py-a1', level: 'Advanced', type: 'Interview', title: 'Generators vs Iterators & GIL', prompt: 'When should you prefer yield generators, and how does the GIL impact CPU-bound vs I/O-bound concurrency?', answer: 'Generators compute items lazily in O(1) memory. The GIL allows only one thread to execute Python bytecode at a time, so use asyncio/threads for I/O-bound work and multiprocessing for CPU-bound work.' },
      { id: 'py-a2', level: 'Advanced', type: 'Challenge', title: 'LRU Cache from Scratch', prompt: 'Implement an LRU Cache with O(1) get and put using OrderedDict.', starter: 'from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, cap: int):\n        pass' },
    ],
  },
  {
    id: 'c',
    name: 'C',
    short: 'C',
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    sandboxUrl: 'https://www.onlinegdb.com/online_c_compiler',
    items: [
      { id: 'c-b1', level: 'Beginner', type: 'Syntax', title: 'Pointers & Pass-by-Reference', prompt: 'Write a swap(int *a, int *b) function using pointers and explain why pass-by-value fails.', starter: '#include <stdio.h>\nvoid swap(int *a, int *b) {\n  // TODO\n}' },
      { id: 'c-b2', level: 'Beginner', type: 'Challenge', title: 'Reverse a String In-Place', prompt: 'Reverse a null-terminated char array without allocating a second buffer.', starter: 'void reverse(char *s) {\n  // two indices\n}' },
      { id: 'c-i1', level: 'Intermediate', type: 'Interview', title: 'malloc() vs calloc() vs realloc()', prompt: 'Compare initialization behavior, parameters, and failure handling.', answer: 'malloc(bytes) leaves memory uninitialized; calloc(n, size) zero-initializes memory; realloc(ptr, newBytes) resizes an existing block and may move it. Always check for NULL and avoid overwriting ptr directly on realloc.' },
      { id: 'c-i2', level: 'Intermediate', type: 'Challenge', title: 'Detect Cycle in Singly Linked List', prompt: 'Use Floyd tortoise-and-hare pointers with struct Node.', starter: 'struct Node { int val; struct Node *next; };\nint hasCycle(struct Node *head) { return 0; }' },
      { id: 'c-a1', level: 'Advanced', type: 'Interview', title: 'Memory Layout & Dangling Pointers', prompt: 'Describe Text, Data, BSS, Heap, and Stack segments and how dangling pointers cause UB.', answer: 'Stack holds local frames, Heap holds dynamic allocations, BSS holds zero-initialized globals, Data holds initialized globals, Text holds compiled code. Returning a local address or dereferencing freed memory produces dangling pointers and undefined behavior.' },
    ],
  },
  {
    id: 'cpp',
    name: 'C++',
    short: 'C++',
    accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25',
    sandboxUrl: 'https://www.onlinegdb.com/online_c++_compiler',
    items: [
      { id: 'cpp-b1', level: 'Beginner', type: 'Syntax', title: 'STL Vectors, Maps & Range Loops', prompt: 'Read N numbers into std::vector<int>, sort them, and deduplicate with std::unique.', starter: '#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n  vector<int> v = {4, 2, 4, 1};\n}' },
      { id: 'cpp-b2', level: 'Beginner', type: 'Challenge', title: 'Valid Parentheses with Stack', prompt: 'Verify balanced brackets (), {}, [] using std::stack<char>.', starter: 'bool isValid(string s) {\n  // TODO\n}' },
      { id: 'cpp-i1', level: 'Intermediate', type: 'Interview', title: 'Virtual Functions & VTable', prompt: 'How does runtime polymorphism work in C++ and why should base destructors be virtual?', answer: 'Classes with virtual functions maintain a hidden vptr pointing to a vtable of function addresses resolved at runtime. A virtual destructor ensures deleting a derived object through a base pointer invokes the derived destructor and avoids leaks.' },
      { id: 'cpp-i2', level: 'Intermediate', type: 'Challenge', title: 'Custom Comparator for priority_queue', prompt: 'Build a min-heap of pairs sorted by second value ascending.', starter: '// priority_queue<pair<int,int>, vector<...>, ...>' },
      { id: 'cpp-a1', level: 'Advanced', type: 'Interview', title: 'Smart Pointers & Move Semantics', prompt: 'Differentiate unique_ptr, shared_ptr, and weak_ptr; when do rvalue references avoid copies?', answer: 'unique_ptr enforces exclusive ownership; shared_ptr uses reference counting; weak_ptr breaks reference cycles. Move constructors transfer ownership from expiring rvalues (T&&) instead of deep-copying resources.' },
    ],
  },
  {
    id: 'js',
    name: 'JavaScript',
    short: 'JS',
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    sandboxUrl: 'https://www.onlinegdb.com/online_javascript_rhino_compiler',
    items: [
      { id: 'js-b1', level: 'Beginner', type: 'Syntax', title: 'Destructuring, Spread & Array Methods', prompt: 'Use map, filter, and reduce to compute the total price of in-stock items.', starter: 'const items = [{ p: 10, ok: true }, { p: 25, ok: false }, { p: 15, ok: true }];' },
      { id: 'js-b2', level: 'Beginner', type: 'Challenge', title: 'Debounce Utility Function', prompt: 'Implement debounce(fn, delay) returning a wrapped function that resets its timer on each call.', starter: 'function debounce(fn, delay) {\n  let timer;\n  return (...args) => {\n    // TODO\n  };\n}' },
      { id: 'js-i1', level: 'Intermediate', type: 'Interview', title: 'Event Loop: Microtasks vs Macrotasks', prompt: 'Explain the execution order of sync code, Promise.then callbacks, and setTimeout(..., 0).', answer: 'Synchronous call stack runs first. Next, the microtask queue (Promises, queueMicrotask) drains completely before the event loop pulls the next macrotask (setTimeout, setInterval, I/O).' },
      { id: 'js-i2', level: 'Intermediate', type: 'Challenge', title: 'Deep Clone Nested Objects', prompt: 'Write a deepClone(obj) handling arrays, plain objects, null, and Dates.', starter: 'function deepClone(val) {\n  // TODO\n}' },
      { id: 'js-a1', level: 'Advanced', type: 'Interview', title: 'Closures, Prototypes & this Binding', prompt: 'How does arrow-function lexical this differ from call/apply/bind?', answer: 'Regular functions bind this dynamically at call time (or explicitly via call/apply/bind). Arrow functions capture this lexically from their enclosing scope and cannot be rebound.' },
    ],
  },
]

// ---------------------------------------------------------------------------
// Additional CS Fundamentals Hubs (OS & Computer Architecture)
// ---------------------------------------------------------------------------
export const EXTRA_CS_HUBS = {
  os: {
    id: 'os',
    title: 'Operating Systems',
    category: 'OS',
    description: 'Core OS concepts: processes, scheduling, deadlocks, memory management, and synchronization.',
    topics: [
      {
        id: 'os-t1',
        title: 'Processes vs Threads',
        difficulty: 'Easy',
        summary: 'A process is an executing program with isolated virtual memory; threads share code, data, and heap within a process while keeping separate stacks and registers.',
        interviewQ: 'Why is context switching between threads cheaper than between processes?',
        interviewA: 'Thread switches stay within the same virtual address space, so the OS does not need to swap page tables or flush the TLB cache.',
        mcq: {
          question: 'Which resource is NOT shared among threads of the same process?',
          options: ['Heap memory', 'Open file descriptors', 'Thread stack & registers', 'Global variables'],
          answerIndex: 2,
          explanation: 'Each thread maintains its own call stack and CPU register state (including program counter), while sharing heap, code, data, and open files.',
        },
      },
      {
        id: 'os-t2',
        title: 'CPU Scheduling Algorithms',
        difficulty: 'Medium',
        summary: 'Compare FCFS, SJF, Round Robin, and Priority scheduling by turnaround time, waiting time, response time, and starvation risk.',
        interviewQ: 'How does time quantum size affect Round Robin scheduling?',
        interviewA: 'Very large quantum degenerates to FCFS (poor response time). Very small quantum causes excessive context-switching overhead.',
        mcq: {
          question: 'Which scheduling algorithm minimizes average waiting time when burst times are known?',
          options: ['FCFS', 'Shortest Job First (SJF)', 'Round Robin', 'LIFO'],
          answerIndex: 1,
          explanation: 'SJF/SRTF provably minimizes average waiting time, though it risks starving long jobs.',
        },
      },
      {
        id: 'os-t3',
        title: 'Deadlocks & Coffman Conditions',
        difficulty: 'Medium',
        summary: 'Deadlock occurs only when Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait all hold simultaneously.',
        interviewQ: 'What is the difference between deadlock prevention, avoidance, and detection?',
        interviewA: 'Prevention breaks one of the 4 Coffman conditions structurally; avoidance (Banker’s algorithm) grants requests only if the system remains safe; detection lets deadlocks happen and recovers.',
        mcq: {
          question: 'Ordering all resources globally and requiring ascending acquisition breaks which condition?',
          options: ['Mutual Exclusion', 'Hold and Wait', 'No Preemption', 'Circular Wait'],
          answerIndex: 3,
          explanation: 'A strict lock ordering guarantees no cycle can form in the resource-allocation graph.',
        },
      },
      {
        id: 'os-t4',
        title: 'Virtual Memory, Paging & Thrashing',
        difficulty: 'Hard',
        summary: 'Paging maps fixed-size logical pages to physical frames via page tables and TLB caches. Thrashing happens when the working set exceeds physical RAM.',
        interviewQ: 'What happens during a page fault?',
        interviewA: 'The CPU traps to the OS, locates the page on disk, finds/evicts a frame (e.g. LRU/Clock), loads the page, updates the page table, and restarts the faulting instruction.',
        mcq: {
          question: 'Which phenomenon causes CPU utilization to plunge while disk paging spikes?',
          options: ['Internal fragmentation', 'Thrashing', 'Compaction', 'DMA starvation'],
          answerIndex: 1,
          explanation: 'Thrashing occurs when processes spend more time swapping pages between RAM and disk than executing instructions.',
        },
      },
    ],
  },
  coa: {
    id: 'coa',
    title: 'Computer Architecture',
    category: 'COA',
    description: 'Memory hierarchy, caching, pipelining, hazards, RISC vs CISC, and number representation.',
    topics: [
      {
        id: 'coa-t1',
        title: 'Memory Hierarchy & Cache Locality',
        difficulty: 'Easy',
        summary: 'Registers → L1/L2/L3 caches → RAM → SSD exploit temporal locality (recently used) and spatial locality (nearby addresses).',
        interviewQ: 'Why does iterating a 2D array row-by-row outperform column-by-column in C/C++?',
        interviewA: 'Row-major storage places adjacent elements contiguously in memory, maximizing cache-line hits and minimizing cache misses.',
        mcq: {
          question: 'Re-accessing the same loop counter variable repeatedly demonstrates:',
          options: ['Spatial locality', 'Temporal locality', 'Virtual paging', 'Branch prediction'],
          answerIndex: 1,
          explanation: 'Temporal locality means data referenced recently is likely to be referenced again soon.',
        },
      },
      {
        id: 'coa-t2',
        title: 'Instruction Pipelining & Hazards',
        difficulty: 'Medium',
        summary: 'Overlapping Fetch, Decode, Execute, Memory, and Writeback improves throughput (CPI → 1), constrained by structural, data, and control hazards.',
        interviewQ: 'How do hardware CPUs reduce data hazards?',
        interviewA: 'Through operand forwarding (bypassing), stalling (pipeline bubbles), and out-of-order execution.',
        mcq: {
          question: 'A branch instruction waiting for a condition outcome causes which hazard?',
          options: ['Structural hazard', 'Data hazard (WAW)', 'Control hazard', 'Thermal hazard'],
          answerIndex: 2,
          explanation: 'Control hazards arise from branches/jumps changing the instruction stream; branch prediction mitigates them.',
        },
      },
      {
        id: 'coa-t3',
        title: 'RISC vs CISC',
        difficulty: 'Easy',
        summary: 'RISC uses simple fixed-length load/store instructions ideal for pipelining (ARM, RISC-V); CISC supports complex variable-length instructions (x86).',
        interviewQ: 'Why do modern x86 CPUs decode instructions into micro-ops?',
        interviewA: 'Breaking CISC instructions into RISC-like micro-ops enables deep superscalar pipelining and out-of-order scheduling internally.',
        mcq: {
          question: 'Which feature is most characteristic of RISC architectures?',
          options: ['Variable instruction lengths', 'Memory-to-memory arithmetic', 'Fixed-length instructions & load/store design', 'Complex microcode ROMs'],
          answerIndex: 2,
          explanation: 'RISC architectures favor uniform fixed-length instructions and restrict memory access to explicit load/store ops.',
        },
      },
    ],
  },
}

// ---------------------------------------------------------------------------
// Company-Wise Preparation Hub (Curated Study Guides)
// ---------------------------------------------------------------------------
export const COMPANY_PREP = [
  {
    id: 'amazon',
    name: 'Amazon',
    monogram: 'A',
    accent: 'text-amber-400 border-amber-500/25 bg-amber-500/10',
    patterns: ['Sliding Window', 'Two Pointers', 'Breadth First Search (BFS)', 'Depth First Search (DFS)', 'Overlapping Intervals'],
    csFocus: ['Operating Systems (concurrency, deadlocks)', 'DBMS (indexing, ACID)', 'OOPs & Low-Level Design'],
    aptitudeFocus: ['Time complexity tradeoffs', 'Leadership Principles behavioral stories (STAR)'],
    notes: 'Curated focus areas emphasize clean edge-case handling, space/time tradeoffs, and STAR-formatted behavioral examples.',
  },
  {
    id: 'google',
    name: 'Google',
    monogram: 'G',
    accent: 'text-sky-400 border-sky-500/25 bg-sky-500/10',
    patterns: ['Breadth First Search (BFS)', 'Depth First Search (DFS)', 'Backtracking', 'Prefix Sum', 'Matrix Manipulation'],
    csFocus: ['Graph theory & complexity proofs', 'Distributed systems intuition', 'Memory hierarchy'],
    aptitudeFocus: ['Algorithmic rigor', 'Ambiguous problem decomposition'],
    notes: 'Curated focus areas highlight writing bug-free, readable code and clearly reasoning about invariants and scale.',
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    monogram: 'M',
    accent: 'text-cyan-400 border-cyan-500/25 bg-cyan-500/10',
    patterns: ['Fast and Slow Pointer', 'Reversal of Linked List (In-place)', 'Two Pointers', 'Backtracking', 'Sliding Window'],
    csFocus: ['OOPs design patterns', 'OS threads & synchronization', 'Computer Networks (HTTP/TCP)'],
    aptitudeFocus: ['System basics', 'Debugging & testing cases'],
    notes: 'Curated focus areas cover classic data structure manipulation, clean modular APIs, and fundamental CS theory.',
  },
  {
    id: 'tcs',
    name: 'TCS',
    monogram: 'T',
    accent: 'text-indigo-400 border-indigo-500/25 bg-indigo-500/10',
    patterns: ['Prefix Sum', 'Two Pointers', 'Cyclic Sort (Index-Based)', 'Matrix Manipulation'],
    csFocus: ['SQL queries & joins', 'OOPs fundamentals', 'C/Java/Python basics'],
    aptitudeFocus: ['Quantitative aptitude', 'Number series', 'Logical reasoning', 'Verbal ability'],
    notes: 'Curated focus areas prioritize speed & accuracy on aptitude, core SQL/OOPs fundamentals, and clean beginner-to-medium coding.',
  },
  {
    id: 'infosys',
    name: 'Infosys',
    monogram: 'I',
    accent: 'text-blue-400 border-blue-500/25 bg-blue-500/10',
    patterns: ['Sliding Window', 'Prefix Sum', 'Overlapping Intervals', 'Backtracking'],
    csFocus: ['DBMS normalization', 'SQL aggregations', 'Computer Networks basics'],
    aptitudeFocus: ['Pseudocode tracing', 'Puzzles', 'Quantitative reasoning'],
    notes: 'Curated focus areas emphasize pseudocode output prediction, SQL queries, and solid problem-solving fundamentals.',
  },
  {
    id: 'wipro',
    name: 'Wipro',
    monogram: 'W',
    accent: 'text-purple-400 border-purple-500/25 bg-purple-500/10',
    patterns: ['Two Pointers', 'Fast and Slow Pointer', 'Prefix Sum', 'Cyclic Sort (Index-Based)'],
    csFocus: ['OOPs pillars', 'C/Java syntax', 'Basic DBMS & SQL'],
    aptitudeFocus: ['Quant basics', 'Logical deduction', 'Written communication'],
    notes: 'Curated focus areas emphasize strong fundamentals in arrays, strings, linked lists, and verbal/quant fluency.',
  },
  {
    id: 'accenture',
    name: 'Accenture',
    monogram: 'AC',
    accent: 'text-violet-400 border-violet-500/25 bg-violet-500/10',
    patterns: ['Prefix Sum', 'Two Pointers', 'Matrix Manipulation', 'Sliding Window'],
    csFocus: ['Pseudocode fundamentals', 'Computer Networks', 'Cloud & MS Office basics'],
    aptitudeFocus: ['Cognitive assessment', 'Common applications & MS Office', 'Coding basics'],
    notes: 'Curated focus areas focus on fast pseudocode comprehension, core CS MCQs, and clean array/string implementations.',
  },
  {
    id: 'capgemini',
    name: 'Capgemini',
    monogram: 'CG',
    accent: 'text-teal-400 border-teal-500/25 bg-teal-500/10',
    patterns: ['Two Pointers', 'Prefix Sum', 'Reversal of Linked List (In-place)', 'Sliding Window'],
    csFocus: ['Pseudocode & DSA basics', 'DBMS & SQL', 'OOPs concepts'],
    aptitudeFocus: ['Game-based aptitude', 'English communication', 'Logical reasoning'],
    notes: 'Curated focus areas cover pseudocode logic, relational SQL queries, and core object-oriented design.',
  },
  {
    id: 'cognizant',
    name: 'Cognizant',
    monogram: 'CT',
    accent: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10',
    patterns: ['Prefix Sum', 'Two Pointers', 'Fast and Slow Pointer', 'Matrix Manipulation'],
    csFocus: ['SQL joins & subqueries', 'Java/Python OOPs', 'Basic web & testing concepts'],
    aptitudeFocus: ['Automata fix / debugging', 'Quantitative & logical aptitude'],
    notes: 'Curated focus areas cover code debugging, practical SQL writing, and foundational programming problems.',
  },
]
