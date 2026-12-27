# Guide: data-guide

Read this guide only when you write or fix a data guide.

## Sources

- Table definitions, constraints, and enum values.
- Queries or functions that calculate each number.
- Business documents and people who approve a definition.

## Steps

1. List the numbers that the reader must explain, then find the tables behind them.
2. Explain the business terms before any table.
3. Work through one example with invented numbers, from the input to the result.
4. Describe each table: what one row means, then each important column.
5. Trace each number from the screen back to its source with `.flow3`.
6. When two sources disagree, state which one has priority and why.

## Minimum

| Part | Minimum |
| :--- | :--- |
| Term | One sentence in everyday words |
| Table | Meaning of one row, columns, and known limits |
| Number | Source, formula, display, and one common mistake |
| Example | One calculation that the reader can repeat |

Tables are the main form here. Add a picture for a formula with several parts.

## Done When

- A reader can calculate one number by hand and get the same result.
- Each number has one source with a stated priority.
- Each open question names the person who can answer.
