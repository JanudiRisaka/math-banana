import os
import unittest
from urllib.parse import urlsplit

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as conditions
from selenium.webdriver.support.ui import WebDriverWait


class NavigationTests(unittest.TestCase):
    def setUp(self):
        options = Options()
        options.add_argument("--headless")
        options.add_argument("--window-size=1280,900")
        self.browser = webdriver.Chrome(options=options)
        self.addCleanup(self.browser.quit)
        self.wait = WebDriverWait(self.browser, 15)
        self.base_url = os.getenv("QA_CLIENT_URL", "http://localhost:5173").rstrip("/")

    def expect_sign_in(self):
        self.wait.until(lambda browser: urlsplit(browser.current_url).path == "/signin")
        self.wait.until(conditions.visibility_of_element_located((By.ID, "email")))
        self.wait.until(conditions.visibility_of_element_located((By.ID, "password")))

    def test_start_adventure_opens_sign_in_for_signed_out_visitor(self):
        self.browser.get(self.base_url)
        start = (By.XPATH, "//button[normalize-space(.)='Start Adventure']")
        self.wait.until(conditions.element_to_be_clickable(start)).click()
        self.expect_sign_in()

    def test_signed_out_visitor_cannot_open_profile(self):
        self.browser.get(f"{self.base_url}/profile")
        self.expect_sign_in()


if __name__ == "__main__":
    unittest.main(verbosity=2)
