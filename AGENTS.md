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
- **The description is the commit message.** Pull requests are squash merged. The title and
  description are written as the commit message they become: what changed and why. Anything
  addressed to the reviewer goes in the conversation, not in the description.
- **Plain names.** Requirements, rules, decisions and sections get short names that explain
  themselves, never codes such as `IN-4` or `R3`.
- **New terms are proposed, not slipped in.** Use the terms `VISION.md` defines, with the
  meaning it gives them. When a new term is needed, say so outright: name it, say what it
  means and why the existing terms do not cover it, and let the user decide. Never introduce
  one in passing, whether in conversation, code, interface copy or documentation. An agreed
  term is added to the table in `VISION.md`.
- **Loose terms are called out.** When the user uses a defined term for something else, or
  another word for something that has a term, say so at the time and name the term meant.
- **Agent instructions live in `AGENTS.md` only.** Do not add `CLAUDE.md` files; their
  presence stops this file from loading.
