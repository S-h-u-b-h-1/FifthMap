# Fifth Map

A local draft planning tool for League of Legends coaches preparing for a Fearless series. This prototype uses invented picks and synthetic records. It makes no claim about a real team's habits or a match outcome.

## Try it

Open FifthMap.html in a modern browser. No server, package install, account or network connection is required. Use the Home and Away buttons to inspect the two pools. Select a row to compare a different ban, then exclude it, undo it, or export the visible coach brief.

1. Start at the two-game threshold. Tide and Vale tie for first. Either cuts Away from 476 legal role assignments to 224 while Home retains 548.
2. Choose **Load game 2 example**. Game 1 used Thorn, Granite, Fable, Flint and Anchor for Home, and Briar, Glint, Tide, Arrow and Harbor for Away. Both teams lose access to those picks in this scenario.
3. Preview Vale. Away drops from 16 lineups to zero because Jungle runs out of qualifying picks. This is evidence of a shallow sample.
4. Set the threshold to one game and select Vale again. Shale is now eligible in Jungle. Away retains 16 of 44 lineups. A coach can now ask for a review of the one Shale game before spending a ban.
5. For another series, edit the exclusions field or import your own aggregated CSV. Reapply the prior picks and current bans after importing. Past games' bans should be removed. The on-screen edits are temporary. Export the CSV and brief to retain a copy.

## Data contract

Use sample.csv as a template. Supply one row for each team, role and pick. Pre-filter by patch, roster and time window. Spell each pick consistently. Each role may have up to 16 distinct picks per team with 1 to 99,999 games. No commas in names, no quoted fields. Only use authorized data. Private records stay in the browser. Avoid including personal identifiers.

## When two legal lineups collide

A second pass treats the teams as ten slots. It removes every lineup pair that reuses a pick. For an impossible draft it searches for a small group of roles with too few distinct picks to cover them. That tells an analyst where additional scouting might matter. It measures feasibility only. The solver does not model turn order or predict wins.

## How it works

The solver represents five filled roles with a five-bit mask. It visits each eligible pick once, either skipping it or assigning it to one still-open role. Descending mask order prevents the same pick from being counted twice. A full mask counts role assignments, so swapping two flexible picks into different roles counts as two assignments. The count for a team is bounded by 16^5. Each single count takes O(32 × 5 × distinct picks) time and 32 counts plus the pick index.

For each candidate, the app recomputes both pools with that pick removed. It ranks the percentage of Away assignments lost minus the percentage of Home assignments lost. Ties use opponent loss and then name. It withholds a recommendation when either starting pool is empty or there is no positive difference. Each side is measured independently before picks begin. The metric does not simulate two teams simultaneously drafting, account for synergy, or assign a win probability.

## Rebuild and verify

Run these commands from this folder with Python 3 and Node 20 or newer.

    python3 build.py
    node test.js

Edit engine.js for the solver and page.in for the interface. The build embeds those files and sample.csv into the single offline HTML file. Tests use deterministic generated pools and a separate exhaustive enumeration, plus a mock document to exercise interaction logic. The tests do not check visual layout in a real browser.

## Before a competition submission

- Make and verify a real contribution using a JetBrains tool. One candidate is adding a role-specific substitution report in WebStorm, then stepping through the tests with its debugger. Record the actual workflow and results.
- Test with a coach and a rights-cleared dataset. Review the organizer's current rules at https://cloud9.devpost.com/rules.
- Record a public YouTube demo under three minutes. The project uses the MIT license. JetBrains development evidence remains outstanding.

The record audit removes one role observation at a time, holding the ban fixed. Unlike deleting an entire champion from the pool, this preserves evidence for its other roles. Review the top three consequential records and export them with the coach brief. These are sensitivity counts, not match outcomes or probabilities. The randomized tests compare each observed count to exhaustive enumeration. Actual event-required JetBrains use and the live demo remain unverified.
