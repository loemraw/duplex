# duplex

One place to see everything that comes into one person's life, understand it, and act on it.
Self-hosted, single user.

`VISION.md` says what duplex is to become and defines its terms. Read it before designing or
building anything. `TODO.md` lists ideas set aside for later.

This file holds only what an agent must know and could not find in the code or in
`VISION.md`. Add to it rarely.

## Working agreements

- **Everything arrives as a pull request.** The agent pushes a branch and opens a pull
  request on GitHub. The user reviews and merges it. Nothing is committed to `main`
  directly, and the agent never merges.
- **One topic per pull request.**
- **Brief enough to review quickly.** There is no line limit: size a pull request by how
  long it takes to review. Work too large for one is split into a sequence, each complete
  on its own.
- **Plain names.** Requirements, rules, decisions and sections get short names that explain
  themselves, never codes such as `IN-4` or `R3`.
- **Fixed terms.** Use the terms `VISION.md` defines, with the meaning it gives them. Do not
  coin others, or umbrella terms for groups of them, in code, interface copy or
  documentation.
- **Agent instructions live in `AGENTS.md` only.** Do not add `CLAUDE.md` files; their
  presence stops this file from loading.
