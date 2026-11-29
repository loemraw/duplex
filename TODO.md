# TODO

Ideas to build later, in no order. `VISION.md` says what duplex is to become.

- Add text messages as a source.
  - That means iMessage and SMS.
- Add WhatsApp as a source.
- Answer questions typed in plain language.
  - A model turns a typed question, such as "how much did I spend on flights this year?",
    into a structured query.
  - This builds on structured queries.
- Upgrade many entries or cards at once.
  - This includes having many cards understand their entries again.
  - It needs an interface for reviewing the patch.
  - Taking one back is a new patch that reverses what it did.
- Search stored entries for a new card type.
  - This is a bulk upgrade.
- Look for more entries for one card.
  - Search stored entries for ones that belong on it but were never put there.
  - Show the result as a patch to apply or discard.
- Define related cards as two cards that share an entry.
  - Make it easy to query across related cards, such as the flights of a trip.
- Let the user hide an entry.
  - A hidden entry is left out of views and search unless hidden entries are asked for.
  - It is still never deleted.
- Carry instruction additions forward when a card type gets a new version.
  - For now a new version starts without them, so each one is thought through again.
- Edit card types, flags, models and instruction additions inside duplex.
  - For now they are files, and an editor would write the same data.
- Let the user limit what a model outside their network may be given.
  - The limit would be by source and by entry type.
- Let a model prepare an action for the user to approve.
  - A drafted reply is an example.
  - This is set aside for now.
