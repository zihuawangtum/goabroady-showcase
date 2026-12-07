"""Regression examples for the published source-validation extract."""

import importlib.util
import pathlib
import sys
import unittest

sys.dont_write_bytecode = True
sample = pathlib.Path(__file__).with_name("source-validation.py")
spec = importlib.util.spec_from_file_location("source_validation", sample)
assert spec and spec.loader
validation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(validation)


class SourceValidationTests(unittest.TestCase):
    def test_programme_subdomain_and_source_category_are_preserved(self):
        official = "northbridge.example"
        url = "https://admissions.northbridge.example/programmes/mechanical-engineering"
        result = validation._official_source_item({"url": url, "supports": "academic"}, official)
        self.assertEqual(result["url"], url)
        self.assertEqual(result["supports"], "academic")

    def test_a_cross_domain_link_is_rejected(self):
        source = {"url": "https://aggregator.example/northbridge", "supports": "deadline"}
        self.assertIsNone(validation._official_source_item(source, "northbridge.example"))

    def test_insecure_urls_are_rejected(self):
        self.assertIsNone(validation._official_source_item("http://northbridge.example", "northbridge.example"))

    def test_deadline_keeps_date_intake_and_same_domain_evidence(self):
        deadline = {"label": "International deadline", "date": "2027-04-30", "intake": "Autumn 2027",
                    "source_url": "https://admissions.northbridge.example/deadlines"}
        self.assertEqual(validation._recommendation_deadline(deadline, "northbridge.example"), {
            **deadline, "note": "",
        })
        other = {**deadline, "source_url": "https://aggregator.example/deadlines"}
        self.assertIsNone(validation._recommendation_deadline(other, "northbridge.example"))


if __name__ == "__main__":
    unittest.main()

