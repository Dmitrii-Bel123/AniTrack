import requests

from django.db.models import Count, Avg, Q, Sum
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied
from django_filters.rest_framework import DjangoFilterBackend


from .serializers import (UserAnimeListSerializer, UserAnimeDetailSerializer,
                          AnimeSearchSerializer, AnimeCreateSerializer, StatisticSerializer,
                          ClubSerializer, AnimeShortSerializer, ClubDetailSerializer, ClubAnimeCreateSerializer)
from .models import UserAnime, AnimeClub, Anime
from .services import search_anime, get_or_create_anime, fetch_anime_detail, format_anime_details
from .permissions import IsOwnerOrReadOnly



class UserAnimeListView(generics.ListAPIView):
    """
    GET /api/anime/my/

    GET /api/anime/my?ordering=user_rate
    GET /api/anime/my?user_status=PR
    GET /api/anime/my?search=One Piece - Не работает
    Список аниме, которые добавил пользователь
    """
    serializer_class = UserAnimeListSerializer
    permission_classes = [IsAuthenticated, ]
    filter_backends = [OrderingFilter, DjangoFilterBackend, SearchFilter]
    ordering_fields = ['user_rate', 'created_at']
    filterset_fields = ['user_status']
    search_fields = ['anime__title']
    ordering = ['created_at']
    # pagination_class = UserAnimePaginator

    def get_queryset(self):
        return (UserAnime.objects.filter(user=self.request.user)
                    .select_related('anime')
                    .prefetch_related('anime__genres')) # Получаем объекты пользователя



class UserAnimeDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    Детали аниме, добавленного пользователем
    GET    /api/anime/my/<id>/  — детальная страница
    PATCH  /api/anime/my/<id>/  — обновить статус / оценку / заметку
    DELETE /api/anime/my/<id>/  — удалить из списка
    """
    permission_classes = [IsAuthenticated,]
    http_method_names = ['get', 'patch', 'delete']

    def get_queryset(self):
        return UserAnime.objects.filter(user=self.request.user).select_related('anime')

    def get_serializer_class(self):
        """ PATCH использует обычный сериализатор без Jikan """
        if self.request.method=='PATCH':
            return UserAnimeDetailSerializer
        return None


    def retrieve(self, request, *args, **kwargs):
        """ Переопределение. Для отображения более подробной динамической информации из апи """
        user_anime = self.get_object() # автоматически проверяет что объект принадлежит юзеру

        try:
            jikan_data = fetch_anime_detail(user_anime.anime.mal_id)
        except Exception:
            jikan_data = {}

        user_data = UserAnimeDetailSerializer(user_anime).data

        response_data = {
            **format_anime_details(jikan_data),

            # Данные пользователя поверх
            "user_anime_id": user_data["id"],
            "user_status": user_data["user_status"],
            "user_rate": user_data["user_rate"],
            "user_note": user_data["user_note"],
            "user_fav_character": user_data["user_fav_character"],
            "started_at": user_data["started_at"],
            "finished_at": user_data["finished_at"],
            "created_at": user_data["created_at"],
            "updated_at": user_data["updated_at"],
        }

        return Response(response_data)

class AnimeSearchView(APIView):
    """
    GET /api/anime/search/?q=naruto
    Проксируем запрос в Jikan, возвращаем результаты.
    В БД ничего не пишем.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = request.query_params.get('q', '').strip()
        if not query:
            return Response(
                {"detail":"Параметр q обязателен"},
                status=status.HTTP_400_BAD_REQUEST
            )
        try:
            results = search_anime(query)
        except requests.exceptions.Timeout:
            return Response({"detail":"Каталог не ответил вовремя"}, status=status.HTTP_504_GATEWAY_TIMEOUT)
        except requests.exceptions.RequestException:
            return Response({"detail":"Не удалось получить результаты из каталога"}, status=status.HTTP_502_BAD_GATEWAY)

        serializer = AnimeSearchSerializer(instance=results, many=True)
        return Response(serializer.data)

    serializer_class = AnimeSearchSerializer

class AddAnimeToListView(APIView):
    """
    POST /api/anime/my/add/
    Тело: { "mal_id": 1735, "user_status": "plan_to_watch" }

    1. Валидируем входные данные
    2. get_or_create аниме (возможен запрос в Jikan)
    3. Создаём UserAnime, если ещё не добавлено
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = AnimeCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        mal_id = serializer.validated_data['mal_id']
        user_status = serializer.validated_data['user_status']

        # Получаем или создаём аниме в нашей БД
        try:
            anime = get_or_create_anime(mal_id)
        except Exception as e:
            return Response(
                {"detail": f"Ошибка при получении аниме"},
                status=status.HTTP_502_BAD_GATEWAY
            )

        # Проверяем: вдруг пользователь уже добавил это аниме
        user_anime, created = UserAnime.objects.get_or_create(
            user=request.user,
            anime=anime,
            defaults={'user_status':user_status}
        )

        if not created:
            return Response({'detail': 'Аниме уже есть в вашем списке'}, status=status.HTTP_409_CONFLICT)
        return Response(
            UserAnimeDetailSerializer(user_anime).data,
            status=status.HTTP_201_CREATED
        )


class StatisticsView(APIView):
    """"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = UserAnime.objects.filter(user=request.user)

        stats = queryset.aggregate(
            total_anime=Count("id"),
            want=Count("id", filter=Q(user_status=UserAnime.StatusChoices.WANT)),
            watching=Count("id", filter=Q(user_status=UserAnime.StatusChoices.WATCHING)),
            watched=Count("id", filter=Q(user_status=UserAnime.StatusChoices.WATCHED)),
            dropped=Count("id", filter=Q(user_status=UserAnime.StatusChoices.DROPPED)),
            avg_rate=Avg("user_rate"),
            total_episodes=Sum("anime__episodes", filter=Q(user_status=UserAnime.StatusChoices.WATCHED))
        )

        serializer = StatisticSerializer(instance=stats)
        return Response(serializer.data)


class ExportCollectionView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        queryset = (UserAnime.objects.filter(user=self.request.user)
                    .select_related('anime')
                    .prefetch_related('anime__genres'))
        serializer = UserAnimeDetailSerializer(instance=queryset, many=True)

        return Response(serializer.data, headers={
            "Content-Type": "application/json",
            "Content-Disposition": 'attachment; filename="collection.json"',})


class ClubListView(generics.ListCreateAPIView):
    """
       GET /api/anime/clubs/
       GET /api/anime/clubs?ordering=members
       GET /api/anime/my?search=Romance
    """
    queryset = AnimeClub.objects.all().select_related('owner').annotate(member_count=Count('members'))
    serializer_class = ClubSerializer
    permission_classes = [IsAuthenticated,]
    filter_backends = [OrderingFilter, SearchFilter]
    ordering_fields = ['member_count', 'created_at']
    ordering = ['-member_count', 'id']
    search_fields = ['name']

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class ClubDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = AnimeClub.objects.prefetch_related('animes__genres')
    serializer_class = ClubDetailSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly, ]


class ClubAnimeDetailView(APIView):
    permission_classes = [IsAuthenticated,]

    def get(self, request, mal_id):
        try:
            jikan_data = fetch_anime_detail(mal_id)
        except requests.Timeout:
            return Response(
                {'detail': 'Jikan не овтетил вовремя'},
                status=status.HTTP_504_GATEWAY_TIMEOUT
            )
        except requests.RequestException as exc:
            if exc.response is not None and exc.response.status_code == 404:
                return Response(
                    {'detail': 'Аниме не найдено'},
                    status = status.HTTP_404_NOT_FOUND
                )
            return Response(
                {'detail': 'Не удалось загрузить данные из Jikan'},
                status = status.HTTP_502_BAD_GATEWAY
            )
        return Response(format_anime_details(jikan_data))


class ClubMembershipView(APIView):
    """
    Подписка/Отписка
    """
    permission_classes = [IsAuthenticated,]

    def post(self, request, club_id):
        # Подписка
        user = self.request.user
        club = get_object_or_404(AnimeClub, pk=club_id)
        if user.pk == club.owner_id:
            return Response({"detail":"Owner cannot be member"}, status=status.HTTP_400_BAD_REQUEST)
        if club.members.filter(pk=user.pk).exists():
            return Response({"detail":"User already member"}, status=status.HTTP_400_BAD_REQUEST)
        club.members.add(user) # Защитить от повторного входа/выхода
        return Response({"detail": "Member added successfully"}, status=status.HTTP_201_CREATED)

    def delete(self, request, club_id):
        # Отписка
        user = self.request.user
        club = get_object_or_404(AnimeClub, pk=club_id)
        if not club.members.filter(pk=user.pk).exists():
            return Response({"detail": "User is not member"}, status=status.HTTP_400_BAD_REQUEST)
        club.members.remove(user)
        return Response({"detail": "Member deleted successfully"}, status=status.HTTP_200_OK)


class AddAnimeToClubView(APIView):
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly,]

    def post(self, request, club_id):
        club = get_object_or_404(AnimeClub, pk=club_id)
        self.check_object_permissions(self.request, club)
        serializer = ClubAnimeCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        mal_id = serializer.validated_data['mal_id']
        try:
            anime = get_or_create_anime(mal_id)
        except Exception:
            return Response({"detail":"Ошибка при получении аниме"}, status=status.HTTP_502_BAD_GATEWAY)
        club.animes.add(anime)
        return Response({"detail": "Anime added successfully"}, status=status.HTTP_200_OK)

class RemoveAnimeFromClubView(APIView):
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly, ]
    def delete(self, request, club_id, mal_id):
        club = get_object_or_404(AnimeClub, pk=club_id)
        self.check_object_permissions(self.request, club)
        anime = get_object_or_404(club.animes, mal_id=mal_id)
        club.animes.remove(anime)
        return Response({"detail": "Anime deleted successfully"}, status=status.HTTP_200_OK)

