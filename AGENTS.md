# duplex

One place to see everything that comes into one person's life, understand it, and act on it.
Self-hosted, single user.

`VISION.md` says what duplex is to become and defines its terms. Read it before designing or
building anything. `TODO.md` lists ideas set aside for later.

This file holds only what an agent must know and could not find in the code or in
`VISION.md`. Add to it rarely.

## Working agreements

- All work arrives as a pull request.
  - The agent pushes a branch and opens the pull request on GitHub.
  - The user reviews and merges it.
  - Nothing is committed to `main` directly, and the agent never merges.
- A pull request covers one topic.
- A pull request is brief enough to review quickly.
  - There is no line limit.
  - Work too large for one is split into a sequence, each complete on its own.
- Pull requests are squash merged.
  - The title and description are written as the commit message they become: what changed
    and why.
  - Anything addressed to the reviewer goes in the conversation, not in the description.
  - A change asked for in review is added as a new commit. The branch is not amended or
    force-pushed.
- The repository is public.
  - Nothing personal goes into a commit, a test fixture or a pull request: no real messages,
    addresses, names or credentials.
  - Test data is invented.
- `VISION.md` changes only with the user's agreement.
  - Propose the change and its wording first, and write it in once the user agrees.
  - A change to the vision is its own pull request.
- Agent instructions live in `AGENTS.md` only.
  - Do not add `CLAUDE.md` files; their presence stops this file from loading.

## Writing

- Refer to requirements, rules and decisions in plain words, never by codes such as `IN-4`
  or `R3`.
- A bullet is one short statement, read in full.
  - It does not start with a bold label.
  - Detail that a bullet needs goes in sub-bullets under it.
- State what duplex is to do. Do not list what it is not to do.
- Use the terms `VISION.md` defines, with the meaning it gives them.
- A new term is proposed outright, never introduced in passing.
  - Name it, say what it means and why the existing terms do not cover it, and let the user
    decide.
  - An agreed term is added to the table in `VISION.md`.
- When the user uses a term loosely, say so at the time and name the term meant.
  - Loosely means a defined term used for something else, or another word used for something
    that has a term.
