"""
AstroCalc Core Engine - Constants & Astronomical Definitions
All astrological symbols, identifiers, signs, house systems, and speed benchmarks.
"""

from typing import Dict, List, Any
import swisseph as swe

# Swiss Ephemeris Object Mapping
PLANET_IDS = {
    "Sun": swe.SUN,
    "Moon": swe.MOON,
    "Mercury": swe.MERCURY,
    "Venus": swe.VENUS,
    "Mars": swe.MARS,
    "Jupiter": swe.JUPITER,
    "Saturn": swe.SATURN,
    "Uranus": swe.URANUS,
    "Neptune": swe.NEPTUNE,
    "Pluto": swe.PLUTO,
    "North Node (True)": swe.TRUE_NODE,
    "North Node (Mean)": swe.MEAN_NODE,
    "Lilith (Mean)": swe.MEAN_APOG,
    "Lilith (True)": swe.OSCU_APOG,
    "Chiron": swe.CHIRON,
}

# Object metadata: glyph, russian name, category, default included in aspectarium
OBJECT_METADATA: Dict[str, Dict[str, Any]] = {
    "Sun": {
        "id": "Sun",
        "name_en": "Sun",
        "name_ru": "Солнце",
        "glyph": "☉",
        "type": "luminary",
        "aspectable": True,
        "mean_speed": 0.9856, # degrees per day
    },
    "Moon": {
        "id": "Moon",
        "name_en": "Moon",
        "name_ru": "Луна",
        "glyph": "☽",
        "type": "luminary",
        "aspectable": True,
        "mean_speed": 13.1764, # degrees per day
    },
    "Mercury": {
        "id": "Mercury",
        "name_en": "Mercury",
        "name_ru": "Меркурий",
        "glyph": "☿",
        "type": "personal",
        "aspectable": True,
        "mean_speed": 1.3833,
    },
    "Venus": {
        "id": "Venus",
        "name_en": "Venus",
        "name_ru": "Венера",
        "glyph": "♀",
        "type": "personal",
        "aspectable": True,
        "mean_speed": 1.2000,
    },
    "Mars": {
        "id": "Mars",
        "name_en": "Mars",
        "name_ru": "Марс",
        "glyph": "♂",
        "type": "personal",
        "aspectable": True,
        "mean_speed": 0.5240,
    },
    "Jupiter": {
        "id": "Jupiter",
        "name_en": "Jupiter",
        "name_ru": "Юпитер",
        "glyph": "♃",
        "type": "social",
        "aspectable": True,
        "mean_speed": 0.0831,
    },
    "Saturn": {
        "id": "Saturn",
        "name_en": "Saturn",
        "name_ru": "Сатурн",
        "glyph": "♄",
        "type": "social",
        "aspectable": True,
        "mean_speed": 0.0336,
    },
    "Uranus": {
        "id": "Uranus",
        "name_en": "Uranus",
        "name_ru": "Уран",
        "glyph": "♅",
        "type": "transpersonal",
        "aspectable": True,
        "mean_speed": 0.0117,
    },
    "Neptune": {
        "id": "Neptune",
        "name_en": "Neptune",
        "name_ru": "Нептун",
        "glyph": "♆",
        "type": "transpersonal",
        "aspectable": True,
        "mean_speed": 0.0060,
    },
    "Pluto": {
        "id": "Pluto",
        "name_en": "Pluto",
        "name_ru": "Плутон",
        "glyph": "♇",
        "type": "transpersonal",
        "aspectable": True,
        "mean_speed": 0.0040,
    },
    "North Node": {
        "id": "North Node",
        "name_en": "North Node",
        "name_ru": "Северный Узел (Раху)",
        "glyph": "☊",
        "type": "node",
        "aspectable": True,
        "mean_speed": -0.0529,
    },
    "South Node": {
        "id": "South Node",
        "name_en": "South Node",
        "name_ru": "Южный Узел (Кету)",
        "glyph": "☋",
        "type": "node",
        "aspectable": False, # Usually opposite of North Node
        "mean_speed": -0.0529,
    },
    "Lilith": {
        "id": "Lilith",
        "name_en": "Lilith",
        "name_ru": "Лилит (Чёрная Луна)",
        "glyph": "⚸",
        "type": "point",
        "aspectable": True,
        "mean_speed": 0.1114,
    },
    "Chiron": {
        "id": "Chiron",
        "name_en": "Chiron",
        "name_ru": "Хирон",
        "glyph": "⚷",
        "type": "centaur",
        "aspectable": True,
        "mean_speed": 0.0200,
    },
    "Fortune": {
        "id": "Fortune",
        "name_en": "Part of Fortune",
        "name_ru": "Колесо Фортуны (Парс Фортуны)",
        "glyph": "⊗",
        "type": "arabic_part",
        "aspectable": False,
        "mean_speed": None,
    },
    "Vertex": {
        "id": "Vertex",
        "name_en": "Vertex",
        "name_ru": "Вертекс",
        "glyph": "Vx",
        "type": "angle_point",
        "aspectable": False,
        "mean_speed": None,
    },
}

# 12 Zodiac Signs
ZODIAC_SIGNS: List[Dict[str, Any]] = [
    {"index": 0, "name_en": "Aries", "name_ru": "Овен", "glyph": "♈", "element": "Fire", "element_ru": "Огонь", "modality": "Cardinal", "ruler": "Mars", "start_deg": 0},
    {"index": 1, "name_en": "Taurus", "name_ru": "Телец", "glyph": "♉", "element": "Earth", "element_ru": "Земля", "modality": "Fixed", "ruler": "Venus", "start_deg": 30},
    {"index": 2, "name_en": "Gemini", "name_ru": "Близнецы", "glyph": "♊", "element": "Air", "element_ru": "Воздух", "modality": "Mutable", "ruler": "Mercury", "start_deg": 60},
    {"index": 3, "name_en": "Cancer", "name_ru": "Рак", "glyph": "♋", "element": "Water", "element_ru": "Вода", "modality": "Cardinal", "ruler": "Moon", "start_deg": 90},
    {"index": 4, "name_en": "Leo", "name_ru": "Лев", "glyph": "♌", "element": "Fire", "element_ru": "Огонь", "modality": "Fixed", "ruler": "Sun", "start_deg": 120},
    {"index": 5, "name_en": "Virgo", "name_ru": "Дева", "glyph": "♍", "element": "Earth", "element_ru": "Земля", "modality": "Mutable", "ruler": "Mercury", "start_deg": 150},
    {"index": 6, "name_en": "Libra", "name_ru": "Весы", "glyph": "♎", "element": "Air", "element_ru": "Воздух", "modality": "Cardinal", "ruler": "Venus", "start_deg": 180},
    {"index": 7, "name_en": "Scorpio", "name_ru": "Скорпион", "glyph": "♏", "element": "Water", "element_ru": "Вода", "modality": "Fixed", "ruler": "Pluto", "start_deg": 210},
    {"index": 8, "name_en": "Sagittarius", "name_ru": "Стрелец", "glyph": "♐", "element": "Fire", "element_ru": "Огонь", "modality": "Mutable", "ruler": "Jupiter", "start_deg": 240},
    {"index": 9, "name_en": "Capricorn", "name_ru": "Козерог", "glyph": "♑", "element": "Earth", "element_ru": "Земля", "modality": "Cardinal", "ruler": "Saturn", "start_deg": 270},
    {"index": 10, "name_en": "Aquarius", "name_ru": "Водолей", "glyph": "♒", "element": "Air", "element_ru": "Воздух", "modality": "Fixed", "ruler": "Uranus", "start_deg": 300},
    {"index": 11, "name_en": "Pisces", "name_ru": "Рыбы", "glyph": "♓", "element": "Water", "element_ru": "Вода", "modality": "Mutable", "ruler": "Neptune", "start_deg": 330},
]

# House Systems supported by Swiss Ephemeris
HOUSE_SYSTEMS: Dict[str, Dict[str, str]] = {
    "P": {"code": "P", "name_en": "Placidus", "name_ru": "Плацидус (Placidus)", "desc": "Самая популярная система в современной западной астрологии"},
    "K": {"code": "K", "name_en": "Koch", "name_ru": "Кох (Koch)", "desc": "Точная система пространственно-временных пропорций"},
    "W": {"code": "W", "name_en": "Whole Sign", "name_ru": "Равнодомная от знака (Whole Sign)", "desc": "Древняя эллинистическая система: знак Асцендента = 1 дом целиком"},
    "E": {"code": "E", "name_en": "Equal (from Asc)", "name_ru": "Равнодомная от ASC (Equal)", "desc": "Каждый дом ровно 30 градусов, начиная от градуса ASC"},
    "R": {"code": "R", "name_en": "Regiomontanus", "name_ru": "Региомонтанус (Regiomontanus)", "desc": "Классическая система хорарной и средневековой астрологии"},
    "C": {"code": "C", "name_en": "Campanus", "name_ru": "Кампанус (Campanus)", "desc": "Деление первого вертикала"},
    "O": {"code": "O", "name_en": "Porphyry", "name_ru": "Порфирий (Porphyry)", "desc": "Простое деление квадрантов на 3 равные части"},
    "T": {"code": "T", "name_en": "Topocentric", "name_ru": "Топоцентрическая (Polich-Page)", "desc": "Система Полич-Пейдж, близкая к Плацидусу"},
    "M": {"code": "M", "name_en": "Morinus", "name_ru": "Моринус (Morinus)", "desc": "Экваториальная система Морена де Вильфранша"},
    "B": {"code": "B", "name_en": "Alcabitius", "name_ru": "Алькабитус (Alcabitius)", "desc": "Классическая арабская система квадрантов"},
}

# Major Aspects definition (Classical & Standard Astrological Orbs: 6° to 9°)
ASPECTS_DEFINITION: List[Dict[str, Any]] = [
    {
        "id": "conjunction",
        "name_en": "Conjunction",
        "name_ru": "Соединение",
        "glyph": "☌",
        "angle": 0.0,
        "default_orb": 7.0,
        "luminary_orb": 9.0,
        "is_major": True,
        "nature": "neutral",
        "color": "#eab308", # amber / gold
    },
    {
        "id": "sextile",
        "name_en": "Sextile",
        "name_ru": "Секстиль",
        "glyph": "⚹",
        "angle": 60.0,
        "default_orb": 6.0,
        "luminary_orb": 7.0,
        "is_major": True,
        "nature": "harmonious",
        "color": "#38bdf8", # cyan/light blue
    },
    {
        "id": "square",
        "name_en": "Square",
        "name_ru": "Квадрат",
        "glyph": "□",
        "angle": 90.0,
        "default_orb": 7.0,
        "luminary_orb": 8.5,
        "is_major": True,
        "nature": "dynamic",
        "color": "#ef4444", # red
    },
    {
        "id": "trine",
        "name_en": "Trine",
        "name_ru": "Тригон",
        "glyph": "△",
        "angle": 120.0,
        "default_orb": 7.0,
        "luminary_orb": 8.5,
        "is_major": True,
        "nature": "harmonious",
        "color": "#3b82f6", # blue
    },
    {
        "id": "opposition",
        "name_en": "Opposition",
        "name_ru": "Оппозиция",
        "glyph": "☍",
        "angle": 180.0,
        "default_orb": 7.0,
        "luminary_orb": 9.0,
        "is_major": True,
        "nature": "dynamic",
        "color": "#dc2626", # deep red
    },
]

# Russian Grammar & Declension definitions for standard astrological sentences
RUSSIAN_ZODIAC_PREPOSITIONAL = [
    "в Овне", "в Тельце", "в Близнецах", "в Раке",
    "во Льве", "в Деве", "в Весах", "в Скорпионе",
    "в Стрельце", "в Козероге", "в Водолее", "в Рыбах"
]

OBJECTS_GRAMMAR_RU: Dict[str, Dict[str, str]] = {
    "Sun": {
        "prog_nominative": "Прогрессивное Солнце",
        "natal_nominative": "Натальное Солнце",
        "natal_genitive": "натального Солнца",
        "natal_dative": "натальному Солнцу",
        "natal_instrumental": "натальным Солнцем",
    },
    "Moon": {
        "prog_nominative": "Прогрессивная Луна",
        "natal_nominative": "Натальная Луна",
        "natal_genitive": "натальной Луны",
        "natal_dative": "натальной Луне",
        "natal_instrumental": "натальной Луной",
    },
    "Mercury": {
        "prog_nominative": "Прогрессивный Меркурий",
        "natal_nominative": "Натальный Меркурий",
        "natal_genitive": "натального Меркурия",
        "natal_dative": "натальному Меркурию",
        "natal_instrumental": "натальным Меркурием",
    },
    "Venus": {
        "prog_nominative": "Прогрессивная Венера",
        "natal_nominative": "Натальная Венера",
        "natal_genitive": "натальной Венеры",
        "natal_dative": "натальной Венере",
        "natal_instrumental": "натальной Венерой",
    },
    "Mars": {
        "prog_nominative": "Прогрессивный Марс",
        "natal_nominative": "Натальный Марс",
        "natal_genitive": "натального Марса",
        "natal_dative": "натальному Марсу",
        "natal_instrumental": "натальным Марсом",
    },
    "Jupiter": {
        "prog_nominative": "Прогрессивный Юпитер",
        "natal_nominative": "Натальный Юпитер",
        "natal_genitive": "натального Юпитера",
        "natal_dative": "натальному Юпитеру",
        "natal_instrumental": "натальным Юпитером",
    },
    "Saturn": {
        "prog_nominative": "Прогрессивный Сатурн",
        "natal_nominative": "Натальный Сатурн",
        "natal_genitive": "натального Сатурна",
        "natal_dative": "натальному Сатурну",
        "natal_instrumental": "натальным Сатурном",
    },
    "Uranus": {
        "prog_nominative": "Прогрессивный Уран",
        "natal_nominative": "Натальный Уран",
        "natal_genitive": "натального Урана",
        "natal_dative": "натальному Урану",
        "natal_instrumental": "натальным Ураном",
    },
    "Neptune": {
        "prog_nominative": "Прогрессивный Нептун",
        "natal_nominative": "Натальный Нептун",
        "natal_genitive": "натального Нептуна",
        "natal_dative": "натальному Нептуну",
        "natal_instrumental": "натальным Нептуном",
    },
    "Pluto": {
        "prog_nominative": "Прогрессивный Плутон",
        "natal_nominative": "Натальный Плутон",
        "natal_genitive": "натального Плутона",
        "natal_dative": "натальному Плутону",
        "natal_instrumental": "натальным Плутоном",
    },
    "North Node": {
        "prog_nominative": "Прогрессивный Северный Узел",
        "natal_nominative": "Натальный Северный Узел",
        "natal_genitive": "натального Северного Узла",
        "natal_dative": "натальному Северному Узлу",
        "natal_instrumental": "натальным Северным Узлом",
    },
    "South Node": {
        "prog_nominative": "Прогрессивный Южный Узел",
        "natal_nominative": "Натальный Южный Узел",
        "natal_genitive": "натального Южного Узла",
        "natal_dative": "натальному Южному Узлу",
        "natal_instrumental": "натальным Южным Узлом",
    },
    "Lilith": {
        "prog_nominative": "Прогрессивная Лилит",
        "natal_nominative": "Натальная Лилит",
        "natal_genitive": "натальной Лилит",
        "natal_dative": "натальной Лилит",
        "natal_instrumental": "натальной Лилит",
    },
    "Chiron": {
        "prog_nominative": "Прогрессивный Хирон",
        "natal_nominative": "Натальный Хирон",
        "natal_genitive": "натального Хирона",
        "natal_dative": "натальному Хирону",
        "natal_instrumental": "натальным Хироном",
    },
    "Fortune": {
        "prog_nominative": "Прогрессивный Парс Фортуны",
        "natal_nominative": "Натальный Парс Фортуны",
        "natal_genitive": "натального Парса Фортуны",
        "natal_dative": "натальному Парсу Фортуны",
        "natal_instrumental": "натальным Парсом Фортуны",
    },
    "Vertex": {
        "prog_nominative": "Прогрессивный Вертекс",
        "natal_nominative": "Натальный Вертекс",
        "natal_genitive": "натального Вертекса",
        "natal_dative": "натальному Вертексу",
        "natal_instrumental": "натальным Вертексом",
    },
    "ASC": {
        "prog_nominative": "Прогрессивный ASC",
        "natal_nominative": "Натальный ASC",
        "natal_genitive": "натального ASC",
        "natal_dative": "натальному ASC",
        "natal_instrumental": "натальным ASC",
    },
    "MC": {
        "prog_nominative": "Прогрессивный MC",
        "natal_nominative": "Натальный MC",
        "natal_genitive": "натального MC",
        "natal_dative": "натальному MC",
        "natal_instrumental": "натальным MC",
    },
}
