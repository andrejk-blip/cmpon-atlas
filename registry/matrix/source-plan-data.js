// Компонентная схема ЦМПОН в ГИС ЦАП · лист ОЕ · 11.11.2026
const sourcePlanModel = {
  "width": 1727.04,
  "height": 1219.92,
  "nodes": [
    {
      "id": "PB3Rh_WVXNg74qPb1PyF-19",
      "name": "ГИС ЦАП",
      "rect": [
        189.2,
        440.97,
        1187.61,
        735.76
      ],
      "kind": "zone"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-28",
      "name": "Защищенный канал",
      "rect": [
        384.07,
        448.44,
        333.8,
        226.27
      ],
      "kind": "zone"
    },
    {
      "id": "PB3Rh_WVXNg74qPb1PyF-16",
      "name": "Шлюз с обезличиванием",
      "rect": [
        384.07,
        683.84,
        333.8,
        91.35
      ],
      "kind": "zone"
    },
    {
      "id": "vn9TyxaR26JtDpLWQcsS-5",
      "name": "СДР (открытый контур)",
      "rect": [
        868.95,
        1028.66,
        358.39,
        130.93
      ],
      "kind": "zone",
      "component": "open",
      "labelId": "vn9TyxaR26JtDpLWQcsS-7"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-133",
      "name": "Защищенный контур",
      "rect": [
        384.07,
        782.22,
        333.8,
        245.95
      ],
      "kind": "zone"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-73",
      "name": "СДР (защищенный контур)",
      "rect": [
        546.27,
        829.31,
        105.41,
        126.49
      ],
      "kind": "zone",
      "component": "secure",
      "labelId": "rTouS9m5IaMMF5CkkM4Y-74"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-74",
      "name": "СДР (защищенный контур)",
      "rect": [
        549.78,
        839.85,
        98.03,
        21.08
      ],
      "kind": "annotation",
      "component": "secure"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-75",
      "name": "Респондент",
      "rect": [
        556.64,
        871.47,
        84.33,
        77.3
      ],
      "kind": "entity",
      "component": "secure"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-76",
      "name": "+ID СДР +ID ЕРН (ПДн) +атрибуты",
      "rect": [
        556.64,
        906.61,
        84.33,
        42.16
      ],
      "kind": "annotation",
      "parent": "rTouS9m5IaMMF5CkkM4Y-75"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-82",
      "name": "Сбор",
      "rect": [
        626.51,
        536.27,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "collection"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-92",
      "name": "ЕРН",
      "rect": [
        46.58,
        733.03,
        84.33,
        63.25
      ],
      "kind": "external"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-93",
      "name": "+ID ЕРН (ПДн)",
      "rect": [
        46.58,
        768.17,
        84.33,
        28.11
      ],
      "kind": "component",
      "parent": "rTouS9m5IaMMF5CkkM4Y-92"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-110",
      "name": "Распространение данных",
      "rect": [
        1126.82,
        702.82,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "publish"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-122",
      "name": "Д/Х",
      "rect": [
        1010.69,
        1069.58,
        63.25,
        53.94
      ],
      "kind": "entity",
      "component": "open"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-140",
      "name": "+ ID СДР",
      "rect": [
        1010.69,
        1104.72,
        63.25,
        18.8
      ],
      "kind": "annotation",
      "parent": "rTouS9m5IaMMF5CkkM4Y-122"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-130",
      "name": "Контур обработки",
      "rect": [
        401.89,
        839.85,
        91.35,
        42.16
      ],
      "kind": "component",
      "component": "secure"
    },
    {
      "id": "fBhfaE9uBFu2pBp2ui5f-7",
      "name": "Проектирование + конструктор анкет",
      "rect": [
        1009.14,
        912.23,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "design"
    },
    {
      "id": "fBhfaE9uBFu2pBp2ui5f-35",
      "name": "Мониторинг",
      "rect": [
        949.76,
        782.22,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "quality"
    },
    {
      "id": "FjnwFizy7mNktYbQy4i--2",
      "name": "АД и БД",
      "rect": [
        215.41,
        960.68,
        112.44,
        63.25
      ],
      "kind": "store",
      "component": "admin-data"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-1",
      "name": "Web-доступ",
      "rect": [
        366.5,
        234.1,
        309.2,
        28.11
      ],
      "kind": "channel"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-2",
      "name": "Респондент",
      "rect": [
        500.02,
        114.63,
        42.16,
        52.7
      ],
      "kind": "actor",
      "role": "r368"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-7",
      "name": "Контур доступа респондента",
      "rect": [
        366.5,
        290.31,
        309.2,
        53.94
      ],
      "kind": "zone"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-9",
      "name": "ЕСИА",
      "rect": [
        373.53,
        308.59,
        141.04,
        28.11
      ],
      "kind": "external"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-11",
      "name": "Управление доступом (IAM)",
      "rect": [
        366.5,
        262.21,
        309.2,
        28.11
      ],
      "kind": "component",
      "component": "access"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-15",
      "name": "ЛК на ЕПГУ (перечень анкет, статусы, достижения)",
      "rect": [
        528.46,
        381.67,
        141.04,
        42.16
      ],
      "kind": "external"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-16",
      "name": "Контур доступа",
      "rect": [
        366.5,
        290.31,
        309.2,
        21.08
      ],
      "kind": "annotation"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-17",
      "name": "Мобильное приложение",
      "rect": [
        772.93,
        234.1,
        154.6,
        28.11
      ],
      "kind": "channel",
      "component": "lk-staff"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-18",
      "name": "Web-доступ",
      "rect": [
        927.53,
        234.1,
        154.6,
        28.11
      ],
      "kind": "channel"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-19",
      "name": "Управление доступом (IAM)",
      "rect": [
        772.93,
        262.21,
        309.2,
        28.11
      ],
      "kind": "component",
      "component": "access"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-20",
      "name": "Контур доступа временного персонала (группа)",
      "rect": [
        772.93,
        289.78,
        309.2,
        53.94
      ],
      "kind": "zone"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-21",
      "name": "Контур доступа временного персонала",
      "rect": [
        772.93,
        289.78,
        309.2,
        53.94
      ],
      "kind": "zone",
      "parent": "aW_HHuF0CIKw40iSz9X1-20"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-22",
      "name": "ЕСИА",
      "rect": [
        779.96,
        310.01,
        295.15,
        26.91
      ],
      "kind": "external",
      "parent": "aW_HHuF0CIKw40iSz9X1-20"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-24",
      "name": "Контур доступа",
      "rect": [
        772.93,
        289.78,
        309.2,
        20.23
      ],
      "kind": "annotation",
      "parent": "aW_HHuF0CIKw40iSz9X1-20"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-27",
      "name": "Переписчик регистратор (временный персонал)",
      "rect": [
        882.2,
        114.63,
        90.65,
        61.84
      ],
      "kind": "actor",
      "role": [
        "r366",
        "r367"
      ]
    },
    {
      "id": "7UkIgnyMLrrANwNXhlg--1",
      "name": "ЛК респондента",
      "rect": [
        401.89,
        473.02,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "lk-public"
    },
    {
      "id": "7UkIgnyMLrrANwNXhlg--6",
      "name": "Респондент",
      "rect": [
        423.31,
        363.4,
        42.16,
        9.14
      ],
      "kind": "annotation"
    },
    {
      "id": "7UkIgnyMLrrANwNXhlg--7",
      "name": "Респондент",
      "rect": [
        479.29,
        398.53,
        42.16,
        9.14
      ],
      "kind": "annotation"
    },
    {
      "id": "7UkIgnyMLrrANwNXhlg--8",
      "name": "ЛК сотрудника",
      "rect": [
        885.36,
        471.97,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "lk-staff"
    },
    {
      "id": "XHE7piUY5ZP273FyEzhL-1",
      "name": "Переписчик/регистратор (временный персонал)",
      "rect": [
        883.61,
        365.86,
        88.54,
        18.27
      ],
      "kind": "annotation"
    },
    {
      "id": "aaBTQh9b62-51BmfhF7l-1",
      "name": "ХД СДР",
      "rect": [
        546.27,
        969.46,
        105.41,
        45.68
      ],
      "kind": "store",
      "component": "vault"
    },
    {
      "id": "aaBTQh9b62-51BmfhF7l-3",
      "name": "ИИ-ассистент",
      "rect": [
        74.87,
        462.48,
        49.19,
        63.25
      ],
      "kind": "external"
    },
    {
      "id": "CAIO3MGMVF1TOeM3-t5Q-1",
      "name": "СДР (обработка)",
      "rect": [
        626.86,
        702.82,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "gateway"
    },
    {
      "id": "GfrNw7WEvPl33hWfU13t-1",
      "name": "Сервис распознавания документов (OCR)",
      "rect": [
        777.95,
        525.29,
        98.03,
        42.16
      ],
      "kind": "component",
      "component": "ocr"
    },
    {
      "id": "vn9TyxaR26JtDpLWQcsS-1",
      "name": "первичные данные с ПДн с моб. устройства переписчика",
      "rect": [
        611.75,
        496.56,
        111.73,
        18.27
      ],
      "kind": "annotation"
    },
    {
      "id": "vn9TyxaR26JtDpLWQcsS-2",
      "name": "первичные данные с ПДн с бумаги",
      "rect": [
        883.26,
        516.51,
        92.06,
        18.27
      ],
      "kind": "annotation"
    },
    {
      "id": "vn9TyxaR26JtDpLWQcsS-7",
      "name": "СДР (открытый контур)",
      "rect": [
        1111.36,
        1028.66,
        115.25,
        21.08
      ],
      "kind": "annotation",
      "component": "open"
    },
    {
      "id": "HVFeYzdVxzm8WvUPpK7o-1",
      "name": "ФПСР",
      "rect": [
        1009.14,
        834.93,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "fpsr"
    },
    {
      "id": "HVFeYzdVxzm8WvUPpK7o-10",
      "name": "ХД",
      "rect": [
        215.41,
        634.65,
        112.44,
        56.22
      ],
      "kind": "store",
      "component": "store"
    },
    {
      "id": "9tUJvPg9M6cwUbrv_9P--1",
      "name": "микроданные, итоговые таблицы",
      "rect": [
        890.17,
        701.76,
        66.06,
        18.27
      ],
      "kind": "annotation"
    },
    {
      "id": "iZusRV3zyakltChMqHB6-5",
      "name": "Портал ОСИ/ЕМИСС 2.0",
      "rect": [
        1273.02,
        648.71,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "portal"
    },
    {
      "id": "iZusRV3zyakltChMqHB6-6",
      "name": "Витрина НСУД",
      "rect": [
        1273.02,
        702.82,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "nsud"
    },
    {
      "id": "PB3Rh_WVXNg74qPb1PyF-9",
      "name": "Пользователь (респонденты)",
      "rect": [
        308.52,
        114.63,
        52.7,
        61.84
      ],
      "kind": "actor",
      "role": "r368"
    },
    {
      "id": "PB3Rh_WVXNg74qPb1PyF-10",
      "name": "Пользователь (ФОИВ)",
      "rect": [
        1626.14,
        790.66,
        49.89,
        61.84
      ],
      "kind": "actor",
      "role": "r369"
    },
    {
      "id": "PB3Rh_WVXNg74qPb1PyF-20",
      "name": "Управление временным персоналом",
      "rect": [
        1164.07,
        451.94,
        119.46,
        82.22
      ],
      "kind": "zone",
      "component": "staff",
      "labelId": "KN3z0h4ec5h9agDNKDWo-9"
    },
    {
      "id": "FktC71RaJukbrTjKr6hb-5",
      "name": "ГИС ЦАП",
      "rect": [
        208.39,
        440.97,
        77.3,
        21.08
      ],
      "kind": "annotation"
    },
    {
      "id": "d18SSjL6e1AbpBjwYEWA-20",
      "name": "бумага",
      "rect": [
        818.61,
        360.59,
        42.16,
        53.94
      ],
      "kind": "channel"
    },
    {
      "id": "d18SSjL6e1AbpBjwYEWA-21",
      "name": "моб. устройство",
      "rect": [
        991.93,
        369.89,
        42.16,
        53.94
      ],
      "kind": "channel"
    },
    {
      "id": "d18SSjL6e1AbpBjwYEWA-22",
      "name": "ИИ - ассистент",
      "rect": [
        78.38,
        500.41,
        42.16,
        21.08
      ],
      "kind": "annotation"
    },
    {
      "id": "d18SSjL6e1AbpBjwYEWA-23",
      "name": "НСИ + плоский справочник адресов",
      "rect": [
        718.04,
        1069.58,
        112.44,
        53.94
      ],
      "kind": "component",
      "component": "nsi"
    },
    {
      "id": "d18SSjL6e1AbpBjwYEWA-24",
      "name": "РП (реестр показателей) +реестр вопросов",
      "rect": [
        1234.37,
        1067.15,
        112.44,
        53.94
      ],
      "kind": "component",
      "component": "rp"
    },
    {
      "id": "_KJ0TgdzHgzlE6GSRcm0-1",
      "name": "Компонентная схема ЦМПОН в ГИС ЦАП",
      "rect": [
        388.54,
        30.31,
        1042.85,
        21.08
      ],
      "kind": "annotation"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-6",
      "name": "Реестр адресов (ВСТЕ)",
      "rect": [
        882.65,
        1064.93,
        112.44,
        63.25
      ],
      "kind": "zone",
      "component": "open",
      "labelId": "MjGOwNdFPr1vsU2m5obp-7"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-7",
      "name": "Реестр адресов (ВСТЕ)",
      "rect": [
        885.36,
        1066.17,
        98.03,
        21.08
      ],
      "kind": "annotation",
      "component": "open"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-4",
      "name": "Модуль сопоставления адресов",
      "rect": [
        888.27,
        1083.74,
        70.27,
        35.14
      ],
      "kind": "component",
      "component": "open"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-8",
      "name": "С/Я",
      "rect": [
        1086.79,
        1069.58,
        63.25,
        53.94
      ],
      "kind": "entity",
      "component": "open"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-9",
      "name": "+ ID СДР",
      "rect": [
        1086.79,
        1104.72,
        63.25,
        18.8
      ],
      "kind": "annotation",
      "parent": "MjGOwNdFPr1vsU2m5obp-8"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-13",
      "name": "Базовый массив (ТВМН) + выборочные совокупности",
      "rect": [
        1157.04,
        1093.04,
        63.25,
        42.16
      ],
      "kind": "component",
      "component": "open"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-2",
      "name": "Защищенный контур",
      "rect": [
        619.66,
        782.22,
        98.03,
        14.93
      ],
      "kind": "annotation"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-3",
      "name": "Шлюз с обезличиванием",
      "rect": [
        605.6,
        682.96,
        112.44,
        14.93
      ],
      "kind": "annotation",
      "component": "gateway"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-9",
      "name": "Защищенный канал",
      "rect": [
        620.01,
        448.44,
        98.03,
        14.93
      ],
      "kind": "annotation"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-15",
      "name": "Легенда",
      "rect": [
        1403.02,
        25.39,
        281.09,
        371.48
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-16",
      "name": "Легенда",
      "rect": [
        1410.05,
        34.52,
        56.22,
        21.08
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-17",
      "name": "Образец защищенного контура",
      "rect": [
        1424.1,
        61.95,
        98.03,
        21.76
      ],
      "kind": "legend"
    },
    {
      "id": "d18SSjL6e1AbpBjwYEWA-9",
      "name": "Защищенный контур",
      "rect": [
        1536.19,
        63.33,
        91.0,
        15.42
      ],
      "kind": "legend"
    },
    {
      "id": "d18SSjL6e1AbpBjwYEWA-11",
      "name": "Шлюз с обезличиванием",
      "rect": [
        1536.79,
        99.54,
        105.41,
        15.42
      ],
      "kind": "legend"
    },
    {
      "id": "d18SSjL6e1AbpBjwYEWA-19",
      "name": "Образец шлюза с обезличиванием",
      "rect": [
        1424.1,
        96.36,
        98.03,
        21.76
      ],
      "kind": "legend"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-29",
      "name": "Образец защищенного канала",
      "rect": [
        1424.1,
        130.8,
        98.03,
        21.76
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-7",
      "name": "Защищенный канал",
      "rect": [
        1536.79,
        133.96,
        84.33,
        15.42
      ],
      "kind": "legend"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-1",
      "name": "Дополнительные (технические и сервисные) потоки данных",
      "rect": [
        1529.51,
        201.07,
        141.04,
        28.95
      ],
      "kind": "legend"
    },
    {
      "id": "_RbDzClEkvwqK1wRaZvF-1",
      "name": "Основные потоки данных",
      "rect": [
        1536.19,
        165.93,
        105.41,
        21.76
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-14",
      "name": "Образец базы данных",
      "rect": [
        1431.21,
        251.3,
        84.33,
        42.16
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-20",
      "name": "База данных",
      "rect": [
        1533.45,
        261.5,
        67.19,
        21.76
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-21",
      "name": "Образец компонента ГИС ЦАП",
      "rect": [
        1430.95,
        308.59,
        84.33,
        35.14
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-22",
      "name": "Компонент ГИС ЦАП",
      "rect": [
        1533.45,
        315.27,
        91.0,
        21.76
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-24",
      "name": "Внешняя система",
      "rect": [
        1533.45,
        359.81,
        84.33,
        21.76
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-26",
      "name": "1 раз перенести в систему",
      "rect": [
        117.03,
        599.51,
        77.3,
        21.08
      ],
      "kind": "annotation"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-46",
      "name": "Образец внешней системы",
      "rect": [
        1431.38,
        353.12,
        84.33,
        35.14
      ],
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-48",
      "name": "СФР",
      "rect": [
        43.24,
        906.61,
        91.0,
        35.14
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-49",
      "name": "ЕДН (ЗАГС)",
      "rect": [
        43.24,
        949.47,
        91.0,
        35.14
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-50",
      "name": "МН (МВД)",
      "rect": [
        43.24,
        993.52,
        91.0,
        35.14
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-51",
      "name": "ФИАС (ГАР)",
      "rect": [
        43.24,
        1037.31,
        91.0,
        35.14
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-53",
      "name": "Архивы прошлых переписей",
      "rect": [
        32.7,
        634.65,
        112.44,
        56.22
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-54",
      "name": "ЛК на ЕПГУ",
      "rect": [
        1445.19,
        695.79,
        84.33,
        35.14
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-57",
      "name": "ФОИВ системы",
      "rect": [
        1445.19,
        744.98,
        84.33,
        35.14
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-71",
      "name": "ОЮЗД",
      "rect": [
        1290.59,
        451.94,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "sign"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-72",
      "name": "РОН + ГС ВСХП",
      "rect": [
        1164.09,
        912.23,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "ron"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-74",
      "name": "Аналитика",
      "rect": [
        797.52,
        782.22,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "analytics"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-80",
      "name": "Пользователь (граждане, банки, аналитики)",
      "rect": [
        1619.46,
        692.27,
        63.25,
        71.68
      ],
      "kind": "actor"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-98",
      "name": "Региональные порталы",
      "rect": [
        528.46,
        308.59,
        141.04,
        28.05
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-99",
      "name": "СУР (Система управления ресурсами)",
      "rect": [
        1174.78,
        296.55,
        98.03,
        45.68
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-103",
      "name": "Потребители ОСИ (Граждане, банки, аналитики)",
      "rect": [
        1618.06,
        611.46,
        66.06,
        71.68
      ],
      "kind": "actor"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-105",
      "name": "Сайт ТОГС",
      "rect": [
        1445.19,
        794.17,
        84.33,
        35.14
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-113",
      "name": "Минсельхоз России",
      "rect": [
        43.42,
        860.93,
        91.0,
        35.14
      ],
      "kind": "external"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-120",
      "name": "Пользователь (граждане, банки, аналитики)",
      "rect": [
        1619.46,
        877.09,
        63.25,
        71.68
      ],
      "kind": "actor"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-137",
      "name": "ГС ВСХП",
      "rect": [
        1157.07,
        1069.58,
        63.25,
        20.23
      ],
      "kind": "component",
      "component": "open"
    },
    {
      "id": "lQNlCDyUNvxN0_5wOm4k-1",
      "name": "Модуль карт.основы",
      "rect": [
        882.65,
        1037.31,
        52.7,
        21.76
      ],
      "kind": "component",
      "component": "open"
    },
    {
      "id": "mSq8nM16Zi0HfZogZoU2-1",
      "name": "Обработка",
      "rect": [
        885.36,
        702.82,
        84.33,
        42.16
      ],
      "kind": "component",
      "component": "processing"
    },
    {
      "id": "mYZQaiVq5WH_if2QpDTy-1",
      "name": "ЕГИСЗ",
      "rect": [
        43.42,
        811.04,
        91.0,
        35.14
      ],
      "kind": "external"
    },
    {
      "id": "KN3z0h4ec5h9agDNKDWo-7",
      "name": "Реестр кандидатов",
      "rect": [
        1227.31,
        478.65,
        52.7,
        21.76
      ],
      "kind": "component",
      "component": "staff"
    },
    {
      "id": "KN3z0h4ec5h9agDNKDWo-8",
      "name": "Реестр сотрудников",
      "rect": [
        1167.58,
        478.65,
        52.7,
        21.76
      ],
      "kind": "component",
      "component": "staff"
    },
    {
      "id": "KN3z0h4ec5h9agDNKDWo-9",
      "name": "Управление временным персоналом",
      "rect": [
        1167.58,
        451.94,
        112.44,
        21.08
      ],
      "kind": "annotation",
      "component": "staff"
    },
    {
      "id": "Wd6GogHLh0ohzcB92d3v-2",
      "name": "Реестр устройств",
      "rect": [
        1167.58,
        503.53,
        52.7,
        21.76
      ],
      "kind": "component",
      "component": "staff"
    }
  ],
  "edges": [
    {
      "id": "HVFeYzdVxzm8WvUPpK7o-3",
      "from": "vn9TyxaR26JtDpLWQcsS-5",
      "to": "fBhfaE9uBFu2pBp2ui5f-7",
      "sourceCell": "vn9TyxaR26JtDpLWQcsS-5",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-7",
      "label": "выборочная совокупность",
      "path": "M1051.66 1028.66 L1051.66 955.18",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-62"
      ]
    },
    {
      "id": "KN3z0h4ec5h9agDNKDWo-4",
      "from": "vn9TyxaR26JtDpLWQcsS-5",
      "to": "fBhfaE9uBFu2pBp2ui5f-35",
      "sourceCell": "vn9TyxaR26JtDpLWQcsS-5",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-35",
      "label": "",
      "path": "M1227.77 1147.01 L1374.91 1147.01 L1374.91 792.76 L1034.88 792.77",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "technical"
    },
    {
      "id": "5J4Zf4iX-ueeIAxL3xo--4",
      "from": "vn9TyxaR26JtDpLWQcsS-5",
      "to": "CAIO3MGMVF1TOeM3-t5Q-1",
      "sourceCell": "vn9TyxaR26JtDpLWQcsS-5",
      "targetCell": "CAIO3MGMVF1TOeM3-t5Q-1",
      "label": "",
      "path": "M958.55 1027.87 L958.55 997.96 L742.46 997.96 L742.46 723.9 L711.19 723.9",
      "direction": "reverse",
      "startArrow": "classic",
      "endArrow": "none",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-110",
      "from": "rTouS9m5IaMMF5CkkM4Y-73",
      "to": "rTouS9m5IaMMF5CkkM4Y-82",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-73",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-82",
      "label": "предзаполнение",
      "path": "M572.62 829.3 L572.61 567.89 L625.72 567.89",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-111"
      ]
    },
    {
      "id": "CAIO3MGMVF1TOeM3-t5Q-2",
      "from": "rTouS9m5IaMMF5CkkM4Y-82",
      "to": "CAIO3MGMVF1TOeM3-t5Q-1",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-82",
      "targetCell": "CAIO3MGMVF1TOeM3-t5Q-1",
      "label": "первичные данные с ПДн",
      "path": "M668.67 578.43 L668.67 640.62 L669.02 702.03",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "GfrNw7WEvPl33hWfU13t-8"
      ]
    },
    {
      "id": "iZusRV3zyakltChMqHB6-4",
      "from": "rTouS9m5IaMMF5CkkM4Y-82",
      "to": "fBhfaE9uBFu2pBp2ui5f-35",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-82",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-35",
      "label": "",
      "path": "M711.62 557.35 L763.61 557.35 L763.61 761.14 L970.84 761.14 L970.84 781.44",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "technical"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-131",
      "from": "rTouS9m5IaMMF5CkkM4Y-92",
      "to": "rTouS9m5IaMMF5CkkM4Y-130",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-92",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-130",
      "label": "ПДн о каждом ФЛ",
      "path": "M130.91 764.66 L327.85 764.66 L327.85 860.93 L401.1 860.93",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-28"
      ]
    },
    {
      "id": "aaBTQh9b62-51BmfhF7l-11",
      "from": "d18SSjL6e1AbpBjwYEWA-20",
      "to": "7UkIgnyMLrrANwNXhlg--8",
      "sourceCell": "d18SSjL6e1AbpBjwYEWA-20",
      "targetCell": "7UkIgnyMLrrANwNXhlg--8",
      "label": "",
      "path": "M860.77 398.1 L906.47 398.11 L906.45 471.18",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "aaBTQh9b62-51BmfhF7l-10",
      "from": "d18SSjL6e1AbpBjwYEWA-21",
      "to": "7UkIgnyMLrrANwNXhlg--8",
      "sourceCell": "d18SSjL6e1AbpBjwYEWA-21",
      "targetCell": "7UkIgnyMLrrANwNXhlg--8",
      "label": "",
      "path": "M991.14 396.86 L948.64 396.85 L948.61 471.18",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "iZusRV3zyakltChMqHB6-2",
      "from": "rTouS9m5IaMMF5CkkM4Y-110",
      "to": "fBhfaE9uBFu2pBp2ui5f-35",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-110",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-35",
      "label": "",
      "path": "M1168.98 745.77 L1169.01 763.6 L1013.01 763.6 L1013.01 781.44",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "technical"
    },
    {
      "id": "BJAu5ymLPJOj8h5W-tKL-2",
      "from": "rTouS9m5IaMMF5CkkM4Y-110",
      "to": "iZusRV3zyakltChMqHB6-6",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-110",
      "targetCell": "iZusRV3zyakltChMqHB6-6",
      "label": "",
      "path": "M1211.15 723.9 L1272.23 723.9",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "BJAu5ymLPJOj8h5W-tKL-4",
      "from": "rTouS9m5IaMMF5CkkM4Y-110",
      "to": "iZusRV3zyakltChMqHB6-5",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-110",
      "targetCell": "iZusRV3zyakltChMqHB6-5",
      "label": "",
      "path": "M1211.15 713.36 L1242.1 713.36 L1242.1 669.79 L1272.23 669.79",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-107",
      "from": "rTouS9m5IaMMF5CkkM4Y-110",
      "to": "TZLa1VwMtRhD4TXfVJar-105",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-110",
      "targetCell": "TZLa1VwMtRhD4TXfVJar-105",
      "label": "",
      "path": "M1211.15 734.44 L1241.39 734.44 L1241.39 811.74 L1444.4 811.74",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "rTouS9m5IaMMF5CkkM4Y-132",
      "from": "rTouS9m5IaMMF5CkkM4Y-130",
      "to": "rTouS9m5IaMMF5CkkM4Y-73",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-130",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-73",
      "label": "",
      "path": "M493.24 860.93 L545.49 860.93",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "_KJ0TgdzHgzlE6GSRcm0-3",
      "from": "fBhfaE9uBFu2pBp2ui5f-7",
      "to": "rTouS9m5IaMMF5CkkM4Y-82",
      "sourceCell": null,
      "targetCell": null,
      "label": "электронная анкета ГС ВСХП",
      "path": "M1009.49 933.31 L756.86 933.31 L756.86 567.89 L711.97 567.89",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "note": "Оба конца заданы координатами у границ блоков «Проектирование + конструктор анкет» и «Сбор».",
      "labelIds": [
        "MjGOwNdFPr1vsU2m5obp-2"
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-12",
      "from": "fBhfaE9uBFu2pBp2ui5f-7",
      "to": "fBhfaE9uBFu2pBp2ui5f-35",
      "sourceCell": "fBhfaE9uBFu2pBp2ui5f-7",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-35",
      "label": "",
      "path": "M1094.26 922.77 L1143.01 922.77 L1143.01 803.31 L1034.88 803.3",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "technical"
    },
    {
      "id": "HVFeYzdVxzm8WvUPpK7o-8",
      "from": "d18SSjL6e1AbpBjwYEWA-24",
      "to": "fBhfaE9uBFu2pBp2ui5f-7",
      "sourceCell": "d18SSjL6e1AbpBjwYEWA-24",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-7",
      "label": "показатели и вопросы",
      "path": "M1290.59 1067.15 L1290.59 1014.12 L1072.39 1014.12 L1072.39 955.18",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-37"
      ]
    },
    {
      "id": "HVFeYzdVxzm8WvUPpK7o-7",
      "from": "d18SSjL6e1AbpBjwYEWA-23",
      "to": "fBhfaE9uBFu2pBp2ui5f-7",
      "sourceCell": "d18SSjL6e1AbpBjwYEWA-23",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-7",
      "label": "",
      "path": "M774.26 1069.58 L774.29 1012.02 L1030.22 1012.02 L1030.22 955.18",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "mYZQaiVq5WH_if2QpDTy-4",
      "from": "fBhfaE9uBFu2pBp2ui5f-35",
      "to": "mSq8nM16Zi0HfZogZoU2-1",
      "sourceCell": "fBhfaE9uBFu2pBp2ui5f-35",
      "targetCell": "mSq8nM16Zi0HfZogZoU2-1",
      "label": "",
      "path": "M991.93 781.44 L991.93 734.44 L970.48 734.44",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "technical"
    },
    {
      "id": "XHE7piUY5ZP273FyEzhL-2",
      "from": "FjnwFizy7mNktYbQy4i--2",
      "to": "d18SSjL6e1AbpBjwYEWA-23",
      "sourceCell": "FjnwFizy7mNktYbQy4i--2",
      "targetCell": "d18SSjL6e1AbpBjwYEWA-23",
      "label": "",
      "path": "M271.63 1023.93 L271.63 1096.55 L717.25 1096.55",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "FjnwFizy7mNktYbQy4i--7",
      "from": "TZLa1VwMtRhD4TXfVJar-51",
      "to": "FjnwFizy7mNktYbQy4i--2",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-51",
      "targetCell": "FjnwFizy7mNktYbQy4i--2",
      "label": "адреса",
      "path": "M134.25 1054.88 L134.25 1054.18 L190.82 1054.18 L190.82 1013.42 L214.63 1013.39",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-29"
      ]
    },
    {
      "id": "FjnwFizy7mNktYbQy4i--8",
      "from": "TZLa1VwMtRhD4TXfVJar-50",
      "to": "FjnwFizy7mNktYbQy4i--2",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-50",
      "targetCell": "FjnwFizy7mNktYbQy4i--2",
      "label": "приб/выб",
      "path": "M134.25 1011.09 L174.86 1011.1 L174.86 1002.88 L214.63 1002.84",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-44"
      ]
    },
    {
      "id": "FjnwFizy7mNktYbQy4i--9",
      "from": "TZLa1VwMtRhD4TXfVJar-49",
      "to": "FjnwFizy7mNktYbQy4i--2",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-49",
      "targetCell": "FjnwFizy7mNktYbQy4i--2",
      "label": "актовые записи",
      "path": "M134.25 967.04 L174.86 967.04 L174.86 992.34 L214.63 992.3",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-30"
      ]
    },
    {
      "id": "FjnwFizy7mNktYbQy4i--10",
      "from": "TZLa1VwMtRhD4TXfVJar-48",
      "to": "FjnwFizy7mNktYbQy4i--2",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-48",
      "targetCell": "FjnwFizy7mNktYbQy4i--2",
      "label": "данные о мнг семьях",
      "path": "M134.25 924.18 L134.25 925.58 L187.31 925.58 L187.31 981.8 L214.63 981.76",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-43"
      ]
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-3",
      "from": "aW_HHuF0CIKw40iSz9X1-2",
      "to": "aW_HHuF0CIKw40iSz9X1-1",
      "sourceCell": null,
      "targetCell": "aW_HHuF0CIKw40iSz9X1-1",
      "label": "Самостоятельное участие в переписи/обследовании (по номеру телефона)",
      "path": "M507.04 135.75 L443.8 135.79 L443.8 233.31",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "note": "Начало задано координатой у фигуры «Респондент».",
      "labelIds": [
        "aW_HHuF0CIKw40iSz9X1-4"
      ]
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-5",
      "from": "aW_HHuF0CIKw40iSz9X1-7",
      "to": "aW_HHuF0CIKw40iSz9X1-15",
      "sourceCell": "aW_HHuF0CIKw40iSz9X1-7",
      "targetCell": "aW_HHuF0CIKw40iSz9X1-15",
      "label": "Респондент",
      "path": "M598.4 344.26 L598.4 362.98 L598.95 380.88",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "aW_HHuF0CIKw40iSz9X1-6"
      ]
    },
    {
      "id": "7UkIgnyMLrrANwNXhlg--3",
      "from": "aW_HHuF0CIKw40iSz9X1-7",
      "to": "7UkIgnyMLrrANwNXhlg--1",
      "sourceCell": "aW_HHuF0CIKw40iSz9X1-7",
      "targetCell": "7UkIgnyMLrrANwNXhlg--1",
      "label": "",
      "path": "M443.8 344.26 L443.8 408.65 L444.05 472.24",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-12",
      "from": "aW_HHuF0CIKw40iSz9X1-1",
      "to": "aW_HHuF0CIKw40iSz9X1-2",
      "sourceCell": "aW_HHuF0CIKw40iSz9X1-1",
      "targetCell": null,
      "label": "Рассылка приглашений, выдача согласий на предзаполнение (ПДн), опросы",
      "path": "M598.4 234.1 L598.4 135.71 L535.94 135.71",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "note": "Конец задан координатой у фигуры «Респондент».",
      "labelIds": [
        "aW_HHuF0CIKw40iSz9X1-13"
      ]
    },
    {
      "id": "7UkIgnyMLrrANwNXhlg--4",
      "from": "aW_HHuF0CIKw40iSz9X1-15",
      "to": "7UkIgnyMLrrANwNXhlg--1",
      "sourceCell": "aW_HHuF0CIKw40iSz9X1-15",
      "targetCell": "7UkIgnyMLrrANwNXhlg--1",
      "label": "",
      "path": "M528.46 402.75 L465.16 402.75 L465.13 472.24",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-25",
      "from": "aW_HHuF0CIKw40iSz9X1-27",
      "to": "aW_HHuF0CIKw40iSz9X1-18",
      "sourceCell": "aW_HHuF0CIKw40iSz9X1-27",
      "targetCell": "aW_HHuF0CIKw40iSz9X1-18",
      "label": "Работа при переписи/обследовании",
      "path": "M927.53 156.8 L927.53 233.31",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "aW_HHuF0CIKw40iSz9X1-26"
      ]
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-28",
      "from": "aW_HHuF0CIKw40iSz9X1-2",
      "to": "aW_HHuF0CIKw40iSz9X1-27",
      "sourceCell": "aW_HHuF0CIKw40iSz9X1-2",
      "targetCell": "aW_HHuF0CIKw40iSz9X1-27",
      "label": "Заполнение бумажных/электронных анкет переписчика",
      "path": "M521.1 114.63 L521.1 100.58 L927.56 100.58 L927.53 113.85",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "aW_HHuF0CIKw40iSz9X1-29"
      ]
    },
    {
      "id": "aaBTQh9b62-51BmfhF7l-6",
      "from": "7UkIgnyMLrrANwNXhlg--1",
      "to": "rTouS9m5IaMMF5CkkM4Y-82",
      "sourceCell": "7UkIgnyMLrrANwNXhlg--1",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-82",
      "label": "первичные данные с ПДн",
      "path": "M486.22 494.11 L556.38 494.11 L556.38 557.35 L625.72 557.35",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "5J4Zf4iX-ueeIAxL3xo--2"
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-70",
      "from": "7UkIgnyMLrrANwNXhlg--1",
      "to": "PB3Rh_WVXNg74qPb1PyF-9",
      "sourceCell": "7UkIgnyMLrrANwNXhlg--1",
      "targetCell": "PB3Rh_WVXNg74qPb1PyF-9",
      "label": "",
      "path": "M422.97 473.02 L423.0 400.64 L334.88 400.64 L334.88 157.58",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "GfrNw7WEvPl33hWfU13t-3",
      "from": "7UkIgnyMLrrANwNXhlg--8",
      "to": "GfrNw7WEvPl33hWfU13t-1",
      "sourceCell": "7UkIgnyMLrrANwNXhlg--8",
      "targetCell": "GfrNw7WEvPl33hWfU13t-1",
      "label": "",
      "path": "M927.53 514.13 L927.56 546.39 L876.76 546.37",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "GfrNw7WEvPl33hWfU13t-4",
      "from": "7UkIgnyMLrrANwNXhlg--8",
      "to": "rTouS9m5IaMMF5CkkM4Y-82",
      "sourceCell": "7UkIgnyMLrrANwNXhlg--8",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-82",
      "label": "",
      "path": "M885.36 493.05 L668.67 493.05 L668.67 535.48",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "04VTkbc_nor2cH3RtFVS-1",
      "from": "aW_HHuF0CIKw40iSz9X1-21",
      "to": "7UkIgnyMLrrANwNXhlg--8",
      "sourceCell": "aW_HHuF0CIKw40iSz9X1-21",
      "targetCell": "7UkIgnyMLrrANwNXhlg--8",
      "label": "",
      "path": "M927.53 343.72 L927.53 471.18",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "aaBTQh9b62-51BmfhF7l-2",
      "from": "aaBTQh9b62-51BmfhF7l-1",
      "to": "rTouS9m5IaMMF5CkkM4Y-73",
      "sourceCell": "aaBTQh9b62-51BmfhF7l-1",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-73",
      "label": "",
      "path": "M598.96 969.46 L598.96 955.44 L598.96 969.85 L598.98 956.59",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "aaBTQh9b62-51BmfhF7l-4",
      "from": "aaBTQh9b62-51BmfhF7l-3",
      "to": "7UkIgnyMLrrANwNXhlg--1",
      "sourceCell": "aaBTQh9b62-51BmfhF7l-3",
      "targetCell": "7UkIgnyMLrrANwNXhlg--1",
      "label": "голосовой переписчик",
      "path": "M119.14 494.11 L401.1 494.11",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-25"
      ]
    },
    {
      "id": "mSq8nM16Zi0HfZogZoU2-3",
      "from": "CAIO3MGMVF1TOeM3-t5Q-1",
      "to": "mSq8nM16Zi0HfZogZoU2-1",
      "sourceCell": "CAIO3MGMVF1TOeM3-t5Q-1",
      "targetCell": "mSq8nM16Zi0HfZogZoU2-1",
      "label": "обезличенные ПИФ, ОИФ",
      "path": "M711.19 713.36 L812.73 713.36 L812.73 723.9 L884.58 723.9",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "mSq8nM16Zi0HfZogZoU2-5"
      ]
    },
    {
      "id": "GfrNw7WEvPl33hWfU13t-2",
      "from": "GfrNw7WEvPl33hWfU13t-1",
      "to": "rTouS9m5IaMMF5CkkM4Y-82",
      "sourceCell": "GfrNw7WEvPl33hWfU13t-1",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-82",
      "label": "",
      "path": "M777.95 546.39 L744.43 546.39 L711.62 546.8",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "HVFeYzdVxzm8WvUPpK7o-9",
      "from": "HVFeYzdVxzm8WvUPpK7o-1",
      "to": "fBhfaE9uBFu2pBp2ui5f-7",
      "sourceCell": "HVFeYzdVxzm8WvUPpK7o-1",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-7",
      "label": "карточка обследования + календарный план",
      "path": "M1051.31 877.09 L1051.31 911.44",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-36"
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-11",
      "from": "HVFeYzdVxzm8WvUPpK7o-1",
      "to": "fBhfaE9uBFu2pBp2ui5f-35",
      "sourceCell": "HVFeYzdVxzm8WvUPpK7o-1",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-35",
      "label": "",
      "path": "M1051.31 834.14 L1051.31 813.85 L1034.88 813.85",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "technical"
    },
    {
      "id": "9tUJvPg9M6cwUbrv_9P--3",
      "from": "HVFeYzdVxzm8WvUPpK7o-10",
      "to": "rTouS9m5IaMMF5CkkM4Y-73",
      "sourceCell": "HVFeYzdVxzm8WvUPpK7o-10",
      "targetCell": null,
      "label": "данные прошлых переписей/обследований",
      "path": "M271.63 690.87 L271.63 718.98 L510.56 718.98 L510.56 842.1 L544.91 842.08",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "note": "Конец задан координатой у левой границы блока «СДР (защищенный контур)».",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-68"
      ]
    },
    {
      "id": "9tUJvPg9M6cwUbrv_9P--5",
      "from": "HVFeYzdVxzm8WvUPpK7o-10",
      "to": "rTouS9m5IaMMF5CkkM4Y-110",
      "sourceCell": "HVFeYzdVxzm8WvUPpK7o-10",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-110",
      "label": "шаблоны формирования регламентных/нерегламентных запросов",
      "path": "M327.85 662.76 L1169.01 662.76 L1168.98 702.03",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "9tUJvPg9M6cwUbrv_9P--6"
      ]
    },
    {
      "id": "dkD2VnYXvsX-GxOQ8aoL-2",
      "from": "TZLa1VwMtRhD4TXfVJar-53",
      "to": "HVFeYzdVxzm8WvUPpK7o-10",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-53",
      "targetCell": "HVFeYzdVxzm8WvUPpK7o-10",
      "label": "",
      "path": "M145.14 662.76 L214.63 662.76",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "9tUJvPg9M6cwUbrv_9P--2",
      "from": "CAIO3MGMVF1TOeM3-t5Q-1",
      "to": "HVFeYzdVxzm8WvUPpK7o-10",
      "sourceCell": "CAIO3MGMVF1TOeM3-t5Q-1",
      "targetCell": "HVFeYzdVxzm8WvUPpK7o-10",
      "label": "",
      "path": "M647.94 702.82 L647.94 604.43 L271.63 604.43 L271.63 633.86",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-59",
      "from": "iZusRV3zyakltChMqHB6-6",
      "to": "TZLa1VwMtRhD4TXfVJar-54",
      "sourceCell": "iZusRV3zyakltChMqHB6-6",
      "targetCell": "TZLa1VwMtRhD4TXfVJar-54",
      "label": "",
      "path": "M1357.34 713.36 L1444.4 713.36",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-69",
      "from": "iZusRV3zyakltChMqHB6-5",
      "to": "7UkIgnyMLrrANwNXhlg--1",
      "sourceCell": "iZusRV3zyakltChMqHB6-5",
      "targetCell": "7UkIgnyMLrrANwNXhlg--1",
      "label": "микроданные",
      "path": "M1315.18 648.71 L1315.18 590.38 L444.08 590.38 L444.05 515.97",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-102"
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-104",
      "from": "iZusRV3zyakltChMqHB6-5",
      "to": "TZLa1VwMtRhD4TXfVJar-103",
      "sourceCell": "iZusRV3zyakltChMqHB6-5",
      "targetCell": "TZLa1VwMtRhD4TXfVJar-103",
      "label": "",
      "path": "M1357.34 669.79 L1498.95 669.79 L1498.95 632.54 L1639.76 632.54",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-58",
      "from": "iZusRV3zyakltChMqHB6-6",
      "to": "TZLa1VwMtRhD4TXfVJar-57",
      "sourceCell": "iZusRV3zyakltChMqHB6-6",
      "targetCell": "TZLa1VwMtRhD4TXfVJar-57",
      "label": "",
      "path": "M1315.18 744.98 L1315.18 762.55 L1444.4 762.55",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-21",
      "from": "PB3Rh_WVXNg74qPb1PyF-10",
      "to": "TZLa1VwMtRhD4TXfVJar-57",
      "sourceCell": "PB3Rh_WVXNg74qPb1PyF-10",
      "targetCell": "TZLa1VwMtRhD4TXfVJar-57",
      "label": "регламентная отчетность",
      "path": "M1639.76 811.74 L1585.03 811.74 L1585.03 762.55 L1529.51 762.55",
      "direction": "reverse",
      "startArrow": "classic",
      "endArrow": "none",
      "kind": "main",
      "labelIds": [
        "MjGOwNdFPr1vsU2m5obp-22"
      ]
    },
    {
      "id": "Wd6GogHLh0ohzcB92d3v-4",
      "from": "d18SSjL6e1AbpBjwYEWA-21",
      "to": "Wd6GogHLh0ohzcB92d3v-2",
      "sourceCell": "d18SSjL6e1AbpBjwYEWA-21",
      "targetCell": "Wd6GogHLh0ohzcB92d3v-2",
      "label": "",
      "path": "M1034.88 396.85 L1100.85 396.85 L1100.85 514.41 L1166.79 514.41",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "technical"
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-26",
      "from": "d18SSjL6e1AbpBjwYEWA-23",
      "to": "MjGOwNdFPr1vsU2m5obp-6",
      "sourceCell": "d18SSjL6e1AbpBjwYEWA-23",
      "targetCell": "MjGOwNdFPr1vsU2m5obp-6",
      "label": "адреса",
      "path": "M830.47 1096.55 L881.86 1096.55",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-39"
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-118",
      "from": "d18SSjL6e1AbpBjwYEWA-23",
      "to": "CAIO3MGMVF1TOeM3-t5Q-1",
      "sourceCell": "d18SSjL6e1AbpBjwYEWA-23",
      "targetCell": "CAIO3MGMVF1TOeM3-t5Q-1",
      "label": "",
      "path": "M746.15 1069.58 L728.4 1069.57 L728.4 734.44 L711.97 734.44",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-138",
      "from": "rTouS9m5IaMMF5CkkM4Y-122",
      "to": "TZLa1VwMtRhD4TXfVJar-137",
      "sourceCell": "rTouS9m5IaMMF5CkkM4Y-122",
      "targetCell": "TZLa1VwMtRhD4TXfVJar-137",
      "label": "",
      "path": "M1042.31 1068.8 L1042.31 1054.18 L1188.69 1054.18 L1188.69 1068.8",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "lQNlCDyUNvxN0_5wOm4k-3",
      "from": "MjGOwNdFPr1vsU2m5obp-8",
      "to": "rTouS9m5IaMMF5CkkM4Y-122",
      "sourceCell": "MjGOwNdFPr1vsU2m5obp-8",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-122",
      "label": "",
      "path": "M1118.42 1124.31 L1118.42 1137.59 L1042.31 1137.59 L1042.31 1124.31",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "lQNlCDyUNvxN0_5wOm4k-7",
      "from": "MjGOwNdFPr1vsU2m5obp-13",
      "to": "MjGOwNdFPr1vsU2m5obp-6",
      "sourceCell": "MjGOwNdFPr1vsU2m5obp-13",
      "targetCell": "MjGOwNdFPr1vsU2m5obp-6",
      "label": "",
      "path": "M1188.66 1135.2 L1188.69 1152.56 L938.87 1152.56 L938.87 1128.96",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "lQNlCDyUNvxN0_5wOm4k-8",
      "from": "MjGOwNdFPr1vsU2m5obp-13",
      "to": "rTouS9m5IaMMF5CkkM4Y-140",
      "sourceCell": "MjGOwNdFPr1vsU2m5obp-13",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-140",
      "label": "",
      "path": "M1172.85 1135.2 L1172.88 1145.53 L1026.5 1145.53 L1026.5 1124.31",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-5",
      "from": "CAIO3MGMVF1TOeM3-t5Q-1",
      "to": "aaBTQh9b62-51BmfhF7l-1",
      "sourceCell": "CAIO3MGMVF1TOeM3-t5Q-1",
      "targetCell": "aaBTQh9b62-51BmfhF7l-1",
      "label": "обогащение первичными данными",
      "path": "M669.02 744.98 L669.02 992.34 L652.47 992.3",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "TZLa1VwMtRhD4TXfVJar-6"
      ]
    },
    {
      "id": "OSBQni71pX3sBvMBmFkZ-1",
      "from": null,
      "to": null,
      "sourceCell": null,
      "targetCell": null,
      "label": "",
      "path": "M1455.56 201.12 L1455.59 183.01 L1490.72 183.01 L1490.7 165.64",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-1",
      "from": null,
      "to": null,
      "sourceCell": null,
      "targetCell": null,
      "label": "",
      "path": "M1459.24 238.05 L1459.24 216.32 L1494.38 216.32 L1494.38 202.56",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "legend"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-27",
      "from": null,
      "to": "TZLa1VwMtRhD4TXfVJar-26",
      "sourceCell": null,
      "targetCell": "TZLa1VwMtRhD4TXfVJar-26",
      "label": "",
      "path": "M180.28 660.65 L155.68 620.6",
      "direction": "none",
      "startArrow": "none",
      "endArrow": "none",
      "kind": "annotation",
      "note": "Выноска «1 раз перенести в систему» относится к линии переноса архивов прошлых переписей в ХД. Ее свободный конец задан координатой."
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-82",
      "from": "TZLa1VwMtRhD4TXfVJar-54",
      "to": "TZLa1VwMtRhD4TXfVJar-80",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-54",
      "targetCell": "TZLa1VwMtRhD4TXfVJar-80",
      "label": "",
      "path": "M1529.51 713.36 L1639.76 713.36",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-128",
      "from": "TZLa1VwMtRhD4TXfVJar-72",
      "to": "fBhfaE9uBFu2pBp2ui5f-7",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-72",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-7",
      "label": "",
      "path": "M1164.09 933.31 L1094.26 933.31",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-129",
      "from": "TZLa1VwMtRhD4TXfVJar-72",
      "to": "vn9TyxaR26JtDpLWQcsS-5",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-72",
      "targetCell": "vn9TyxaR26JtDpLWQcsS-5",
      "label": "",
      "path": "M1249.21 933.31 L1367.89 933.31 L1367.89 1126.84 L1228.13 1126.85",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "mYZQaiVq5WH_if2QpDTy-7",
      "from": "TZLa1VwMtRhD4TXfVJar-74",
      "to": "fBhfaE9uBFu2pBp2ui5f-35",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-74",
      "targetCell": "fBhfaE9uBFu2pBp2ui5f-35",
      "label": "",
      "path": "M882.64 813.85 L948.98 813.85",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "technical"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-100",
      "from": "TZLa1VwMtRhD4TXfVJar-99",
      "to": "PB3Rh_WVXNg74qPb1PyF-20",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-99",
      "targetCell": "PB3Rh_WVXNg74qPb1PyF-20",
      "label": "признак наличия договора",
      "path": "M1223.82 342.23 L1223.82 397.13 L1223.8 451.16",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "KN3z0h4ec5h9agDNKDWo-6"
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-115",
      "from": "TZLa1VwMtRhD4TXfVJar-113",
      "to": "FjnwFizy7mNktYbQy4i--2",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-113",
      "targetCell": "FjnwFizy7mNktYbQy4i--2",
      "label": "",
      "path": "M134.42 878.5 L194.33 878.5 L194.33 971.26 L214.63 971.22",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-122",
      "from": "TZLa1VwMtRhD4TXfVJar-120",
      "to": "TZLa1VwMtRhD4TXfVJar-105",
      "sourceCell": "TZLa1VwMtRhD4TXfVJar-120",
      "targetCell": "TZLa1VwMtRhD4TXfVJar-105",
      "label": "",
      "path": "M1639.76 898.17 L1564.65 898.17 L1564.65 811.74 L1529.51 811.74",
      "direction": "reverse",
      "startArrow": "classic",
      "endArrow": "none",
      "kind": "main"
    },
    {
      "id": "lQNlCDyUNvxN0_5wOm4k-4",
      "from": "lQNlCDyUNvxN0_5wOm4k-1",
      "to": "MjGOwNdFPr1vsU2m5obp-6",
      "sourceCell": "lQNlCDyUNvxN0_5wOm4k-1",
      "targetCell": "MjGOwNdFPr1vsU2m5obp-6",
      "label": "",
      "path": "M936.14 1048.2 L966.98 1048.21 L966.98 1064.14",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "mSq8nM16Zi0HfZogZoU2-2",
      "from": "mSq8nM16Zi0HfZogZoU2-1",
      "to": "rTouS9m5IaMMF5CkkM4Y-110",
      "sourceCell": "mSq8nM16Zi0HfZogZoU2-1",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-110",
      "label": "микроданные, итоговые таблицы",
      "path": "M969.69 723.9 L1126.04 723.9",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "mSq8nM16Zi0HfZogZoU2-4"
      ]
    },
    {
      "id": "mYZQaiVq5WH_if2QpDTy-5",
      "from": "mSq8nM16Zi0HfZogZoU2-1",
      "to": "TZLa1VwMtRhD4TXfVJar-74",
      "sourceCell": "mSq8nM16Zi0HfZogZoU2-1",
      "targetCell": "TZLa1VwMtRhD4TXfVJar-74",
      "label": "микроданные",
      "path": "M927.53 744.98 L927.56 803.3 L882.64 803.3",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "mYZQaiVq5WH_if2QpDTy-6"
      ]
    },
    {
      "id": "mYZQaiVq5WH_if2QpDTy-2",
      "from": "mYZQaiVq5WH_if2QpDTy-1",
      "to": "rTouS9m5IaMMF5CkkM4Y-73",
      "sourceCell": "mYZQaiVq5WH_if2QpDTy-1",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-73",
      "label": "медицинские свидетельства",
      "path": "M134.42 828.61 L268.19 828.61 L268.19 892.55 L545.49 892.55",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "mYZQaiVq5WH_if2QpDTy-3"
      ]
    },
    {
      "id": "KN3z0h4ec5h9agDNKDWo-5",
      "from": "CAIO3MGMVF1TOeM3-t5Q-1",
      "to": "rTouS9m5IaMMF5CkkM4Y-73",
      "sourceCell": "CAIO3MGMVF1TOeM3-t5Q-1",
      "targetCell": "rTouS9m5IaMMF5CkkM4Y-73",
      "label": "консолидация",
      "path": "M626.07 723.9 L598.96 723.9 L598.98 828.52",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "main",
      "labelIds": [
        "5J4Zf4iX-ueeIAxL3xo--1"
      ]
    },
    {
      "id": "KN3z0h4ec5h9agDNKDWo-10",
      "from": "PB3Rh_WVXNg74qPb1PyF-20",
      "to": "7UkIgnyMLrrANwNXhlg--8",
      "sourceCell": "PB3Rh_WVXNg74qPb1PyF-20",
      "targetCell": "7UkIgnyMLrrANwNXhlg--8",
      "label": "",
      "path": "M1163.28 493.05 L970.48 493.05",
      "direction": "both",
      "startArrow": "classic",
      "endArrow": "classic",
      "kind": "main"
    },
    {
      "id": "5J4Zf4iX-ueeIAxL3xo--3",
      "from": "mSq8nM16Zi0HfZogZoU2-1",
      "to": "HVFeYzdVxzm8WvUPpK7o-10",
      "sourceCell": "mSq8nM16Zi0HfZogZoU2-1",
      "targetCell": "HVFeYzdVxzm8WvUPpK7o-10",
      "label": "",
      "path": "M927.53 702.82 L927.56 611.46 L311.55 611.46 L311.55 636.92",
      "direction": "forward",
      "startArrow": "none",
      "endArrow": "classic",
      "kind": "main"
    }
  ],
  "labels": [
    {
      "id": "TZLa1VwMtRhD4TXfVJar-62",
      "edge": "HVFeYzdVxzm8WvUPpK7o-3",
      "name": "выборочная совокупность",
      "rect": [
        1004.93,
        1015.3,
        94.17,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-111",
      "edge": "TZLa1VwMtRhD4TXfVJar-110",
      "name": "предзаполнение",
      "rect": [
        551.88,
        564.38,
        59.03,
        9.14
      ]
    },
    {
      "id": "GfrNw7WEvPl33hWfU13t-8",
      "edge": "CAIO3MGMVF1TOeM3-t5Q-2",
      "name": "первичные данные с ПДн",
      "rect": [
        621.94,
        636.41,
        92.06,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-28",
      "edge": "rTouS9m5IaMMF5CkkM4Y-131",
      "name": "ПДн о каждом ФЛ",
      "rect": [
        244.75,
        760.44,
        63.95,
        9.14
      ]
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-2",
      "edge": "_KJ0TgdzHgzlE6GSRcm0-3",
      "name": "электронная анкета ГС ВСХП",
      "rect": [
        853.49,
        924.53,
        70.98,
        18.27
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-37",
      "edge": "HVFeYzdVxzm8WvUPpK7o-8",
      "name": "показатели и вопросы",
      "rect": [
        1144.74,
        1008.5,
        79.41,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-29",
      "edge": "FjnwFizy7mNktYbQy4i--7",
      "name": "адреса",
      "rect": [
        154.98,
        1050.67,
        25.3,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-44",
      "edge": "FjnwFizy7mNktYbQy4i--8",
      "name": "приб/выб",
      "rect": [
        152.17,
        1006.88,
        33.73,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-30",
      "edge": "FjnwFizy7mNktYbQy4i--9",
      "name": "актовые записи",
      "rect": [
        153.57,
        961.77,
        29.51,
        18.27
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-43",
      "edge": "FjnwFizy7mNktYbQy4i--10",
      "name": "данные о мнг семьях",
      "rect": [
        144.09,
        915.39,
        48.49,
        18.27
      ]
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-4",
      "edge": "aW_HHuF0CIKw40iSz9X1-3",
      "name": "Самостоятельное участие в переписи/обследовании (по номеру телефона)",
      "rect": [
        392.5,
        194.46,
        94.87,
        28.11
      ]
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-6",
      "edge": "aW_HHuF0CIKw40iSz9X1-5",
      "name": "Респондент",
      "rect": [
        578.23,
        360.56,
        42.16,
        9.14
      ]
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-13",
      "edge": "aW_HHuF0CIKw40iSz9X1-12",
      "name": "Рассылка приглашений, выдача согласий на предзаполнение (ПДн), опросы",
      "rect": [
        555.88,
        192.64,
        87.14,
        37.24
      ]
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-26",
      "edge": "aW_HHuF0CIKw40iSz9X1-25",
      "name": "Работа при переписи/обследовании",
      "rect": [
        862.88,
        201.07,
        130.0,
        9.14
      ]
    },
    {
      "id": "aW_HHuF0CIKw40iSz9X1-29",
      "edge": "aW_HHuF0CIKw40iSz9X1-28",
      "name": "Заполнение бумажных/электронных анкет переписчика",
      "rect": [
        627.56,
        97.06,
        199.57,
        9.14
      ]
    },
    {
      "id": "5J4Zf4iX-ueeIAxL3xo--2",
      "edge": "aaBTQh9b62-51BmfhF7l-6",
      "name": "первичные данные с ПДн",
      "rect": [
        508.94,
        520.22,
        94.17,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-25",
      "edge": "aaBTQh9b62-51BmfhF7l-4",
      "name": "голосовой переписчик",
      "rect": [
        232.63,
        485.32,
        40.76,
        18.27
      ]
    },
    {
      "id": "mSq8nM16Zi0HfZogZoU2-5",
      "edge": "mSq8nM16Zi0HfZogZoU2-3",
      "name": "обезличенные ПИФ, ОИФ",
      "rect": [
        781.11,
        719.68,
        92.76,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-36",
      "edge": "HVFeYzdVxzm8WvUPpK7o-9",
      "name": "карточка обследования + календарный план",
      "rect": [
        971.2,
        889.74,
        160.92,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-68",
      "edge": "9tUJvPg9M6cwUbrv_9P--3",
      "name": "данные прошлых переписей/обследований",
      "rect": [
        335.23,
        716.17,
        156.01,
        9.14
      ]
    },
    {
      "id": "9tUJvPg9M6cwUbrv_9P--6",
      "edge": "9tUJvPg9M6cwUbrv_9P--5",
      "name": "шаблоны формирования регламентных/нерегламентных запросов",
      "rect": [
        970.84,
        653.98,
        148.28,
        18.27
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-102",
      "edge": "TZLa1VwMtRhD4TXfVJar-69",
      "name": "микроданные",
      "rect": [
        1121.93,
        586.16,
        48.49,
        9.14
      ]
    },
    {
      "id": "MjGOwNdFPr1vsU2m5obp-22",
      "edge": "MjGOwNdFPr1vsU2m5obp-21",
      "name": "регламентная отчетность",
      "rect": [
        1536.19,
        785.03,
        91.35,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-39",
      "edge": "MjGOwNdFPr1vsU2m5obp-26",
      "name": "адреса",
      "rect": [
        841.37,
        1092.34,
        25.3,
        9.14
      ]
    },
    {
      "id": "TZLa1VwMtRhD4TXfVJar-6",
      "edge": "TZLa1VwMtRhD4TXfVJar-5",
      "name": "обогащение первичными данными",
      "rect": [
        657.08,
        858.47,
        45.68,
        28.11
      ]
    },
    {
      "id": "KN3z0h4ec5h9agDNKDWo-6",
      "edge": "TZLa1VwMtRhD4TXfVJar-100",
      "name": "признак наличия договора",
      "rect": [
        1193.96,
        374.21,
        60.43,
        18.27
      ]
    },
    {
      "id": "mSq8nM16Zi0HfZogZoU2-4",
      "edge": "mSq8nM16Zi0HfZogZoU2-2",
      "name": "микроданные, итоговые таблицы",
      "rect": [
        1015.72,
        715.11,
        66.06,
        18.27
      ]
    },
    {
      "id": "mYZQaiVq5WH_if2QpDTy-6",
      "edge": "mYZQaiVq5WH_if2QpDTy-5",
      "name": "микроданные",
      "rect": [
        899.44,
        770.28,
        48.49,
        9.14
      ]
    },
    {
      "id": "mYZQaiVq5WH_if2QpDTy-3",
      "edge": "mYZQaiVq5WH_if2QpDTy-2",
      "name": "медицинские свидетельства",
      "rect": [
        301.32,
        883.77,
        54.81,
        18.27
      ]
    },
    {
      "id": "5J4Zf4iX-ueeIAxL3xo--1",
      "edge": "KN3z0h4ec5h9agDNKDWo-5",
      "name": "консолидация",
      "rect": [
        580.35,
        759.95,
        50.6,
        9.14
      ]
    }
  ],
  "areas": {
    "all": [
      0,
      0,
      1727.04,
      1219.92
    ],
    "access": [
      210,
      78,
      1070,
      365
    ],
    "protected": [
      365,
      757,
      379,
      292
    ],
    "open": [
      850,
      1000,
      400,
      165
    ],
    "sources": [
      18,
      448,
      435,
      645
    ],
    "outputs": [
      1100,
      581,
      620,
      382
    ]
  },
  "textRects": [
    [
      1418.96,
      41.08,
      37.53,
      9.0
    ],
    [
      666.74,
      30.61,
      485.24,
      24.65
    ],
    [
      1540.95,
      66.78,
      81.83,
      9.12
    ],
    [
      627.56,
      98.17,
      200.25,
      8.5
    ],
    [
      1540.39,
      102.57,
      97.07,
      7.48
    ],
    [
      1538.96,
      137.06,
      78.54,
      8.57
    ],
    [
      307.57,
      162.45,
      55.01,
      7.34
    ],
    [
      498.05,
      162.45,
      46.6,
      8.48
    ],
    [
      878.03,
      162.45,
      46.93,
      8.92
    ],
    [
      928.94,
      164.03,
      47.89,
      7.34
    ],
    [
      306.13,
      172.19,
      57.69,
      9.12
    ],
    [
      882.38,
      172.19,
      89.98,
      9.12
    ],
    [
      1538.78,
      172.19,
      100.56,
      8.57
    ],
    [
      555.7,
      194.22,
      86.72,
      8.26
    ],
    [
      392.75,
      195.9,
      95.14,
      8.45
    ],
    [
      863.12,
      202.17,
      129.8,
      8.4
    ],
    [
      563.18,
      203.36,
      72.04,
      7.87
    ],
    [
      393.52,
      204.99,
      93.53,
      8.4
    ],
    [
      1535.58,
      206.63,
      127.85,
      9.12
    ],
    [
      557.15,
      212.4,
      83.74,
      8.45
    ],
    [
      400.28,
      214.17,
      80.17,
      8.45
    ],
    [
      1547.0,
      217.17,
      105.85,
      9.12
    ],
    [
      585.51,
      223.07,
      26.89,
      6.83
    ],
    [
      496.97,
      243.96,
      47.1,
      9.03
    ],
    [
      802.14,
      243.82,
      95.24,
      9.06
    ],
    [
      980.44,
      243.96,
      47.1,
      9.03
    ],
    [
      1542.07,
      267.86,
      50.68,
      8.48
    ],
    [
      465.58,
      271.98,
      110.07,
      9.12
    ],
    [
      871.76,
      271.98,
      110.07,
      9.12
    ],
    [
      896.66,
      295.97,
      60.81,
      9.03
    ],
    [
      490.49,
      296.67,
      60.81,
      9.03
    ],
    [
      1195.34,
      309.93,
      56.32,
      9.12
    ],
    [
      569.04,
      313.53,
      56.69,
      7.34
    ],
    [
      432.17,
      318.36,
      23.94,
      7.45
    ],
    [
      915.29,
      319.06,
      23.94,
      7.45
    ],
    [
      1176.53,
      320.47,
      93.72,
      9.12
    ],
    [
      1538.23,
      321.87,
      81.64,
      9.01
    ],
    [
      581.76,
      325.65,
      33.24,
      7.34
    ],
    [
      577.91,
      361.13,
      42.82,
      7.87
    ],
    [
      423.31,
      364.65,
      42.82,
      7.87
    ],
    [
      883.87,
      366.66,
      88.51,
      8.36
    ],
    [
      1540.58,
      366.24,
      70.17,
      7.34
    ],
    [
      1194.26,
      375.92,
      60.54,
      6.83
    ],
    [
      886.77,
      376.5,
      82.59,
      8.45
    ],
    [
      825.44,
      382.96,
      27.3,
      9.17
    ],
    [
      1207.59,
      385.76,
      33.54,
      6.83
    ],
    [
      1003.81,
      387.88,
      17.55,
      7.48
    ],
    [
      573.65,
      388.73,
      47.18,
      7.36
    ],
    [
      548.32,
      398.47,
      99.92,
      9.12
    ],
    [
      990.48,
      398.58,
      44.19,
      9.01
    ],
    [
      479.53,
      399.78,
      42.82,
      7.87
    ],
    [
      573.06,
      409.01,
      50.36,
      9.12
    ],
    [
      223.85,
      446.83,
      45.67,
      10.97
    ],
    [
      627.08,
      451.86,
      83.5,
      8.51
    ],
    [
      1168.11,
      453.38,
      95.31,
      8.92
    ],
    [
      1168.62,
      465.5,
      47.86,
      7.34
    ],
    [
      1319.26,
      468.74,
      26.39,
      8.75
    ],
    [
      1179.96,
      480.08,
      27.62,
      8.92
    ],
    [
      1239.69,
      480.08,
      27.62,
      8.92
    ],
    [
      234.99,
      486.22,
      36.74,
      6.83
    ],
    [
      897.97,
      489.22,
      57.61,
      9.03
    ],
    [
      411.41,
      489.92,
      63.78,
      8.92
    ],
    [
      1169.1,
      492.2,
      49.0,
      7.45
    ],
    [
      1230.68,
      492.2,
      45.54,
      6.9
    ],
    [
      232.73,
      497.49,
      41.83,
      6.83
    ],
    [
      621.91,
      497.46,
      92.1,
      8.26
    ],
    [
      90.53,
      501.86,
      17.56,
      7.25
    ],
    [
      1179.96,
      505.38,
      27.62,
      8.92
    ],
    [
      611.72,
      507.16,
      112.45,
      8.5
    ],
    [
      79.3,
      513.98,
      39.77,
      5.76
    ],
    [
      1173.71,
      515.93,
      39.58,
      9.01
    ],
    [
      883.34,
      517.14,
      92.1,
      8.26
    ],
    [
      509.11,
      521.35,
      92.1,
      8.26
    ],
    [
      913.69,
      526.84,
      31.2,
      8.5
    ],
    [
      781.85,
      536.91,
      90.41,
      9.01
    ],
    [
      790.38,
      547.45,
      73.19,
      9.12
    ],
    [
      657.99,
      553.02,
      20.75,
      9.06
    ],
    [
      551.82,
      567.06,
      59.62,
      6.83
    ],
    [
      1122.14,
      588.85,
      49.0,
      6.83
    ],
    [
      120.58,
      600.93,
      3.42,
      7.26
    ],
    [
      127.25,
      602.53,
      63.4,
      7.34
    ],
    [
      139.2,
      613.07,
      32.51,
      7.45
    ],
    [
      621.92,
      637.3,
      92.1,
      8.26
    ],
    [
      1000.4,
      654.73,
      89.88,
      8.4
    ],
    [
      1615.08,
      659.13,
      72.0,
      9.06
    ],
    [
      1273.42,
      660.59,
      83.14,
      9.01
    ],
    [
      53.98,
      662.79,
      69.09,
      8.92
    ],
    [
      971.15,
      664.62,
      148.58,
      8.36
    ],
    [
      265.03,
      667.71,
      12.22,
      8.65
    ],
    [
      1615.85,
      668.97,
      70.23,
      9.17
    ],
    [
      1308.62,
      671.21,
      12.26,
      7.37
    ],
    [
      67.76,
      673.35,
      41.61,
      8.9
    ],
    [
      1630.24,
      679.56,
      44.03,
      9.12
    ],
    [
      608.73,
      685.84,
      105.22,
      7.48
    ],
    [
      897.59,
      704.1,
      50.78,
      6.83
    ],
    [
      1462.25,
      709.17,
      47.18,
      7.36
    ],
    [
      890.09,
      712.36,
      65.9,
      8.01
    ],
    [
      1134.19,
      714.79,
      69.26,
      8.92
    ],
    [
      1023.38,
      717.45,
      50.78,
      6.83
    ],
    [
      335.08,
      717.27,
      156.5,
      8.4
    ],
    [
      635.9,
      719.57,
      66.33,
      9.17
    ],
    [
      905.46,
      719.57,
      42.96,
      9.06
    ],
    [
      1285.91,
      719.62,
      58.16,
      9.01
    ],
    [
      780.81,
      720.79,
      93.29,
      7.97
    ],
    [
      1015.88,
      725.71,
      65.9,
      8.01
    ],
    [
      1153.46,
      726.91,
      30.34,
      6.9
    ],
    [
      1623.78,
      740.09,
      55.01,
      7.34
    ],
    [
      78.63,
      746.12,
      19.86,
      8.25
    ],
    [
      1616.37,
      749.79,
      69.21,
      9.17
    ],
    [
      1456.5,
      758.27,
      60.72,
      7.45
    ],
    [
      579.98,
      762.42,
      50.87,
      6.43
    ],
    [
      1629.08,
      760.37,
      44.03,
      9.12
    ],
    [
      244.74,
      761.64,
      63.63,
      8.07
    ],
    [
      899.37,
      772.26,
      49.0,
      6.83
    ],
    [
      50.49,
      773.73,
      57.85,
      9.12
    ],
    [
      624.2,
      785.66,
      88.12,
      9.14
    ],
    [
      1536.3,
      787.72,
      92.12,
      6.83
    ],
    [
      817.59,
      799.12,
      42.59,
      7.34
    ],
    [
      968.21,
      799.12,
      47.34,
      8.92
    ],
    [
      1465.11,
      807.46,
      43.85,
      7.45
    ],
    [
      74.97,
      824.32,
      27.53,
      7.45
    ],
    [
      1623.78,
      838.47,
      55.01,
      7.34
    ],
    [
      561.46,
      841.19,
      74.44,
      9.12
    ],
    [
      1635.86,
      848.22,
      30.65,
      9.12
    ],
    [
      584.33,
      851.73,
      29.05,
      9.12
    ],
    [
      1038.95,
      851.73,
      24.68,
      7.45
    ],
    [
      412.08,
      856.6,
      69.86,
      9.17
    ],
    [
      656.77,
      859.93,
      44.07,
      8.01
    ],
    [
      657.47,
      870.64,
      44.87,
      6.83
    ],
    [
      50.07,
      874.31,
      77.08,
      7.34
    ],
    [
      663.04,
      879.78,
      33.23,
      6.43
    ],
    [
      304.91,
      886.1,
      47.5,
      6.43
    ],
    [
      571.96,
      884.55,
      54.16,
      9.7
    ],
    [
      971.04,
      890.85,
      161.22,
      8.4
    ],
    [
      303.02,
      895.94,
      53.17,
      6.43
    ],
    [
      560.67,
      912.16,
      33.31,
      8.75
    ],
    [
      143.63,
      917.72,
      49.41,
      6.43
    ],
    [
      79.32,
      919.89,
      18.54,
      7.45
    ],
    [
      560.67,
      922.0,
      57.85,
      9.12
    ],
    [
      1018.85,
      924.2,
      65.2,
      8.92
    ],
    [
      1196.91,
      924.11,
      17.95,
      7.45
    ],
    [
      853.3,
      926.86,
      71.89,
      6.83
    ],
    [
      1623.78,
      924.91,
      55.01,
      7.34
    ],
    [
      155.25,
      927.56,
      26.41,
      5.39
    ],
    [
      560.67,
      932.5,
      41.61,
      9.17
    ],
    [
      873.16,
      935.17,
      32.32,
      6.92
    ],
    [
      1012.18,
      935.82,
      5.18,
      5.2
    ],
    [
      1019.53,
      936.32,
      71.21,
      7.45
    ],
    [
      1184.51,
      935.82,
      5.18,
      5.2
    ],
    [
      1191.96,
      934.65,
      35.16,
      7.45
    ],
    [
      1616.37,
      934.6,
      69.21,
      9.17
    ],
    [
      1629.08,
      945.19,
      44.03,
      9.12
    ],
    [
      153.26,
      964.1,
      30.09,
      5.39
    ],
    [
      65.45,
      962.76,
      46.6,
      9.12
    ],
    [
      155.64,
      973.94,
      25.04,
      5.39
    ],
    [
      254.53,
      996.58,
      33.18,
      8.65
    ],
    [
      582.72,
      996.49,
      31.73,
      8.75
    ],
    [
      68.96,
      1007.03,
      39.52,
      9.12
    ],
    [
      152.21,
      1007.5,
      33.85,
      8.4
    ],
    [
      1144.7,
      1011.19,
      40.43,
      5.39
    ],
    [
      1187.09,
      1011.27,
      4.5,
      5.22
    ],
    [
      1193.56,
      1011.19,
      30.65,
      6.83
    ],
    [
      1005.36,
      1015.93,
      94.29,
      8.5
    ],
    [
      1123.04,
      1035.14,
      91.35,
      9.12
    ],
    [
      894.07,
      1038.75,
      30.21,
      9.03
    ],
    [
      885.38,
      1050.87,
      47.19,
      7.34
    ],
    [
      64.71,
      1050.6,
      47.76,
      9.12
    ],
    [
      154.53,
      1053.35,
      26.16,
      6.83
    ],
    [
      887.95,
      1072.39,
      92.34,
      9.12
    ],
    [
      1170.76,
      1075.2,
      35.16,
      7.45
    ],
    [
      764.68,
      1082.22,
      18.11,
      7.45
    ],
    [
      1033.59,
      1082.6,
      17.1,
      10.01
    ],
    [
      1109.47,
      1082.6,
      16.88,
      8.5
    ],
    [
      1241.57,
      1085.03,
      97.66,
      9.12
    ],
    [
      908.48,
      1087.24,
      30.21,
      9.03
    ],
    [
      730.74,
      1093.23,
      5.18,
      5.2
    ],
    [
      738.1,
      1092.17,
      79.14,
      8.9
    ],
    [
      841.09,
      1094.81,
      26.16,
      6.83
    ],
    [
      1171.49,
      1094.97,
      33.8,
      7.34
    ],
    [
      1254.79,
      1096.75,
      71.02,
      7.84
    ],
    [
      893.76,
      1098.65,
      59.07,
      5.76
    ],
    [
      757.2,
      1104.27,
      33.03,
      7.34
    ],
    [
      1158.33,
      1106.38,
      28.41,
      5.76
    ],
    [
      1188.72,
      1104.71,
      29.88,
      9.12
    ],
    [
      906.88,
      1109.19,
      33.03,
      7.34
    ],
    [
      1011.82,
      1110.8,
      5.18,
      5.2
    ],
    [
      1019.4,
      1109.63,
      28.08,
      8.75
    ],
    [
      1087.72,
      1110.8,
      5.18,
      5.2
    ],
    [
      1095.3,
      1109.63,
      28.08,
      8.75
    ],
    [
      1160.04,
      1116.42,
      5.18,
      5.2
    ],
    [
      1167.4,
      1115.2,
      49.35,
      9.06
    ],
    [
      1161.67,
      1126.76,
      53.1,
      7.45
    ]
  ]
};
