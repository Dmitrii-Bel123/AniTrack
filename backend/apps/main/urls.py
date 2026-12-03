from django.urls import path
from .views import (UserAnimeListView, UserAnimeDetailView, AnimeSearchView, AddAnimeToListView, StatisticsView, \
    ExportCollectionView, ClubListView, ClubDetailView, ClubAnimeDetailView, ClubMembershipView, AddAnimeToClubView, \
    RemoveAnimeFromClubView)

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
    path('clubs/<int:pk>/', ClubDetailView.as_view()),     # GET - детали клуба, # Delete - удалить свой клуб
    path('<int:mal_id>/', ClubAnimeDetailView.as_view()), # Конкретное аниме/удалить
    path('clubs/<int:club_id>/membership/', ClubMembershipView.as_view()), # Подписка/Отписка
    path('clubs/<int:club_id>/anime/<int:mal_id>/', RemoveAnimeFromClubView.as_view()),
    path('clubs/<int:club_id>/anime/', AddAnimeToClubView.as_view())
    ]
