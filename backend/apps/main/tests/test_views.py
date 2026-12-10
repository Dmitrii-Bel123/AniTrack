from unittest.mock import patch

import pytest
import requests
from rest_framework.test import APIClient

from apps.users.models import User

@pytest.mark.django_db
@pytest.mark.parametrize(
    ("payload", "error", "expected_status"),
    [
        pytest.param({"data": []}, None, 200, id="empty-results"),
        pytest.param(None, requests.exceptions.Timeout(), 504, id="timeout"),
        pytest.param({"data": None}, None, 502, id="invalid-response"),
    ],
)
def test_anime_search(django_user_model, payload, error, expected_status):
    user = User.objects.create_user(username="test_user")
    client = APIClient()
    client.force_authenticate(user=user)

    with patch("apps.main.services.requests.get") as mock_get:
        if error is not None:
            mock_get.side_effect = error
        else:
            mock_get.return_value.raise_for_status.return_value = None
            mock_get.return_value.json.return_value = payload

        response = client.get("/api/anime/search/", {"q": "naruto"})

    mock_get.assert_called_once()
    assert response.status_code == expected_status

    if expected_status == 200:
        assert response.json() == []
    else:
        assert "detail" in response.json()