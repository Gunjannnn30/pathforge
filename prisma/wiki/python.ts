import { d, defineTrack } from "./types";

/**
 * Python track. Topic tree from https://roadmap.sh/python; every explanation
 * below is written for Pathforge.
 */
export const python = defineTrack({
  slug: "python",
  title: "Python",
  tagline: "One language from first script to shipped API.",
  description:
    "The syntax first, then the parts that make Python feel like Python: comprehensions, decorators, types, packaging. Then the frameworks people build services with.",
  role: "Python developer",
  theme: "accent",
  icon: "terminal",
  order: 3,
  difficulty: "INTRODUCTORY",
  sourceUrl: "https://roadmap.sh/python",
  skipped: [
    { label: "Learn the Basics", reason: "Covered by the syntax entries below." },
  ],
  topics: [
    {
      slug: "syntax",
      title: "Python syntax",
      group: "Basics",
      depth: "core",
      covers: ["Learn the Basics", "Basic Syntax", "Comments", "Operators"],
      summary: "Indentation instead of braces, one statement per line, and a small set of operators.",
      why: "Python's rules are few, which is why it reads like English. The indentation rule is the one that bites.",
      ideas: [
        "Blocks are indentation, not braces. Four spaces, always the same four.",
        "A comment starts with # and runs to the end of the line.",
        "Arithmetic is + - * /, // for whole division, % for remainder, ** for power.",
        "print() shows a value. input() reads a line as text.",
      ],
      example:
        "A program that asks for a number and prints double it: read with input(), convert with int(), multiply, print. Three lines, no ceremony.",
      code: `name = input("Your name: ")
print(f"Hello, {name}")`,
      language: "python",
      mistakes: [
        "Mixing tabs and spaces, which raises IndentationError with a confusing message.",
        "Using / and expecting a whole number. 7 / 2 is 3.5, not 3.",
      ],
      sources: [
        ["Python tutorial", "https://docs.python.org/3/tutorial/index.html"],
        ["Python style guide (PEP 8)", "https://peps.python.org/pep-0008/"],
      ],
    },
    {
      slug: "variables-and-types",
      title: "Variables and types",
      group: "Basics",
      depth: "core",
      covers: ["Variables and Data Types", "Type Casting", "Type Annot."],
      summary: "A name pointing at a value. The value has a type; the name does not.",
      why: "Most beginner bugs are a value of the wrong type, and Python only tells you when that line runs.",
      ideas: [
        "The main types: int, float, str, bool, None, plus list, tuple, dict and set.",
        "Names are labels on objects, not boxes. Two names can point at the same list.",
        "int(\"42\"), str(42), float(\"1.5\") convert between types.",
        "Annotations (name: str) are documentation and tool hints. They do not enforce anything at runtime.",
      ],
      example:
        "input() always returns text. int(age) + 1 fails if age is \"twenty\", so validate before you convert.",
      code: `age = int(input("Age: "))
name: str = "Ada"
print(f"{name} is {age + 1} next year")`,
      language: "python",
      mistakes: [
        "Concatenating a number and a string, which raises TypeError. Use an f-string.",
        "Assuming a copy happened. b = a on a list points both names at the same list.",
      ],
      sources: [
        ["Python: built-in types", "https://docs.python.org/3/library/stdtypes.html"],
        ["Python: typing support", "https://docs.python.org/3/library/typing.html"],
      ],
    },
    {
      slug: "conditionals",
      title: "Conditionals",
      group: "Basics",
      depth: "standard",
      covers: ["Conditionals"],
      summary: "Run one block or another depending on a test that is True or False.",
      why: "Every rule in a program is a branch somewhere. Reading branches is how you debug logic.",
      ideas: [
        "if, elif, else. The first true branch wins, the rest are skipped.",
        "Comparisons: == != < <= > >=. in tests membership. is tests identity, not equality.",
        "Empty values are falsy: 0, \"\", [], {}, None.",
        "A conditional expression picks a value: x if ok else y.",
      ],
      mistakes: [
        "Using = where == belongs. Python catches this one in an if, which is a small mercy.",
        "Comparing to None with == instead of is None.",
      ],
      sources: [["Python: control flow", "https://docs.python.org/3/tutorial/controlflow.html"]],
    },
    {
      slug: "loops",
      title: "Loops",
      group: "Basics",
      depth: "core",
      covers: ["Loops"],
      summary: "Repeat work over a sequence with for, or until a condition changes with while.",
      why: "Loops are where data gets processed, and where most off-by-one and infinite-loop bugs live.",
      ideas: [
        "for item in items walks a sequence. You rarely need an index.",
        "range(5) gives 0 to 4. range(1, 6) gives 1 to 5.",
        "enumerate(items) gives index and value together.",
        "break leaves the loop, continue skips to the next item.",
        "while runs until its condition is false. Make sure something changes inside it.",
      ],
      example:
        "Printing a numbered list: for i, item in enumerate(items, start=1). No index variable, no off-by-one.",
      code: `for i, item in enumerate(["a", "b"], start=1):
    print(i, item)`,
      language: "python",
      mistakes: [
        "Changing a list while looping over it. Loop over a copy instead.",
        "Forgetting to update the counter in a while loop, then killing the process.",
      ],
      sources: [["Python: for statements", "https://docs.python.org/3/tutorial/controlflow.html#for-statements"]],
      diagram: d.flow("What a for loop does", ["Take the next item", "Run the body", "More items?", "Yes: back to the top", "No: continue after the loop"]),
    },
    {
      slug: "functions",
      title: "Functions",
      group: "Basics",
      depth: "core",
      covers: ["Functions, Builtin Functions"],
      summary: "A named block of code with inputs and one return value, so you can write a thing once and call it anywhere.",
      why: "Functions are how a 500-line script becomes something you can test and change.",
      ideas: [
        "def name(args): then return. Without return, the result is None.",
        "Default values are evaluated once, at definition time.",
        "Keyword arguments make calls readable: send(email, urgent=True).",
        "Python has a lot of builtins: len, sum, min, max, sorted, zip, any, all.",
        "A function should do one thing. If the name has 'and' in it, split it.",
      ],
      example:
        "A total function that takes prices and returns the sum, with an optional discount: def total(prices, discount=0.0).",
      code: `def total(prices, discount=0.0):
    return sum(prices) * (1 - discount)

print(total([10, 20], discount=0.1))`,
      language: "python",
      mistakes: [
        "Using a mutable default (def f(items=[])). The same list is reused across every call.",
        "Printing inside a function instead of returning, which makes it impossible to test.",
      ],
      sources: [["Python: defining functions", "https://docs.python.org/3/tutorial/controlflow.html#defining-functions"]],
    },
    {
      slug: "strings",
      title: "Strings",
      group: "Data in Python",
      depth: "standard",
      covers: ["Working with Strings"],
      summary: "Text in Python: immutable sequences of characters with a large set of methods.",
      why: "Most real work is text: parsing, cleaning, formatting, comparing.",
      ideas: [
        "Strings cannot be changed in place. Every method returns a new one.",
        "f-strings are the readable way to build text: f\"{name}: {score}\".",
        "split() and join() convert between text and lists.",
        "strip(), lower(), replace() and startswith() handle most cleaning.",
        "Slicing works: text[0:3] takes the first three characters.",
      ],
      code: `raw = "  Ada, Lovelace  "
name = raw.strip().split(",")[0].title()
print(f"Hello, {name}")`,
      language: "python",
      mistakes: [
        "Calling text.strip() and ignoring the result, because it does not change text in place.",
        "Building SQL or HTML by gluing strings together.",
      ],
      sources: [["Python: string methods", "https://docs.python.org/3/library/stdtypes.html#string-methods"]],
    },
    {
      slug: "collections",
      title: "Lists, tuples, sets and dicts",
      group: "Data in Python",
      depth: "core",
      covers: ["Lists", "Tuples", "Sets", "Dictionaries"],
      summary: "The four containers you will use every day: ordered lists, fixed tuples, unique sets and keyed dicts.",
      why: "Choosing the right container is most of the difference between clear code and slow code.",
      ideas: [
        "A list is ordered and changeable. Use it for a sequence of things.",
        "A tuple is ordered and fixed. Use it for a record that should not change.",
        "A set is unique and unordered. Membership checks are instant.",
        "A dict maps keys to values. Lookup by key is instant, which is why it is everywhere.",
        "len() and in work on all four.",
      ],
      example:
        "Counting words: split the text, then for each word do counts[word] = counts.get(word, 0) + 1. A dict is the right tool; a list of pairs would be slow and awkward.",
      code: `counts = {}
for word in text.split():
    counts[word] = counts.get(word, 0) + 1`,
      language: "python",
      mistakes: [
        "Checking membership in a list inside a loop. That is O(n) each time; a set is O(1).",
        "Using a list as a dict key. Keys must be hashable, so use a tuple.",
      ],
      sources: [
        ["Python: data structures", "https://docs.python.org/3/tutorial/datastructures.html"],
        ["Python: collections module", "https://docs.python.org/3/library/collections.html"],
      ],
      diagram: d.compare("List versus dict", "List", ["Ordered", "Index or search", "Good for sequences"], "Dict", ["Keyed", "Instant lookup", "Good for records and counts"]),
    },
    {
      slug: "comprehensions",
      title: "Comprehensions and generators",
      group: "Data in Python",
      depth: "standard",
      covers: ["List Comprehensions", "Generator Expressions"],
      summary: "A one-line way to build a list, and a lazy version that produces items only as you need them.",
      why: "They replace the build-an-empty-list-and-append loop, and the generator version keeps memory flat.",
      ideas: [
        "[x * 2 for x in items if x > 0] builds a list.",
        "(x * 2 for x in items) builds a generator: values arrive one at a time.",
        "Generators are how you process a file bigger than memory.",
        "Keep them to one condition. Nested comprehensions are unreadable.",
      ],
      code: `squares = [n * n for n in range(5)]
total = sum(n * n for n in range(1_000_000))  # nothing is stored`,
      language: "python",
      mistakes: ["Using a comprehension for side effects. If you are not building a value, use a loop."],
      sources: [["Python: list comprehensions", "https://docs.python.org/3/tutorial/datastructures.html#list-comprehensions"]],
    },
    {
      slug: "exceptions",
      title: "Exceptions and error handling",
      group: "Data in Python",
      depth: "core",
      covers: ["Exceptions", "Error Handling"],
      summary: "When something goes wrong, Python raises an exception. You either handle it or the program stops.",
      why: "Unhandled exceptions are how a service returns 500s, and swallowed exceptions are how bugs hide for months.",
      ideas: [
        "try, except, else, finally: handle, run when no error, run either way.",
        "Catch the specific exception you expect, not Exception.",
        "raise re-raises, and raise ValueError(\"msg\") from err keeps the original cause.",
        "Do not use exceptions for normal control flow.",
      ],
      example:
        "Reading a config file: catch FileNotFoundError and fall back to defaults, but let a permission error surface, because that is a real problem.",
      code: `try:
    config = json.loads(Path("config.json").read_text())
except FileNotFoundError:
    config = {}
except json.JSONDecodeError as err:
    raise ValueError("config.json is not valid JSON") from err`,
      language: "python",
      mistakes: [
        "except Exception: pass, which hides every bug.",
        "Catching an error and continuing as if the work succeeded.",
      ],
      sources: [["Python: errors and exceptions", "https://docs.python.org/3/tutorial/errors.html"]],
    },
    {
      slug: "files",
      title: "Files and paths",
      group: "Data in Python",
      depth: "standard",
      covers: ["File Handling", "glob"],
      summary: "Reading and writing files, and finding them by pattern.",
      why: "Every script that touches data reads a file, and path handling is where Windows and Linux differ.",
      ideas: [
        "with open(path) as f: closes the file even when an error happens.",
        "pathlib.Path handles paths without string-joining slashes.",
        "Path.glob(\"*.csv\") finds files by pattern.",
        "Encoding matters: pass encoding=\"utf-8\" and stop guessing.",
      ],
      code: `from pathlib import Path

for path in Path("data").glob("*.csv"):
    rows = path.read_text(encoding="utf-8").splitlines()
    print(path.name, len(rows))`,
      language: "python",
      mistakes: [
        "Opening a file without with, so a crash leaves it open.",
        "Assuming the working directory is the script's directory. It is wherever you ran it from.",
      ],
      sources: [["Python: reading and writing files", "https://docs.python.org/3/tutorial/inputoutput.html#reading-and-writing-files"]],
    },
    {
      slug: "modules",
      title: "Modules and imports",
      group: "Structure",
      depth: "standard",
      covers: ["Modules", "Builtin", "Custom"],
      summary: "Splitting code across files, and pulling in the standard library or your own modules.",
      why: "A single 3000-line file is where projects go to die.",
      ideas: [
        "Every .py file is a module. import helpers loads it.",
        "The standard library is large: json, pathlib, datetime, collections, itertools, sqlite3.",
        "if __name__ == \"__main__\": runs only when the file is executed directly.",
        "Import the module, then use module.name, or import specific names. Avoid from x import *.",
      ],
      mistakes: [
        "Naming a file json.py and shadowing the standard library json module.",
        "Circular imports, which usually mean two modules should be one.",
      ],
      sources: [["Python: modules", "https://docs.python.org/3/tutorial/modules.html"]],
    },
    {
      slug: "lambdas",
      title: "Lambdas",
      group: "Structure",
      depth: "brief",
      covers: ["Lambdas"],
      summary: "A function with no name, written in one expression.",
      why: "They are handy as a sort key or a one-line callback, and bad as anything else.",
      ideas: [
        "lambda x: x.lower() is a function you can pass around.",
        "Mostly used with sorted(key=...), map and filter.",
        "If it needs a name, write a def. It will be easier to read.",
      ],
      mistakes: ["Assigning a lambda to a name and using it as a normal function. Write a def."],
      sources: [["Python: lambda forms", "https://docs.python.org/3/tutorial/controlflow.html#lambda-expressions"]],
    },
    {
      slug: "decorators",
      title: "Decorators",
      group: "Structure",
      depth: "standard",
      covers: ["Decorators", "@"],
      summary: "A function that wraps another function, so you can add behaviour without editing it.",
      why: "Frameworks are built on them: routes, permissions and caching are all decorators in Flask, FastAPI and Django.",
      ideas: [
        "@decorator above a def is the same as func = decorator(func).",
        "The wrapper takes *args, **kwargs and calls the original.",
        "functools.wraps keeps the original name and docstring.",
        "Stacked decorators apply bottom-up.",
      ],
      code: `import functools, time

def timed(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = fn(*args, **kwargs)
        print(f"{fn.__name__} took {time.perf_counter() - start:.3f}s")
        return result
    return wrapper

@timed
def slow():
    time.sleep(0.1)`,
      language: "python",
      mistakes: ["Forgetting functools.wraps, which breaks debugging and documentation tools."],
      sources: [["Python: function definitions (decorators)", "https://docs.python.org/3/tutorial/controlflow.html#defining-functions"]],
    },
    {
      slug: "iterators",
      title: "Iterators",
      group: "Structure",
      depth: "brief",
      covers: ["Iterators"],
      summary: "The protocol behind every for loop: something that gives you the next item until it raises StopIteration.",
      why: "Understanding it explains why a generator can only be read once, and why some objects work in a for loop at all.",
      ideas: [
        "iter(x) gives an iterator. next(it) takes one item.",
        "Anything with __iter__ and __next__ works in a for loop.",
        "Iterators are single-use. When they are done, they stay done.",
      ],
      mistakes: ["Looping over the same generator twice and getting nothing the second time."],
      sources: [["Python: iterators", "https://docs.python.org/3/tutorial/classes.html#iterators"]],
    },
    {
      slug: "regex",
      title: "Regular expressions",
      group: "Structure",
      depth: "standard",
      covers: ["Regular Expressions"],
      summary: "A small language for matching patterns in text: find, extract and replace.",
      why: "Log parsing, form validation and quick data cleanup all need it, and a bad pattern can hang a process.",
      ideas: [
        "re.search finds anywhere, re.match only at the start, re.fullmatch must cover the whole string.",
        "Groups in brackets are captured and returned separately.",
        "Raw strings (r\"\\d+\") stop Python from eating the backslashes.",
        "Compile a pattern you reuse in a loop.",
      ],
      code: `import re

emails = re.findall(r"[\\w.+-]+@[\\w-]+\\.[\\w.]+", text)`,
      language: "python",
      mistakes: [
        "Parsing HTML with regex. Use a parser.",
        "A pattern with nested quantifiers that backtracks forever on a long input.",
      ],
      sources: [
        ["Python: re module", "https://docs.python.org/3/library/re.html"],
        ["regex101", "https://regex101.com/"],
      ],
    },
    {
      slug: "oop",
      title: "Object-oriented Python",
      group: "Structure",
      depth: "core",
      covers: ["Object Oriented Programming", "Classes", "Methods", "Inheritance", "Encapsulation", "Variable Scope"],
      summary: "Bundling data and the functions that work on it into a class, and creating objects from it.",
      why: "Frameworks and libraries speak in classes, and knowing when not to use one matters as much.",
      ideas: [
        "class Name: with __init__(self, ...) to set up each instance.",
        "self is the instance. Methods take it as the first argument.",
        "Inheritance shares behaviour: class Admin(User). Prefer composition when the relationship is not 'is a'.",
        "Encapsulation is a convention here: _private and __name-mangled, not enforced.",
        "Variable scope follows LEGB: local, enclosing, global, builtin.",
        "Dataclasses remove the boilerplate for classes that mostly hold data.",
      ],
      example:
        "A Note class with text, tags and a created_at, plus a method is_tagged(tag). A dataclass gives __init__, __repr__ and equality for free.",
      code: `from dataclasses import dataclass, field

@dataclass
class Note:
    text: str
    tags: list[str] = field(default_factory=list)

    def is_tagged(self, tag: str) -> bool:
        return tag in self.tags`,
      language: "python",
      mistakes: [
        "Deep inheritance trees. Three levels in, nobody can say what a method does.",
        "Using a mutable class attribute for per-instance data. Every instance shares it.",
      ],
      sources: [
        ["Python: classes", "https://docs.python.org/3/tutorial/classes.html"],
        ["Python: dataclasses", "https://docs.python.org/3/library/dataclasses.html"],
      ],
    },
    {
      slug: "context-managers",
      title: "Context managers",
      group: "Structure",
      depth: "standard",
      covers: ["Context Manager", "Paradigms"],
      summary: "The with statement: set something up, do the work, clean up even if it fails.",
      why: "Files, database connections, locks and transactions all need guaranteed cleanup.",
      ideas: [
        "with open(...) as f: closes the file on the way out, error or not.",
        "Write your own with @contextmanager and a yield.",
        "Python supports several paradigms: procedural, object-oriented and functional. Use what fits.",
      ],
      code: `from contextlib import contextmanager

@contextmanager
def transaction(conn):
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise`,
      language: "python",
      mistakes: ["Managing a resource by hand and forgetting the close in the error path."],
      sources: [["Python: context managers", "https://docs.python.org/3/reference/datamodel.html#context-managers"]],
    },
    {
      slug: "algorithms-in-python",
      title: "Data structures and algorithms in Python",
      group: "Structure",
      depth: "standard",
      covers: ["Data Structures & Algorithms", "Arrays and Linked Lists", "Heaps, Stacks and Queues", "HashMaps", "Binary Search Tree", "Recursion", "Sorting Algorithms"],
      summary: "The classic structures and the Big-O reason each one exists.",
      why: "Interview questions come from here, and so does the instinct for why one lookup is instant and another is not.",
      ideas: [
        "A list is an array: index access is O(1), inserting in the middle is O(n).",
        "A stack is last in, first out. A queue is first in, first out. collections.deque is the queue.",
        "A dict is a hash map: O(1) average lookup.",
        "heapq gives a priority queue on a plain list.",
        "Recursion needs a base case, and Python's recursion limit is low.",
        "sorted() is Timsort, O(n log n). Do not write your own sort in production.",
      ],
      mistakes: ["Using list.pop(0) as a queue. It is O(n); use deque.popleft()."],
      sources: [
        ["Python: heapq", "https://docs.python.org/3/library/heapq.html"],
        ["Python: collections.deque", "https://docs.python.org/3/library/collections.html#collections.deque"],
      ],
      diagram: d.compare("Array versus linked list", "Array", ["Index in O(1)", "Insert in the middle O(n)", "One block of memory"], "Linked list", ["Walk to find O(n)", "Insert at a known node O(1)", "A node per item"]),
    },
    {
      slug: "typing",
      title: "Static typing",
      group: "Quality",
      depth: "standard",
      covers: ["Static Typing", "typing", "mypy", "pyright", "pyre"],
      summary: "Type hints plus a checker that reads them, so mistakes show up in the editor instead of in production.",
      why: "On a codebase bigger than one file, hints are the cheapest documentation you will ever write.",
      ideas: [
        "Hints are optional and never enforced at runtime. The checker is what enforces them.",
        "mypy and pyright are the two common checkers. pyright is fast; mypy is the older standard.",
        "list[str], dict[str, int], str | None describe containers and optional values.",
        "Annotate function signatures first. That is where the value is.",
      ],
      code: `def total(prices: list[float], discount: float = 0.0) -> float:
    return sum(prices) * (1 - discount)`,
      language: "python",
      mistakes: [
        "Annotating every local variable and drowning the code.",
        "Trusting hints to validate data from an API. They describe, they do not check.",
      ],
      sources: [
        ["mypy docs", "https://mypy.readthedocs.io/en/stable/"],
        ["Python: typing", "https://docs.python.org/3/library/typing.html"],
      ],
    },
    {
      slug: "pydantic",
      title: "Pydantic",
      group: "Quality",
      depth: "standard",
      covers: ["Pydantic"],
      summary: "Classes that validate data when you create them, and convert it to the right types.",
      why: "It is how FastAPI validates requests, and it is the cleanest way to trust data from outside.",
      ideas: [
        "Fields are declared with types. Passing a string where an int belongs is converted or rejected.",
        "ValidationError lists every field that failed, with the reason.",
        "BaseModel gives you .model_dump() for JSON-ready output.",
        "Use it at the edges: request bodies, config files, third-party responses.",
      ],
      code: `from pydantic import BaseModel, EmailStr

class Signup(BaseModel):
    email: EmailStr
    age: int

Signup(email="a@b.com", age="30")  # age becomes 30`,
      language: "python",
      mistakes: ["Validating inside the handler after already using the raw dict."],
      sources: [["Pydantic docs", "https://docs.pydantic.dev/latest/"]],
    },
    {
      slug: "formatting",
      title: "Formatting and linting",
      group: "Quality",
      depth: "brief",
      covers: ["Code Formatting", "ruff", "black", "yapf"],
      summary: "Tools that rewrite your code into one style and point out suspicious patterns.",
      why: "Python has a house style, and automated formatting ends every argument about it.",
      ideas: [
        "black formats, and has almost no options, which is the point.",
        "ruff lints very fast and can also format. It has largely replaced flake8 and isort.",
        "Run both on save, and again in CI.",
      ],
      mistakes: ["Formatting a whole repo in the same commit as a real change, hiding the real change."],
      sources: [
        ["Ruff docs", "https://docs.astral.sh/ruff/"],
        ["Black docs", "https://black.readthedocs.io/"],
      ],
    },
    {
      slug: "packaging",
      title: "Packages, pip and pyproject",
      group: "Environment",
      depth: "standard",
      covers: ["Package Managers", "PyPI", "Pip", "Conda", "Poetry", "Pipenv", "pyproject.toml", "pdm"],
      summary: "How Python code finds its dependencies, and how you publish your own.",
      why: "Dependency chaos is the main reason a Python project will not run on another machine.",
      ideas: [
        "PyPI is the public package index. pip installs from it.",
        "pyproject.toml is the modern place for metadata, dependencies and tool config.",
        "Poetry, PDM and Pipenv manage a lockfile so installs are repeatable.",
        "Conda is for data work where compiled scientific libraries matter.",
        "Pin versions in an app. Leave ranges in a library.",
      ],
      mistakes: [
        "pip install into the system Python instead of a virtual environment.",
        "Committing no lockfile, so two machines resolve different versions.",
      ],
      sources: [
        ["Python: packaging guide", "https://packaging.python.org/en/latest/"],
        ["pyproject.toml spec", "https://packaging.python.org/en/latest/specifications/pyproject-toml/"],
      ],
    },
    {
      slug: "environments",
      title: "Virtual environments and Python versions",
      group: "Environment",
      depth: "standard",
      covers: ["virtualenv", "pyenv", "uv"],
      summary: "A separate folder of packages per project, and a way to switch the Python version itself.",
      why: "Two projects needing different versions of the same library is normal. Environments are how that works.",
      ideas: [
        "python -m venv .venv creates one. Activate it, then pip install goes inside it.",
        "pyenv installs and switches Python versions per project.",
        "uv is the newer, very fast tool that replaces venv, pip and pip-tools together.",
        "Never commit .venv. Recreate it from the lockfile.",
      ],
      code: `python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt`,
      language: "bash",
      mistakes: ["Forgetting to activate the environment, then installing into the global Python."],
      sources: [
        ["Python: venv", "https://docs.python.org/3/library/venv.html"],
        ["uv docs", "https://docs.astral.sh/uv/"],
      ],
    },
    {
      slug: "testing",
      title: "Testing Python",
      group: "Environment",
      depth: "core",
      covers: ["Testing", "pytest", "unittest / pyUnit", "doctest", "tox"],
      summary: "pytest runs small functions that call your code and check the result.",
      why: "Python changes quickly and refactors are common. Tests are what make a refactor safe.",
      ideas: [
        "A test is a function named test_*. Assert what you expect.",
        "pytest.raises checks that an error is raised.",
        "fixtures set up shared state, and yield to clean up after.",
        "doctest runs the examples in your docstrings, so docs cannot rot silently.",
        "tox runs the suite across several Python versions.",
      ],
      code: `import pytest
from app.pricing import total

def test_total_applies_discount():
    assert total([10, 20], discount=0.5) == 15

def test_negative_price_is_rejected():
    with pytest.raises(ValueError):
        total([-1])`,
      language: "python",
      mistakes: [
        "Testing private functions instead of behaviour.",
        "Tests that depend on the order they run in.",
      ],
      sources: [
        ["pytest docs", "https://docs.pytest.org/en/stable/"],
        ["Python: unittest", "https://docs.python.org/3/library/unittest.html"],
      ],
    },
    {
      slug: "docs",
      title: "Docs and the standard library",
      group: "Environment",
      depth: "brief",
      covers: ["Sphinx", "Common Packages"],
      summary: "Docstrings for the code, Sphinx for the site, and the standard library for most everyday jobs.",
      why: "A docstring on a public function is read far more often than a README section.",
      ideas: [
        "A triple-quoted string at the top of a function is its docstring.",
        "Sphinx builds HTML docs from docstrings and Markdown.",
        "The packages you will install most: requests, httpx, pandas, numpy, pydantic, sqlalchemy.",
      ],
      mistakes: ["Writing a docstring that repeats the function name instead of explaining why it exists."],
      sources: [["Sphinx docs", "https://www.sphinx-doc.org/en/master/"]],
    },
    {
      slug: "concurrency",
      title: "Concurrency: threads, processes and async",
      group: "Runtime",
      depth: "core",
      covers: ["Concurrency", "GIL", "Threading", "Multiprocessing", "Asynchrony"],
      summary: "Three ways to do more than one thing at a time, and the reason Python has three.",
      why: "Every slow script eventually meets this, and picking the wrong one makes it slower.",
      ideas: [
        "The GIL means one thread runs Python bytecode at a time. Threads help with waiting, not with computing.",
        "Threads are right for I/O: network calls, disk, databases.",
        "Multiprocessing skips the GIL by using separate processes. Right for CPU-heavy work.",
        "asyncio runs many I/O tasks on one thread with async/await. Great for thousands of connections.",
        "Pick by the bottleneck: waiting (threads or async) or computing (processes).",
      ],
      example:
        "Fetching 100 URLs: async or a thread pool takes about as long as the slowest one. A plain loop takes the sum of all 100.",
      mistakes: [
        "Using threads for CPU work and getting no speedup.",
        "Mixing blocking calls into async code, which freezes the whole event loop.",
      ],
      sources: [
        ["Python: asyncio", "https://docs.python.org/3/library/asyncio.html"],
        ["Python: threading", "https://docs.python.org/3/library/threading.html"],
      ],
      diagram: d.compare("Waiting versus computing", "Waiting on I/O", ["Threads or asyncio", "GIL is released while waiting", "100 requests overlap"], "Computing", ["multiprocessing", "One process per core", "Real parallel CPU"]),
    },
    {
      slug: "web-frameworks",
      title: "Python web frameworks",
      group: "Runtime",
      depth: "standard",
      covers: ["Learn a Framework", "Pyramid", "Tornado", "Sanic", "gevent", "aiohttp"],
      summary: "Libraries that turn a request into a function call and a response, with routing, parsing and sessions handled.",
      why: "Nobody writes a web server from sockets in production. The framework choice shapes the project.",
      ideas: [
        "Django is batteries included: ORM, admin, auth, forms. Great for a full product.",
        "Flask is a small core with extensions. Great when you want to choose the pieces.",
        "FastAPI is typed and async, with automatic docs. Great for APIs.",
        "Tornado, Sanic and aiohttp are async-first, older or smaller options.",
        "gevent and eventlet patch the standard library to be cooperative. Mostly legacy now.",
      ],
      mistakes: ["Choosing a framework before knowing whether you need an admin, auth and an ORM."],
      sources: [["Python: web frameworks", "https://docs.python.org/3/howto/webservers.html"]],
      diagram: d.compare("Django versus Flask versus FastAPI", "Django", ["ORM, admin, auth included", "Opinionated structure", "Best for full products"], "Flask / FastAPI", ["Small core", "You pick the database layer", "FastAPI adds types and docs"]),
    },
    {
      slug: "flask",
      title: "Flask",
      group: "Runtime",
      depth: "standard",
      covers: ["Flask"],
      summary: "A small web framework: a route decorator, a request object, and a response.",
      why: "It is the fastest way to understand how a web framework works, because there is so little of it.",
      ideas: [
        "@app.route(\"/notes\") maps a URL to a function.",
        "request holds the query string, form and JSON. jsonify returns JSON.",
        "Blueprints group routes into modules.",
        "It has no ORM. Pair it with SQLAlchemy.",
      ],
      code: `from flask import Flask, jsonify

app = Flask(__name__)

@app.get("/api/health")
def health():
    return jsonify(status="ok")`,
      language: "python",
      mistakes: ["Using the development server in production. It is single-threaded and says so on every start."],
      sources: [["Flask docs", "https://flask.palletsprojects.com/en/stable/"]],
    },
    {
      slug: "django",
      title: "Django",
      group: "Runtime",
      depth: "standard",
      covers: ["Django"],
      summary: "A full framework with an ORM, migrations, an admin site and auth, all decided for you.",
      why: "It is how a lot of the web's content sites are built, and the admin alone saves weeks.",
      ideas: [
        "Models are classes that become tables. Migrations follow from the models.",
        "The admin site gives you a working back office for free.",
        "Views return responses. Templates render HTML.",
        "Settings live in one module, read from environment variables in production.",
      ],
      mistakes: [
        "Putting logic in views that belongs in a model method or a service.",
        "Running with DEBUG=True in production, which leaks settings on an error page.",
      ],
      sources: [["Django docs", "https://docs.djangoproject.com/en/stable/"]],
    },
    {
      slug: "fastapi",
      title: "FastAPI",
      group: "Runtime",
      depth: "core",
      covers: ["Fast API"],
      summary: "An async API framework where type hints become validation, serialisation and interactive docs.",
      why: "It is the fastest way to a typed, documented JSON API in Python, and it is very popular for AI services.",
      ideas: [
        "A path operation is a function with typed parameters. FastAPI validates them for you.",
        "Pydantic models describe the request and response bodies.",
        "/docs gives you a working Swagger UI from the types.",
        "Use async def for I/O. A blocking call inside async def stalls every request.",
        "Dependencies (Depends) share auth, database sessions and config.",
      ],
      code: `from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class Note(BaseModel):
    text: str

@app.post("/notes")
async def create_note(note: Note) -> Note:
    return note`,
      language: "python",
      mistakes: [
        "Calling a synchronous database driver inside async def, which blocks the event loop.",
        "Returning ORM objects the response model cannot serialise.",
      ],
      sources: [["FastAPI docs", "https://fastapi.tiangolo.com/"]],
      diagram: d.flow("A FastAPI request", ["Request arrives", "Body parsed into a Pydantic model", "Dependencies run (auth, db)", "Handler runs", "Response model validates output", "JSON returned"]),
    },
    {
      slug: "dashboards",
      title: "Dashboards with Plotly Dash",
      group: "Runtime",
      depth: "brief",
      covers: ["Plotly Dash"],
      summary: "A Python framework for interactive charts and dashboards, without writing JavaScript.",
      why: "It is the shortest path from a dataframe to a dashboard someone else can click.",
      ideas: [
        "Layout is a tree of components. Callbacks wire an input to an output.",
        "Plotly figures are interactive by default: zoom, hover, legend toggles.",
        "For anything public and static, export the chart instead of hosting a Dash app.",
      ],
      mistakes: ["Rebuilding a whole figure on every hover, so the dashboard feels broken."],
      sources: [["Dash docs", "https://dash.plotly.com/"]],
    },
  ],
});
