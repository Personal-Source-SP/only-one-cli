# Guide: data-pipeline

Read this guide only when you write or fix a data pipeline.

## Sources

- Jobs, schedulers, queue consumers, and their configuration.
- SQL, migrations, and table definitions.
- Logs or runbooks for known failures.

## Steps

1. Find the trigger, then follow one record from the source to the last reader.
2. List each step with its input, output, and code location.
3. Draw the overview first. Use one box for each layer and an arrow for each move.
4. Describe each step in the order in which it runs.
5. For each step, find what happens on failure and whether a second run is safe.
6. Put the real SQL or function in a collapsed block, below a sentence that explains it.

## Minimum

| Part | Minimum |
| :--- | :--- |
| Overview | One diagram with every source and every destination |
| Source | Data, connection method, and frequency |
| Step | Input, output, and behavior on failure |
| Transformation | One sentence in plain words, then the real code |
| Failure | Symptom, cause, and how to run again |

Add a diagram for a step that splits, joins, or repeats.

## Done When

- A new developer can name every table that one record passes through.
- An operator can find what to do after a failed run.
- Each table and function name exists in the source code.
