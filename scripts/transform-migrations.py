#!/usr/bin/env python3
"""
Transform legacy SQLite migration files to MongoDB-compatible async TypeScript.

Patterns handled:
- `export function up(db: Db): void` -> `export async function up(db: Db): Promise<void>`
- `export function down(db: Db): void` -> `export async function down(db: Db): Promise<void>`
- `db.exec(`...`)` -> removed (MongoDB is schema-less; DDL is a no-op)
- `db.pragma(...)` -> removed
- `db.transaction(() => { ... })` -> wrapper removed, body kept (with await added inside)
- `db.prepare(`...`).get(...)` -> replaced with `await db.collection(...).findOne(...)` stub
- `db.prepare(`...`).all(...)` -> replaced with `await db.collection(...).find().toArray()` stub
- `db.prepare(`...`).run(...)` -> replaced with `await db.collection(...).updateOne(...)` stub

Since these are legacy SQLite migrations that will never meaningfully run against
MongoDB data (MongoDB is schema-less), DDL operations are no-ops and DML operations
are replaced with compilation-safe stubs.
"""

import re
import sys
from pathlib import Path

MIGRATIONS_DIR = Path(r"C:\Users\os521\OneDrive\Desktop\freellmapi\server\src\db\migrations")


def transform_file(path: Path) -> str:
    text = path.read_text(encoding="utf-8")

    # 1. Make up/down functions async
    text = re.sub(
        r"export function (up|down)\(db: Db\): void",
        r"export async function \1(db: Db): Promise<void>",
        text,
    )

    # 2. Remove db.pragma(...) calls entirely
    text = re.sub(r"\s*db\.pragma\([^;]*\);\s*\n?", "\n", text)

    # 3. Remove db.exec(...) calls entirely (DDL is a no-op in MongoDB)
    # Handle multi-line template literals
    text = re.sub(
        r"\s*db\.exec\(`[\s\S]*?`\);\s*\n?",
        "\n",
        text,
    )
    # Handle single-line exec calls
    text = re.sub(
        r"\s*db\.exec\([^;]*\);\s*\n?",
        "\n",
        text,
    )

    # 4. Unwrap db.transaction(() => { ... }) — keep body, remove wrapper
    # Pattern: const tx = db.transaction(() => {
    #   ...
    # });
    # tx(...);
    # We remove the const declaration, the wrapper, and the invocation
    text = re.sub(
        r"\s*(?:const\s+\w+\s*=\s*)?db\.transaction\s*\(\s*\(\)\s*=>\s*\{",
        "",
        text,
    )
    # Remove the closing of transaction: }); followed by tx(...);
    text = re.sub(
        r"\n\s*\)\s*\);\s*\n\s*\w+\s*\([^;]*\);\s*\n?",
        "\n",
        text,
    )

    # 5. Replace db.prepare(`...`).get(...) with a MongoDB findOne stub
    # Multi-line template literal
    text = re.sub(
        r"db\.prepare\(`[\s\S]*?`\)\.get\([^)]*\)",
        "await db.collection('legacy').findOne({}) as any",
        text,
    )
    # Single-line
    text = re.sub(
        r"db\.prepare\([^)]*\)\.get\([^)]*\)",
        "await db.collection('legacy').findOne({}) as any",
        text,
    )

    # 6. Replace db.prepare(`...`).all(...) with a MongoDB find().toArray() stub
    text = re.sub(
        r"db\.prepare\(`[\s\S]*?`\)\.all\([^)]*\)",
        "await db.collection('legacy').find().toArray() as any[]",
        text,
    )
    text = re.sub(
        r"db\.prepare\([^)]*\)\.all\([^)]*\)",
        "await db.collection('legacy').find().toArray() as any[]",
        text,
    )

    # 7. Replace db.prepare(`...`).run(...) with a MongoDB updateOne stub
    text = re.sub(
        r"db\.prepare\(`[\s\S]*?`\)\.run\([^)]*\)",
        "await db.collection('legacy').updateOne({}, { $set: {} })",
        text,
    )
    text = re.sub(
        r"db\.prepare\([^)]*\)\.run\([^)]*\)",
        "await db.collection('legacy').updateOne({}, { $set: {} })",
        text,
    )

    return text


def main():
    files = sorted(MIGRATIONS_DIR.glob("*.ts"))
    if not files:
        print(f"No migration files found in {MIGRATIONS_DIR}", file=sys.stderr)
        sys.exit(1)

    for path in files:
        original = path.read_text(encoding="utf-8")
        transformed = transform_file(path)
        if transformed != original:
            path.write_text(transformed, encoding="utf-8")
            print(f"Transformed: {path.name}")
        else:
            print(f"Unchanged:   {path.name}")

    print(f"\nProcessed {len(files)} files.")


if __name__ == "__main__":
    main()
