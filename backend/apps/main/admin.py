from django.contrib import admin

from .models import Anime, Genre, UserAnime, AnimeClub

# Register your models here.

admin.site.register(Anime)
admin.site.register(Genre)
admin.site.register(UserAnime)
admin.site.register(AnimeClub)