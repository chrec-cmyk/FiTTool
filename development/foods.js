(function (root) {
  "use strict";
  const foods = [
  {
    "id": "usda-173904",
    "name": "Haferflocken, trocken",
    "per100": {
      "kcal": 379.0,
      "protein": 13.15,
      "fat": 6.52,
      "carbs": 57.6,
      "fiber": 10.1,
      "sugar": 0.99,
      "saturatedFat": 1.11,
      "salt": 0.015
    },
    "portionGrams": 50,
    "portionLabel": "kleine Schale (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/173904/nutrients",
      "reference": "FDC 173904; NDB 8120; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Trocken, nicht gekocht; keine Zusätze.",
    "assumptions": [
      "Trocken, nicht gekocht; keine Zusätze.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-171284",
    "name": "Naturjoghurt, Vollmilch",
    "per100": {
      "kcal": 61.0,
      "protein": 3.47,
      "fat": 3.25,
      "carbs": 4.66,
      "fiber": 0.0,
      "sugar": 4.66,
      "saturatedFat": 2.096,
      "salt": 0.115
    },
    "portionGrams": 150,
    "portionLabel": "kleiner Becher (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/171284/nutrients",
      "reference": "FDC 171284; NDB 1116; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Naturjoghurt aus Vollmilch, ungesüßt; Fettgehalt des eigenen Produkts kann abweichen.",
    "assumptions": [
      "Naturjoghurt aus Vollmilch, ungesüßt; Fettgehalt des eigenen Produkts kann abweichen.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-172217",
    "name": "Vollmilch, 3,25 % Fett",
    "per100": {
      "kcal": 61.0,
      "protein": 3.15,
      "fat": 3.27,
      "carbs": 4.78,
      "fiber": 0.0,
      "sugar": 5.05,
      "saturatedFat": 1.865,
      "salt": 0.1075
    },
    "portionGrams": 200,
    "portionLabel": "Glas (Vorschlag in g)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/172217/nutrients",
      "reference": "FDC 172217; NDB 1211; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "3,25 % Fett; ohne zugesetztes Vitamin A/D. Bezug auf Gramm, nicht Milliliter.",
    "assumptions": [
      "3,25 % Fett; ohne zugesetztes Vitamin A/D. Bezug auf Gramm, nicht Milliliter.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-173944",
    "name": "Banane, roh",
    "per100": {
      "kcal": 89.0,
      "protein": 1.09,
      "fat": 0.33,
      "carbs": 20.24,
      "fiber": 2.6,
      "sugar": 12.23,
      "saturatedFat": 0.112,
      "salt": 0.0025
    },
    "portionGrams": 118,
    "portionLabel": "mittelgroße Banane (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/173944/nutrients",
      "reference": "FDC 173944; NDB 9040; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Essbarer Anteil ohne Schale.",
    "assumptions": [
      "Essbarer Anteil ohne Schale.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-171688",
    "name": "Apfel mit Schale, roh",
    "per100": {
      "kcal": 52.0,
      "protein": 0.26,
      "fat": 0.17,
      "carbs": 11.41,
      "fiber": 2.4,
      "sugar": 10.39,
      "saturatedFat": 0.028,
      "salt": 0.0025
    },
    "portionGrams": 180,
    "portionLabel": "Apfel (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/171688/nutrients",
      "reference": "FDC 171688; NDB 9003; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Essbarer Anteil mit Schale, ohne Kerngehäuse.",
    "assumptions": [
      "Essbarer Anteil mit Schale, ohne Kerngehäuse.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-168878",
    "name": "Reis, weiß, gekocht",
    "per100": {
      "kcal": 130.0,
      "protein": 2.69,
      "fat": 0.28,
      "carbs": 27.77,
      "fiber": 0.4,
      "sugar": 0.05,
      "saturatedFat": 0.077,
      "salt": 0.0025
    },
    "portionGrams": 150,
    "portionLabel": "Beilage (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/168878/nutrients",
      "reference": "FDC 168878; NDB 20045; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Langkornreis, gekocht; angereicherter USDA-Referenzeintrag. Keine Ölzugabe.",
    "assumptions": [
      "Langkornreis, gekocht; angereicherter USDA-Referenzeintrag. Keine Ölzugabe.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-170440",
    "name": "Kartoffeln, gekocht",
    "per100": {
      "kcal": 86.0,
      "protein": 1.71,
      "fat": 0.1,
      "carbs": 18.21,
      "fiber": 1.8,
      "sugar": 0.89,
      "saturatedFat": 0.026,
      "salt": 0.0125
    },
    "portionGrams": 200,
    "portionLabel": "Beilage (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/170440/nutrients",
      "reference": "FDC 170440; NDB 11367; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Ohne Schale gekocht, ohne Salz; kein Öl oder Butter.",
    "assumptions": [
      "Ohne Schale gekocht, ohne Salz; kein Öl oder Butter.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-168928",
    "name": "Nudeln, gekocht",
    "per100": {
      "kcal": 158.0,
      "protein": 5.8,
      "fat": 0.93,
      "carbs": 29.06,
      "fiber": 1.8,
      "sugar": 0.56,
      "saturatedFat": 0.176,
      "salt": 0.0025
    },
    "portionGrams": 180,
    "portionLabel": "Portion (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/168928/nutrients",
      "reference": "FDC 168928; NDB 20421; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Gekochte, nicht angereicherte Nudeln ohne Salz und Sauce.",
    "assumptions": [
      "Gekochte, nicht angereicherte Nudeln ohne Salz und Sauce.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-173424",
    "name": "Ei, hart gekocht",
    "per100": {
      "kcal": 155.0,
      "protein": 12.58,
      "fat": 10.61,
      "carbs": 1.12,
      "fiber": 0.0,
      "sugar": 1.12,
      "saturatedFat": 3.267,
      "salt": 0.31
    },
    "portionGrams": 50,
    "portionLabel": "Ei ohne Schale (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/173424/nutrients",
      "reference": "FDC 173424; NDB 1129; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Ganzes Ei, hart gekocht; essbarer Anteil ohne Schale.",
    "assumptions": [
      "Ganzes Ei, hart gekocht; essbarer Anteil ohne Schale.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-171477",
    "name": "Hühnerbrust, gegart",
    "per100": {
      "kcal": 165.0,
      "protein": 31.02,
      "fat": 3.57,
      "carbs": 0.0,
      "fiber": 0.0,
      "sugar": 0.0,
      "saturatedFat": 1.01,
      "salt": 0.185
    },
    "portionGrams": 150,
    "portionLabel": "Portion (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/171477/nutrients",
      "reference": "FDC 171477; NDB 5064; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Brustfleisch ohne Haut, im Ofen gegart; keine zusätzliche Ölmenge enthalten.",
    "assumptions": [
      "Brustfleisch ohne Haut, im Ofen gegart; keine zusätzliche Ölmenge enthalten.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-171413",
    "name": "Olivenöl",
    "per100": {
      "kcal": 884.0,
      "protein": 0.0,
      "fat": 100.0,
      "carbs": 0.0,
      "fiber": 0.0,
      "sugar": 0.0,
      "saturatedFat": 13.808,
      "salt": 0.005
    },
    "portionGrams": 10,
    "portionLabel": "kleine Zugabe (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/171413/nutrients",
      "reference": "FDC 171413; NDB 4053; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Öl für Salat oder Zubereitung; tatsächlich verzehrte Menge auswählen.",
    "assumptions": [
      "Öl für Salat oder Zubereitung; tatsächlich verzehrte Menge auswählen.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-170457",
    "name": "Tomate, roh",
    "per100": {
      "kcal": 18.0,
      "protein": 0.88,
      "fat": 0.2,
      "carbs": 2.69,
      "fiber": 1.2,
      "sugar": 2.63,
      "saturatedFat": 0.028,
      "salt": 0.0125
    },
    "portionGrams": 120,
    "portionLabel": "Tomate (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/170457/nutrients",
      "reference": "FDC 170457; NDB 11529; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Rote, reife Tomate; Jahresdurchschnitt.",
    "assumptions": [
      "Rote, reife Tomate; Jahresdurchschnitt.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-169967",
    "name": "Brokkoli, gekocht",
    "per100": {
      "kcal": 35.0,
      "protein": 2.38,
      "fat": 0.41,
      "carbs": 3.88,
      "fiber": 3.3,
      "sugar": 1.39,
      "saturatedFat": 0.079,
      "salt": 0.1025
    },
    "portionGrams": 150,
    "portionLabel": "Beilage (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/169967/nutrients",
      "reference": "FDC 169967; NDB 11091; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Gekocht, abgetropft, ohne Salz und zusätzliches Fett.",
    "assumptions": [
      "Gekocht, abgetropft, ohne Salz und zusätzliches Fett.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-172688",
    "name": "Weizenvollkornbrot",
    "per100": {
      "kcal": 252.0,
      "protein": 12.45,
      "fat": 3.5,
      "carbs": 36.71,
      "fiber": 6.0,
      "sugar": 4.34,
      "saturatedFat": 0.722,
      "salt": 1.1375
    },
    "portionGrams": 45,
    "portionLabel": "Scheibe (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/172688/nutrients",
      "reference": "FDC 172688; NDB 18075; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Handelsübliches US-Vollkornbrot; österreichische Rezepturen können abweichen.",
    "assumptions": [
      "Handelsübliches US-Vollkornbrot; österreichische Rezepturen können abweichen.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-172421",
    "name": "Linsen, gekocht",
    "per100": {
      "kcal": 116.0,
      "protein": 9.02,
      "fat": 0.38,
      "carbs": 12.23,
      "fiber": 7.9,
      "sugar": 1.8,
      "saturatedFat": 0.053,
      "salt": 0.005
    },
    "portionGrams": 150,
    "portionLabel": "Portion (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/172421/nutrients",
      "reference": "FDC 172421; NDB 16070; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Gekocht, ohne Salz; keine Sauce oder Ölzugabe.",
    "assumptions": [
      "Gekocht, ohne Salz; keine Sauce oder Ölzugabe.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-175168",
    "name": "Lachs, gegart",
    "per100": {
      "kcal": 206.0,
      "protein": 22.1,
      "fat": 12.35,
      "carbs": 0.0,
      "fiber": 0.0,
      "sugar": 0.0,
      "saturatedFat": 2.397,
      "salt": 0.1525
    },
    "portionGrams": 150,
    "portionLabel": "Filetportion (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/175168/nutrients",
      "reference": "FDC 175168; NDB 15237; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Atlantischer Zuchtlachs, mit trockener Hitze gegart; ohne separat zugesetztes Öl.",
    "assumptions": [
      "Atlantischer Zuchtlachs, mit trockener Hitze gegart; ohne separat zugesetztes Öl.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-168409",
    "name": "Gurke mit Schale, roh",
    "per100": {
      "kcal": 15.0,
      "protein": 0.65,
      "fat": 0.11,
      "carbs": 3.13,
      "fiber": 0.5,
      "sugar": 1.67,
      "saturatedFat": 0.037,
      "salt": 0.005
    },
    "portionGrams": 100,
    "portionLabel": "Portion (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/168409/nutrients",
      "reference": "FDC 168409; NDB 11205; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Rohe Gurke, essbarer Anteil mit Schale.",
    "assumptions": [
      "Rohe Gurke, essbarer Anteil mit Schale.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-171705",
    "name": "Avocado, roh",
    "per100": {
      "kcal": 160.0,
      "protein": 2.0,
      "fat": 14.66,
      "carbs": 1.83,
      "fiber": 6.7,
      "sugar": 0.66,
      "saturatedFat": 2.126,
      "salt": 0.0175
    },
    "portionGrams": 70,
    "portionLabel": "halbe kleine Avocado (Vorschlag)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/171705/nutrients",
      "reference": "FDC 171705; NDB 9037; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Essbarer Anteil ohne Schale und Kern; Sortendurchschnitt.",
    "assumptions": [
      "Essbarer Anteil ohne Schale und Kern; Sortendurchschnitt.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-173647",
    "name": "Leitungswasser",
    "per100": {
      "kcal": 0.0,
      "protein": 0.0,
      "fat": 0.0,
      "carbs": 0.0,
      "fiber": 0.0,
      "sugar": 0.0,
      "saturatedFat": 0.0,
      "salt": 0.01
    },
    "portionGrams": 250,
    "portionLabel": "Glas (Vorschlag in g)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/173647/nutrients",
      "reference": "FDC 173647; NDB 14411; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "USDA-Referenz für Trinkwasser; Mineralgehalt des eigenen Leitungswassers kann abweichen.",
    "assumptions": [
      "USDA-Referenz für Trinkwasser; Mineralgehalt des eigenen Leitungswassers kann abweichen.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  },
  {
    "id": "usda-171890",
    "name": "Kaffee, schwarz",
    "per100": {
      "kcal": 1.0,
      "protein": 0.12,
      "fat": 0.02,
      "carbs": 0.0,
      "fiber": 0.0,
      "sugar": 0.0,
      "saturatedFat": 0.002,
      "salt": 0.005
    },
    "portionGrams": 200,
    "portionLabel": "Tasse (Vorschlag in g)",
    "source": {
      "name": "USDA FoodData Central · SR Legacy 2018",
      "url": "https://fdc.nal.usda.gov/food-details/171890/nutrients",
      "reference": "FDC 171890; NDB 14209; KH verfügbar aus Differenzmethode; Salz aus Natrium",
      "basis": "pro 100 g essbarer Anteil"
    },
    "preparation": "Mit Leitungswasser gebrüht, ohne Milch und Zucker; Angaben pro Gramm Getränk.",
    "assumptions": [
      "Mit Leitungswasser gebrüht, ohne Milch und Zucker; Angaben pro Gramm Getränk.",
      "Portionsgröße ist ein veränderbarer Vorschlag, keine Messung.",
      "Kohlenhydrate verfügbar: USDA-Gesamtkohlenhydrate minus Ballaststoffe (Differenzmethode).",
      "Salz entspricht Natrium × 2,5; USDA-Natrium in mg wurde vorher in g umgerechnet."
    ]
  }
];
  const info = {
  "version": "fittool-usda-sr2018-v1",
  "retrieved": "2026-12-13",
  "license": "CC0 1.0 / public domain",
  "dataset": "USDA FoodData Central SR Legacy, April 2018",
  "datasetURL": "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip",
  "datasetSHA256": "b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0",
  "carbohydrateConvention": "available by difference: USDA nutrient 1005 minus nutrient 1079",
  "saltConvention": "USDA nutrient 1093 in mg × 2.5 / 1000 = g salt equivalent",
  "count": 20
};
  const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
  freeze(foods); freeze(info);
  root.FitFoods = foods;
  root.FitFoodDataInfo = info;
  if (typeof module !== "undefined" && module.exports) module.exports = foods;
})(typeof globalThis !== "undefined" ? globalThis : this);


