#!/usr/bin/env python3
"""Behaviour tests for scripts/pack-hint-leak-check.py (catalogue-quality-overhaul, 8 Dec 2026).

Every case builds small throw-away pack trees (a public and a private one) under a temporary
directory, with invented packs and invented values. A fixed canary stands in for hidden data and
must never reach the output. Run: python3 -m unittest scripts/tests/pack_hint_leak_check_test.py
"""
import os
import subprocess
import sys
import tempfile
import unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "pack-hint-leak-check.py")
CANARY = "CANARY-HIDDEN-cqo"


def toml_value(value):
    if isinstance(value, str):
        return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, list):
        return "[" + ", ".join(toml_value(item) for item in value) + "]"
    return str(value)


class World:
    """A public packs folder and a private root in a temporary directory."""

    def __init__(self, test):
        self.dir = tempfile.TemporaryDirectory()
        test.addCleanup(self.dir.cleanup)
        self.public = os.path.join(self.dir.name, "public", "packs")
        self.private = os.path.join(self.dir.name, "private")
        os.makedirs(self.public)
        os.makedirs(os.path.join(self.private, "packs"))

    def add(self, slug, sample_expected, hints, hidden=None):
        pack = os.path.join(self.public, slug)
        os.makedirs(pack)
        meta = f'slug = "{slug}"\n'
        for expected in sample_expected:
            meta += f"\n[[samples]]\ninput = [[1, 2], 3]\nexpected = {toml_value(expected)}\n"
        with open(os.path.join(pack, "meta.toml"), "w", encoding="utf-8") as handle:
            handle.write(meta)
        text = ""
        for number, hint in enumerate(hints, start=1):
            text += f"[[hint]]\nrung = {number}\ntext = {toml_value(hint)}\n\n"
        with open(os.path.join(pack, "hints.toml"), "w", encoding="utf-8") as handle:
            handle.write(text)
        if hidden is not None:
            folder = os.path.join(self.private, "packs", slug)
            os.makedirs(folder)
            body = ""
            for case_input, expected in hidden:
                body += f"[[case]]\ninput = {toml_value(case_input)}\nexpected = {toml_value(expected)}\nwhy = \"fixture\"\n\n"
            with open(os.path.join(folder, "hidden.toml"), "w", encoding="utf-8") as handle:
                handle.write(body)

    def run(self, *extra, private=True):
        command = [sys.executable, SCRIPT, "--packs", self.public]
        if private:
            command += ["--private-root", self.private]
        env = {key: value for key, value in os.environ.items() if key != "COUNTERSPELL_PACKS_PRIVATE_ROOT"}
        result = subprocess.run(command + list(extra), capture_output=True, text=True, env=env)
        return result.returncode, result.stdout, result.stderr


class HintLeakCheckTest(unittest.TestCase):
    def test_a_sample_output_quoted_as_a_token_is_flagged_with_slug_rung_and_kind_only(self):
        world = World(self)
        world.add("demo-a", [41], ["Nudge.", "The answer for the first sample is 41 here.", "Pseudo-code."])
        code, out, err = world.run()
        self.assertEqual(code, 1)
        self.assertEqual(
            out,
            "demo-a rung 2 sample-expected\n"
            "checked 1 packs; 1 hits in 1 packs; sample-expected 1, sample-expected-small 0, "
            "hidden-input 0, hidden-expected 0\n"
            "1 packs had no private hidden.toml, so only the sample check ran for them\n",
        )
        self.assertEqual(err, "")

    def test_a_value_inside_a_longer_number_is_not_a_match(self):
        world = World(self)
        world.add("demo-a", [41], ["Try 2041 readings first.", "Look at x41y and 4 1."])
        code, out, _ = world.run()
        self.assertEqual(code, 0)
        self.assertIn("0 hits", out)

    def test_a_list_literal_matches_with_other_spacing_and_other_letter_case(self):
        world = World(self)
        world.add("demo-a", [[3, 17]], ["Do not compare with [3,17] by hand."])
        world.add("demo-b", ["Abcde"], ["The word ABCDE is not the answer."])
        code, out, _ = world.run()
        self.assertEqual(code, 1)
        self.assertIn("demo-a rung 1 sample-expected\n", out)
        self.assertIn("demo-b rung 1 sample-expected\n", out)

    def test_a_small_sample_value_is_reported_apart_from_a_real_one(self):
        world = World(self)
        world.add("demo-a", [0], ["Return 0 when the list is empty."])
        code, out, _ = world.run()
        self.assertEqual(code, 1)
        self.assertIn("demo-a rung 1 sample-expected-small\n", out)
        self.assertNotIn("rung 1 sample-expected\n", out)
        self.assertIn("sample-expected 0, sample-expected-small 1", out)

    def test_the_full_input_of_a_hidden_case_is_flagged(self):
        world = World(self)
        world.add(
            "demo-a",
            [5],
            ["Nudge.", "Try the coins [2, 9, 14] with the amount 20 by hand."],
            hidden=[([[2, 9, 14], 20], 7)],
        )
        code, out, _ = world.run()
        self.assertEqual(code, 1)
        self.assertIn("demo-a rung 2 hidden-input\n", out)
        self.assertNotIn("[2, 9, 14]", out)

    def test_only_part_of_a_hidden_input_is_not_a_match(self):
        world = World(self)
        world.add(
            "demo-a",
            [5],
            ["Try the coins [2, 9, 14] with some other amount."],
            hidden=[([[2, 9, 14], 20], 7)],
        )
        code, out, _ = world.run()
        self.assertEqual(code, 0)
        self.assertIn("0 hits", out)

    def test_a_non_trivial_hidden_expected_value_is_flagged_and_a_trivial_one_is_not(self):
        world = World(self)
        world.add(
            "demo-a",
            [5],
            ["The count for one test is 733.", "Return 0 or true or [] sometimes."],
            hidden=[([[1], 1], 733), ([[2], 2], 0), ([[3], 3], True), ([[4], 4], [])],
        )
        code, out, _ = world.run()
        self.assertEqual(code, 1)
        self.assertIn("demo-a rung 1 hidden-expected\n", out)
        self.assertNotIn("rung 2 hidden-expected", out)

    def test_a_hidden_value_never_appears_in_the_output(self):
        world = World(self)
        world.add(
            "demo-a",
            [5],
            [f"This hint wrongly says {CANARY} in the open."],
            hidden=[([[1], 1], CANARY)],
        )
        code, out, err = world.run()
        self.assertEqual(code, 1)
        self.assertIn("demo-a rung 1 hidden-expected\n", out)
        self.assertNotIn(CANARY, out + err)

    def test_a_clean_pack_has_no_hit(self):
        world = World(self)
        world.add("demo-a", [41], ["Think about the order.", "Use a loop."], hidden=[([[2, 9, 14], 20], 733)])
        code, out, _ = world.run()
        self.assertEqual(code, 0)
        self.assertIn("checked 1 packs; 0 hits in 0 packs", out)

    def test_without_a_private_tree_only_the_sample_check_runs_and_the_note_says_so(self):
        world = World(self)
        world.add("demo-a", [41], ["The answer is 41."], hidden=[([[1], 1], 733)])
        world.add("demo-b", [5], ["The count is 733."], hidden=[([[1], 1], 733)])
        code, out, _ = world.run(private=False)
        self.assertEqual(code, 1)
        self.assertIn("demo-a rung 1 sample-expected\n", out)
        self.assertNotIn("demo-b", out.split("checked")[0])
        self.assertIn("2 packs had no private hidden.toml", out)

    def test_folders_that_start_with_an_underscore_are_skipped_and_an_unknown_slug_is_a_usage_error(self):
        world = World(self)
        world.add("_demo", [41], ["The answer is 41."])
        world.add("demo-a", [41], ["Nudge."])
        code, out, _ = world.run()
        self.assertEqual(code, 0)
        self.assertIn("checked 1 packs", out)
        code, _, err = world.run("--slugs", "nope")
        self.assertEqual(code, 2)
        self.assertNotIn("41", err)


    def test_a_value_inside_one_argument_does_not_count_as_another_argument(self):
        world = World(self)
        world.add("demo-a", [5], ["Try coins [1, 2]."], hidden=[([[1, 2], 2], 7)])
        code, out, _ = world.run()
        self.assertEqual(code, 0)
        self.assertNotIn("rung 1 hidden-input", out)
        world2 = World(self)
        world2.add("demo-b", [5], ["Try coins [1, 2] with the amount 2."], hidden=[([[1, 2], 2], 7)])
        code, out, _ = world2.run()
        self.assertEqual(code, 1)
        self.assertIn("demo-b rung 1 hidden-input\n", out)

    def test_the_rest_of_a_longer_number_does_not_count_as_another_argument(self):
        world = World(self)
        world.add("demo-a", [5], ["The total here is -23."], hidden=[([-2, 3], 7)])
        code, out, _ = world.run()
        self.assertEqual(code, 0)
        self.assertNotIn("rung 1 hidden-input", out)
        world2 = World(self)
        world2.add("demo-b", [5], ["Start at -2 and move 3."], hidden=[([-2, 3], 7)])
        code, out, _ = world2.run()
        self.assertEqual(code, 1)
        self.assertIn("demo-b rung 1 hidden-input\n", out)

    def test_a_hint_entry_that_is_not_a_table_is_a_file_error(self):
        world = World(self)
        world.add("demo-a", [41], ["Nudge."])
        with open(os.path.join(world.public, "demo-a", "hints.toml"), "w", encoding="utf-8") as handle:
            handle.write("hint = [42]\n")
        code, out, err = world.run()
        self.assertEqual(code, 2)
        self.assertNotIn("Traceback", err)
        self.assertNotIn("42", err + out)

    def test_invalid_utf8_is_a_file_error_without_content(self):
        world = World(self)
        world.add("demo-a", [41], ["Nudge."])
        with open(os.path.join(world.public, "demo-a", "hints.toml"), "wb") as handle:
            handle.write(b"[[hint]]\nrung = 1\ntext = \"\xff\xfe\"\n")
        code, _, err = world.run()
        self.assertEqual(code, 2)
        self.assertNotIn("Traceback", err)

    def test_a_named_pack_with_a_missing_public_file_is_an_error(self):
        world = World(self)
        world.add("demo-a", [41], ["Nudge."])
        os.remove(os.path.join(world.public, "demo-a", "meta.toml"))
        code, out, _ = world.run()
        self.assertEqual(code, 0)
        self.assertIn("checked 0 packs", out)
        code, _, err = world.run("--slugs", "demo-a")
        self.assertEqual(code, 2)
        self.assertNotIn("Traceback", err)

    def test_an_empty_slug_list_is_a_usage_error(self):
        world = World(self)
        world.add("demo-a", [41], ["Nudge."])
        for value in (",", "", " , "):
            code, _, _ = world.run("--slugs", value)
            self.assertEqual(code, 2, value)


if __name__ == "__main__":
    unittest.main()
