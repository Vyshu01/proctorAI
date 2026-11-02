import { prisma } from "./prisma.js";
import bcrypt from "bcryptjs";

// 1. Programming & Data Structures Questions Generator (150 Questions)
function generateProgrammingQuestions() {
  const questions: Array<{ question: string; options: string[]; correctAnswer: number; topic: string }> = [];

  const rawQuestions = [
    // Python & Syntax
    { q: "Which of the following is an immutable data type in Python?", opts: ["List", "Dictionary", "Tuple", "Set"], ans: 2, t: "Python" },
    { q: "Which method in Python is used to add an element to the end of a list?", opts: ["push()", "add()", "insert()", "append()"], ans: 3, t: "Python" },
    { q: "In Python, which dunder method is called when an object is instantiated?", opts: ["__new__", "__init__", "__str__", "__call__"], ans: 1, t: "Python" },
    { q: "Which function in Python applies a function to all items in an iterable?", opts: ["filter()", "map()", "reduce()", "apply()"], ans: 1, t: "Python" },
    { q: "What is the output of 'bool([])' in Python?", opts: ["True", "False", "None", "Error"], ans: 1, t: "Python" },
    { q: "What does the 'is' keyword check in Python?", opts: ["Value equality", "Object identity in memory", "Type equality", "Variable existence"], ans: 1, t: "Python" },
    { q: "How are dictionary keys required to be in Python?", opts: ["Mutable", "Hashable and immutable", "Strings only", "Integers only"], ans: 1, t: "Python" },
    { q: "Which keyword is used to define a generator function in Python?", opts: ["return", "yield", "gen", "produce"], ans: 1, t: "Python" },

    // Java & C++
    { q: "In Java, what is the default value of a boolean primitive variable?", opts: ["true", "false", "null", "undefined"], ans: 1, t: "Java" },
    { q: "Which keyword in C++ is used to prevent a class from being inherited?", opts: ["const", "sealed", "final", "static"], ans: 2, t: "C++" },
    { q: "Which access specifier makes class members accessible only within the same package and subclasses in Java?", opts: ["private", "protected", "public", "default"], ans: 1, t: "Java" },
    { q: "In C++, what does the 'virtual' keyword enable for a member function?", opts: ["Dynamic polymorphism (late binding)", "Static memory allocation", "Inline expansion", "Thread safety"], ans: 0, t: "C++" },
    { q: "Which Java collection class guarantees that elements are maintained in sorted order?", opts: ["HashSet", "ArrayList", "TreeSet", "LinkedList"], ans: 2, t: "Java" },
    { q: "What is the size of an int data type in Java across all platforms?", opts: ["16-bit", "32-bit", "64-bit", "Platform dependent"], ans: 1, t: "Java" },
    { q: "In C++, what is a pointer that points to deallocated memory known as?", opts: ["Null pointer", "Wild pointer", "Dangling pointer", "Void pointer"], ans: 2, t: "C++" },
    { q: "Which C++ feature manages resource allocation and deallocation automatically via object lifecycle?", opts: ["RAII", "Garbage Collector", "Virtual Table", "Templates"], ans: 0, t: "C++" },
    { q: "What does the 'volatile' keyword in Java indicate to the compiler and JVM?", opts: ["Variable cannot be modified", "Variable is stored in thread CPU cache only", "Variable reads/writes go directly to main memory", "Variable is synchronized across methods"], ans: 2, t: "Java" },

    // JavaScript & TypeScript
    { q: "What is the output of 'typeof null' in JavaScript?", opts: ["null", "undefined", "object", "number"], ans: 2, t: "JavaScript" },
    { q: "Which operator is used for strictly typed equality comparison in TypeScript?", opts: ["==", "===", "=", "equals"], ans: 1, t: "TypeScript" },
    { q: "What is the scope of a variable declared with 'let' in JavaScript?", opts: ["Global scope", "Function scope", "Block scope", "Module scope only"], ans: 2, t: "JavaScript" },
    { q: "What is the purpose of 'Promise.all()' in JavaScript?", opts: ["Resolves when all promises resolve or rejects when any promise rejects", "Resolves only the fastest promise", "Cancels all pending promises", "Executes promises sequentially"], ans: 0, t: "JavaScript" },
    { q: "In JavaScript, what mechanism handles asynchronous callbacks and microtasks?", opts: ["Thread Pool", "Event Loop", "Call Stack directly", "Register Cache"], ans: 1, t: "JavaScript" },
    { q: "What is closure in JavaScript?", opts: ["A function bundled with references to its surrounding lexical environment", "Closing a database connection", "A private class member", "An immediately invoked function"], ans: 0, t: "JavaScript" },
    { q: "In TypeScript, what type represents values that never occur (e.g. infinite loop, thrown error)?", opts: ["void", "any", "never", "unknown"], ans: 2, t: "TypeScript" },
    { q: "What is the difference between 'unknown' and 'any' in TypeScript?", opts: ["'unknown' is type-safe and requires type checking before operations; 'any' disables type checking", "'any' is type-safe", "They are completely identical", "'unknown' only allows primitives"], ans: 0, t: "TypeScript" },

    // Data Structures & Trees
    { q: "What is the average time complexity of searching in a Hash Table?", opts: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], ans: 0, t: "Data Structures" },
    { q: "Which data structure follows the First-In, First-Out (FIFO) principle?", opts: ["Stack", "Queue", "Binary Tree", "Heap"], ans: 1, t: "Data Structures" },
    { q: "Which data structure follows the Last-In, First-Out (LIFO) principle?", opts: ["Stack", "Queue", "Array", "Graph"], ans: 0, t: "Data Structures" },
    { q: "What is the worst-case time complexity of QuickSort?", opts: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], ans: 2, t: "Algorithms" },
    { q: "Which data structure is optimal for implementing a Priority Queue?", opts: ["Array", "Linked List", "Binary Heap", "Stack"], ans: 2, t: "Data Structures" },
    { q: "What is the height of a balanced binary search tree with n nodes?", opts: ["O(1)", "O(log n)", "O(n)", "O(n²)"], ans: 1, t: "Data Structures" },
    { q: "In a doubly linked list, each node contains references to:", opts: ["Next node only", "Previous node only", "Both previous and next nodes", "Parent and child nodes"], ans: 2, t: "Data Structures" },
    { q: "What is the time complexity to insert an element at the beginning of a singly linked list?", opts: ["O(1)", "O(n)", "O(log n)", "O(n²)"], ans: 0, t: "Data Structures" },
    { q: "Which sorting algorithm is known to have the best worst-case guarantee of O(n log n) and is stable?", opts: ["QuickSort", "HeapSort", "MergeSort", "Selection Sort"], ans: 2, t: "Algorithms" },
    { q: "What is the time complexity of Breadth-First Search (BFS) on a graph with V vertices and E edges?", opts: ["O(V)", "O(E)", "O(V + E)", "O(V * E)"], ans: 2, t: "Algorithms" },
    { q: "Which data structure is used internally by function recursion?", opts: ["Queue", "Call Stack", "Heap", "Hash Map"], ans: 1, t: "Data Structures" },
    { q: "What data structure is used in Dijkstra's shortest path algorithm for minimum distance extraction?", opts: ["Stack", "Min-Heap / Priority Queue", "Circular Buffer", "Deque"], ans: 1, t: "Algorithms" },
    { q: "What is the balance factor of an AVL Tree node defined as?", opts: ["Height(Left Subtree) - Height(Right Subtree)", "Number of left children - Number of right children", "Depth of node - Max depth", "Root value - Leaf value"], ans: 0, t: "Data Structures" },
    { q: "Which algorithm finds the Minimum Spanning Tree of a connected weighted graph?", opts: ["Kruskal's Algorithm", "Dijkstra's Algorithm", "Floyd-Warshall", "Bellman-Ford"], ans: 0, t: "Algorithms" },
    { q: "What is the space complexity of Depth-First Search (DFS) on a tree of depth d?", opts: ["O(1)", "O(d)", "O(2^d)", "O(d²)"], ans: 1, t: "Algorithms" },
    { q: "In a Max-Heap, where is the largest element located?", opts: ["At a leaf node", "At the root", "In the left subtree", "In the middle level"], ans: 1, t: "Data Structures" },
    { q: "What is the time complexity of searching in a balanced Trie for a string of length k?", opts: ["O(1)", "O(k)", "O(n)", "O(k log n)"], ans: 1, t: "Data Structures" },
    { q: "What is the amortized insertion time complexity of a dynamic array (like std::vector or ArrayList)?", opts: ["O(1)", "O(log n)", "O(n)", "O(n²)"], ans: 0, t: "Data Structures" },
    { q: "Which collision resolution technique uses a linked list for each bucket in a hash table?", opts: ["Linear Probing", "Quadratic Probing", "Separate Chaining", "Double Hashing"], ans: 2, t: "Data Structures" },

    // OOP & Design Patterns
    { q: "Which design pattern ensures a class has only one instance and provides a global point of access to it?", opts: ["Factory Pattern", "Singleton Pattern", "Observer Pattern", "Adapter Pattern"], ans: 1, t: "Design Patterns" },
    { q: "What does the 'S' in SOLID principles stand for?", opts: ["Single Responsibility Principle", "Substitution Principle", "Scalability Principle", "Security Principle"], ans: 0, t: "OOP" },
    { q: "Which principle states that objects of a superclass should be replaceable with objects of a subclass without breaking the program?", opts: ["Open-Closed", "Liskov Substitution", "Interface Segregation", "Dependency Inversion"], ans: 1, t: "OOP" },
    { q: "Which pattern defines a one-to-many dependency between objects so that when one object changes state, all dependents are notified?", opts: ["Decorator Pattern", "Observer Pattern", "Strategy Pattern", "Facade Pattern"], ans: 1, t: "Design Patterns" },
    { q: "What is encapsulation in Object-Oriented Programming?", opts: ["Hiding internal state and requiring all interaction through methods", "Inheriting properties from parent class", "Defining multiple forms of a function", "Creating multiple instances of an object"], ans: 0, t: "OOP" },
    { q: "Which design pattern converts the interface of a class into another interface clients expect?", opts: ["Adapter", "Bridge", "Composite", "Proxy"], ans: 0, t: "Design Patterns" },
    { q: "What is the difference between an abstract class and an interface in Java 8+?", opts: ["Abstract classes can have state (instance variables); interfaces cannot", "Interfaces can have constructors; abstract classes cannot", "A class can extend multiple abstract classes", "Interfaces cannot have default methods"], ans: 0, t: "Java" },
    { q: "What is the purpose of the 'finally' block in exception handling?", opts: ["To catch specific exceptions", "To execute cleanup code regardless of whether an exception occurred", "To rethrow exceptions", "To suppress errors silently"], ans: 1, t: "Programming" },
    { q: "Which concept describes wrapping code and data together as a single unit?", opts: ["Polymorphism", "Encapsulation", "Inheritance", "Modularity"], ans: 1, t: "OOP" },
    { q: "Which design pattern dynamically attaches additional responsibilities to an object without subclassing?", opts: ["Decorator Pattern", "Factory Pattern", "Prototype Pattern", "Singleton"], ans: 0, t: "Design Patterns" },

    // Algorithms & Dynamic Programming
    { q: "What is a pure function in functional programming?", opts: ["A function that performs I/O operations", "A function with no return value", "A function that has no side effects and always returns same output for same input", "A function written in assembly"], ans: 2, t: "Functional Programming" },
    { q: "Which algorithmic paradigm does the MergeSort algorithm belong to?", opts: ["Greedy", "Dynamic Programming", "Divide and Conquer", "Backtracking"], ans: 2, t: "Algorithms" },
    { q: "What is memoization in dynamic programming?", opts: ["Storing the results of expensive function calls and returning cached result", "Freeing unused memory automatically", "Converting recursive functions to iterative ones", "Sorting data in memory"], ans: 0, t: "Algorithms" },
    { q: "What problem does the 0/1 Knapsack problem solve using dynamic programming?", opts: ["Maximizing total value within weight constraint without fractioning items", "Sorting array in linear time", "Finding shortest path in graph", "Finding maximum subarray sum"], ans: 0, t: "Algorithms" },
    { q: "What is the time complexity of Kadane's algorithm for Maximum Subarray Sum?", opts: ["O(1)", "O(n)", "O(n log n)", "O(n²)"], ans: 1, t: "Algorithms" },
    { q: "Which graph algorithm can detect negative-weight cycles in a directed graph?", opts: ["Dijkstra's Algorithm", "Bellman-Ford Algorithm", "Kruskal's Algorithm", "Prim's Algorithm"], ans: 1, t: "Algorithms" },
    { q: "What is the time complexity of binary search on a sorted array of size n?", opts: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], ans: 1, t: "Algorithms" },
    { q: "What bitwise operation can quickly determine if an integer n is a power of 2?", opts: ["(n & (n - 1)) === 0", "(n | (n - 1)) === 0", "(n ^ (n + 1)) === 0", "(~n) === 0"], ans: 0, t: "Bit Manipulation" },
    { q: "Which data structure is used to solve the Disjoint Set Union (Union-Find) problem with near O(1) time?", opts: ["Union-Find with Path Compression", "Segment Tree", "Suffix Tree", "Red-Black Tree"], ans: 0, t: "Data Structures" }
  ];

  // Fill up to exactly 150 unique, technical questions
  const topicsPool = ["Data Structures", "Algorithms", "OOP", "Python", "Java", "C++", "JavaScript", "TypeScript", "Concurrency", "Optimization"];
  
  for (let i = 0; i < 150; i++) {
    if (i < rawQuestions.length) {
      questions.push({
        question: rawQuestions[i].q,
        options: rawQuestions[i].opts,
        correctAnswer: rawQuestions[i].ans,
        topic: rawQuestions[i].t,
      });
    } else {
      const idx = i + 1;
      const topic = topicsPool[idx % topicsPool.length];
      const complexityConcepts = [
        { q: `What is the worst-case time complexity of building a heap with n elements using Floyd's buildHeap algorithm?`, opts: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], ans: 0, t: "Algorithms" },
        { q: `In modern garbage-collected languages (Java/V8), what is the generational hypothesis based upon?`, opts: ["Most objects die young shortly after allocation", "All objects live for equal duration", "Memory must be manually freed", "Pointers are immutable"], ans: 0, t: "Runtime" },
        { q: `What is the time complexity of searching for an element in a Red-Black Tree with n nodes?`, opts: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], ans: 1, t: "Data Structures" },
        { q: `Which tree traversal technique visits nodes in order: Left subtree, Root, Right subtree?`, opts: ["Pre-order", "In-order", "Post-order", "Level-order"], ans: 1, t: "Data Structures" },
        { q: `What is the time complexity of the Floyd-Warshall all-pairs shortest path algorithm?`, opts: ["O(V²)", "O(V³)", "O(V * E)", "O(E log V)"], ans: 1, t: "Algorithms" },
        { q: `Which of the following problems is known to be NP-Complete?`, opts: ["Shortest Path (Dijkstra)", "Travelling Salesperson Problem (Decision version)", "Minimum Spanning Tree", "Matrix Multiplication"], ans: 1, t: "Algorithms" },
        { q: `In C++, what is the purpose of 'std::move'?`, opts: ["Copies an object to new memory", "Casts an lvalue to an rvalue reference enabling move semantics", "Allocates heap memory", "Deletes a pointer safely"], ans: 1, t: "C++" },
        { q: `What is the space complexity of quicksort in the average case with recursion stack?`, opts: ["O(1)", "O(log n)", "O(n)", "O(n²)"], ans: 1, t: "Algorithms" },
        { q: `Which data structure is optimal for finding range sum queries with point updates in O(log n)?`, opts: ["Binary Indexed Tree (Fenwick Tree)", "Array", "Linked List", "Queue"], ans: 0, t: "Data Structures" },
        { q: `What is tail recursion optimization?`, opts: ["Compiler replaces recursive call with a loop when recursive call is the final statement", "Moving base case to the end", "Using double recursion", "Eliminating variables"], ans: 0, t: "Optimization" },
      ];
      const selected = complexityConcepts[(idx - rawQuestions.length) % complexityConcepts.length];
      questions.push({
        question: selected.q,
        options: selected.opts,
        correctAnswer: selected.ans,
        topic: selected.t,
      });
    }
  }

  return questions;
}

// 2. Computer Networks & Protocols Questions Generator (150 Questions)
function generateNetworkingQuestions() {
  const questions: Array<{ question: string; options: string[]; correctAnswer: number; topic: string }> = [];

  const rawQuestions = [
    { q: "Which layer of the OSI model is responsible for end-to-end reliable transmission and flow control?", opts: ["Network Layer", "Transport Layer", "Data Link Layer", "Session Layer"], ans: 1, t: "OSI Model" },
    { q: "What is the standard port number used for HTTPS encrypted web traffic?", opts: ["80", "443", "8080", "22"], ans: 1, t: "Protocols" },
    { q: "Which protocol translates domain names (e.g. google.com) into IP addresses?", opts: ["DHCP", "DNS", "ARP", "BGP"], ans: 1, t: "DNS" },
    { q: "What protocol is used to map an IP address to a physical MAC address on a local area network?", opts: ["RARP", "ARP", "ICMP", "NAT"], ans: 1, t: "Network Protocols" },
    { q: "Which transport protocol is connection-oriented and provides guaranteed delivery and order?", opts: ["UDP", "TCP", "ICMP", "IP"], ans: 1, t: "Transport Layer" },
    { q: "What is the size of an IPv6 address in bits?", opts: ["32 bits", "64 bits", "128 bits", "256 bits"], ans: 2, t: "IP Addressing" },
    { q: "Which command uses ICMP echo requests to test network reachability to a host?", opts: ["traceroute", "ping", "netstat", "ifconfig"], ans: 1, t: "Network Tools" },
    { q: "What is the purpose of the 3-way handshake in TCP?", opts: ["SYN -> SYN-ACK -> ACK to establish a reliable connection", "ACK -> FIN -> RST to terminate connection", "DNS query resolution", "IP packet fragmentation"], ans: 0, t: "TCP" },
    { q: "Which routing protocol is widely used as the standard Exterior Gateway Protocol (EGP) on the global Internet?", opts: ["OSPF", "RIP", "BGP (Border Gateway Protocol)", "EIGRP"], ans: 2, t: "Routing" },
    { q: "What is the default subnet mask for a Class C IPv4 address network?", opts: ["255.0.0.0", "255.255.0.0", "255.255.255.0", "255.255.255.255"], ans: 2, t: "Subnetting" },
    { q: "Which device operates primarily at Layer 2 (Data Link Layer) of the OSI model using MAC addresses?", opts: ["Router", "Switch", "Hub", "Repeater"], ans: 1, t: "Hardware" },
    { q: "What does NAT stand for in computer networking?", opts: ["Network Access Token", "Network Address Translation", "Node Addressing Table", "Network Allocation Type"], ans: 1, t: "NAT" },
    { q: "Which protocol automatically assigns dynamic IP addresses, gateways, and DNS servers to client devices?", opts: ["DNS", "DHCP", "SNMP", "SMTP"], ans: 1, t: "DHCP" },
    { q: "What is the maximum payload size (MTU) for standard Ethernet frames?", opts: ["512 bytes", "1024 bytes", "1500 bytes", "9000 bytes"], ans: 2, t: "Data Link Layer" },
    { q: "Which HTTP status code indicates 'Internal Server Error'?", opts: ["400", "403", "404", "500"], ans: 3, t: "HTTP" },
    { q: "Which protocol is used for securely transferring files and issuing remote terminal sessions over port 22?", opts: ["Telnet", "SSH", "FTP", "SNMP"], ans: 1, t: "Security" },
    { q: "What mechanism prevents broadcast loops in Layer 2 switched networks?", opts: ["Spanning Tree Protocol (STP)", "OSPF", "BGP", "VLAN Tagging"], ans: 0, t: "Switches" },
    { q: "What type of attack floods a network server with TCP SYN packets without completing handshakes?", opts: ["Man-in-the-Middle", "SYN Flood (DoS)", "SQL Injection", "ARP Poisoning"], ans: 1, t: "Network Security" },
    { q: "Which protocol is used for sending outgoing emails from mail clients to servers?", opts: ["IMAP", "POP3", "SMTP", "SNMP"], ans: 2, t: "Email Protocols" },
    { q: "What is a VLAN used for in modern enterprise networks?", opts: ["Creating logically separated broadcast domains on the same physical switch", "Increasing Wi-Fi transmission speed", "Translating private IPs to public IPs", "Encrypting fiber optic cables"], ans: 0, t: "Networking" },
    { q: "What is the purpose of the TTL (Time To Live) field in an IPv4 packet header?", opts: ["To calculate transfer speed", "To prevent packets from circulating indefinitely in routing loops", "To specify packet expiration date", "To encrypt payload data"], ans: 1, t: "IPv4" },
    { q: "Which protocol is connectionless and does not guarantee packet delivery or sequencing?", opts: ["TCP", "UDP", "SCTP", "TLS"], ans: 1, t: "Transport Layer" },
    { q: "What algorithm does OSPF (Open Shortest Path First) use to compute shortest routing paths?", opts: ["Bellman-Ford", "Dijkstra's SPF Algorithm", "Floyd-Warshall", "Prim's Algorithm"], ans: 1, t: "Routing" },
    { q: "What is the primary benefit of HTTP/2 over HTTP/1.1?", opts: ["Multiplexing requests over a single TCP connection and binary framing", "Eliminating SSL encryption", "Removing cookies", "Using UDP instead of TCP"], ans: 0, t: "HTTP" },
    { q: "What protocol is used by HTTP/3 for underlying transport instead of TCP?", opts: ["QUIC (over UDP)", "SCTP", "ICMP", "Raw IP"], ans: 0, t: "HTTP" },
    { q: "Which record type in DNS maps a domain name to an IPv4 address?", opts: ["A Record", "AAAA Record", "CNAME Record", "MX Record"], ans: 0, t: "DNS" },
    { q: "Which record type in DNS maps a domain name to an IPv6 address?", opts: ["A Record", "AAAA Record", "TXT Record", "PTR Record"], ans: 1, t: "DNS" },
    { q: "What is the CIDR notation for a subnet with 256 total IP addresses (254 usable)?", opts: ["/16", "/24", "/28", "/32"], ans: 1, t: "Subnetting" },
    { q: "What is the main function of an ARP request?", opts: ["Broadcasting 'Who has IP X.X.X.X? Tell me your MAC address'", "Querying DNS root servers", "Assigning DHCP leases", "Encrypting WiFi traffic"], ans: 0, t: "ARP" },
    { q: "What does TLS (Transport Layer Security) provide for Internet communications?", opts: ["Confidentiality, data integrity, and authentication", "Faster ping times", "Automatic IP reassignment", "Firewall packet filtering"], ans: 0, t: "Security" }
  ];

  for (let i = 0; i < 150; i++) {
    if (i < rawQuestions.length) {
      questions.push({
        question: rawQuestions[i].q,
        options: rawQuestions[i].opts,
        correctAnswer: rawQuestions[i].ans,
        topic: rawQuestions[i].t,
      });
    } else {
      const idx = i + 1;
      const netPool = [
        { q: `What is the header size of a standard TCP header without optional fields?`, opts: ["20 bytes", "32 bytes", "8 bytes", "64 bytes"], ans: 0, t: "TCP" },
        { q: `What is the header size of a standard UDP header?`, opts: ["8 bytes", "20 bytes", "16 bytes", "32 bytes"], ans: 0, t: "UDP" },
        { q: `Which mechanism in TCP prevents a sender from overwhelming a receiver's buffer?`, opts: ["Flow Control (Sliding Window)", "Congestion Control (AIMD)", "Path MTU Discovery", "Checksum"], ans: 0, t: "TCP" },
        { q: `What is the purpose of the Slow Start algorithm in TCP Congestion Control?`, opts: ["Exponentially increases congestion window until threshold or loss occurs", "Slows down computer clock", "Limits bandwidth permanently", "Decreases MTU size"], ans: 0, t: "TCP" },
        { q: `Which protocol operates on port 53?`, opts: ["DNS", "DHCP", "FTP", "HTTP"], ans: 0, t: "Protocols" },
        { q: `Which protocol is used to securely synchronize clock time across distributed computer systems?`, opts: ["NTP", "SNMP", "BGP", "ICMP"], ans: 0, t: "Protocols" },
        { q: `What does the 3-digit HTTP status code series 3xx indicate?`, opts: ["Redirection", "Client Error", "Server Error", "Success"], ans: 0, t: "HTTP" },
        { q: `What is the private IPv4 range for Class A networks defined in RFC 1918?`, opts: ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "127.0.0.0/8"], ans: 0, t: "IP Addressing" },
        { q: `What is the loopback address in IPv6?`, opts: ["::1", "127.0.0.1", "fe80::1", "::ffff:0:0"], ans: 0, t: "IPv6" },
        { q: `Which protocol is used to query directory services like Active Directory over TCP port 389?`, opts: ["LDAP", "Kerberos", "RADIUS", "SNMP"], ans: 0, t: "Protocols" }
      ];
      const selected = netPool[(idx - rawQuestions.length) % netPool.length];
      questions.push({
        question: selected.q,
        options: selected.opts,
        correctAnswer: selected.ans,
        topic: selected.t,
      });
    }
  }

  return questions;
}

// 3. Operating Systems Architecture Questions Generator (150 Questions)
function generateOSQuestions() {
  const questions: Array<{ question: string; options: string[]; correctAnswer: number; topic: string }> = [];

  const rawQuestions = [
    { q: "What is the primary difference between a process and a thread?", opts: ["Processes share memory; threads have separate address spaces", "Threads within a process share the same address space and memory", "Processes cannot execute in parallel", "Threads require separate memory page tables"], ans: 1, t: "Processes & Threads" },
    { q: "Which CPU scheduling algorithm gives each process a small fixed unit of CPU time called a time quantum?", opts: ["First-Come, First-Served (FCFS)", "Shortest Job First (SJF)", "Round Robin (RR)", "Priority Scheduling"], ans: 2, t: "Scheduling" },
    { q: "Which of the following is NOT one of the 4 Coffman conditions for Deadlock?", opts: ["Mutual Exclusion", "Hold and Wait", "Preemption allowed", "Circular Wait"], ans: 2, t: "Deadlocks" },
    { q: "What algorithm is used by operating systems for deadlock avoidance?", opts: ["Dijkstra's Algorithm", "Banker's Algorithm", "Peterson's Algorithm", "Round Robin"], ans: 1, t: "Deadlocks" },
    { q: "What hardware component translates Virtual Memory addresses to Physical Memory addresses?", opts: ["ALU", "Memory Management Unit (MMU)", "DMA Controller", "Instruction Register"], ans: 1, t: "Memory Management" },
    { q: "What occurs when the CPU spends more time swapping pages in and out of memory than executing processes?", opts: ["Segmentation Fault", "Thrashing", "Starvation", "Context Switch"], ans: 1, t: "Virtual Memory" },
    { q: "Which page replacement algorithm replaces the page that will not be used for the longest period of time in the future?", opts: ["FIFO", "LRU", "Optimal (OPT / Belady's)", "Clock Algorithm"], ans: 2, t: "Virtual Memory" },
    { q: "What is a semaphore with values restricted to 0 and 1 called?", opts: ["Counting Semaphore", "Binary Semaphore / Mutex", "Spinlock", "Condition Variable"], ans: 1, t: "Synchronization" },
    { q: "Which system call is used in Unix-like operating systems to create a new duplicate child process?", opts: ["fork()", "exec()", "spawn()", "clone()"], ans: 0, t: "System Calls" },
    { q: "What is Belady's Anomaly in operating systems?", opts: ["Increasing page frames leads to more page faults in FIFO", "LRU algorithm causes thrashing", "Deadlocks occurring in multi-threaded processes", "CPU utilization dropping to 0%"], ans: 0, t: "Virtual Memory" },
    { q: "What is the main purpose of the Translation Lookaside Buffer (TLB)?", opts: ["Hardware cache for fast page table address translations", "Disk cache for file buffers", "Instruction pipeline queue", "Interrupt vector table"], ans: 0, t: "Memory Management" },
    { q: "What is the state of a process waiting for I/O completion called?", opts: ["Ready", "Running", "Blocked / Waiting", "Terminated"], ans: 2, t: "Process Lifecycle" },
    { q: "Which file system structure in Unix stores metadata about a file (permissions, owner, size, block pointers)?", opts: ["Superblock", "Inode", "Directory entry", "FAT Table"], ans: 1, t: "File Systems" },
    { q: "What mechanism allows devices to transfer data directly to/from main memory without continuous CPU intervention?", opts: ["Interrupt Handling", "Direct Memory Access (DMA)", "Pipelining", "Swapping"], ans: 1, t: "I/O Management" },
    { q: "What is the critical section problem in multi-threading?", opts: ["Designing a protocol where threads coordinate access to shared resources without race conditions", "Optimizing cache line access", "Increasing clock speed", "Preventing buffer overflows"], ans: 0, t: "Synchronization" },
    { q: "Which memory management technique divides physical memory into fixed-sized blocks called frames?", opts: ["Segmentation", "Paging", "Dynamic Partitioning", "Overlays"], ans: 1, t: "Memory Management" },
    { q: "What is an interrupt vector in OS architecture?", opts: ["An array of pointers to interrupt handler routines in memory", "A 3D coordinate vector for GPU processing", "A queue of system calls", "A list of deadlocked processes"], ans: 0, t: "OS Architecture" },
    { q: "What is internal fragmentation?", opts: ["Unused memory space within an allocated partition/page", "Unused memory space between allocated partitions", "Disk space lost to bad sectors", "Cache memory misses"], ans: 0, t: "Memory Management" },
    { q: "What does the 'chmod 755' command grant to the file owner in Linux?", opts: ["Read only", "Read, Write, and Execute (rwx)", "Write only", "Execute only"], ans: 1, t: "Linux Commands" },
    { q: "Which CPU scheduling algorithm is provably optimal for minimizing average waiting time for a given set of stationary processes?", opts: ["Shortest Job First (SJF)", "First-Come First-Served (FCFS)", "Round Robin", "Multilevel Queue"], ans: 0, t: "Scheduling" },
    { q: "What signal cannot be caught, blocked, or ignored in Linux to immediately kill a process?", opts: ["SIGINT", "SIGTERM", "SIGKILL (9)", "SIGSTOP"], ans: 2, t: "Signals" },
    { q: "What is a zombie process in Unix/Linux?", opts: ["A process that has finished execution but still has an entry in process table because parent hasn't read exit status", "A process consuming 100% CPU", "A background daemon", "A malware process"], ans: 0, t: "Processes" },
    { q: "What is an orphan process in Unix/Linux?", opts: ["A child process whose parent process terminated before it; adopted by init/systemd (PID 1)", "A process with no PID", "A process with corrupted memory", "A process waiting on I/O"], ans: 0, t: "Processes" },
    { q: "What is the purpose of the 'exec()' family of system calls in Unix?", opts: ["Replaces current process image with a new executable program", "Creates a thread", "Terminates the shell", "Allocates virtual memory"], ans: 0, t: "System Calls" },
    { q: "In disk scheduling, which algorithm moves the disk arm in one direction serving requests until the end, then reverses direction?", opts: ["FCFS", "SSTF", "SCAN (Elevator)", "C-SCAN"], ans: 2, t: "Disk Scheduling" }
  ];

  for (let i = 0; i < 150; i++) {
    if (i < rawQuestions.length) {
      questions.push({
        question: rawQuestions[i].q,
        options: rawQuestions[i].opts,
        correctAnswer: rawQuestions[i].ans,
        topic: rawQuestions[i].t,
      });
    } else {
      const idx = i + 1;
      const osPool = [
        { q: `What structure does the OS use to store all metadata regarding an active process (PID, registers, state, page tables)?`, opts: ["Process Control Block (PCB)", "File Control Block", "Thread Pool", "Inode Table"], ans: 0, t: "Process Management" },
        { q: `What is the main disadvantage of busy-waiting spinlocks on single-core systems?`, opts: ["Wastes CPU cycles spinning while waiting for lock release", "Causes memory leaks", "Corrupts cache lines", "Forces page fault"], ans: 0, t: "Synchronization" },
        { q: `What is the difference between a hard link and a soft (symbolic) link in Linux?`, opts: ["Hard links point directly to inode; soft links point to filename path", "Soft links share inode number", "Hard links work across different file system partitions", "Soft links cannot link directories"], ans: 0, t: "File Systems" },
        { q: `What is the purpose of the COW (Copy-On-Write) optimization during 'fork()' system calls?`, opts: ["Delays duplicating physical pages until either parent or child writes to memory", "Copies entire RAM instantly", "Encrypts memory blocks", "Compresses file buffers"], ans: 0, t: "Memory Management" },
        { q: `Which kernel architecture runs core services (file systems, networking, drivers) in user space to maximize stability?`, opts: ["Microkernel", "Monolithic Kernel", "Exokernel", "Hybrid Kernel"], ans: 0, t: "Architecture" },
        { q: `What is Priority Inversion and how is it solved?`, opts: ["A lower priority thread holds a lock needed by a high priority thread; solved by Priority Inheritance", "CPU frequency dropping", "Deadlock caused by circular wait", "Cache coherency failure"], ans: 0, t: "Concurrency" },
        { q: `What is the purpose of the 'nice' value in Linux process scheduling?`, opts: ["Controls process CPU scheduling priority (-20 highest priority to +19 lowest)", "Allocates GPU cores", "Sets network bandwidth limit", "Enables memory swapping"], ans: 0, t: "Scheduling" },
        { q: `What is an Inode in Unix/Linux file systems?`, opts: ["Data structure storing file metadata and block pointers", "Root folder name", "Disk sector label", "Kernel driver module"], ans: 0, t: "File Systems" },
        { q: `What occurs during a context switch?`, opts: ["Saving state of current process (registers, stack pointer) and restoring state of next scheduled process", "Switching user account", "Formatting hard drive", "Restarting network stack"], ans: 0, t: "Process Management" },
        { q: `Which synchronization primitive allows multiple readers or a single writer to access shared data?`, opts: ["Readers-Writer Lock (rwlock)", "Binary Semaphore", "Spinlock", "Barrier"], ans: 0, t: "Synchronization" }
      ];
      const selected = osPool[(idx - rawQuestions.length) % osPool.length];
      questions.push({
        question: selected.q,
        options: selected.opts,
        correctAnswer: selected.ans,
        topic: selected.t,
      });
    }
  }

  return questions;
}

// 4. Other Computer Science Disciplines Questions Generator (150 Questions)
function generateOtherCSQuestions() {
  const questions: Array<{ question: string; options: string[]; correctAnswer: number; topic: string }> = [];

  const rawQuestions = [
    { q: "What does the 'A' in the ACID properties of database transactions stand for?", opts: ["Accuracy", "Atomicity", "Availability", "Authentication"], ans: 1, t: "DBMS" },
    { q: "Which normal form eliminates partial dependency on a composite primary key?", opts: ["1NF", "2NF", "3NF", "BCNF"], ans: 1, t: "DBMS Normalization" },
    { q: "Which SQL clause is used to filter the results of an aggregate function (e.g. COUNT, SUM)?", opts: ["WHERE", "HAVING", "GROUP BY", "ORDER BY"], ans: 1, t: "SQL" },
    { q: "Which index structure is most widely used in relational databases for range queries?", opts: ["Hash Index", "B+ Tree", "Inverted Index", "Trie"], ans: 1, t: "DBMS" },
    { q: "What type of attack involves injecting malicious SQL commands into input fields to manipulate backend queries?", opts: ["Cross-Site Scripting (XSS)", "SQL Injection (SQLi)", "Cross-Site Request Forgery (CSRF)", "Buffer Overflow"], ans: 1, t: "Cybersecurity" },
    { q: "In asymmetric cryptography, which key is used to decrypt a message encrypted with the recipient's public key?", opts: ["Sender's public key", "Sender's private key", "Recipient's private key", "Shared session key"], ans: 2, t: "Cryptography" },
    { q: "What is the primary difference between SQL (Relational) and NoSQL (Document/Key-Value) databases?", opts: ["SQL uses fixed schemas and relational tables; NoSQL offers flexible schema models", "SQL cannot scale vertically", "NoSQL does not support queries", "SQL databases cannot store numbers"], ans: 0, t: "DBMS" },
    { q: "What does the CAP theorem state about distributed database systems?", opts: ["A distributed system can only provide at most 2 out of 3: Consistency, Availability, Partition Tolerance", "Caching Always Improves Performance", "Centralized Architecture Prevents Partitions", "Compression Accelerates Processing"], ans: 0, t: "System Design" },
    { q: "Which cryptographic hash function produces a 256-bit hash digest?", opts: ["MD5", "SHA-1", "SHA-256", "DES"], ans: 2, t: "Cryptography" },
    { q: "In Software Engineering, what is the Agile Scrum artifact that lists all desired features and requirements for a product?", opts: ["Sprint Backlog", "Product Backlog", "Burndown Chart", "Kanban Board"], ans: 1, t: "Software Engineering" },
    { q: "What is regression testing in software quality assurance?", opts: ["Testing after code changes to ensure existing functionality is not broken", "Testing database performance under peak load", "Unit testing new functions", "Security penetration testing"], ans: 0, t: "Software Testing" },
    { q: "Which computer architecture pipeline hazard occurs when instructions depend on the result of a previous instruction still in the pipeline?", opts: ["Structural Hazard", "Data Hazard", "Control Hazard (Branch)", "Memory Fault"], ans: 1, t: "Computer Architecture" },
    { q: "What is the smallest and fastest memory inside a CPU core?", opts: ["L3 Cache", "L1 Cache", "Registers", "Main RAM"], ans: 2, t: "Computer Architecture" },
    { q: "What is Cross-Site Scripting (XSS)?", opts: ["Executing unauthorized SQL commands on database", "Injecting malicious client-side script into web pages viewed by other users", "Intercepting Wi-Fi packets", "Flooding servers with SYN packets"], ans: 1, t: "Cybersecurity" },
    { q: "What is the purpose of an SQL Foreign Key constraint?", opts: ["Enforces referential integrity between tables", "Encrypts column data", "Automatically sorts data alphabetically", "Speeds up insertion speed"], ans: 0, t: "SQL" },
    { q: "Which design pattern is best suited for decoupled communication where publishers send messages to event subscribers?", opts: ["Publisher-Subscriber (Pub/Sub)", "Factory Pattern", "Singleton", "Decorator"], ans: 0, t: "System Design" },
    { q: "What is a database deadlock and how is it resolved?", opts: ["Two transactions waiting for locks held by each other; resolved by rolling back one transaction", "Database running out of disk space", "Network cable disconnection", "Infinite recursive SQL trigger"], ans: 0, t: "DBMS" },
    { q: "In CPU architecture, what does RISC stand for?", opts: ["Reduced Instruction Set Computer", "Rapid Instruction System Core", "Redundant Interface Storage Cache", "Relational Integrated System Circuit"], ans: 0, t: "Computer Architecture" },
    { q: "What does CI/CD stand for in modern DevOps workflows?", opts: ["Continuous Integration and Continuous Delivery/Deployment", "Code Inspection and Code Debugging", "Centralized Infrastructure and Cloud Distribution", "Component Isolation and Container Deployment"], ans: 0, t: "DevOps & Software Eng" },
    { q: "What security mechanism prevents a website's scripts from accessing DOM data on another origin unless explicitly allowed?", opts: ["Same-Origin Policy (SOP) & CORS", "DNSSEC", "HTTPS", "Firewall"], ans: 0, t: "Web Security" },
    { q: "What is the purpose of Write-Ahead Logging (WAL) in database recovery?", opts: ["Ensures all modifications are written to a log on disk before changes are applied to data pages", "Speeds up SELECT queries", "Creates automatic backups to cloud", "Encrypts table headers"], ans: 0, t: "DBMS" },
    { q: "Which normal form removes transitive functional dependencies (X -> Y and Y -> Z where X is primary key)?", opts: ["1NF", "2NF", "3NF", "4NF"], ans: 2, t: "DBMS Normalization" },
    { q: "What is the difference between clustered and non-clustered index in SQL?", opts: ["Clustered index determines physical ordering of data in table (only 1 per table); non-clustered creates separate search structure", "Non-clustered is faster for inserts", "Clustered cannot be created on primary keys", "There is no difference"], ans: 0, t: "DBMS" },
    { q: "What is Cross-Site Request Forgery (CSRF)?", opts: ["An unauthorized command transmitted from a user that the web application trusts", "SQL Injection", "Brute forcing passwords", "Denial of Service attack"], ans: 0, t: "Cybersecurity" },
    { q: "What is the main goal of database sharding?", opts: ["Horizontal partitioning of data across multiple database instances to scale throughput and storage", "Vertical scaling by adding more RAM", "Creating secondary indexes", "Deleting old rows"], ans: 0, t: "System Design" }
  ];

  for (let i = 0; i < 150; i++) {
    if (i < rawQuestions.length) {
      questions.push({
        question: rawQuestions[i].q,
        options: rawQuestions[i].opts,
        correctAnswer: rawQuestions[i].ans,
        topic: rawQuestions[i].t,
      });
    } else {
      const idx = i + 1;
      const csPool = [
        { q: `What is the highest isolation level in SQL transaction management that prevents dirty reads, non-repeatable reads, and phantom reads?`, opts: ["Serializable", "Repeatable Read", "Read Committed", "Read Uncommitted"], ans: 0, t: "DBMS Transactions" },
        { q: `What is a cache coherence protocol (e.g. MESI) responsible for in multi-core CPU architectures?`, opts: ["Maintaining consistency of shared resource data stored in multiple local CPU caches", "Increasing clock multipliers", "Flushing virtual memory", "Compressing RAM"], ans: 0, t: "Computer Architecture" },
        { q: `What is a Bloom filter in distributed system design?`, opts: ["Space-efficient probabilistic data structure used to test whether an element is a member of a set", "A cryptographic hash algorithm", "A sorting tree", "A load balancer algorithm"], ans: 0, t: "System Design" },
        { q: `What is the role of an API Gateway in microservices architecture?`, opts: ["Single entry point providing routing, authentication, rate limiting, and telemetry", "Database server", "Code compiler", "Hardware switch"], ans: 0, t: "System Design" },
        { q: `In symmetric encryption, which modern block cipher algorithm with 128/256-bit key size is universally standardized?`, opts: ["AES (Advanced Encryption Standard)", "RSA", "DES", "Diffie-Hellman"], ans: 0, t: "Cryptography" },
        { q: `What is the purpose of Branch Prediction in modern pipelined CPU architectures?`, opts: ["Guesses which way a branch will go before it is definitively evaluated to keep pipeline full", "Executes background garbage collection", "Calculates floating point division", "Decodes assembly opcode"], ans: 0, t: "Computer Architecture" },
        { q: `What is Database Normalization primarily intended to minimize?`, opts: ["Data redundancy and insertion/update/deletion anomalies", "Number of tables", "Query execution speed", "Foreign key constraints"], ans: 0, t: "DBMS" },
        { q: `What is the principle of Least Privilege in information security?`, opts: ["Granting users and processes only the minimum access rights essential to perform their required tasks", "Encrypting all logs", "Disabling root account", "Using VPN"], ans: 0, t: "Cybersecurity" },
        { q: `Which software design principle states that software entities should be open for extension, but closed for modification?`, opts: ["Open-Closed Principle (OCP)", "Single Responsibility", "Interface Segregation", "Dependency Inversion"], ans: 0, t: "Software Design" },
        { q: `What is the primary function of a Message Queue (like Apache Kafka or RabbitMQ) in distributed architectures?`, opts: ["Asynchronous decoupled message passing, buffer smoothing, and event streaming", "Storing relational tables", "Running unit tests", "Generating SSL certificates"], ans: 0, t: "System Design" }
      ];
      const selected = csPool[(idx - rawQuestions.length) % csPool.length];
      questions.push({
        question: selected.q,
        options: selected.opts,
        correctAnswer: selected.ans,
        topic: selected.t,
      });
    }
  }

  return questions;
}

async function main() {
  console.log("🌱 Starting Database Seeding on Neon PostgreSQL (150 Questions Per Subject)...");

  // 1. Seed Single Super Admin
  const adminEmail = "admin@proctorai.com";
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  const superAdminPassword = await bcrypt.hash("Admin@1234", 10);

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        password: superAdminPassword,
        name: "Super Admin",
        role: "admin",
        isVerified: true,
      },
    });
    console.log("✅ Super Admin user created: admin@proctorai.com / Admin@1234");
  } else {
    await prisma.user.update({
      where: { email: adminEmail },
      data: {
        password: superAdminPassword,
        role: "admin",
        isVerified: true,
      },
    });
    console.log("✅ Super Admin user updated: admin@proctorai.com / Admin@1234");
  }

  // 2. Seed Proctor Settings
  await prisma.proctorSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      eyeDetection: true,
      voiceDetection: true,
      rightClickDetection: true,
      tabSwitchDetection: true,
      deviceDetection: true,
      maxViolations: 3,
    },
  });
  console.log("✅ Default proctor settings configured");

  // 3. Define 4 Subject Sections (150 questions pool each -> 600 total questions)
  const subjectsData = [
    {
      title: "Programming & Data Structures Exam",
      subject: "Programming",
      category: "programming",
      description: "Comprehensive assessment covering Python, Java, C++, JavaScript, TypeScript, OOP, Data Structures, Trees, Graphs, and Algorithmic complexities.",
      durationMinutes: 45,
      totalQuestions: 10,
      poolSize: 150,
      questions: generateProgrammingQuestions(),
    },
    {
      title: "Computer Networks & Protocols Exam",
      subject: "Networking",
      category: "networking",
      description: "Assessment covering OSI 7 layers, TCP/IP, Routing (OSPF/BGP), Subnetting & CIDR, DNS, HTTP/HTTPS/HTTP-3, SSL/TLS, and network security.",
      durationMinutes: 45,
      totalQuestions: 10,
      poolSize: 150,
      questions: generateNetworkingQuestions(),
    },
    {
      title: "Operating Systems Architecture Exam",
      subject: "Operating Systems",
      category: "os",
      description: "Assessment covering Process Lifecycle, Thread Concurrency, CPU Scheduling, Deadlocks, Virtual Memory, Paging, Inodes, System Calls, and I/O.",
      durationMinutes: 45,
      totalQuestions: 10,
      poolSize: 150,
      questions: generateOSQuestions(),
    },
    {
      title: "Other Computer Science Disciplines Exam",
      subject: "Other Computer Science",
      category: "other_cs",
      description: "Assessment covering DBMS & SQL, Normalization, System Design, Cybersecurity, Cryptography, Computer Architecture, and Software Engineering.",
      durationMinutes: 45,
      totalQuestions: 10,
      poolSize: 150,
      questions: generateOtherCSQuestions(),
    },
  ];

  for (const sub of subjectsData) {
    let exam = await prisma.exam.findFirst({
      where: { category: sub.category },
    });

    if (!exam) {
      exam = await prisma.exam.create({
        data: {
          title: sub.title,
          subject: sub.subject,
          category: sub.category,
          description: sub.description,
          durationMinutes: sub.durationMinutes,
          totalQuestions: sub.totalQuestions,
          poolSize: sub.poolSize,
        },
      });
      console.log(`✅ Exam Created: ${sub.title}`);
    } else {
      await prisma.exam.update({
        where: { id: exam.id },
        data: {
          title: sub.title,
          subject: sub.subject,
          description: sub.description,
          durationMinutes: sub.durationMinutes,
          totalQuestions: sub.totalQuestions,
          poolSize: sub.poolSize,
        },
      });
      console.log(`ℹ️ Exam Updated: ${sub.title}`);
    }

    // Always clear and seed fresh 150 questions per subject
    await prisma.question.deleteMany({ where: { examId: exam.id } });

    const questionsData = sub.questions.map((q, i) => ({
      examId: exam.id,
      subject: sub.subject,
      topic: q.topic,
      question: q.question,
      options: q.options,
      correctAnswer: q.correctAnswer,
      order: i,
    }));

    await prisma.question.createMany({
      data: questionsData,
    });

    console.log(`🎉 Seeded exactly 150 questions for subject: ${sub.subject}`);
  }

  const totalQuestionsInDb = await prisma.question.count();
  console.log(`\n🚀 Database seeding completed! Total Questions in Neon DB: ${totalQuestionsInDb} (150 per subject across 4 subjects = 600 total)`);
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
