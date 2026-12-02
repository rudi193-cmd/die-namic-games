# For willow: the `first` job is the slowest job on any pull request that adds an add-on

Written up on 2026-12-02 from what willow #406 showed, and filed the same
day on the owner's word as willow #407. Laid out as willow's "Something is
wrong" form asks. Kept as what was sent.

**Title:** `first` runs for 36 minutes on a pull request that adds an add-on, longer than every job it is meant to come before

## Which part

`.github/workflows/ci.yml`, the `first` job, and `adapters/stdlib/test-impact`

## What you ran, and what it did

Pull request #406 adds two add-ons. On both of its commits `first` was the
last job standing:

```text
commit   first                                     the slowest other job
d89ac46  cancelled after 35 min (by the next push)  tests (3.14), about 32 min
d16b264  passed after 36 min                        tests (3.14), 31 min, passed
```

On the pull requests before it, `first` took what its comment promises:

```text
45917a4  52 s
281c024  29 s
5b7e8c3  52 s
18568c4  5 min 45 s
```

The step it sits on the whole time is the one that runs the plan:

```text
python adapters/stdlib/test-impact/impact.py run --base "$BASE"
```

`impact.py plan --base origin/main` on #406 says why. Adding an add-on adds
one row to COMMANDS in `adapters/stdlib/ci/test_contract.py`, and the plan
reads that file's change as reaching all of this, run one after another on
one machine:

```text
 4-7.  tests:adapters: test_contract.py narrowed to ci, to each new add-on, to readme
 8-11. tests:adapters: the 37 reached test files, in 4 parts
 12.   tests:adapters: test_contract.py, whole (it changed)
 13.   tests:docs
 14.   tests:strip: 37 reached test file(s), in a copy without GitHub
 15-17. demo:want-finders, deps:forge, deps:forge@floor
 18-19. mutants for each new add-on
```

Run by hand on the same change before the pull request was opened, step 14
alone took 12 min 30 s.

## What you expected

The job's own comment: "a failure shows in a minute or two instead of at the
end." For a change that reaches this much it is the end: every other job has
passed before it finishes, so it can report nothing they have not, and the
pull request shows a check still running for no reason a reader can see.

Every pull request that adds an add-on touches that one file, so every one
of them will do this.

## What might fix it

Three ways, none of them tried:

1. **A limit on the job.** `timeout-minutes` on `first`, near what it is
   for. It has none, so GitHub's six hours is its limit now. This stops the
   wait and loses nothing, since the jobs below run every gate.
2. **Stand down when the plan is wide.** The job already stops when
   test-impact "couldn't place this change" and says so in the summary. A
   plan past some size (a count of gates, or `test_contract.py, whole` being
   in it) could be treated the same way.
3. **Read a new COMMANDS row as the add-on's own.** A change to
   `test_contract.py` that only adds or changes rows of COMMANDS reaches the
   add-ons those rows name, which steps 5 and 6 of the plan above already
   run narrowed. Steps 8 to 12 and 14 are the cost of reading it as a change
   to the contract itself.

## What isn't known

- How long `first` would have run on #406's first commit if left: it was
  cancelled at 35 minutes. On the second it ran 36 minutes and passed, five
  minutes after the last of the other jobs.
- Whether an add-on pull request before #406 showed this. The four timings
  above are the last four that completed; what each of them changed wasn't
  looked at.
