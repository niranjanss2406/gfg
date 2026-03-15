import sqlite3
import os

DB_FILE = "gfg_clone.db"

def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    # Create Users Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL
        )
    """)

    # Drop the problems table so we can recreate the curriculum
    cursor.execute("DROP TABLE IF EXISTS problems")
    
    # Create Problems Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS problems (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            difficulty TEXT NOT NULL,
            category TEXT NOT NULL,
            acceptance TEXT NOT NULL,
            description TEXT,
            starter_code TEXT
        )
    """)

    # Populate problems curriculum
    sample_problems = [
        # Beginner
        ("Hello World Print", "Beginner", "Basics", "99.9%", 
         "Write a program that simply prints 'Hello, World!' to the console output.",
         "print('Hello, World!')"),
        ("Calculate Discount", "Beginner", "Math", "85.2%",
         "Given an original price and a discount percentage, return the final price.",
         "def calculate_final_price(price, discount):\n    final = price - (price * discount / 100)\n    return final\n\nprint('Output:', calculate_final_price(100, 20))"),
        ("Count Vowels", "Beginner", "String", "82.5%",
         "Write a function that counts the number of vowels in a given string. A, E, I, O, U are vowels.",
         "def count_vowels(text):\n    vowels = 'aeiou'\n    count = sum(1 for char in text.lower() if char in vowels)\n    return count\n\nprint('Vowels in geeksforgeeks:', count_vowels('geeksforgeeks'))"),
        ("Find Max in Array", "Beginner", "Array", "78.1%",
         "Write a function to find the maximum element in a given array of integers.",
         "def find_max(arr):\n    return max(arr)\n\nprint('Max value is:', find_max([1, 5, 2, 8, 3]))"),
        ("Celsius to Fahrenheit", "Beginner", "Math", "89.5%",
         "Convert a temperature from Celsius to Fahrenheit. Formula: (C * 9/5) + 32",
         "def celsius_to_fahrenheit(c):\n    return (c * 9/5) + 32\n\nprint('25C to F:', celsius_to_fahrenheit(25))"),
        
        # Intermediate
        ("Validate Email format", "Intermediate", "String", "62.4%",
         "Write a function to validate if a given string looks like a standard email address containing '@' and a domain.",
         "import re\ndef is_valid_email(email):\n    pattern = r'^[^@]+@[^@]+\\.[^@]+$'\n    return bool(re.match(pattern, email))\n\nprint('Is valid email?', is_valid_email('test@example.com'))"),
        ("Valid Anagram", "Intermediate", "Hash Table", "62.8%",
         "Given two strings s and t, return true if t is an anagram of s, and false otherwise.",
         "def is_anagram(s, t):\n    return sorted(s) == sorted(t)\n\nprint('Is anagram?', is_anagram('anagram', 'nagaram'))"),
        ("Merge Sorted Arrays", "Intermediate", "Array", "55.8%",
         "Merge two sorted arrays of integers into a single sorted array.",
         "def merge_arrays(arr1, arr2):\n    # Simple merging using sorted and sum\n    return sorted(arr1 + arr2)\n\nprint('Merged array:', merge_arrays([1,3,5], [2,4,6]))"),
        ("File Extension Extractor", "Intermediate", "String", "70.1%",
         "Given a filename as a string, extract and return its file extension.",
         "def get_extension(filename):\n    if '.' in filename:\n        return filename.split('.')[-1]\n    return ''\n\nprint('Extension:', get_extension('document.pdf'))"),
        ("Container With Most Water", "Intermediate", "Two Pointers", "53.9%",
         "Find two lines that together with the x-axis form a container, such that the container contains the most water.",
         "def max_area(height):\n    max_area = 0\n    l, r = 0, len(height) - 1\n    while l < r:\n        max_area = max(max_area, min(height[l], height[r]) * (r - l))\n        if height[l] < height[r]:\n            l += 1\n        else:\n            r -= 1\n    return max_area\n\nprint('Max Area:', max_area([1,8,6,2,5,4,8,3,7]))"),
        
        # Advanced
        ("LRU Cache Implementation", "Advanced", "Data Structure", "32.5%",
         "Implement a Least Recently Used (LRU) Cache class with get and put methods.",
         "from collections import OrderedDict\nclass LRUCache:\n    def __init__(self, capacity: int):\n        self.cache = OrderedDict()\n        self.capacity = capacity\n    def get(self, key: int) -> int:\n        if key not in self.cache: return -1\n        self.cache.move_to_end(key)\n        return self.cache[key]\n    def put(self, key: int, value: int) -> None:\n        if key in self.cache: self.cache.move_to_end(key)\n        self.cache[key] = value\n        if len(self.cache) > self.capacity:\n            self.cache.popitem(last=False)\n\ncache = LRUCache(2)\ncache.put(1, 1)\ncache.put(2, 2)\nprint('Get key 1:', cache.get(1))"),
        ("JSON String Parser", "Advanced", "String Parsing", "28.4%",
         "Write a simple JSON parser that converts a JSON string into a dictionary/object.",
         "import json\ndef parse_json(json_string):\n    try:\n        return json.loads(json_string)\n    except:\n        return None\n\nprint('Parsed JSON:', parse_json('{\"key\": \"value\"}'))"),
        ("Grid Pathfinding", "Advanced", "Graph", "41.2%",
         "Given a grid, find the shortest path length from top-left to bottom-right avoiding obstacles (1 = obstacle).",
         "from collections import deque\ndef shortest_path(grid):\n    rows, cols = len(grid), len(grid[0])\n    queue = deque([(0, 0, 0)])\n    visited = {(0, 0)}\n    while queue:\n        r, c, dist = queue.popleft()\n        if r == rows - 1 and c == cols - 1: return dist\n        for dr, dc in [(0, 1), (1, 0), (0, -1), (-1, 0)]:\n            nr, nc = r + dr, c + dc\n            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0 and (nr, nc) not in visited:\n                visited.add((nr, nc))\n                queue.append((nr, nc, dist + 1))\n    return -1\n\ngrid = [[0,0,0],[1,1,0],[0,0,0]]\nprint('Shortest path:', shortest_path(grid))"),
        ("REST API Router", "Advanced", "Web Development", "45.0%",
         "Use basic programming to build a router for different HTTP GET and POST endpoints.",
         "class Router:\n    def __init__(self):\n        self.routes = {}\n    def add_route(self, method, path, handler):\n        self.routes[(method, path)] = handler\n    def handle(self, method, path):\n        return self.routes.get((method, path), lambda: '404 Not Found')()\n\nrouter = Router()\nrouter.add_route('GET', '/users', lambda: 'User List')\nprint('GET /users ->', router.handle('GET', '/users'))\nprint('POST /users ->', router.handle('POST', '/users'))"),
        ("N-Queens", "Advanced", "Backtracking", "63.2%",
         "The n-queens puzzle is the problem of placing n queens on an n x n chessboard such that no two queens attack each other. Print all distinct solutions.",
         "def solve_n_queens(n):\n    def dfs(queens, xy_dif, xy_sum):\n        p = len(queens)\n        if p == n:\n            result.append(queens)\n            return None\n        for q in range(n):\n            if q not in queens and p-q not in xy_dif and p+q not in xy_sum:\n                dfs(queens+[q], xy_dif+[p-q], xy_sum+[p+q])\n    result = []\n    dfs([], [], [])\n    return [['.'*i + 'Q' + '.'*(n-i-1) for i in sol] for sol in result]\n\nprint('Total configurations for N=4:', len(solve_n_queens(4)))")
    ]
    
    cursor.executemany("""
        INSERT INTO problems (title, difficulty, category, acceptance, description, starter_code)
        VALUES (?, ?, ?, ?, ?, ?)
    """, sample_problems)
    
    conn.commit()
    conn.close()
    print("Database initialized successfully with new Progressive Curriculum.")

if __name__ == "__main__":
    init_db()
