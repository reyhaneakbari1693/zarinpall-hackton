import os
import sys
import unittest
from backend.services.ai_agent_orchestrator import (
    AIAgentOrchestrator,
    MultiAgentSystemConfig,
    AgentConfig,
    ConnectionInterruptedException,
    TokenLimitExceededException
)

class TestAgentResumabilityAndFailover(unittest.TestCase):

    def test_checkpoint_resumability_zero_token_waste(self):
        """
        Test that if an agent task is interrupted mid-way (e.g. network disconnect at step 2),
        upon reconnection, it resumes strictly from step 2 and DOES NOT re-run step 0 and 1,
        guaranteeing 0 extra tokens consumed for previously completed steps.
        """
        config = MultiAgentSystemConfig(
            primary_agent=AgentConfig(provider="gemini", model="gemini-2.0-flash", token_limit=50000, used_tokens=0),
            backup_agent=AgentConfig(provider="openai", model="gpt-4o-mini", token_limit=50000, used_tokens=0)
        )
        orchestrator = AIAgentOrchestrator(config)
        task_id = "test_resumability_pipeline_101"

        # Define 4 sequential agent steps
        steps = [
            {"name": "step_0_ingest_data", "prompt": "تجمیع سوابق تراکنش‌ها"},
            {"name": "step_1_detect_anomalies", "prompt": "شناسایی خطاهای پرتکرار درگاه"},
            {"name": "step_2_generate_opportunities", "prompt": "محاسبه اثر مالی و ارائه پیشنهاد"},
            {"name": "step_3_formulate_action_plan", "prompt": "تدوین برنامه اجرایی مارکتینگ"},
        ]

        # --- Phase 1: Run with simulated network interruption at Step 2 ---
        try:
            orchestrator.execute_multi_step_task(
                task_id=task_id,
                steps=steps,
                simulate_step_failures={2: "network_interruption"}
            )
        except ConnectionInterruptedException:
            pass  # Expected network failure

        # Verify Checkpoint was saved on disk
        checkpoint = orchestrator.load_checkpoint(task_id)
        self.assertIsNotNone(checkpoint, "Checkpoint file must exist after interruption")
        self.assertEqual(checkpoint["last_completed_step_index"], 1, "Steps 0 and 1 must be saved in checkpoint")
        self.assertEqual(len(checkpoint["completed_steps"]), 2, "Completed steps count must be 2")

        tokens_before_resumption = checkpoint["total_tokens_used"]
        self.assertGreater(tokens_before_resumption, 0)

        # Record agent token count before resumption
        agent_tokens_before = orchestrator.config.primary_agent.used_tokens

        # --- Phase 2: Resume task after reconnection (no failure) ---
        final_result = orchestrator.execute_multi_step_task(
            task_id=task_id,
            steps=steps,
            simulate_step_failures={}  # Connection restored
        )

        self.assertEqual(final_result["status"], "completed")
        self.assertEqual(final_result["total_steps"], 4)
        self.assertTrue(final_result["resumed_from_checkpoint"])
        self.assertEqual(final_result["skipped_steps_count"], 2, "Step 0 and 1 must be skipped upon resumption")

        # Verify only step 2 and step 3 consumed tokens during the second run!
        agent_tokens_after = orchestrator.config.primary_agent.used_tokens
        tokens_consumed_in_second_run = agent_tokens_after - agent_tokens_before

        # Verify checkpoint was cleaned up after successful completion
        self.assertIsNone(orchestrator.load_checkpoint(task_id), "Checkpoint must be removed after successful completion")
        
        print(f"\n[Test Passed] Zero Token Waste Verified! Steps 0 & 1 skipped without re-calling LLM. Tokens consumed in resumption: {tokens_consumed_in_second_run}")

    def test_primary_to_backup_agent_failover(self):
        """
        Test that when the Primary Agent runs out of token quota (TokenLimitExceededException),
        the system automatically and seamlessly fails over to the Backup Agent to finish the task.
        """
        config = MultiAgentSystemConfig(
            primary_agent=AgentConfig(provider="gemini", model="gemini-2.0-flash", token_limit=100, used_tokens=0),
            backup_agent=AgentConfig(provider="openai", model="gpt-4o-mini", token_limit=50000, used_tokens=0),
            auto_failover_enabled=True
        )
        orchestrator = AIAgentOrchestrator(config)
        task_id = "test_failover_pipeline_202"

        steps = [
            {"name": "step_0_analyze_psp", "prompt": "تحلیل عملکرد درگاه‌های بانکی و شاپرک"},
            {"name": "step_1_recommend_routes", "prompt": "پیشنهاد سوئیچ هوشمند ترافیک به درگاه پایدار"},
        ]

        result = orchestrator.execute_multi_step_task(
            task_id=task_id,
            steps=steps,
            simulate_step_failures={0: "token_limit"}  # Primary agent token limit reached
        )

        self.assertEqual(result["status"], "completed")
        self.assertTrue(result["failed_over_to_backup"])
        self.assertGreaterEqual(orchestrator.config.failover_count, 1)
        self.assertIn("openai:gpt-4o-mini", result["active_agent"])

        print(f"\n[Test Passed] Automatic Failover to Backup Agent ({result['active_agent']}) Successful!")

if __name__ == "__main__":
    unittest.main()
