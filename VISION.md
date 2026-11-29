# duplex: vision and requirements

> **Status: nothing is built yet.** This document says what duplex is to become. It decides
> no architecture.

## Vision

One place to see everything that comes into my life, understand it, and act on it. The only
place I need to look.

duplex takes in every personal data stream it can reach. Mail comes first; text messages,
WhatsApp and streams that are not communication at all (calendars, bank transactions,
documents) follow as each is built. It keeps all of it as one dataset that can be queried.
Models read that dataset and organize it into the things it is about: the airline's
confirmation, the hotel's receipt and the group chat that planned the weekend become one
trip. Everything is shown, each kind of thing in a view made for it, on a phone as well as
on a desktop. What I would do in a source's own app I do here. A new source, a new kind of
data, a new type of card or a new model is added by plugging it in.

## Principles

1. **Everything comes in, and everything can be seen.** No model decides whether something
   is stored or whether it is visible.
2. **One dataset.** Whatever the source, it lands in one store with one way to ask
   questions of it.
3. **The only place I look.** Reading and organizing happen in duplex, so duplex's own
   state is the one that counts. It does not chase the state of other apps.
4. **Models propose, the user decides.** Understanding is a layer over the data. It can be
   wrong, corrected, run again and replaced without touching what was taken in.
5. **Missing is better than wrong.** When duplex is not sure, it leaves a gap and shows it
   as a gap. Nothing already understood is rewritten unless the user asks.
6. **Every change is recorded and can be undone.** Nothing is overwritten. The dataset keeps
   its whole history: what changed, who changed it and when.
7. **Only the user acts.** Nothing is sent or changed in a source except by an explicit user
   action.
8. **No model is built in.** Any model can do a job, local or cloud, and can be swapped for
   another. duplex keeps the numbers that say which one should.
9. **Mine.** It runs on the user's hardware, for one user, and data leaves only by the
   user's choice.

## Terms

| Term | Meaning |
|---|---|
| Source | An external service or data stream: a mail provider, WhatsApp, a bank, a calendar service. |
| Account | One login at a source: one mailbox, one phone number. A source can have several. |
| Connector | The process that owns one source. It holds the source's credentials, reports what is in it and carries out actions on it. |
| Entry | One thing a source reports: a message, a reaction, a transaction, a calendar event, a document. |
| Kind | What an entry is. The kind decides an entry's fields, the view it opens in and the actions it supports. Mail and chat are kinds; so are transaction and calendar event. |
| Field | A named value on an entry, stated by its source and read by code. A kind defines which fields its entries have. |
| Thread | The source's own grouping of entries: an email thread, a chat. |
| Handle | An address an entry is from or to: an email address, a phone number, a user id on a chat service. |
| Contact | A person or organization the user deals with, across all of its handles. |
| Card | One thing in the user's life that entries are about: a trip, a purchase, a bill. A card has a type, attributes and a link to every entry it was built from. |
| Attribute | A named value on a card, concluded by the card from its entries. A card type defines which attributes its cards have. |
| Flag | A model's judgment of what one entry is to the user: from a person, a receipt, a promotion, a sign-in code. An entry can have several. Flags are kept beside the entry, not in it, and are used to filter, never to hide. |
| Understanding | Everything duplex concludes from entries, as opposed to what a source states: flags, cards and their attributes, and which handles are one contact. Models produce it, it can be wrong, and the user's corrections override it. |
| Role | A job done by a model, such as flagging what an entry is, filling a card's attributes or gathering entries into a card. |
| Configuration | A model together with its instructions and parameters. One configuration is assigned to each role, and it is the unit that is recorded, scored and compared. |
| Action | Something the user asks duplex to do: send, react, mark read, archive, delete. |
| Version | The definition of a kind or a card type at one point in its life: the fields or attributes it has. Versions are numbered. An entry or card is made under one version and stays on it until the user upgrades it. |
| Upgrade | Moving one entry or card from the version it was made under to the newest. An upgraded entry has its original form read again by code; an upgraded card understands its entries again. Only the user starts one. |
| Patch | One recorded step that changes the dataset: everything it changed, from what to what, by whom (the user, a connector or a model) and when. |
| Dataset | Everything duplex keeps: entries, contacts, cards and flags, the user's corrections, and the patches that record every change. |

## Requirements

### Taking in

- **Any stream.** Any personal data stream can be a source. Mail is the first. Every other
  source is added when its turn comes.
- **Live or imported.** A source is either a service a connector stays connected to or an
  export brought in once (a bank statement, a chat export). Both produce the same entries.
- **Everything, whole.** Every entry a source provides is stored, with its attachments and
  media, whatever any model thinks of it. The source's original form is kept beside the
  parsed one, so an entry can be parsed again when duplex learns to read more of it.
- **How far back is decided per source.** How far back a source reaches is settled source
  by source. One brings in everything it holds; another starts from the day it is
  connected, because what came before cannot be had or is not worth having.
- **Current.** New entries arrive without the user doing anything: within seconds for
  communication, at the source's own rhythm for the rest.
- **What others do later arrives too.** When someone edits, unsends or reacts to a message,
  that reaches duplex like any other entry.
- **Connectors report, they do not judge.** A connector says what an entry is and who it is
  from. It never decides what matters.
- **Entries are facts.** An entry's fields are what its source states outright: who sent
  it, to whom, when, a transaction's amount. They are read by code, the same way every
  time. No model writes to an entry.
- **Provenance.** Every entry records the source and account it came from and when.
- **Sources are independent.** A source that is offline, broken or absent affects only
  itself.

### The dataset

- **One store.** Entries of every kind, contacts, cards and the user's corrections live in
  one dataset with one documented schema.
- **Typed fields.** Each kind has its own fields (a mail message has recipients and a
  subject, a transaction has an amount and a merchant). They can be filtered and sorted on,
  not only searched as text.
- **Search.** One search bar finds anything. It is a fuzzy search across entries of every
  kind, attachments, contacts and cards, narrowed by filters on their fields and
  attributes: source, kind, contact, date.
- **Structured queries.** The fields of every kind and the attributes of every card type
  are held so that they can be queried with a structured language such as SQL: counted,
  totalled and grouped, as in what I spent on travel this year. Search comes first;
  structured queries follow it.
- **Contacts.** One person or organization is one contact, however many handles and sources
  they reach the user through. duplex proposes which handles belong together; the user
  confirms, merges and splits.
- **Own dates.** Something with a date of its own (a flight, a due date, an appointment) is
  found by that date, not by when the message about it arrived.
- **Traceable.** Every derived fact (a card, an attribute, a flag, a merge) leads back to
  the entries it came from and to who decided it: the user, or a model and which one.
- **Open.** The user can read the dataset with their own tools and export all of it.
- **Sized for a lifetime.** The dataset holds decades of one person's data and stays fast at
  that size.

### Versions and history

- **Kinds and card types have versions.** When the fields of a kind or the attributes of a
  card type change, that is a new numbered version. Every entry and every card records the
  version it was made under. A new model or new instructions is not a new version: a
  version says what is looked for, a configuration how.
- **Names and meanings never change.** A version can add fields or attributes and remove
  them. It never renames one or changes what it means, so a name means the same thing in
  every version that has it, and a query over it covers exactly those versions.
- **Display names are separate.** The interface shows each field and attribute under a
  display name. Changing a display name changes it everywhere in the interface and nothing
  in the data, and is not a new version.
- **Old versions keep working.** An entry or card on an older version stays valid. It is
  shown, searched, counted and acted on like any other, by the fields or attributes it has.
  It does not show ones that came later, and it says that it can be upgraded.
- **A card understands its entries under its own version.** A card looks for the attributes
  its own version has, and no others, in entries of any version. It keeps itself current as
  new entries join it, without moving to a newer version.
- **Upgrading is the user's choice.** Nothing moves to a new version on its own. The user
  upgrades one entry or one card at a time. An upgraded card understands its entries again
  under the newest version. An upgraded entry has its original form read again by code;
  what the original form does not hold stays missing.
- **An upgrade never changes which entries a card holds.** The card understands the
  entries it already holds under the newest version. It does not look for more.
- **An entry upgrade is checked.** It fills the new fields and leaves the existing ones
  as they were. Any existing value it would alter is shown to the user before it is applied.
- **Gaps are shown as gaps.** A field or attribute that was never looked for is distinct
  from one that was looked for and not found. A list, a count, a total or any value
  computed from several entries or cards says what it left out for lacking one.
- **Every change is a patch.** Whatever changes the dataset is recorded as a patch: what it
  changed, from what to what, by whom (the user, a connector, or a model and its
  configuration) and when. Everything one step changes is one patch.
- **Nothing is overwritten.** A patch adds to the history. The earlier state stays and can
  be looked at, and the dataset can be seen as it stood at an earlier time.
- **Any patch can be undone.** Undoing a patch made by a model never discards what the user
  did afterwards. What has left duplex cannot be undone: a sent message stays sent.

### Understanding

- **A card reads its entries.** A card fills its attributes from what its entries say (a
  receipt's total, a booking's dates, a tracking number), read by a model and traced back
  to the entry. Nothing a model reads is written to the entry itself.
- **Gathered into cards.** Entries about the same thing are gathered into one card. A card
  draws on any source and any kind: a trip holds the airline's and the hotel's emails, the
  chat that planned it, the charges on the card and the calendar events.
- **An entry is put on a card when it arrives.** Each new entry is judged once, when it
  arrives: it joins an existing card, starts a new one, or neither. The rule for what
  belongs on a card is part of the instructions, not of the version, and applies forward.
- **Cards within cards.** A trip has its flights and its stay; a purchase has its shipment.
- **Flagged.** Each entry is flagged with what it is to the user: from a person, a receipt,
  a promotion, a newsletter, a sign-in code. Views filter on the flags. A flag never
  removes an entry.
- **Attention.** duplex says what is waiting on the user: a message that needs a reply, a
  bill coming due, a trip coming up.
- **Correctable.** The user can change anything a model decided: an attribute, a flag,
  which card an entry is on, whether two cards are one, whether a card should exist. A
  correction is never overwritten by a model or an upgrade.
- **Unsure means empty.** A model that is not sure leaves an attribute empty or an entry off
  a card. It does not guess.
- **Changes apply forward.** A new model, new instructions or a new version of a kind or a
  card type applies to what is taken in from then on. Nothing already there changes on its
  own.
- **Understanding again is the user's choice.** The user can have one card understand its
  entries again. The result is a patch shown against what is there now, which the user
  applies or discards.
- **Never in the way.** Storing and showing an entry never waits on a model. When a model is
  unavailable, entries keep arriving and are understood when it returns.

### Views

- **One place.** One interface shows everything from every source. Nothing needs a model's
  approval to be seen.
- **A view per kind.** Each kind opens in a view made for it. Mail: a thread view with
  quoted text folded, original formatting and recipients. Chat: a timeline with reactions,
  replies and read state.
- **Across sources.** A kind's view spans every source and account of that kind: all mail
  accounts together, every chat service in one list, narrowable to one.
- **Cards on top.** Cards are a layer over the entries. An entry shows the cards it is on. A
  card shows every entry it holds, each opening in the view of its own kind.
- **By contact.** Everything exchanged with one contact, across sources, in one place.
- **Upcoming.** What lies ahead, by its own date.
- **Live.** A new entry shows up within seconds, without a reload.
- **Phone and desktop.** duplex is an installable web app. On a phone it behaves as a native
  app does: laid out for touch and a small screen, opened from the home screen, and
  notifying the user of what is new.
- **One design language.** The whole interface follows one design language, defined before
  any view is built.

### Acting

- **Full client.** For communication, duplex does what the source's own app does: start a
  conversation, reply, reply to all, forward, react, edit, unsend, open and send
  attachments, mark read and unread, archive, delete, star, mute. Daily use does not require
  opening the other app.
- **What others see goes through the source.** A send, a reply, a forward, a reaction, an
  edit or an unsend is carried out by the connector that owns the source and reaches the
  other side as if it had been done in the source's own app.
- **Organizing is duplex's own.** Read, archived, deleted, starred and muted are states
  duplex keeps, and they hold in duplex whatever the source says. Something the user deletes
  no longer appears anywhere in duplex except its history, from which it can be restored.
  duplex does not have to carry these states back to the source or follow what the user
  does in the source's own app.
- **Actions by kind and source.** A kind defines the actions that make sense for it. A
  source declares which of them it can carry out. The interface offers exactly those. Some
  kinds have none.
- **Only the user.** Every action starts from an explicit user action in the interface. No
  model, and no connector on its own, sends anything or changes anything in a source.
- **At most once.** An action that may have reached the source is never retried
  automatically. An unknown outcome is shown to the user, who decides.
- **Nothing leaves later.** While a source is offline, nothing can be sent through it.
  Nothing waits in a queue to go out hours afterwards.

### Models

- **Roles with contracts.** Each job a model does is a role with a fixed contract: what it
  is given and the shape of what it returns. duplex depends on the contract, never on a
  particular model.
- **Any model.** Any model that fulfils a role's contract can be assigned to it, local or
  cloud, role by role, by changing a setting.
- **Configurations.** What is assigned, recorded and compared is a configuration: a model
  together with its instructions and parameters. A configuration never changes: a different
  model, different instructions or a different parameter is a new configuration.
- **Every run recorded.** A model run records its configuration, duration, cost and result.
- **Scored against the user.** The user's corrections are the answer key. Each configuration
  has running numbers per role: how often it agreed with the user, how fast, at what cost.
- **Experiments.** A candidate configuration can be run on the same entries as the current
  one, over stored entries or beside it on new ones, and the two compared side by side. An
  experiment changes nothing the user sees and touches no source. Promoting the candidate
  means assigning it to the role.
- **The user chooses what a cloud model sees.** For each model outside the user's network,
  the user chooses which sources and kinds it may be given. The default is none.
- **Models only read.** A model is given entries and returns an answer. It has no access to
  credentials, connectors or actions.

### Extension

Four things can be added. Two are strict: a source of an existing kind is only a connector,
and a model is only a configuration. A kind or a card type is a contained piece of work that
does not mean reworking what is already there. The general shape of a kind is settled when
the second kind is built, not before.

- **A source of an existing kind** (another mail provider, another chat service): a
  connector and nothing else. It gets that kind's views, actions, search and understanding
  as they are.
- **A kind** (transactions, calendar events): its fields, its view, its actions and how it
  reads to a model. Every source of that kind is then only a connector.
- **A card type** (a subscription, a warranty): its attributes, what belongs on it and its
  view. It applies from then on.
- **A model**: a configuration.
- **One connector contract.** Connectors talk to duplex only through one documented,
  versioned contract, in any language, and share no code or storage with the rest of duplex.
  A source's credentials never leave its connector.
- **Proven by test.** The contract comes with a conformance suite that a new connector runs
  against, and a demo source that exercises every kind without a real account.

### Operation

- **Self-hosted, single user.** duplex runs on the user's hardware behind the user's own
  authenticating proxy. No sign-in of its own, no telemetry.
- **What leaves.** Data leaves the user's network only as an action the user took or as
  input to a model the user allowed. Showing an entry never contacts a third party unless
  the user asks: remote content in mail stays blocked.
- **Honest state.** The interface always says what is not working or is behind: a source
  offline, a model unreachable, entries waiting to be understood, an action whose outcome is
  unknown.
- **Restorable.** The dataset is backed up and restored as one unit.

## Not goals

- More than one user, in-app login, or a hosted service.
- A model that acts on its own, or that prepares an action for the user to approve.
- Keeping a source's own app in step with duplex. What the user reads, archives or deletes
  here need not change there, and the other way round.
- Replacing a source. Mail stays at its provider and chats stay in their service.
