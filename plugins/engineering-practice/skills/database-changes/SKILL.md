---
name: database-changes
description: Change a relational database safely - add or change an entity, a table, a column, an index or a constraint, write a migration, read or write data in a slice, keep an insert-only audit table insert-only, isolate user-owned data, and attach a database change report to a pull request. Judges every schema change by one question - does the previous version of the application keep working against the new schema. Use for any migration, any raw SQL, any change under a module's persistence code, and whenever a pull request touches the schema.
---

# Database changes

One database for the service, the application's ordinary reads and writes through its data-access library. Repository facts
(the library, the migration and report commands, the roles script, the migration job, the module layout) are in
`.claude/profiles/engineering-practice.md` (*Database*). Missing: read the persistence code and CI, write the section from
`../way-of-working/templates/profile.md`, tell the user in one line. The examples below are PostgreSQL; the method holds for
any engine, with the engine's own spelling of the safe form.

The rule that shapes everything else:

**The previous version of the application must keep working against the new schema.**

If it does, a bad release is undone by reverting the application, and nobody touches the database. If it does not, undoing
means restoring a backup. So a schema change is judged by that one question before anything else.

## Layout

- **A schema per module**, one data-access context per module, internal to the module, with its own migrations and its own
  migrations history table in its schema.
- **No foreign key and no join across schemas.** A module refers to another module's data by id and asks for it through that
  module's contracts.
- **Identifiers** are time-ordered UUIDs created by the application. **Time** is a timestamp with time zone, always UTC.
  **Concurrency** uses the row version on anything two requests can change.

## Reading and writing

- A slice uses its module's context. Queries are in the slice that needs them.
- Set-based updates and deletes skip the change tracker and do no concurrency check of their own: put the condition in the
  `WHERE`, and read the number of rows affected.
- Raw SQL is for a short list the profile names (typically the audit insert, taking a lease, picking work with
  `FOR UPDATE SKIP LOCKED`). It is always parameterised. Never build SQL from text.
- Raw SQL goes through the library's own methods. Do not add a second data-access library: a second way to reach the database
  is a second place to forget the owner condition. Adding one for a measured query is a decision (`decision`).
- **A hand-written query on user-owned data states the owner condition itself.** The query filter does not protect it. Such a
  query is person-reviewed.
- Tests run against the real database engine in a container, never an in-memory stand-in: it does not behave like the engine on
  locks, transactions or constraints (`testing`).
- Nothing from a query result goes into a log line, a metric label or a span (`telemetry`).

## User-owned data

- Every table that holds a user's data has an owner column. The module's context applies a named query filter on it, and a
  test with two identities shows that neither reads the other's rows (`testing`).
- Removing the filter for a query is person-reviewed.
- Row-level security in the database as a second layer is a design question until the repository decides it (`design-gap`).

## An audit table

- It is insert-only. The role the application writes with has `INSERT` and `SELECT` on it, and `UPDATE`, `DELETE` and
  `TRUNCATE` are revoked. A trigger refuses them too, for every role.
- A wrong record is corrected by a new record that refers to it, never by changing it.
- A migration never rewrites, drops or renames one of its columns. Replacing the trigger's function is how the guarantee would
  be switched off, so the change report treats it as tightening.
- The migration job asks the engine what the application's role may really do (including rights through other roles) and
  fails if it is too much.

## Migrations

1. **One migration per pull request**, named for what it does.
2. **Additive by default.** New table, new nullable column, a column with a constant default, an index created without
   locking writes (`CREATE INDEX CONCURRENTLY`), a constraint added without scanning at once (`NOT VALID`). These leave the
   previous application version working.
3. **Never in the same release:** dropping or renaming a column or a table, changing a column's type, making a column
   required, adding a unique constraint to an existing table. Each of those is the last step of a change that takes several
   releases:

   | Want | Release 1 | Release 2 | Release 3 |
   |---|---|---|---|
   | Rename a column | add the new column; write both | backfill; read the new one | drop the old one |
   | Make a column required | add a `CHECK … NOT VALID`; write a value always | `VALIDATE`; then `SET NOT NULL` | drop the check |
   | Change a type | add a column of the new type; write both | backfill; read the new one | drop the old one |
   | Drop a column | stop reading it | stop writing it | drop it |

4. **The last step is a one-way change** (`way-of-working`). It needs a decision (`decision`), and its pull request says
   `Undo: restore from backup` and nothing softer.
5. **An index on an existing table** is created without blocking writes, in a migration step that runs outside a transaction.
6. **Migrations never run when the application starts.** A migration job runs once, as its own step, before the new version is
   rolled out, under a role that may change the schema. The application's own role may not (a roles script, run once per
   server as a superuser, creates both; default privileges give the application role only data rights).
7. **Do not write a `Down` that pretends.** If the data cannot be reconstructed, `Down` throws and says so. Undo is a revert of
   the application, or a restore.
8. **Never edit or delete a migration that has been applied anywhere shared.** Add a new one.
9. The build fails when the model has changes without a migration (the library's pending-model-changes check).
10. After generating a migration, check it: the generated code follows the repository's visibility and architecture rules,
    and it contains only what you meant (a row-version column the engine refuses is a classic).

## The database change report

Every pull request with a migration carries the report. It shows the change as diagrams and answers the question at the top of
this skill. The profile gives the commands; the shape is always: generate the migration's SQL (idempotent, from the previous
migration to the new one), then run the repository's report tool on it and paste the output into the pull request under the
summary. The report has:

- an entity-relationship diagram of the tables touched, with each change marked;
- a table of the same changes, for places where the diagram does not render;
- a diagram of how the change rolls out and how it is undone;
- every statement with its class and, where there is one, the safer form;
- a verdict: does the previous version keep working, how is it undone, what may lock.

The pipeline runs the same tool with a failing threshold for the classes `destructive`, `tightening`, `locking` and
`unknown`. A pull request that needs one of those carries the decision's issue number.

The report reads the SQL. It does not know how large a table is or what the previous version really reads. The second is what
the previous-version test is for. A repository with no report tool yet writes the same table by hand in the pull request and
adds the tool as its own issue.

## Proving it

- **Previous-version test.** The pipeline applies the new migration and then runs the previous release's smoke tests against
  it. Red means the migration traps the application.
- **Restore drill.** A backup is restored into a test environment on a schedule, and the audit chain is verified afterwards.

3 am: a failed migration job logs the module and the error type, exits non-zero and blocks the rollout; a failed audit write
returns "unavailable" and logs the error type with a trace id, never the record.

## Not settled

Which database service the organisation offers and who runs it, backups with point-in-time recovery and their targets, keys
for encrypted content, row-level security, vector storage for retrieval. Each is a design question (`design-gap`) until the
profile says it is decided.
