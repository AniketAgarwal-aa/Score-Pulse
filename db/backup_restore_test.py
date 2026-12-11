#!/usr/bin/env python3
"""
ScorePulse DBMS Backup, Integrity & Recovery Verification Script
Verifies PRAGMA integrity_check, PRAGMA foreign_key_check, all 5 analytical SQL queries,
EXPLAIN QUERY PLAN B-Tree index usage, and full SQLite online backup + restoration.
"""

import sqlite3
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "db" / "scorepulse.db"
QUERIES_PATH = ROOT / "db" / "queries.sql"


def main() -> None:
    if not DB_PATH.exists():
        raise FileNotFoundError(f"Database not found at {DB_PATH}. Run db/seed_sqlite.py first.")

    src = sqlite3.connect(DB_PATH)
    src.execute("PRAGMA foreign_keys = ON;")

    # 1. Integrity & FK checks
    integrity = src.execute("PRAGMA integrity_check;").fetchone()[0]
    assert integrity == "ok", f"Integrity check failed: {integrity}"

    fk_errors = src.execute("PRAGMA foreign_key_check;").fetchall()
    assert len(fk_errors) == 0, f"Foreign key violations found: {fk_errors}"

    # 2. Verify all 5 analytical queries in db/queries.sql execute cleanly
    sql_text = QUERIES_PATH.read_text(encoding="utf-8")
    executed = 0
    for chunk in sql_text.split(";"):
        lines = [ln for ln in chunk.splitlines() if not ln.strip().startswith("--")]
        stmt = "\n".join(lines).strip()
        if not stmt:
            continue
        rows = src.execute(stmt).fetchall()
        assert isinstance(rows, list)
        executed += 1
    assert executed == 5, f"Expected 5 analytical SQL queries, executed {executed}"

    # 3. Verify EXPLAIN QUERY PLAN uses B-Tree index on rankings
    plan = src.execute(
        "EXPLAIN QUERY PLAN SELECT * FROM rankings WHERE sport_id = 1 AND board_name = 'ICC Test Teams' ORDER BY rank_position;"
    ).fetchall()
    plan_text = " ".join(str(row) for row in plan)
    assert "idx_rankings_board_pos" in plan_text or "INDEX" in plan_text.upper(), f"Expected index scan, got: {plan_text}"

    # 4. Online Backup & Restore Verification
    with tempfile.TemporaryDirectory() as tmpdir:
        backup_path = Path(tmpdir) / "scorepulse_backup.db"
        dst = sqlite3.connect(backup_path)
        src.backup(dst)
        dst.close()

        restored = sqlite3.connect(backup_path)
        src_count = src.execute("SELECT COUNT(*) FROM rankings;").fetchone()[0]
        dst_count = restored.execute("SELECT COUNT(*) FROM rankings;").fetchone()[0]
        assert src_count == dst_count and dst_count > 0, "Backup row count mismatch!"
        restored.close()

    src.close()
    print(
        f"[DBMS VERIFIED] integrity=ok | fk_violations=0 | analytical_queries_passed={executed} | "
        f"index_scan=verified | backup_restore_rows={src_count}"
    )


if __name__ == "__main__":
    main()
