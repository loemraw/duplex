# duplex: vision and requirements

> Nothing is built yet. This document says what duplex is to become. It decides no
> architecture.

## Vision

One place to see everything that comes into my life, understand it, and act on it. The only
place I need to look.

duplex takes in every personal data stream it can reach. Mail comes first; text messages,
WhatsApp and streams that are not communication at all (calendars, bank transactions,
documents) follow as each is built. It keeps all of it as one dataset that can be queried.
Models read that dataset and organize it into the things it is about: the airline's
confirmation, the hotel's receipt and the group chat that planned the weekend become one
trip. Everything is shown, each type of entry in a view made for it, on a phone as well as
on a desktop. What I would do in a source's own app I do here. A new source, a new entry
type, a new card type or a new model is added by plugging it in.

## Principles

1. Everything comes in, and everything can be seen.
   - No model decides whether something is stored or whether it is visible.
2. There is one dataset.
   - Whatever the source, it lands in one store with one way to ask questions of it.
3. duplex is the only place I look.
   - Reading and organizing happen here, so duplex's own state is the one that counts.
   - It does not chase the state of other apps.
4. Models propose, the user decides.
   - Understanding is a layer over the data.
   - It can be wrong, corrected, redone and replaced without touching what was taken in.
5. Missing is better than wrong.
   - When duplex is not sure, it leaves a gap and shows it as a gap.
   - Nothing already understood is rewritten unless the user asks.
6. Every change is recorded.
   - Nothing is overwritten.
   - The dataset keeps what changed, who changed it and when.
   - A mistake is fixed going forward, with a new change.
7. Only the user acts.
   - Nothing is sent or changed in a source except by an explicit user action.
8. No model is built in.
   - Any model can do a job, local or cloud, and can be swapped for another.
   - A score against the user's corrections says which one should.
9. It is mine.
   - It runs on the user's hardware, for one user.
   - Data leaves only by the user's choice.

## Terms

| Term | Meaning |
|---|---|
| Source | An external service or data stream: a mail provider, WhatsApp, a bank, a calendar service. |
| Account | One login at a source: one mailbox, one phone number. A source can have several. |
| Connector | The process that owns one source. It holds the source's credentials, reports what is in it and carries out actions on it. |
| Entry | One thing a source reports: a message, a reaction, a transaction, a calendar event, a document. |
| Entry type | The definition of one sort of entry, such as mail or chat. It states the fields its entries have, the view they open in and the actions they support. Transaction and calendar event are entry types too. |
| Field | A named value on an entry, stated by its source and read by code. An entry type defines which fields its entries have. |
| Thread | The source's own grouping of entries: an email thread, a chat. |
| Handle | An address an entry is from or to: an email address, a phone number, a user id on a chat service. |
| Contact | A person or organization the user deals with, across all of its handles. |
| Card | One thing in the user's life that entries are about: a trip, a purchase, a bill. A card has a type, attributes and a link to every entry it was built from. |
| Card type | The definition of one sort of card, such as trip or flight. It states its attributes and what each means, which of them identify a card, and what belongs on such a card. It is written once, in plain language, for every model. |
| Attribute | A named value on a card, concluded by the card from its entries. A card type defines which attributes its cards have. |
| Flag | A yes-or-no judgment by a model about how one entry should be treated when it is shown: whether it is from a person, a promotion, a newsletter or a sign-in code, or needs a reply. A flag never says what an entry is about, which is a card's job. An entry can have several. Flags are kept beside the entry, not in it, and are used to filter, never to hide. |
| Understanding | Everything duplex concludes from entries, as opposed to what a source states: flags, cards and their attributes, and which handles are one contact. Models produce it, it can be wrong, and the user's corrections override it. |
| Role | One job a model does. A role either classifies or extracts. A classification role answers one question that has a fixed set of answers, with a probability for each, such as whether an entry is a promotion. An extraction role fills values from what entries say, such as one card type's attributes. |
| Model | A model as set up for use in duplex: the model itself, where it runs and its parameters. One model is assigned to each role. |
| Instruction addition | Extra instructions for one model on one role, to help that model where it needs it. It never changes what the card type or the flag states. |
| Snapshot | The dataset as it stood at one point in time, including which model was assigned to each role, the instruction additions, and the entry types, card types and flags as defined then. |
| Score | A measure of how well answers agree with the user's corrections, attached to the snapshot it was taken against. |
| Action | Something the user asks duplex to do: send, react, mark read, archive. |
| Version | An entry type or a card type as it stood at one point in its life. For an entry type that is its fields. For a card type it is its attributes, which of them identify a card, and what belongs on a card. Versions are numbered. An entry or card is made under one version and stays on it until the user upgrades it. |
| Upgrade | Moving one entry or card from the version it was made under to the newest. An upgraded entry has its original form read again by code; an upgraded card understands its entries again. Only the user starts one. |
| Patch | One recorded step that changes the dataset: everything it changed, from what to what, by whom (the user, a connector or a model) and when. |
| Dataset | Everything duplex keeps: entries, contacts, cards and flags, the user's corrections, the definitions and settings that shape understanding (entry types, card types, flags, models and instruction additions), and the patches that record every change. |

## Requirements

### Taking in

- Any personal data stream can be a source.
  - Mail is the first.
  - Every other source is added when its turn comes.
- A source is either a service a connector stays connected to or an export brought in once.
  - A bank statement and a chat export are exports.
  - Both produce the same entries.
- Every entry a source provides is stored, whatever any model thinks of it.
  - Its attachments and media are stored with it.
  - Its original form is kept beside the parsed one, so it can be read again when duplex
    learns to read more of it.
- How far back a source reaches is decided source by source.
  - One brings in everything it holds.
  - Another starts from the day it is connected.
- New entries arrive without the user doing anything.
  - Communication arrives within seconds.
  - Everything else arrives at the source's own rhythm.
- What others do to a message later reaches duplex like any other entry.
  - That covers an edit, an unsend and a reaction.
- A connector reports what an entry is and who it is from.
  - It never decides what matters.
- Entries are facts.
  - An entry's fields are what its source states outright.
  - They are read by code, the same way every time.
  - No model writes to an entry.
- Every entry records the source and account it came from and when.
- A source that is offline, broken or absent affects only itself.

### The dataset

- Everything lives in one dataset with one documented schema.
  - That covers entries of every type, contacts, cards and the user's corrections.
- Each entry type has its own fields.
  - A mail message has recipients and a subject; a transaction has an amount and a merchant.
  - Fields can be filtered and sorted on, not only searched as text.
- One search bar finds anything.
  - It is a fuzzy search across entries, attachments, contacts and cards.
  - Filters on fields and attributes narrow it.
- Fields and attributes can be queried with a structured language such as SQL.
  - They can be counted, totalled and grouped, as in what I spent on travel this year.
  - Search comes first; structured queries follow it.
  - The same value can sit on several cards, and it is up to the query not to count it
    twice.
- One person or organization is one contact, however many handles and sources they use.
  - duplex proposes which handles belong together.
  - The user confirms, merges and splits.
- Something with a date of its own is found by that date, not by when the message about it
  arrived.
  - A flight, a due date and an appointment have dates of their own.
- Every piece of understanding leads back to the entries it came from and to who decided it.
  - Who decided it is the user, or a model.
- The user can read the dataset with their own tools and export all of it.
- The dataset holds decades of one person's data and stays fast at that size.

### Versions and history

- Any change to an entry type or a card type is a new numbered version.
  - For a card type that covers its attributes, which of them identify a card, and what
    belongs on a card.
  - Every entry and card records the version it was made under.
  - A new model is not a new version, and neither is an instruction addition.
  - A version says what is looked for; a model does the looking.
- A version can add fields or attributes and remove them, but never rename one or change
  what it means.
  - A name therefore means the same thing in every version that has it.
  - A query over a field or attribute covers exactly the versions that have it.
- The interface shows each field and attribute under a display name.
  - Changing a display name changes it everywhere in the interface and nothing in the data.
  - It is not a new version.
- An entry or card on an older version stays valid.
  - It is shown, searched, counted and acted on by the fields or attributes it has.
  - It does not show ones that came later.
  - It says that it can be upgraded.
- A card understands its entries under its own version.
  - It looks for the attributes that version has, in entries of any version.
  - It takes a new entry only if its own version says the entry belongs.
  - It keeps itself current as new entries join it.
- Nothing moves to a new version on its own.
  - The user upgrades one entry or one card at a time.
- An upgraded card understands the entries it already holds under the newest version.
  - It does not look for more entries.
  - The result is a patch shown against what is there now, which the user applies or
    discards.
- An upgraded entry has its original form read again by code.
  - What the original form does not hold stays missing.
  - The upgrade fills the new fields and leaves the existing ones as they were.
  - Any existing value it would alter is shown to the user before it is applied.
- A field or attribute that was never looked for is distinct from one that was looked for
  and not found.
- A result computed over several entries or cards says how many of them it could not
  include.
  - A total of trip costs says how many trips have no cost.
  - A list filtered or sorted by an attribute shows the cards that lack it as not filled.
- Whatever changes the dataset is recorded as a patch.
  - A patch says what it changed, from what to what, by whom and when.
  - Everything one step changes is one patch.
- Nothing is overwritten.
  - What was there before stays in the history.
  - A snapshot shows the dataset as it stood at any earlier time.
- History is for looking back, not for going back.
  - Any earlier state of an entry or card can be seen, with the patches that changed it.
  - A mistake is fixed with a new patch, which can put things back as they were.
  - History itself is never rewound or rewritten.

### Understanding

- A card fills its attributes from what its entries say.
  - A receipt's total, a booking's dates and a tracking number are read this way.
  - A model does the reading, and each attribute is traced back to its entry.
- Entries about the same thing are gathered into one card, from any source and of any entry
  type.
  - A trip holds the airline's and the hotel's emails, the chat that planned it, the
    charges on the card and the calendar events.
- Entries and cards are many to many.
  - One entry can be on several cards, of different types or of the same type.
  - A round-trip confirmation is on two flight cards and on a purchase card.
- Each new entry is judged once, when it arrives, for each card type.
  - It can join existing cards, start new ones, or neither.
  - What belongs on a card is stated by its card type, as part of the version.
  - A new card is started under the newest version.
  - An existing card takes the entry only if its own version says it belongs.
- A card takes from an entry only what is about itself.
  - Two flight cards read the same confirmation and fill different values.
- A card type says which of its attributes identify a card.
  - A flight might be identified by its flight number and departure date, a purchase by its
    order number.
- An entry is read for every thing of a card type that it reports.
  - Each one joins the card it identifies, or starts a new card.
  - A round-trip confirmation yields two flights.
- An entry that does not identify its card is put on one only by a classification that is
  sure.
  - "Your flight tomorrow is delayed" names no flight number.
- Every card stands on its own.
  - A trip and its flights are separate cards that hold some of the same entries.
  - A card shows the other cards that share an entry with it.
- A flag says how an entry should be treated when it is shown, and a card says what it is
  about.
  - A flag is a yes-or-no judgment about one entry: from a person, a promotion, a
    newsletter, a sign-in code, needs a reply.
  - A flag has no values to keep and never spans entries.
  - Anything with values to keep, such as a receipt with its total, is a card type.
  - Views filter on flags, and a flag never removes an entry.
- duplex says what is waiting on the user.
  - A message that needs a reply is found by a flag.
  - A bill coming due and a trip coming up are found by the dates on their cards.
- The user can change anything a model decided.
  - That covers an attribute, a flag, which cards an entry is on, whether two cards are one
    and whether a card should exist.
  - Putting an entry on a card, or taking it off one, does not affect its other cards.
  - A correction is never overwritten by a model or an upgrade.
- A model that is not sure leaves an attribute empty or an entry off a card.
  - It does not guess.
- A new model or a new version applies to what is taken in from then on.
  - Nothing already there changes on its own.
- When a new entry joins a card, the card reads that entry.
  - What it read from its earlier entries stays as it was, unless the new entry says
    otherwise.
  - A card reads all its entries again only when the user asks it to, or upgrades it.
- The user can have one card understand its entries again.
  - The result is a patch shown against what is there now.
  - The user applies or discards it.
- Storing and showing an entry never waits on a model.
  - When a model is unavailable, entries keep arriving and are understood when it returns.

### Views

- One interface shows everything from every source.
  - Nothing needs a model's approval to be seen.
- Each entry type opens in a view made for it.
  - Mail gets a thread view with quoted text folded, original formatting and recipients.
  - Chat gets a timeline with reactions, replies and read state.
- An entry type's view spans every source and account that has entries of that type.
  - All mail accounts appear together.
  - The view can be narrowed to one.
- Cards are a layer over the entries.
  - An entry shows the cards it is on.
  - A card shows every entry it holds, each opening in the view of its own entry type.
- Everything exchanged with one contact, across sources, is in one place.
- What lies ahead is shown by its own date.
- A new entry shows up within seconds, without a reload.
- duplex is an installable web app that behaves on a phone as a native app does.
  - It is laid out for touch and a small screen.
  - It opens from the home screen.
  - It notifies the user of what is new.
- The whole interface follows one design language, defined before any view is built.

### Acting

- For communication, duplex does what the source's own app does.
  - Daily use does not require opening the other app.
  - It can start a conversation, reply, reply to all and forward.
  - It can react, edit, unsend, and open and send attachments.
  - It can mark read and unread, archive, star and mute.
- What others see goes through the source.
  - That covers a send, a reply, a forward, a reaction, an edit and an unsend.
  - The connector carries it out, and it reaches the other side as if done in the source's
    own app.
- Organizing is duplex's own.
  - Read, archived, starred and muted are states duplex keeps.
  - An entry's state is the same on every card it is on.
  - They hold in duplex whatever the source says.
  - duplex does not have to carry them back to the source or follow what the user does in
    the source's own app.
- An entry is never deleted.
  - It is a fact: it happened.
  - The user can archive an entry, which takes it out of the main view.
  - An archived entry is still found by search and stays on its cards.
- The interface offers exactly the actions that are possible.
  - An entry type defines the actions that make sense for it.
  - A source declares which of them it can carry out.
  - Some entry types have no actions.
- Every action starts from an explicit user action in the interface.
  - No model, and no connector on its own, sends anything or changes anything in a source.
- An action that may have reached the source is never retried automatically.
  - An unknown outcome is shown to the user, who decides.
- While a source is offline, nothing can be sent through it.
  - Nothing waits in a queue to go out later.

### Models

- Each job a model does is a role with a fixed contract.
  - The contract says what the model is given and the shape of what it returns.
  - duplex depends on the contract, never on a particular model.
  - Each flag has one role, and each version of a card type has several.
- A role either classifies or extracts.
  - A classification role answers one question that has a fixed set of answers, with a
    probability for each.
  - An extraction role fills values from what entries say.
  - Flagging an entry and deciding whether it belongs on a card are classification.
  - Reading out each thing an entry reports, and filling a card's attributes, are
    extraction.
- A question that can be asked as a classification is asked as one.
  - This keeps small, fast models usable for the jobs that run on every entry.
- A classification answer below the role's threshold counts as not sure.
  - An answer that is not sure sets no flag and puts no entry on a card.
- What is asked belongs to the card type or the flag, and how it is asked belongs to the
  model.
  - A card type states its attributes, what identifies a card and what belongs on it, once,
    for every model.
  - A flag states what it means, once, for every model.
  - Swapping a model changes no card type, and adding a card type changes no model.
- A model can be given extra instructions for one role.
  - This is an instruction addition, and it helps a model where it needs it.
  - A role belongs to one flag or to one version of a card type, so an addition never
    reaches another version.
  - A new version of a card type starts without additions.
  - It never changes what the card type or the flag states.
- Any model that fulfils a role's contract can be assigned to it by changing a setting.
  - The model can be local or cloud.
  - Each role has its own.
- The user's corrections are the answer key.
- A score measures answers against the answer key.
  - It says how often the answers agreed with the corrections, how long it took and what it
    cost, role by role.
  - A score can be taken for things as they are, or for an alternative such as another model
    or other instruction additions.
  - Taking a score changes nothing the user sees and touches no source.
- A score is attached to the snapshot it was taken against.
  - The snapshot shows which models were assigned and what the instruction additions were.
  - A score for an alternative also records what it changed from that snapshot.
- Comparing two scores shows what a change did.
  - Adopting an alternative is an ordinary change, made by the user.
- The user chooses what a model outside their network may be given.
  - The choice is by source and by entry type.
  - The default is nothing.
- A model is given entries and returns an answer.
  - It has no access to credentials, connectors or actions.

### Extension

Four things can be added: a source, an entry type, a card type and a model.

- A source of an existing entry type is a connector and nothing else.
  - Another mail provider is an example.
  - It gets that entry type's views, actions, search and understanding as they are.
- An entry type brings its fields, its view, its actions and how it reads to a model.
  - Transactions and calendar events are examples.
  - Every source of that entry type is then only a connector.
  - The general shape of an entry type is settled when the second one is built, not before.
- A card type brings its attributes, what belongs on it and its view.
  - A subscription and a warranty are examples.
  - It applies from then on.
- A model is added by setting it up, and changes no card type.
- Adding an entry type or a card type does not mean reworking what is already there.
- Card types, flags, models and instruction additions are written as files of plain data.
  - A change to one is made in its file and reviewed like code.
  - The files are loaded into the dataset, so each change is still a patch and a snapshot
    still shows it.
- Connectors talk to duplex only through one documented contract.
  - A connector can be written in any language.
  - It shares no code or storage with the rest of duplex.
  - A source's credentials never leave its connector.
- The contract comes with a conformance suite that a new connector runs against.
  - It also comes with a demo source that exercises every entry type without a real account.

### Operation

- duplex runs on the user's hardware behind the user's own authenticating proxy.
  - It has no sign-in of its own and no telemetry.
- Data leaves the user's network only as an action the user took or as input to a model the
  user allowed.
  - Showing an entry never contacts a third party unless the user asks.
  - Remote content in mail stays blocked.
- The interface always says what is not working or is behind.
  - Examples are a source offline, a model unreachable, entries waiting to be understood and
    an action whose outcome is unknown.
- The dataset is backed up and restored as one unit.
