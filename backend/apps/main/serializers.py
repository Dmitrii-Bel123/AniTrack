from rest_framework import serializers

from apps.users.serializers import PublicUserSerializer
from .models import UserAnime, Genre, Anime, AnimeClub


# ─── Вспомогательные ─────────────────────────────────────────────────────────
class GenreSerializer(serializers.ModelSerializer):
    class Meta:
        model = Genre
        fields = ['id', 'title']
        read_only_fields = ['id']


# ─── Аниме ───────────────────────────────────────────────────────────────────
class AnimeShortSerializer(serializers.ModelSerializer):
    genres = GenreSerializer(many=True, read_only=True)

    """Только то что нужно для списка"""
    class Meta:
        model = Anime
        fields = ['id', 'mal_id', 'title', 'genres', 'poster', 'episodes']


class AnimeDetailSerializer(serializers.ModelSerializer):
    """Детальная информация об аниме"""
    genres = GenreSerializer(many=True, read_only=True)

    class Meta:
        model = Anime
        fields = ['id', 'mal_id', 'title', 'poster', 'episodes', 'genres']


# ─── UserAnime ────────────────────────────────────────────────────────────────
class UserAnimeListSerializer(serializers.ModelSerializer):
    """
        Список аниме пользователя.
        Показываем короткую инфу об аниме + статус.
    """
    anime = AnimeShortSerializer(read_only=True)

    class Meta:
        model = UserAnime
        fields = ['id', 'anime', 'user_rate', 'user_status', 'created_at']
        read_only_fields = ['id']


class UserAnimeDetailSerializer(serializers.ModelSerializer):
    """
    Детальная страница конкретного аниме из списка пользователя.
    Аниме — read_only (его не меняем здесь).
    Остальные поля — редактируемые.
    """
    anime = AnimeDetailSerializer(read_only=True)

    class Meta:
        model = UserAnime
        fields = ['id', 'anime', 'user_note',
                  'user_rate', 'user_fav_character',
                  'user_status', 'started_at', 'finished_at',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'anime', 'created_at', 'updated_at']


# ─── API serializers ────────────────────────────────────────────────────────────────
class AnimeSearchSerializer(serializers.Serializer):
    """Только для отображения результатов поиска без сохранения — не ModelSerializer."""
    mal_id = serializers.IntegerField(min_value=0)
    title = serializers.CharField()
    poster = serializers.SerializerMethodField(required=False, allow_null=True)
    episodes = serializers.IntegerField(required=False, allow_null=True)
    genres = serializers.SerializerMethodField(required=False, allow_null=True)
    synopsis = serializers.CharField(required=False, allow_null=True)

    def get_poster(self, obj):
        return obj.get('images', {}).get('jpg', {}).get('image_url')

    def get_genres(self, obj):
        return [genre["name"] for genre in obj.get('genres', [])]


# Для добавления аниме в список
class AnimeCreateSerializer(serializers.Serializer):
    mal_id = serializers.IntegerField()
    user_status = serializers.ChoiceField(UserAnime.StatusChoices, default=UserAnime.StatusChoices.WANT)

    def validate_mal_id(self, value):
        if value <= 0:
            raise serializers.ValidationError('Mal id must be positive')
        return value


# ─── Statistic ────────────────────────────────────────────────────────────────
class StatisticSerializer(serializers.Serializer):
    total_anime = serializers.IntegerField()
    want = serializers.IntegerField()
    watching = serializers.IntegerField()
    watched = serializers.IntegerField()
    dropped = serializers.IntegerField()
    avg_rate = serializers.FloatField()
    total_episodes = serializers.IntegerField()


# ─── Anime Clubs ────────────────────────────────────────────────────────────────
class ClubSerializer(serializers.ModelSerializer):
    owner = PublicUserSerializer(read_only=True)
    member_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = AnimeClub
        fields = ['id', 'name', 'description', 'owner', 'member_count', 'created_at']
        read_only_fields = ['member_count', 'owner']

class ClubDetailSerializer(serializers.ModelSerializer):
    animes = AnimeShortSerializer(many=True, read_only=True)
    is_member = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    def get_is_member(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.members.filter(id=request.user.id).exists()
        return False

    def get_is_owner(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return request.user.pk == obj.owner_id
        return False

    class Meta:
        model = AnimeClub
        fields = ['id', 'name', 'description', 'animes', 'is_member', 'is_owner']


class ClubAnimeCreateSerializer(serializers.Serializer):
    mal_id = serializers.IntegerField()

    # В целом этот метод можно заменить на min_value, если передать его в параметры IntegerField()
    def validate_mal_id(self, value):
        if value <= 0:
            raise serializers.ValidationError('Mal id must be positive')
        return value