from platform import release

import requests
import logging

from django.db import IntegrityError, transaction

from .models import Anime, Genre

logger = logging.getLogger(__name__)

JIKAN_API_URL = "https://api.tenrai.org/v1/"

def search_anime(query: str) -> list:
    """Поиск аниме через Jikan. Ничего не сохраняем."""
    params = {'q':query, "limit":10}
    response = requests.get(f'{JIKAN_API_URL}anime/', params=params, timeout=10)
    response.raise_for_status()
    data = response.json()
    results = data.get('data') if isinstance(data, dict) else None
    if not isinstance(results, list):
        raise requests.exceptions.RequestException(
            "Каталог вернул ответ без списка data"
        )
    return results


def fetch_anime_detail(mal_id: int) -> dict:
    """Получить полные данные об аниме по mal_id."""
    url = f'{JIKAN_API_URL}anime/{mal_id}/'
    response = requests.get(url, timeout=10)
    response.raise_for_status()
    body = response.json()
    anime = body.get('data') if isinstance(body, dict) else None
    if not isinstance(anime, dict) or anime.get('mal_id') != mal_id:
        raise requests.RequestException('Некорректный ответ jikan')
    return anime


def format_anime_details(jikan_data):
    return {
        # Из Jikan
        "mal_id": jikan_data.get("mal_id"),
        "url": jikan_data.get("url"),
        "title": jikan_data.get("title"),
        "title_japanese": jikan_data.get("title_japanese"),
        "source": jikan_data.get("source"),
        "synopsis": jikan_data.get("synopsis"),
        "episodes": jikan_data.get("episodes"),
        "status": jikan_data.get("status"),  # OnAir / Finished и т.д.
        "airing": jikan_data.get("airing"),  # Выходит ли еще
        "score": jikan_data.get("score"),  # оценка MAL
        "year": jikan_data.get("year"),
        "poster": (
            jikan_data.get("images", {})
            .get("jpg", {})
            .get("large_image_url")  # large — для детальной страницы
        ),
        "genres": [
            g["name"] for g in jikan_data.get("genres", [])
        ],
        "studios": [
            s["name"] for s in jikan_data.get("studios", [])
        ],
        "trailer": (jikan_data.get("trailer") or {}).get("url")
    }


def get_or_create_anime(mal_id: int) -> Anime:
    """
    Главная функция — вызывается когда пользователь добавляет аниме.
    Если аниме уже есть в нашей БД — просто возвращаем.
    Если нет — тянем с Jikan и сохраняем.
    """
    try:
        anime = Anime.objects.get(mal_id=mal_id)
        return anime
    except Anime.DoesNotExist:
        logger.info(f"В БД нет, идём в Jikan")

    api_data = fetch_anime_detail(mal_id)

    try:
        with transaction.atomic():
            anime = Anime.objects.create(
                mal_id=api_data['mal_id'],
                title=api_data['title'],
                poster=api_data.get('images', {}).get('jpg', {}).get('image_url', ""),
                episodes=api_data.get('episodes') or 0,
            )

            genres = []
            for genre_data in api_data.get("genres", []):
                genre, _ = Genre.objects.get_or_create(title=genre_data["name"])
                genres.append(genre)

            anime.genres.set(genres)
            return anime

    except IntegrityError:
        logger.warning(f'!!! Race condition !!!')
        return Anime.objects.get(mal_id=mal_id)