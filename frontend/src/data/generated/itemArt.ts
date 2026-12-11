// import-items.ts が docs/art/sheets から作ったファイル（手で直さない）
/** 装備の絵（public/art/item/ の名前 → キャラの絵（public/art/char）の左上からの位置と大きさ（px）） */
export const ITEM_ART: Readonly<Record<string, { x: number; y: number; w: number; h: number }>> = {
 "top_adventure_tee_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 139
 },
 "top_adventure_tee_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 147
 },
 "top_leaf_tee_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 139
 },
 "top_leaf_tee_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 146
 },
 "top_sunrise_tee_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 139
 },
 "top_sunrise_tee_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 146
 },
 "bottom_denim_boy": {
  "x": 142,
  "y": 427,
  "w": 161,
  "h": 113
 },
 "bottom_denim_girl": {
  "x": 133,
  "y": 427,
  "w": 178,
  "h": 112
 },
 "bottom_navy_skirt_boy": {
  "x": 134,
  "y": 427,
  "w": 176,
  "h": 140
 },
 "bottom_navy_skirt_girl": {
  "x": 125,
  "y": 427,
  "w": 194,
  "h": 138
 },
 "shoes_travel_boots": {
  "x": 124,
  "y": 475,
  "w": 196,
  "h": 118
 },
 "top_traveler_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 157
 },
 "top_traveler_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 152
 },
 "top_mikan_tee_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 139
 },
 "top_mikan_tee_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 142
 },
 "bottom_seto_skirt_boy": {
  "x": 131,
  "y": 427,
  "w": 181,
  "h": 113
 },
 "bottom_seto_skirt_girl": {
  "x": 132,
  "y": 427,
  "w": 179,
  "h": 130
 },
 "bottom_khaki_pants_boy": {
  "x": 139,
  "y": 427,
  "w": 162,
  "h": 128
 },
 "bottom_khaki_pants_girl": {
  "x": 132,
  "y": 427,
  "w": 179,
  "h": 130
 },
 "shoes_white_sneakers": {
  "x": 124,
  "y": 494,
  "w": 195,
  "h": 99
 },
 "head_straw_hat": {
  "x": 107,
  "y": 75,
  "w": 230,
  "h": 135
 },
 "shoes_mikan_sneakers": {
  "x": 124,
  "y": 495,
  "w": 195,
  "h": 98
 },
 "head_mikan_hat": {
  "x": 107,
  "y": 42,
  "w": 230,
  "h": 152
 },
 "accessory_mikan_pendant": {
  "x": 185,
  "y": 314,
  "w": 75,
  "h": 88
 },
 "top_starry_cape_boy": {
  "x": 104,
  "y": 310,
  "w": 235,
  "h": 197
 },
 "top_starry_cape_girl": {
  "x": 99,
  "y": 310,
  "w": 244,
  "h": 199
 },
 "top_starry_cape_back": {
  "x": 75,
  "y": 308,
  "w": 292,
  "h": 259
 },
 "top_golden_haori_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 139
 },
 "top_golden_haori_girl": {
  "x": 135,
  "y": 310,
  "w": 174,
  "h": 146
 },
 "top_golden_haori_back": {
  "x": 66,
  "y": 308,
  "w": 308,
  "h": 251
 },
 "head_golden_crown": {
  "x": 147,
  "y": 59,
  "w": 150,
  "h": 90
 },
 "top_onsen_yukata_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 145
 },
 "top_onsen_yukata_girl": {
  "x": 137,
  "y": 310,
  "w": 171,
  "h": 147
 },
 "top_samurai_armor_boy": {
  "x": 135,
  "y": 310,
  "w": 176,
  "h": 157
 },
 "top_samurai_armor_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 158
 },
 "top_ehime_38201_01_boy": {
  "x": 125,
  "y": 310,
  "w": 194,
  "h": 165
 },
 "top_ehime_38201_01_girl": {
  "x": 129,
  "y": 310,
  "w": 190,
  "h": 167
 },
 "top_ehime_38201_02_boy": {
  "x": 123,
  "y": 310,
  "w": 198,
  "h": 166
 },
 "top_ehime_38201_02_girl": {
  "x": 129,
  "y": 310,
  "w": 189,
  "h": 164
 },
 "top_ishiteji_boy": {
  "x": 121,
  "y": 310,
  "w": 201,
  "h": 170
 },
 "top_ishiteji_girl": {
  "x": 121,
  "y": 310,
  "w": 202,
  "h": 171
 },
 "top_bansuisou_boy": {
  "x": 120,
  "y": 310,
  "w": 205,
  "h": 176
 },
 "top_bansuisou_girl": {
  "x": 116,
  "y": 310,
  "w": 213,
  "h": 197
 },
 "top_shiki_museum_boy": {
  "x": 121,
  "y": 310,
  "w": 202,
  "h": 157
 },
 "top_shiki_museum_girl": {
  "x": 116,
  "y": 310,
  "w": 211,
  "h": 166
 },
 "top_ehime_38201_08_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 137
 },
 "top_ehime_38201_08_girl": {
  "x": 131,
  "y": 310,
  "w": 181,
  "h": 146
 },
 "top_ehime_38201_10_boy": {
  "x": 120,
  "y": 310,
  "w": 204,
  "h": 166
 },
 "top_ehime_38201_10_girl": {
  "x": 119,
  "y": 310,
  "w": 205,
  "h": 166
 },
 "top_ehime_38210_01_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 151
 },
 "top_ehime_38210_01_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 160
 },
 "top_ehime_38210_06_boy": {
  "x": 126,
  "y": 310,
  "w": 191,
  "h": 165
 },
 "top_ehime_38210_06_girl": {
  "x": 132,
  "y": 310,
  "w": 181,
  "h": 160
 },
 "top_ehime_38215_03_boy": {
  "x": 127,
  "y": 310,
  "w": 180,
  "h": 156
 },
 "top_ehime_38215_03_girl": {
  "x": 128,
  "y": 310,
  "w": 180,
  "h": 169
 },
 "top_ehime_38215_06_boy": {
  "x": 124,
  "y": 310,
  "w": 195,
  "h": 166
 },
 "top_ehime_38215_06_girl": {
  "x": 124,
  "y": 310,
  "w": 195,
  "h": 166
 },
 "top_ehime_38401_02_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 150
 },
 "top_ehime_38401_02_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 158
 },
 "top_tobeyaki_kaikan_boy": {
  "x": 125,
  "y": 310,
  "w": 193,
  "h": 168
 },
 "top_tobeyaki_kaikan_girl": {
  "x": 125,
  "y": 310,
  "w": 195,
  "h": 172
 },
 "top_ehime_38386_05_boy": {
  "x": 128,
  "y": 310,
  "w": 188,
  "h": 162
 },
 "top_ehime_38386_05_girl": {
  "x": 129,
  "y": 310,
  "w": 185,
  "h": 166
 },
 "top_ehime_38422_01_boy": {
  "x": 122,
  "y": 310,
  "w": 200,
  "h": 169
 },
 "top_ehime_38422_01_girl": {
  "x": 121,
  "y": 310,
  "w": 202,
  "h": 168
 },
 "top_ehime_38422_03_boy": {
  "x": 121,
  "y": 310,
  "w": 203,
  "h": 170
 },
 "top_ehime_38422_03_girl": {
  "x": 131,
  "y": 310,
  "w": 176,
  "h": 160
 },
 "top_ehime_38488_06_boy": {
  "x": 120,
  "y": 310,
  "w": 205,
  "h": 175
 },
 "top_ehime_38488_06_girl": {
  "x": 121,
  "y": 310,
  "w": 202,
  "h": 169
 },
 "top_ehime_38484_04_boy": {
  "x": 120,
  "y": 310,
  "w": 206,
  "h": 173
 },
 "top_ehime_38484_04_girl": {
  "x": 119,
  "y": 310,
  "w": 206,
  "h": 174
 },
 "top_ehime_38506_07_boy": {
  "x": 123,
  "y": 310,
  "w": 199,
  "h": 176
 },
 "top_ehime_38506_07_girl": {
  "x": 124,
  "y": 310,
  "w": 194,
  "h": 178
 },
 "top_ehime_38203_01_boy": {
  "x": 118,
  "y": 310,
  "w": 210,
  "h": 176
 },
 "top_ehime_38203_01_girl": {
  "x": 116,
  "y": 310,
  "w": 214,
  "h": 188
 },
 "top_ehime_38203_04_boy": {
  "x": 125,
  "y": 310,
  "w": 192,
  "h": 167
 },
 "top_ehime_38203_04_girl": {
  "x": 124,
  "y": 310,
  "w": 193,
  "h": 168
 },
 "top_ehime_38203_07_boy": {
  "x": 119,
  "y": 310,
  "w": 207,
  "h": 173
 },
 "top_ehime_38203_07_girl": {
  "x": 120,
  "y": 310,
  "w": 205,
  "h": 175
 },
 "top_ozu_castle_boy": {
  "x": 135,
  "y": 310,
  "w": 175,
  "h": 164
 },
 "top_ozu_castle_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 175
 },
 "top_ehime_38207_01_boy": {
  "x": 128,
  "y": 310,
  "w": 188,
  "h": 169
 },
 "top_ehime_38207_01_girl": {
  "x": 121,
  "y": 310,
  "w": 202,
  "h": 188
 },
 "top_ehime_38207_08_boy": {
  "x": 127,
  "y": 310,
  "w": 190,
  "h": 173
 },
 "top_ehime_38207_08_girl": {
  "x": 124,
  "y": 310,
  "w": 195,
  "h": 184
 },
 "top_ehime_38204_01_boy": {
  "x": 123,
  "y": 310,
  "w": 195,
  "h": 178
 },
 "top_ehime_38204_01_girl": {
  "x": 115,
  "y": 310,
  "w": 213,
  "h": 201
 },
 "top_ehime_38214_02_boy": {
  "x": 122,
  "y": 310,
  "w": 200,
  "h": 175
 },
 "top_ehime_38214_02_girl": {
  "x": 122,
  "y": 310,
  "w": 199,
  "h": 179
 },
 "top_ehime_38214_03_boy": {
  "x": 119,
  "y": 310,
  "w": 206,
  "h": 172
 },
 "top_ehime_38214_03_girl": {
  "x": 122,
  "y": 310,
  "w": 199,
  "h": 186
 },
 "top_ehime_38203_10_boy": {
  "x": 127,
  "y": 310,
  "w": 193,
  "h": 178
 },
 "top_ehime_38203_10_girl": {
  "x": 127,
  "y": 310,
  "w": 193,
  "h": 177
 },
 "top_ehime_38203_12_boy": {
  "x": 127,
  "y": 310,
  "w": 189,
  "h": 172
 },
 "top_ehime_38203_12_girl": {
  "x": 124,
  "y": 310,
  "w": 196,
  "h": 179
 },
 "top_ehime_38202_03_boy": {
  "x": 121,
  "y": 310,
  "w": 202,
  "h": 172
 },
 "top_ehime_38202_03_girl": {
  "x": 117,
  "y": 310,
  "w": 211,
  "h": 185
 },
 "top_ehime_38202_12_boy": {
  "x": 121,
  "y": 310,
  "w": 202,
  "h": 178
 },
 "top_ehime_38202_12_girl": {
  "x": 122,
  "y": 310,
  "w": 200,
  "h": 177
 },
 "top_ehime_38356_08_boy": {
  "x": 137,
  "y": 310,
  "w": 171,
  "h": 153
 },
 "top_ehime_38356_08_girl": {
  "x": 136,
  "y": 310,
  "w": 173,
  "h": 159
 },
 "top_maintopia_besshi_boy": {
  "x": 121,
  "y": 310,
  "w": 201,
  "h": 174
 },
 "top_maintopia_besshi_girl": {
  "x": 118,
  "y": 310,
  "w": 207,
  "h": 184
 },
 "top_ehime_38205_03_boy": {
  "x": 127,
  "y": 310,
  "w": 190,
  "h": 154
 },
 "top_ehime_38205_03_girl": {
  "x": 125,
  "y": 310,
  "w": 193,
  "h": 157
 },
 "top_ehime_38205_04_boy": {
  "x": 128,
  "y": 310,
  "w": 186,
  "h": 151
 },
 "top_ehime_38205_04_girl": {
  "x": 130,
  "y": 310,
  "w": 184,
  "h": 156
 },
 "top_ehime_38206_01_boy": {
  "x": 125,
  "y": 310,
  "w": 195,
  "h": 160
 },
 "top_ehime_38206_01_girl": {
  "x": 123,
  "y": 310,
  "w": 198,
  "h": 164
 },
 "top_ehime_38206_03_boy": {
  "x": 124,
  "y": 310,
  "w": 195,
  "h": 156
 },
 "top_ehime_38206_03_girl": {
  "x": 125,
  "y": 310,
  "w": 193,
  "h": 160
 },
 "top_ehime_38213_01_boy": {
  "x": 116,
  "y": 310,
  "w": 213,
  "h": 169
 },
 "top_ehime_38213_01_girl": {
  "x": 113,
  "y": 310,
  "w": 217,
  "h": 177
 },
 "head_castle_kabuto": {
  "x": 97,
  "y": -1,
  "w": 250,
  "h": 198
 },
 "head_pirate_hat": {
  "x": 107,
  "y": 36,
  "w": 235,
  "h": 220
 },
 "head_ehime_38201_03": {
  "x": 107,
  "y": 71,
  "w": 230,
  "h": 137
 },
 "head_ehime_38201_04": {
  "x": 97,
  "y": -8,
  "w": 250,
  "h": 218
 },
 "head_ehime_38201_07": {
  "x": 107,
  "y": -33,
  "w": 230,
  "h": 228
 },
 "head_ehime_38201_09": {
  "x": 107,
  "y": 48,
  "w": 230,
  "h": 146
 },
 "head_ehime_38201_15": {
  "x": 112,
  "y": 1,
  "w": 220,
  "h": 179
 },
 "head_ehime_38201_16": {
  "x": 107,
  "y": 70,
  "w": 230,
  "h": 141
 },
 "head_ehime_38402_02": {
  "x": 147,
  "y": 28,
  "w": 150,
  "h": 121
 },
 "head_ehime_38402_07": {
  "x": 107,
  "y": 77,
  "w": 230,
  "h": 134
 },
 "head_ehime_38386_11": {
  "x": 107,
  "y": 37,
  "w": 230,
  "h": 171
 },
 "head_ehime_38442_07": {
  "x": 115,
  "y": 102,
  "w": 216,
  "h": 113
 },
 "head_ehime_38488_01": {
  "x": 97,
  "y": -22,
  "w": 250,
  "h": 220
 },
 "head_ehime_38506_05": {
  "x": 107,
  "y": 37,
  "w": 230,
  "h": 162
 },
 "head_ehime_38506_12": {
  "x": 115,
  "y": 56,
  "w": 215,
  "h": 118
 },
 "head_ehime_38203_02": {
  "x": 97,
  "y": -4,
  "w": 250,
  "h": 200
 },
 "head_ehime_38214_04": {
  "x": 107,
  "y": 40,
  "w": 230,
  "h": 169
 },
 "head_ehime_38203_11": {
  "x": 107,
  "y": 57,
  "w": 230,
  "h": 195
 },
 "head_ehime_38207_09": {
  "x": 107,
  "y": 41,
  "w": 230,
  "h": 166
 },
 "head_ehime_38207_12": {
  "x": 107,
  "y": 24,
  "w": 230,
  "h": 188
 },
 "head_ehime_38214_10": {
  "x": 107,
  "y": 32,
  "w": 230,
  "h": 188
 },
 "head_ehime_38214_12": {
  "x": 107,
  "y": 44,
  "w": 230,
  "h": 156
 },
 "head_ehime_38202_06": {
  "x": 115,
  "y": 49,
  "w": 215,
  "h": 125
 },
 "head_ehime_38202_07": {
  "x": 107,
  "y": 58,
  "w": 235,
  "h": 173
 },
 "head_itoyama_park": {
  "x": 107,
  "y": 54,
  "w": 230,
  "h": 162
 },
 "head_ehime_38202_10": {
  "x": 107,
  "y": 38,
  "w": 230,
  "h": 184
 },
 "head_ehime_38202_11": {
  "x": 107,
  "y": 60,
  "w": 230,
  "h": 138
 },
 "head_ehime_38202_13": {
  "x": 107,
  "y": 48,
  "w": 230,
  "h": 153
 },
 "head_ehime_38205_05": {
  "x": 107,
  "y": 61,
  "w": 230,
  "h": 146
 },
 "head_ehime_38205_07": {
  "x": 107,
  "y": 63,
  "w": 230,
  "h": 154
 },
 "head_ehime_38205_09": {
  "x": 107,
  "y": 50,
  "w": 230,
  "h": 148
 },
 "head_ehime_38213_05": {
  "x": 107,
  "y": 57,
  "w": 230,
  "h": 140
 },
 "head_ehime_38213_07": {
  "x": 115,
  "y": 55,
  "w": 215,
  "h": 119
 },
 "head_ehime_38213_09": {
  "x": 107,
  "y": 69,
  "w": 230,
  "h": 184
 },
 "accessory_sunset_mantle": {
  "x": 101,
  "y": 304,
  "w": 244,
  "h": 175
 },
 "accessory_sunset_mantle_back": {
  "x": 47,
  "y": 306,
  "w": 349,
  "h": 252
 },
 "accessory_ehime_38201_11": {
  "x": 188,
  "y": 340,
  "w": 68,
  "h": 65
 },
 "accessory_ehime_38201_13": {
  "x": 110,
  "y": 304,
  "w": 226,
  "h": 163
 },
 "accessory_ehime_38201_13_back": {
  "x": 55,
  "y": 306,
  "w": 332,
  "h": 270
 },
 "shoes_ehime_38210_03": {
  "x": 124,
  "y": 492,
  "w": 195,
  "h": 101
 },
 "accessory_ehime_38210_04": {
  "x": 169,
  "y": 316,
  "w": 125,
  "h": 133
 },
 "accessory_ehime_38201_17": {
  "x": 200,
  "y": 340,
  "w": 43,
  "h": 65
 },
 "accessory_ehime_38201_18": {
  "x": 216,
  "y": 410,
  "w": 96,
  "h": 88
 },
 "accessory_ehime_38201_19": {
  "x": 123,
  "y": 305,
  "w": 191,
  "h": 187
 },
 "accessory_ehime_38402_06": {
  "x": 185,
  "y": 314,
  "w": 75,
  "h": 118
 },
 "accessory_ehime_38402_08": {
  "x": 229,
  "y": 410,
  "w": 70,
  "h": 88
 },
 "accessory_ehime_38386_01": {
  "x": 88,
  "y": 304,
  "w": 265,
  "h": 247
 },
 "accessory_ehime_38386_01_back": {
  "x": 73,
  "y": 306,
  "w": 299,
  "h": 299
 },
 "accessory_ehime_38386_06": {
  "x": 148,
  "y": 317,
  "w": 144,
  "h": 131
 },
 "accessory_ehime_38386_06_back": {
  "x": 137,
  "y": 323,
  "w": 170,
  "h": 167
 },
 "accessory_ehime_38386_12": {
  "x": 185,
  "y": 314,
  "w": 75,
  "h": 99
 },
 "accessory_ehime_38422_02": {
  "x": 218,
  "y": 410,
  "w": 92,
  "h": 88
 },
 "accessory_ehime_38422_04": {
  "x": 275,
  "y": 394,
  "w": 95,
  "h": 87
 },
 "accessory_ehime_38422_08": {
  "x": 182,
  "y": 314,
  "w": 80,
  "h": 100
 },
 "accessory_ehime_38422_09": {
  "x": 279,
  "y": 388,
  "w": 86,
  "h": 100
 },
 "accessory_ehime_38422_10": {
  "x": 153,
  "y": 317,
  "w": 137,
  "h": 115
 },
 "accessory_ehime_38422_10_back": {
  "x": 145,
  "y": 323,
  "w": 154,
  "h": 140
 },
 "accessory_ehime_38442_02": {
  "x": 185,
  "y": 314,
  "w": 76,
  "h": 122
 },
 "accessory_ehime_38442_04": {
  "x": 99,
  "y": 304,
  "w": 244,
  "h": 197
 },
 "accessory_ehime_38442_04_back": {
  "x": 62,
  "y": 306,
  "w": 324,
  "h": 266
 },
 "accessory_ehime_38484_06": {
  "x": 222,
  "y": 410,
  "w": 85,
  "h": 88
 },
 "accessory_ehime_38506_10": {
  "x": 136,
  "y": 305,
  "w": 173,
  "h": 147
 },
 "accessory_ehime_38203_05": {
  "x": 176,
  "y": 314,
  "w": 91,
  "h": 84
 },
 "shoes_ehime_38207_06": {
  "x": 124,
  "y": 493,
  "w": 196,
  "h": 100
 },
 "shoes_ehime_38204_06": {
  "x": 124,
  "y": 479,
  "w": 196,
  "h": 114
 },
 "accessory_ehime_38214_06": {
  "x": 275,
  "y": 396,
  "w": 95,
  "h": 84
 },
 "accessory_ehime_38207_10": {
  "x": 95,
  "y": 304,
  "w": 254,
  "h": 199
 },
 "accessory_ehime_38207_10_back": {
  "x": 45,
  "y": 306,
  "w": 351,
  "h": 279
 },
 "accessory_ehime_38214_11": {
  "x": 271,
  "y": 306,
  "w": 102,
  "h": 235
 },
 "accessory_ehime_38202_02": {
  "x": 98,
  "y": 304,
  "w": 247,
  "h": 185
 },
 "accessory_ehime_38202_02_back": {
  "x": 50,
  "y": 306,
  "w": 343,
  "h": 288
 },
 "accessory_ehime_38202_04": {
  "x": 190,
  "y": 340,
  "w": 63,
  "h": 65
 },
 "shoes_ehime_38202_08": {
  "x": 124,
  "y": 474,
  "w": 196,
  "h": 119
 },
 "accessory_ehime_38202_14": {
  "x": 280,
  "y": 402,
  "w": 85,
  "h": 72
 },
 "accessory_ehime_38202_15": {
  "x": 224,
  "y": 410,
  "w": 81,
  "h": 88
 },
 "accessory_ehime_38202_16": {
  "x": 170,
  "y": 314,
  "w": 102,
  "h": 110
 },
 "accessory_ehime_38202_17": {
  "x": 220,
  "y": 410,
  "w": 88,
  "h": 88
 },
 "accessory_ehime_38205_01": {
  "x": 114,
  "y": 304,
  "w": 216,
  "h": 192
 },
 "accessory_ehime_38205_01_back": {
  "x": 42,
  "y": 306,
  "w": 348,
  "h": 322
 },
 "accessory_ehime_38205_02": {
  "x": 230,
  "y": 337,
  "w": 39,
  "h": 43
 },
 "accessory_ehime_38205_06": {
  "x": 175,
  "y": 314,
  "w": 90,
  "h": 116
 },
 "accessory_ehime_38205_08": {
  "x": 170,
  "y": 314,
  "w": 105,
  "h": 126
 },
 "accessory_ehime_38206_02": {
  "x": 191,
  "y": 340,
  "w": 61,
  "h": 65
 },
 "accessory_ehime_38206_05": {
  "x": 185,
  "y": 314,
  "w": 75,
  "h": 98
 },
 "accessory_ehime_38213_02": {
  "x": 106,
  "y": 304,
  "w": 229,
  "h": 209
 },
 "accessory_ehime_38213_02_back": {
  "x": 57,
  "y": 306,
  "w": 327,
  "h": 289
 },
 "accessory_ehime_38213_03": {
  "x": 282,
  "y": 396,
  "w": 81,
  "h": 85
 },
 "accessory_ehime_38213_06": {
  "x": 108,
  "y": 304,
  "w": 229,
  "h": 213
 },
 "accessory_ehime_38213_06_back": {
  "x": 55,
  "y": 306,
  "w": 329,
  "h": 311
 },
 "accessory_ehime_38213_08": {
  "x": 232,
  "y": 337,
  "w": 34,
  "h": 43
 },
 "top_iyo_kasuri_happi_boy": {
  "x": 124,
  "y": 310,
  "w": 188,
  "h": 118
 },
 "top_iyo_kasuri_happi_girl": {
  "x": 123,
  "y": 310,
  "w": 194,
  "h": 135
 },
 "top_uwakai_fisher_boy": {
  "x": 131,
  "y": 310,
  "w": 180,
  "h": 122
 },
 "top_uwakai_fisher_girl": {
  "x": 136,
  "y": 310,
  "w": 173,
  "h": 109
 },
 "top_shimanami_jersey_boy": {
  "x": 136,
  "y": 310,
  "w": 173,
  "h": 108
 },
 "top_shimanami_jersey_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 107
 },
 "top_henro_byakue_boy": {
  "x": 126,
  "y": 310,
  "w": 191,
  "h": 120
 },
 "top_henro_byakue_girl": {
  "x": 124,
  "y": 310,
  "w": 195,
  "h": 122
 },
 "top_iyo_kacchu_boy": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 108
 },
 "top_iyo_kacchu_girl": {
  "x": 137,
  "y": 310,
  "w": 170,
  "h": 120
 },
 "top_ushioni_boy": {
  "x": 127,
  "y": 310,
  "w": 189,
  "h": 127
 },
 "top_ushioni_girl": {
  "x": 124,
  "y": 310,
  "w": 194,
  "h": 130
 },
 "top_ushioni_back": {
  "x": 93,
  "y": 308,
  "w": 254,
  "h": 174
 },
 "bottom_iyo_kasuri_monpe_boy": {
  "x": 127,
  "y": 427,
  "w": 191,
  "h": 150
 },
 "bottom_iyo_kasuri_monpe_girl": {
  "x": 122,
  "y": 427,
  "w": 203,
  "h": 159
 },
 "bottom_cycle_pants_boy": {
  "x": 139,
  "y": 427,
  "w": 167,
  "h": 82
 },
 "bottom_cycle_pants_girl": {
  "x": 140,
  "y": 427,
  "w": 163,
  "h": 80
 },
 "shoes_henro_waraji": {
  "x": 124,
  "y": 564,
  "w": 196,
  "h": 29
 },
 "shoes_ishizuchi_boots": {
  "x": 124,
  "y": 537,
  "w": 196,
  "h": 56
 },
 "head_henro_sugegasa": {
  "x": 67,
  "y": 94,
  "w": 310,
  "h": 118
 },
 "head_cycle_helmet": {
  "x": 87,
  "y": 112,
  "w": 270,
  "h": 115
 },
 "accessory_tobe_pendant": {
  "x": 185,
  "y": 314,
  "w": 75,
  "h": 75
 },
 "accessory_mizuhiki_brooch": {
  "x": 229,
  "y": 337,
  "w": 40,
  "h": 43
 },
 "accessory_uwakai_pearl": {
  "x": 181,
  "y": 314,
  "w": 81,
  "h": 54
 },
 "food_mikan": {
  "x": 88,
  "y": 384,
  "w": 68,
  "h": 75
 },
 "food_jakoten": {
  "x": 85,
  "y": 393,
  "w": 75,
  "h": 56
 },
 "food_imabari_yakitori": {
  "x": 85,
  "y": 386,
  "w": 75,
  "h": 71
 },
 "food_bocchan_dango": {
  "x": 85,
  "y": 384,
  "w": 74,
  "h": 75
 },
 "food_iyo_tart": {
  "x": 85,
  "y": 393,
  "w": 75,
  "h": 57
 },
 "food_mikan_juice": {
  "x": 89,
  "y": 384,
  "w": 65,
  "h": 75
 },
 "food_uwajima_taimeshi": {
  "x": 85,
  "y": 384,
  "w": 75,
  "h": 75
 },
 "food_golden_mikan": {
  "x": 85,
  "y": 386,
  "w": 75,
  "h": 72
 }
}
/** ペットの絵（public/art/pet/ のアイテム ID → 大きさ（px）） */
export const PET_ART: Readonly<Record<string, { w: number; h: number }>> = {
 "pet_koromikan": {
  "w": 160,
  "h": 134
 },
 "pet_ehime_38484_03": {
  "w": 160,
  "h": 130
 },
 "pet_aoshima_cat": {
  "w": 156,
  "h": 160
 },
 "pet_uwajima_madai": {
  "w": 160,
  "h": 128
 }
}
/** 背景の絵（public/art/bg/ のアイテム ID。384×512） */
export const BG_ART: ReadonlySet<string> = new Set(["bg_seto_sea","bg_mikan_field","bg_seto_sunset","bg_uchiko_street","bg_kurushima_bridge","bg_ishizuchi_unkai"])
