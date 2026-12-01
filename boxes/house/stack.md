# the house box: four repos, asked from their indexes

Written by hand: the forge reads one folder and this box points at four.
Unsealed. Nothing here is on a record under a person's key.

## index
<!-- want: "index cache for sure" (2026-12-01). The kernel alone re-read all
four repos on every question, 70 to 110 seconds each. Rebuilds only what
changed; run again after an edit. -->
- index-cache -- --from <repos>/die-namic-games --to <scratch>/index/games
- index-cache -- --from <repos>/anti-slop-fork --to <scratch>/index/antislop
- index-cache -- --from <repos>/Willow --to <scratch>/index/willow
- index-cache -- --from <repos>/safe-app-store --to <scratch>/index/store

## ask
<!-- want: "fair merge for sure" (2026-12-01). The store is 480 MB of index
beside antislop's 1.6 MB; one ranked list let the store answer for everyone.
Misreads: a question of common words ("what does the delivery gate require")
is met by passages holding half of them, so it wants the rare word. -->
- fair-merge -- --index <scratch>/index/games --index <scratch>/index/antislop --index <scratch>/index/willow --index <scratch>/index/store "QUESTION"

## before the pages go up
<!-- want: "You could just have added to the box and the stack" (2026-12-01),
said after an agent was sent to read ui/ before it was published. These two
answer what it was asked: is a secret or a person's data in what is served.
Misreads: pii-audit sees only what has a checkable shape (a number with a
check digit); a real person's name in prose it cannot see. -->
- secrets-audit -- --from <repos>/die-namic-games/ui
- pii-audit -- --from <repos>/die-namic-games/ui

<!-- want: "what outside addresses do these pages load or link to". No card
was close on 2026-12-01, so the add-on was built that day (outside-addresses,
on Willow's ccr-7f5abc2d-t1ihux, not yet merged). The two hosts allowed are
the ones the pages are meant to use: the fonts, and the links to Willow's
cards. Misreads: an address a script builds from pieces it can't see. -->
- outside-addresses -- --from <repos>/die-namic-games/ui --allow fonts.googleapis.com --allow github.com

## not on it

<!-- "code review maybe" (2026-12-01): no built card is reached by those
words; waiting on a yes and on what is to be reviewed. -->
