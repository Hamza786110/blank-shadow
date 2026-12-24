
import os
import uuid

from locust import HttpUser, task, between


class BlankShadowUser(HttpUser):
    wait_time = between(1, 3)

    def on_start(self):
        self.email = f"locust_{uuid.uuid4().hex[:12]}@example.com"
        self.password = "LoadTestPassword123!"

        self.access_token = None

    # -------------------------
    # PUBLIC GET ENDPOINTS
    # -------------------------

    @task(5)
    def homepage(self):
        self.client.get("/", name="GET /")

    @task(2)
    def database_health(self):
        self.client.get("/health/db", name="GET /health/db")

    # -------------------------
    # REGISTRATION
    # -------------------------

    @task(1)
    def register(self):
        if self.access_token:
            return

        response = self.client.post(
            "/auth/register",
            json={
                "name": "Locust Test User",
                "email": self.email,
                "password": self.password,
            },
            name="POST /auth/register",
        )

        if response.status_code == 201:
            self.login()

    # -------------------------
    # LOGIN
    # -------------------------

    def login(self):
        response = self.client.post(
            "/auth/login",
            data={
                "username": self.email,
                "password": self.password,
            },
            name="POST /auth/login",
        )

        if response.status_code == 200:
            self.access_token = response.json().get("access_token")

    # -------------------------
    # AUTHENTICATED PROFILE
    # -------------------------

    @task(2)
    def profile(self):
        if not self.access_token:
            return

        self.client.get(
            "/auth/me",
            headers={
                "Authorization": f"Bearer {self.access_token}"
            },
            name="GET /auth/me",
        )

    # -------------------------
    # LOGOUT
    # -------------------------

    @task(1)
    def logout(self):
        if not self.access_token:
            return

        self.client.post(
            "/auth/logout",
            name="POST /auth/logout",
        )

        self.access_token = None
