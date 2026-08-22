import asyncio
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException

from backend.auth.security import get_current_user
from backend.database import connection
from backend.routers.overview import get_overview
from backend.routers.transactions import _list_transactions
from backend.services.analytics import get_merchant_opportunities
from backend.services.ai_service import _safe_interpretation, process_chat
from backend.services.ingestion import insert_records, parse_record, rebuild_rollups
from backend.services.query_filters import jalali_to_gregorian, parse_user_date


def record(session, seq, merchant, session_status, try_status, amount, *, psp=None, card=None):
    return parse_record({
        "session_key": str(session), "try_seq": str(seq), "terminal_key": f"T-{merchant}",
        "merchant_key": merchant, "category_id": "10", "category_title": "آزمون",
        "amount": str(amount), "adjusted_fee": "100", "session_status": session_status,
        "try_status": try_status, "psp_code": psp or "", "payer_card_key": card or "",
        "created_at": "2026-03-21 10:00:00", "try_created_at": "2026-03-21 10:00:01" if seq else "",
        "verified_at": "2026-03-21 10:01:00" if session_status == "Verified" else "",
        "settled_at": "2026-03-21 10:02:00" if session_status == "Verified" else "",
    })


class BackendCorrectnessTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.original_path = connection.SQLITE_DB_PATH
        connection.SQLITE_DB_PATH = Path(self.tmp.name) / "test.db"

    def tearDown(self):
        connection.SQLITE_DB_PATH = self.original_path
        self.tmp.cleanup()

    def seed(self):
        rows = [
            record(101, 1, "M145", "Verified", "Failed", 1_000, psp="PSP-01", card="CARD-12345678"),
            record(101, 2, "M145", "Verified", "Verified", 1_000, psp="PSP-02", card="CARD-12345678"),
            record(102, 0, "M145", "Failed", "NoAttempt", 2_000),
            record(999, 1, "M999", "Verified", "Verified", 9_999, psp="PSP-09", card="CARD-99999999"),
        ]
        db = connection.get_db()
        try:
            first = insert_records(db, rows)
            second = insert_records(db, rows)
            rebuild_rollups(db)
            return first, second
        finally:
            db.close()

    def test_clean_database_has_no_prefilled_dashboard_metrics(self):
        result = get_overview(period="30d", start_date=None, end_date=None,
                              current_user={"role": "merchant", "merchant_key": "M145"})
        self.assertFalse(result["has_data"])
        self.assertEqual(result["kpis"]["total_sessions"], 0)
        self.assertEqual(result["top_opportunities"], [])

    def test_ingestion_is_idempotent_and_keeps_session_attempts_separate(self):
        first, second = self.seed()
        self.assertEqual(first, 4)
        self.assertEqual(second, 0)
        db = connection.get_db()
        try:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM fact_payment_sessions").fetchone()[0], 3)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM fact_payment_attempts").fetchone()[0], 4)
            session = db.execute("SELECT total_attempts, amount FROM fact_payment_sessions WHERE session_key=101").fetchone()
            self.assertEqual(session["total_attempts"], 2)
            self.assertEqual(session["amount"], 1_000)
        finally:
            db.close()

    def test_merchant_transaction_query_is_tenant_isolated_and_parameterized(self):
        self.seed()
        merchant = _list_transactions("M145", None, None, None, None, None, None, None, None, 1, 25)
        self.assertEqual(merchant["pagination"]["total"], 2)
        self.assertTrue(all(item["merchant_key"] == "M145" for item in merchant["items"]))
        leaked = _list_transactions("M145", "999", None, None, None, None, None, None, None, 1, 25)
        self.assertEqual(leaked["pagination"]["total"], 0)
        injection = _list_transactions("M145", "%' OR 1=1 --", None, None, None, None, None, None, None, 1, 25)
        self.assertEqual(injection["pagination"]["total"], 0)

    def test_opportunity_numbers_are_reproducible_from_database(self):
        self.seed()
        opportunities = get_merchant_opportunities("M145", period="all")
        abandoned = next(item for item in opportunities if item["type"] == "ZERO_ATTEMPT_ABANDONMENT")
        self.assertEqual(abandoned["traceability"]["affected_rows_count"], 1)
        self.assertEqual(abandoned["financial_impact_formatted"], "۲,۰۰۰ ریال")
        self.assertEqual(abandoned["sample_transactions"][0]["session_key"], "102")

    def test_missing_bearer_token_is_rejected(self):
        with self.assertRaises(HTTPException) as error:
            get_current_user(None)
        self.assertEqual(error.exception.status_code, 401)

    def test_jalali_dates_are_converted_without_guessing(self):
        self.assertEqual(jalali_to_gregorian(1405, 1, 1).isoformat(), "2026-03-21")
        self.assertEqual(parse_user_date("۱۴۰۵/۰۱/۰۱").isoformat(), "2026-03-21")

    def test_ai_interpretation_rejects_any_new_number(self):
        self.assertIsNone(_safe_interpretation('{"observation":"افت ۱۲ درصدی", "recommended_action":"پیگیری شود", "selected_fact_ids":[]}'))
        self.assertEqual(
            _safe_interpretation('{"observation":"افت عملکرد دیده می‌شود", "recommended_action":"مسیر پرداخت بررسی شود", "selected_fact_ids":["overview_conversion"]}', {"overview_conversion"}),
            {"observation": "افت عملکرد دیده می‌شود", "recommended_action": "مسیر پرداخت بررسی شود", "selected_fact_ids": ["overview_conversion"]},
        )
        self.assertIsNone(_safe_interpretation('{"observation":"بررسی", "recommended_action":"پیگیری", "selected_fact_ids":["ساختگی"]}', {"overview_conversion"}))

    def test_ai_keeps_evidence_impact_and_traceability_database_owned(self):
        self.seed()
        expected = get_merchant_opportunities("M145")[0]
        llm_json = '{"observation":"یک اصطکاک قابل بررسی دیده می‌شود", "recommended_action":"مسیر مرتبط را بازبینی کنید", "selected_fact_ids":["opportunity_0"]}'
        mocked_llm = AsyncMock(return_value=llm_json)
        with patch("backend.services.ai_service._call_llm", new=mocked_llm):
            result = asyncio.run(process_chat("مهم‌ترین فرصت را تحلیل کن", "M145"))
        self.assertEqual(result["provider"], "gemini")
        self.assertIn(expected["evidence_fa"], result["reply"])
        self.assertIn(expected["impact_fa"], result["reply"])
        self.assertIn(expected["traceability"]["query_id"], result["reply"])
        outbound_prompt = mocked_llm.await_args.args[0]
        self.assertNotIn("M145", outbound_prompt)
        self.assertNotIn(expected["evidence_fa"], outbound_prompt)
        self.assertNotIn(expected["impact_fa"], outbound_prompt)
        self.assertNotIn("PSP-05", outbound_prompt)

    def test_ai_answers_different_questions_with_different_merchant_facts(self):
        self.seed()
        with patch("backend.services.ai_service._call_llm", new=AsyncMock(return_value=None)):
            sales = asyncio.run(process_chat("فروش من چقدر بوده؟", "M145"))["reply"]
            payments = asyncio.run(process_chat("وضعیت درگاه‌ها چطور است؟", "M145"))["reply"]
            customers = asyncio.run(process_chat("کدام مشتریان در معرض ریزش هستند؟", "M145"))["reply"]
            other_tenant = asyncio.run(process_chat("فروش من چقدر بوده؟", "M999"))["reply"]
        self.assertIn("فروش ناخالص موفق", sales)
        self.assertIn("درگاه", payments)
        self.assertIn("مشتریان", customers)
        self.assertNotEqual(sales, payments)
        self.assertIn("۹,۹۹۹ ریال", other_tenant)
        self.assertNotIn("۹,۹۹۹ ریال", sales)

    def test_ai_follow_up_reuses_previous_question_topic_and_transaction_is_tenant_scoped(self):
        self.seed()
        with patch("backend.services.ai_service._call_llm", new=AsyncMock(return_value=None)):
            follow_up = asyncio.run(process_chat("آن را با هفته قبل مقایسه کن", "M145", ["فروش من چقدر بوده؟"]))["reply"]
        transaction_llm = AsyncMock(return_value=None)
        with patch("backend.services.ai_service._call_llm", new=transaction_llm):
            own_transaction = asyncio.run(process_chat("وضعیت تراکنش 101 چیست؟", "M145"))["reply"]
            foreign_transaction = asyncio.run(process_chat("وضعیت تراکنش 101 چیست؟", "M999"))["reply"]
        self.assertIn("فروش ناخالص موفق", follow_up)
        self.assertIn("۱,۰۰۰ ریال", own_transaction)
        self.assertIn("پیدا نشد", foreign_transaction)
        transaction_llm.assert_not_awaited()


if __name__ == "__main__":
    unittest.main()
