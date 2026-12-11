# play-trail

A wagon trip west on the record: supplies, rivers, hunts and sickness from a seeded stream, every day kept, played again to check.

A willow add-on, and it stays in willow: Die-Namic plays it there, pinned by its files' hashes ([../../willow.pin.json](../../willow.pin.json)). Its card, with everything it does and refuses: [play-trail in willow](https://github.com/willow-memory/Willow/tree/c2f811dbc2a56a52b1cfb4404ffc71d058de7371/adapters/stdlib/play-trail).

## Playing it

```
python games/play.py play-trail --table DIR play --moves buy/oxen=4+food=900+ammo=100+parts=3+medicine=3,go,go,hunt
python games/play.py play-trail --table DIR play --seed "my road" --moves ...
python games/play.py play-trail --table DIR check
```

On a box laid by `box/open_table.py`, `--table DIR` plays on its record.

Five in the party, $800, 2000 miles and snow on 1 December. `buy/...` at Independence or a fort, `go/<pace>/<rations>` to travel, `rest`, `hunt`, and at a river `ford`, `ferry` or `wait`. The game is one row on the record, through the kernel, and `check` plays every game on it again from its own seed.

## Where it came from

The idea of the trip is a classroom game of the 1970s; the rules and every number are written fresh in willow. No package was built on: none runs without a model server and a ledger, or carries a licence an Apache-2.0 project can depend on.
