import copy
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ingest_weekly_roster as iwr


class TestIngestWeeklyRoster(unittest.TestCase):
    def test_ignores_volatile_timestamp_and_signed_url_params(self):
        base = {
            "meta": {
                "weekNumber": 8,
                "officialDate": "02/12/2026",
                "remotePdfUrl": "https://sapven.com/download/Leones_20261202.pdf?expires=100&signature=abc",
                "updatedAt": "2026-12-05T19:00:00+00:00",
            },
            "players": [{"name": "Adbert Alzolay", "number": 73}],
            "weeks": [
                {
                    "weekNumber": 8,
                    "remotePdfUrl": "https://sapven.com/download/Leones_20261202.pdf?expires=100&signature=abc",
                    "players": [{"name": "Adbert Alzolay", "number": 73}],
                }
            ],
        }
        rotated = copy.deepcopy(base)
        rotated["meta"]["updatedAt"] = "2026-12-06T18:00:00+00:00"
        rotated["meta"]["remotePdfUrl"] = "https://sapven.com/download/Leones_20261202.pdf?expires=999&signature=xyz"
        rotated["weeks"][0]["remotePdfUrl"] = "https://sapven.com/download/Leones_20261202.pdf?expires=999&signature=xyz"

        with tempfile.TemporaryDirectory() as tmpdir:
            snap_path = os.path.join(tmpdir, "roster_latest.json")
            with open(snap_path, "w", encoding="utf-8") as f:
                json.dump(base, f)

            self.assertFalse(iwr.has_semantic_snapshot_changes(snap_path, rotated))

            new_week = copy.deepcopy(rotated)
            new_week["meta"]["weekNumber"] = 9
            self.assertTrue(iwr.has_semantic_snapshot_changes(snap_path, new_week))

    def test_calculate_week_and_range_for_week_8(self):
        week_num, date_range = iwr.calculate_week_and_range("02/12/2026", "Leones_20261202.pdf")
        self.assertEqual(week_num, 8)
        self.assertEqual(date_range, "02 Dic - 08 Dic 2026")

    def test_normalize_player_key_and_known_mlb_ids(self):
        self.assertEqual(iwr.normalize_player_key("Marvin Alcàntara"), "marvin alcantara")
        self.assertEqual(iwr.normalize_player_key("Wuilfredo Antúnez"), "wuilfredo antunez")
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Gleybert Torres")], 650402)
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Lenin Sosa")], 672820)
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Marvin Alcàntara")], 800421)
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Tomohiro")], 823701)
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Eduardo Figueroa")], 516148)
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Steven Pérez")], 682897)
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Melvin Pineda")], 703941)
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Jesús Vargas")], 660788)
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Wikelman González")], 682790)
        self.assertEqual(iwr.KNOWN_MLB_IDS[iwr.normalize_player_key("Wilkel Hernández")], 665859)


if __name__ == "__main__":
    unittest.main()
