# play-ten-thousand

10,000 on the record, five dice and your luck: set aside what scores, throw again or keep, and lose the turn on a throw of nothing.

A willow add-on, and it stays in willow: Die-Namic plays it there, pinned by its files' hashes ([../../willow.pin.json](../../willow.pin.json)). Its card, with everything it does and refuses: [play-ten-thousand in willow](https://github.com/willow-memory/Willow/tree/a6522a481d52bd5da60c28a8c6bd66da7b2fb42d/adapters/stdlib/play-ten-thousand).

## Playing it

```
python games/play.py play-ten-thousand --table DIR new 3 --written
python games/play.py play-ten-thousand --table DIR write 650
python games/play.py play-ten-thousand --table DIR write 0
python games/play.py play-ten-thousand --table DIR show
python games/play.py play-ten-thousand --table DIR check
```

On a box laid by `box/open_table.py`, `--table DIR` plays on its record.

That is the notebook's way: the table throws its own five dice, and each turn is one line, the points the seat kept, 0 for a turn that made nothing. It holds a line to what a line can be held to: points in 50s, 500 from one turn to get on the board, the adding, and the stop at 10,000. `new` alone has the record throw the dice (`keep 1 5`, `bank`), and `new --said` takes the table's dice a throw at a time (`roll --said 1,5,2`).

## Where it came from

Built on 2026-12-01 for the family this box is kept for, to the rules they play: five dice where most tables throw six, three 1s for 1,000, three of any other face for 100 times it, a straight for 500, nothing more for a fourth of a kind, 500 to get on the board, and the game stopping the moment someone reaches 10,000 (design/house-rules.md). Its scoring is held to every throw of one to five dice and every choice of dice from each.
