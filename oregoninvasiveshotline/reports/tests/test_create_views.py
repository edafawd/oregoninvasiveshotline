import json

from django.conf import settings
from django.urls import reverse
from django.test import TestCase

from model_bakery.baker import make

from oregoninvasiveshotline.species.models import Category, Species

from ..models import Report


class ClassicCreateViewTest(TestCase):

    def test_get(self):
        c1 = make(Category)
        c2 = make(Category)
        s1 = make(Species, category=c1)
        s2 = make(Species, category=c1)
        make(Species, category=c2)
        response = self.client.get(reverse("reports-create-old"))
        self.assertEqual(response.status_code, 200)
        # make sure the category_id_to_species_id gets populated
        self.assertEqual(set(json.loads(response.context['category_id_to_species_id'])[str(c1.pk)]), set([s1.pk, s2.pk]))
        # The banner links to the canonical wizard URL, not the legacy alias.
        self.assertNotContains(response, f'href="{reverse("reports-create-new")}"')

    def test_post(self):
        data = {
            "location": "back ally",
            "point": "SRID=4326;POINT(-6.7236328125 8.61328125)",
            "reported_category": make(Category).pk,
            "description": "It was HUGE",
            "questions": "question",
            "prefix": "Dr.",
            "first_name": "John",
            "last_name": "Evil",
            "suffix": "PHD",
            "email": "john@example.com",
            "form-TOTAL_FORMS": "0",
            "form-INITIAL_FORMS": "0",
            "form-MIN_NUM_FORMS": "0",
            "form-MAX_NUM_FORMS": "1000",
        }

        response = self.client.post(reverse("reports-create-old"), data)
        report = Report.objects.order_by("-pk").first()
        assert report is not None
        self.assertRedirects(response, reverse("reports-detail", args=[report.pk]))
        session = self.client.session
        # make sure the report_ids in the session gets updated
        self.assertIn(report.pk, session['report_ids'])


class NewCreateViewRouteTest(TestCase):

    def test_get(self):
        for route_name in ("reports-create", "reports-create-new"):
            with self.subTest(route_name=route_name):
                response = self.client.get(reverse(route_name), HTTP_X_INERTIA="true")
                self.assertEqual(response.status_code, 200)
                page = response.json()
                self.assertEqual(page["component"], "reportWizard")
                self.assertEqual(page["props"]["submit_url"], reverse("reports-create"))
                self.assertEqual(page["props"]["google_api_key"], settings.GOOGLE_API_KEY)
                self.assertEqual(page["props"]["google_map_id"], settings.GOOGLE_MAP_ID)

    def test_csp_does_not_allow_pyinsect_sources(self):
        for route_name in ("home", "reports-create", "reports-create-old"):
            with self.subTest(route_name=route_name):
                policy = self.client.get(reverse(route_name)).headers["Content-Security-Policy"]
                self.assertNotIn("wasm-unsafe-eval", policy)
                self.assertNotIn("openstreetmap.org", policy)
                self.assertIn("https://maps.googleapis.com", policy)


class PyinsectCreateViewTest(TestCase):

    def test_get(self):
        category = make(Category, name="Insects")
        species = make(Species, category=category, scientific_name="Agrilus planipennis")
        response = self.client.get(reverse("reports-create-pyinsect"), HTTP_X_INERTIA="true")
        self.assertEqual(response.status_code, 200)
        page = response.json()
        self.assertEqual(page["component"], "pyinsectDetect")
        self.assertEqual(page["props"]["submit_url"], reverse("reports-create-pyinsect"))
        self.assertEqual(page["props"]["model_url"], settings.PYINSECT_MODEL_URL)
        self.assertNotIn("google_api_key", page["props"])
        self.assertIn(
            species.pk,
            [s["species_id"] for c in page["props"]["categories"] for s in c["species"]],
        )

    def test_csp_allows_the_ai_model_and_place_search(self):
        response = self.client.get(reverse("reports-create-pyinsect"))
        policy = response.headers["Content-Security-Policy"]
        self.assertIn("'wasm-unsafe-eval'", policy)
        self.assertIn(settings.PYINSECT_MODEL_URL, policy)
        self.assertIn("https://nominatim.openstreetmap.org", policy)

    def test_post(self):
        data = {
            "find_description": "Photos taken with Pyinsect Detect.",
            "category": make(Category).pk,
            "is_species_unknown": "true",
            "location_description": "By the creek",
            "latitude": "45.52",
            "longitude": "-122.67",
            "first_name": "Ash",
            "last_name": "Tree",
            "email": "ash@example.com",
        }
        self.client.post(reverse("reports-create-pyinsect"), data)
        report = Report.objects.get()
        self.assertIn(report.pk, self.client.session["report_ids"])
