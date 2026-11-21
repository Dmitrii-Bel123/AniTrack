from django.urls import path
from .views import UserAnimeListView, UserAnimeDetailView, AnimeSearchView, AddAnimeToListView, StatisticsView, \
    ExportCollectionView, ClubListView, ClubDetailView, ClubAnimeDetailView, ClubMembershipView, ClubAnimeListView

urlpatterns = [
    # User routs
    path('my/', UserAnimeListView.as_view()),
    path('my/<int:pk>/', UserAnimeDetailView.as_view()),

    # Jikan Api
    path('search/', AnimeSearchView.as_view()),
    path('my/add/', AddAnimeToListView.as_view()),

    #Statistics
    path('my/stat/', StatisticsView.as_view()),

    # Export collection
    path('export_collection/', ExportCollectionView.as_view()),

    # Club
    path('clubs/', ClubListView.as_view()), # GET - список клубов, POST - Создать клуб, Поиск /?search=

    # GET - детали клуба, # PATCH - изменить клуб, # Delete - удалить свой клуб
    path('clubs/<int:club_id>/', ClubDetailView.as_view()),

    # Список аниме внутри клуба
    path('clubs/<int:club_id>/anime', ClubAnimeListView.as_view()),

    # Конкретное аниме/удалить
    # А лучше сделать GET anime/<mal_id>/ для универсального переиспользуемого доступа без user_anime.
    path('clubs/<int:club_id>/anime/<int:mal_id>/', ClubAnimeDetailView.as_view()),

    # Подписка/Отписка
    path('clubs/<int:club_id>/membership', ClubMembershipView.as_view()),
    ]
