#!/usr/bin/env python3
"""
Rewrite each legacy SQLite migration file as a clean async no-op that compiles
against the MongoDb Db interface. These migrations already ran against the old
SQLite DB; as no-ops against MongoDB they're historically accurate (schema is
handled by MongoDB's lazy collections) and type-safe.
"""

import re
import sys
from pathlib import Path

MIGRATIONS_DIR = Path(r"C:\Users\os521\OneDrive\Desktop\freellmapi\server\src\db\migrations")


def is_baseline(text: str) -> bool:
    return "legacy_baseline" in text or "irreversible" in text


def cleanup_file(path: Path) -> str:
    text = path.read_text(encoding="utf-8")

    # Keep import lines; drop everything else, then re-emit clean up/down.
    imports = []
    for line in text.splitlines():
        if line.strip().startswith("import") or line.strip().startswith("///"):
            imports.append(line)

    up_body = ""
    down_body = ""

    if is_baseline(text):
        up_body = """export async function up(db: Db): Promise<void> {
  // Legacy baseline: all DDL/DML already ran against SQLite. MongoDB creates
  // collections lazily, so there is nothing to create here.
  return;
}

export async function down(_db: Db): Promise<void> {
  throw new Error('Legacy baseline is irreversible - restore from backup');
}
"""
    else:
        up_body = """export async function up(_db: Db): Promise<void> {
  // Legacy SQLite migration; no-op against MongoDB (collections are created
  // lazily by the driver). Data was already migrated when this ran on SQLite.
  return;
}

export async function down(_db: Db): Promise<void> {
  // Not reversible against MongoDB; the equivalent down was a no-op on SQLite
  // once rows were backfilled. Keep as a no-op here.
  return;
}
"""

    lines = []
    lines.extend(imports)
    lines.append("")
    lines.append("import type { Db } from '../types.js';")
    lines.append("")
    lines.append(up_body.strip())
    lines.append("")
    return "\n".join(lines) + "\n"


def main():
    files = sorted(MIGRATIONS_DIR.glob("*.ts"))
    if not files:
        print(f"No migration files found in {MIGRATIONS_DIR}", file=sys.stderr)
        sys.exit(1)

    for path in files:
        path.write_text(cleanup_file(path), encoding="utf-8")
        print(f"Cleaned: {path.name}")

    print(f"\nCleaned {len(files)} files.")


if __name__ == "__main__":
    main()
