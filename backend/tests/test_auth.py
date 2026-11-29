import pytest
from django.urls import reverse

from .conftest import PASSWORD

pytestmark = pytest.mark.django_db


def login(client, username, password=PASSWORD):
    return client.post(
        reverse("token_obtain_pair"),
        {"username": username, "password": password},
        format="json",
    )


def test_login_returns_access_and_refresh(api_client, user):
    res = login(api_client, "alice")
    assert res.status_code == 200
    assert {"access", "refresh"} <= res.data.keys()


def test_wrong_password_is_401(api_client, user):
    assert login(api_client, "alice", "wrong").status_code == 401


def test_me_with_bearer_token(api_client, user):
    access = login(api_client, "alice").data["access"]
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    res = api_client.get(reverse("me"))
    assert res.status_code == 200
    assert res.data["username"] == "alice"


def test_refresh_returns_new_access_token(api_client, user):
    refresh = login(api_client, "alice").data["refresh"]
    res = api_client.post(reverse("token_refresh"), {"refresh": refresh}, format="json")
    assert res.status_code == 200
    assert "access" in res.data


def test_tampered_token_is_401(api_client, user):
    access = login(api_client, "alice").data["access"]
    tampered = access[:-1] + ("A" if access[-1] != "A" else "B")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tampered}")
    assert api_client.get(reverse("me")).status_code == 401


def test_no_token_is_401(api_client):
    assert api_client.get(reverse("product-list")).status_code == 401
