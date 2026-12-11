# Hand-designed skins for Stars whose generic gradient recolors looked flat.
# Each sprite's colours are split into parts (body, spikes, helmet...); every part gets
# its own dark->light palette, and each original colour is placed on it by how light it is,
# so the shading of the drawing carries over. Black outlines stay black.
# "shimmer" parts change hue across the sprite (opal / aurora crystals).
#   python3 tools/make_custom_skins.py
import colorsys, math, os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "assets/creatures")
OUT = os.path.join(SRC, "recolors")

def H(*hexes): return [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in hexes]

PARTS = {
    "bramblehorn": {
        "hide":   [(3, 20, 11), (5, 29, 17), (8, 42, 25), (10, 43, 27), (12, 61, 37)],
        "plates": [(15, 62, 40), (25, 70, 49), (30, 73, 53), (22, 89, 58), (36, 101, 71), (43, 105, 76), (32, 128, 83), (52, 145, 102)],
        "glow":   [(0, 124, 66), (0, 178, 95), (46, 184, 120), (0, 255, 136)],
        "leaf":   [(44, 97, 41), (64, 140, 59), (135, 165, 134), (194, 237, 192)],
        "claw":   [(112, 112, 112), (161, 161, 161)],
        "helmet": [(29, 16, 4), (42, 24, 6), (61, 35, 9)],
    },
    "cryolith": {
        "rock": [(34, 34, 34), (49, 49, 49), (70, 70, 70), (126, 126, 126), (180, 180, 180)],
        "ice":  [(75, 105, 114), (107, 151, 163), (153, 217, 234)],
        "eye":  [(54, 76, 170), (77, 109, 243)],
    },
    "volcobra": {
        "rock":   [(31, 31, 31), (43, 43, 43), (64, 64, 64), (70, 70, 70)],
        "magma":  [(79, 3, 3), (138, 3, 3), (173, 5, 5), (161, 3, 11), (217, 0, 0), (237, 28, 36), (255, 0, 0), (227, 57, 57), (247, 59, 59)],
        "head":   [(99, 1, 32), (153, 0, 48)],
        "tongue": [(179, 116, 126), (255, 163, 177)],
    },
    "aquivern": {
        "body": [(80, 77, 164), (138, 136, 168), (115, 111, 235), (197, 195, 240)],
        "fins": [(82, 112, 123), (118, 161, 176), (169, 230, 252)],
    },
    "arbur": {
        "crystal": [(0, 128, 148), (153, 217, 234)],
        "core":    [(79, 3, 3), (125, 0, 6), (237, 28, 36), (255, 0, 0), (255, 71, 71)],
    },
    "thundroak": {
        "wood": [(118, 84, 47), (169, 121, 68), (242, 174, 97)],
        "bolt": [(0, 64, 87), (52, 95, 112), (0, 91, 124), (0, 131, 178), (0, 187, 255)],
    },
    "skippet": {
        "body":   [(124, 179, 66), (156, 204, 101), (174, 213, 129), (197, 225, 165)],
        "shorts": [(13, 83, 2), (5, 111, 0)],
        "capR":   [(124, 19, 14), (176, 18, 10)],
        "capB":   [(26, 35, 126), (42, 54, 177)],
        "capY":   [(175, 144, 44), (253, 216, 53)],
    },
    "punchimp": {
        "fur":    [(78, 52, 46), (93, 64, 55), (121, 85, 72), (141, 110, 99)],
        "face":   [(175, 134, 113), (161, 136, 127), (188, 170, 164)],
        "plates": [(96, 125, 139), (120, 144, 156)],
    },
    "flarrow": {
        "wing":  [(177, 25, 30), (229, 28, 35)],
        "dark":  [(52, 8, 6), (96, 11, 7), (129, 15, 9), (176, 18, 10)],
        "body":  [(243, 108, 96), (246, 153, 136)],
        "head":  [(97, 97, 97), (117, 117, 117), (158, 158, 158)],
    },
    "rexlet": {
        "body":   [(16, 86, 37), (23, 123, 53), (34, 177, 76)],
        "spikes": [(117, 160, 20), (168, 230, 29)],
        "belly":  [(147, 174, 131), (211, 249, 188)],
    },
    "zaplet": {
        "bolt":  [(124, 118, 0), (178, 169, 0), (255, 242, 0)],
        "white": [(126, 126, 126), (178, 178, 178), (180, 180, 180), (255, 255, 255)],
    },
    "lochlo": {
        "body":   [(0, 183, 239)],
        "legs":   [(77, 109, 243)],
        "spikes": [(110, 148, 22), (168, 230, 29)],
    },
    "stook": {
        "body":  [(34, 177, 76), (120, 163, 20), (168, 230, 29)],
        "arms":  [(211, 249, 188)],
        "horns": [(43, 43, 43), (48, 48, 48), (64, 64, 64), (70, 70, 70)],
    },
    "malull": {
        "rock": [(36, 36, 36), (46, 46, 46), (70, 70, 70)],
        "face": [(53, 78, 84), (85, 121, 130), (153, 217, 234)],
        "eyes": [(153, 0, 48)],
    },
    "frillet": {
        "body":  [(56, 54, 114), (80, 77, 164), (115, 111, 235), (130, 128, 171), (186, 184, 245)],
        "gills": [(118, 161, 176), (169, 230, 252)],
    },
    "snumpkin": {
        "pumpkin": [(191, 54, 12), (216, 67, 21), (244, 81, 30), (255, 87, 34)],
        "snake":   [(13, 83, 2), (5, 111, 0), (10, 126, 7)],
        "bow":     [(240, 98, 146), (244, 143, 177)],
    },
    "toxipine": {
        "body":   [(62, 39, 35), (78, 52, 46), (93, 64, 55), (109, 76, 65), (121, 85, 72), (141, 110, 99)],
        "quills": [(74, 20, 140), (93, 25, 134), (106, 27, 154)],
    },
    "moofle": {
        "spots": [(20, 20, 20), (33, 33, 33)],
        "fur":   [(224, 224, 224), (238, 238, 238)],
        "nose":  [(136, 14, 79), (240, 98, 146), (244, 143, 177)],
    },
    "obsision": {
        "body":  [(20, 0, 67), (50, 13, 94), (74, 20, 140)],
        "limbs": [(44, 44, 44), (50, 49, 49)],
        "face":  [(236, 64, 122), (240, 98, 146), (244, 143, 177)],
    },
    "embake": {
        "body":   [(109, 9, 3), (136, 7, 0), (176, 18, 10), (196, 20, 17), (208, 23, 22), (221, 25, 29)],
        "flame":  [(191, 54, 12), (216, 67, 21), (255, 112, 67), (255, 138, 101)],
        "tongue": [(236, 64, 122), (240, 98, 146)],
    },
    "timbolt": {
        "wood": [(118, 84, 46), (169, 121, 67), (242, 174, 97)],
        "bolt": [(74, 136, 160), (106, 195, 230)],
    },
    "frostone": {
        "rock": [(20, 20, 20), (34, 34, 34), (36, 36, 36), (46, 46, 46), (49, 49, 49), (70, 70, 70), (88, 88, 88), (126, 126, 126), (180, 180, 180)],
        "face": [(75, 105, 114), (107, 151, 163), (153, 217, 234)],
        "eyes": [(153, 0, 48)],
    },
    "rokanock": {
        "body":   [(153, 0, 48)],
        "belly":  [(59, 36, 27), (156, 90, 60)],
        "helmet": [(43, 43, 43), (48, 48, 48), (70, 70, 70)],
        "flame":  [(255, 0, 0), (250, 100, 100), (255, 163, 177)],
    },
    "aquero": {
        "body": [(55, 53, 114), (80, 77, 164), (115, 111, 235), (137, 136, 167), (138, 136, 168), (197, 195, 240)],
        "fins": [(118, 160, 176), (118, 161, 176), (169, 230, 252)],
    },
    "felimelon": {
        "fur":   [(109, 76, 65), (121, 85, 72), (141, 110, 99)],
        "rind":  [(13, 83, 2), (5, 111, 0), (10, 126, 7)],
        "flesh": [(243, 108, 96), (246, 153, 136)],
    },
    "drylion": {
        "fur":    [(62, 39, 35), (66, 44, 39), (78, 52, 46), (93, 64, 55), (109, 76, 65), (121, 85, 72), (141, 110, 99)],
        "leaves": [(13, 83, 2), (5, 111, 0), (10, 126, 7)],
    },
    "ripplet": {
        "body":   [(158, 158, 158), (189, 189, 189), (211, 211, 211), (224, 224, 224), (238, 238, 238)],
        "mane":   [(2, 119, 189), (37, 169, 230), (38, 174, 236), (41, 182, 246)],
        "hooves": [(167, 141, 29), (213, 179, 33), (253, 216, 53)],
    },
    "carabix": {
        "shell": [(56, 15, 106), (83, 19, 122), (74, 20, 140), (106, 27, 154)],
        "spots": [(123, 31, 162), (142, 36, 170)],
    },
    "zigazolt": {
        "body":  [(49, 49, 49), (70, 70, 70), (87, 87, 87), (88, 88, 88), (126, 126, 126), (178, 178, 178), (180, 180, 180)],
        "bolt":  [(178, 169, 0), (255, 242, 0)],
        "wings": [(178, 174, 132), (255, 249, 189)],
    },
    "bramblet": {
        "branch": [(45, 19, 19), (64, 27, 27), (68, 38, 32), (91, 38, 38), (97, 55, 46), (130, 55, 55)],
        "spikes": [(31, 68, 29), (45, 98, 41), (64, 140, 59), (135, 165, 134), (194, 237, 192)],
        "body":   [(36, 48, 20), (52, 69, 29), (75, 99, 42), (77, 100, 47), (111, 143, 68)],
    },
    "desacti": {
        "shell":  [(13, 48, 11), (20, 69, 17), (44, 97, 41), (64, 140, 59)],
        "skin":   [(77, 99, 47), (111, 143, 68), (126, 164, 80), (181, 235, 115)],
        "belly":  [(178, 155, 128), (255, 222, 184)],
        "scarf":  [(120, 37, 37), (173, 54, 54)],
        "spikes": [(148, 148, 148), (212, 212, 212)],
        "flower": [(238, 240, 105)],
    },
    "obsiblade": {
        "blades": [(32, 8, 60), (46, 13, 86), (74, 20, 140)],
        "body":   [(33, 33, 33)],
        "glow":   [(236, 64, 122), (240, 98, 146), (244, 143, 177)],
    },
    "ringraff": {
        "body":  [(255, 160, 0), (255, 179, 0), (255, 213, 79), (255, 224, 130)],
        "spots": [(230, 81, 0), (255, 111, 0)],
        "tube":  [(176, 18, 10), (208, 23, 22)],
    },
    "jackonda": {
        "head":    [(5, 33, 1), (7, 47, 1), (8, 55, 1)],
        "body":    [(13, 83, 2), (5, 111, 0), (37, 155, 36), (66, 189, 65)],
        "pumpkin": [(151, 45, 13), (191, 54, 12), (184, 77, 44), (255, 112, 67)],
        "eyes":    [(255, 255, 255)],
    },
    "papillon": {
        "frame": [(44, 44, 44), (66, 66, 66)],
        "body":  [(97, 97, 97), (117, 117, 117)],
        "wing":  [(191, 54, 12), (230, 74, 25)],
    },
    "blubrus": {
        "hide":    [(44, 28, 25), (62, 39, 35), (78, 52, 46), (93, 64, 55)],
        "stripes": [(38, 198, 218), (128, 222, 234)],
    },
    "hamflap": {
        "body":   [(240, 98, 146), (244, 143, 177)],
        "wings":  [(224, 224, 224), (255, 255, 255)],
        "hooves": [(66, 66, 66), (97, 97, 97)],
    },
    "glacirus": {
        "hide":  [(35, 22, 20), (62, 39, 35), (78, 52, 46), (93, 64, 55)],
        "belly": [(161, 136, 127), (188, 170, 164)],
        "ice":   [(0, 96, 100), (0, 131, 143), (0, 172, 193), (38, 198, 218), (128, 222, 234)],
    },
    "zappelope": {
        "fur":    [(213, 187, 108), (255, 204, 128), (255, 224, 130)],
        "legs":   [(145, 118, 78), (177, 145, 97)],
        "hooves": [(117, 117, 117), (158, 158, 158)],
        "bolts":  [(253, 216, 53), (255, 238, 88)],
    },
    "finnip": {
        "body":  [(79, 195, 247), (129, 212, 250)],
        "paws":  [(2, 68, 120), (1, 87, 155)],
        "mane":  [(120, 17, 12), (153, 18, 11), (165, 24, 23), (208, 23, 22), (232, 78, 64), (243, 108, 96), (246, 153, 136)],
    },
    "cindroar": {
        "body":  [(79, 195, 247), (129, 212, 250)],
        "paws":  [(2, 68, 120), (1, 87, 155)],
        "mane":  [(120, 17, 12), (153, 18, 11), (165, 24, 23), (208, 23, 22), (232, 78, 64), (243, 108, 96), (246, 153, 136)],
    },
    "baboom": {
        "fur":   [(89, 46, 5), (128, 66, 6), (142, 83, 25)],
        "skin":  [(219, 165, 113), (246, 191, 137)],
        "robe":  [(164, 149, 134), (215, 204, 193)],
        "staff": [(147, 4, 0), (232, 8, 1)],
        "gold":  [(211, 124, 0), (227, 124, 0), (255, 165, 0)],
    },
    "nibbat": {
        "wings": [(72, 6, 41), (106, 7, 60)],
        "body":  [(22, 22, 22), (33, 33, 33)],
        "tail":  [(66, 66, 66), (97, 97, 97)],
        "mask":  [(224, 224, 224), (238, 238, 238)],
    },
    "vampyrix": {
        "wings":  [(72, 6, 41), (106, 7, 60)],
        "body":   [(22, 22, 22), (33, 33, 33)],
        "armor":  [(66, 66, 66), (97, 97, 97), (117, 117, 117), (158, 158, 158), (189, 189, 189)],
        "mask":   [(224, 224, 224), (238, 238, 238), (255, 255, 255)],
        "accent": [(205, 0, 110), (255, 0, 137), (240, 98, 146), (255, 83, 141), (244, 143, 177)],
    },
    "batrix": {
        "wings": [(78, 3, 43), (106, 7, 60)],
        "body":  [(22, 22, 22), (33, 33, 33), (52, 52, 52), (66, 66, 66)],
        "mask":  [(158, 158, 158), (189, 189, 189)],
        "eye":   [(255, 255, 255)],
    },
    "turtillery": {
        "body":   [(1, 58, 49), (0, 77, 64), (0, 105, 92)],
        "metal":  [(18, 18, 18), (33, 33, 33), (66, 66, 66), (97, 97, 97), (117, 117, 117), (158, 158, 158), (189, 189, 189)],
        "lights": [(176, 18, 10), (208, 23, 22), (229, 28, 35), (232, 78, 64), (243, 108, 96)],
    },
    "divot": {
        "shirt":  [(0, 77, 64), (0, 105, 92)],
        "pants":  [(161, 45, 9), (191, 54, 12)],
        "helmet": [(97, 97, 97), (117, 117, 117), (158, 158, 158), (189, 189, 189)],
        "visor":  [(0, 188, 212), (77, 208, 225), (128, 222, 234)],
        "tank":   [(130, 119, 23), (158, 157, 36)],
    },
    "squirk": {
        "cloak": [(19, 19, 19), (33, 33, 33)],
        "plume": [(101, 12, 7), (132, 15, 9), (176, 18, 10), (221, 25, 29)],
        "armor": [(162, 121, 18), (200, 149, 23)],
    },
}

SKINS = {
    "bramblehorn": {
        # black basalt hide, cracks of magma, burning thorns
        "volcanic": ("Volcanic Titan", dict(
            hide=H("#0c0a0c", "#1e1a1e"), plates=H("#2a1410", "#6a1c0c", "#c83a10", "#ff7a1a"),
            glow=H("#ff8a00", "#ffd040", "#fff4b0"), leaf=H("#7a1808", "#e0480c", "#ffa040", "#ffe8a0"),
            claw=H("#3a3438", "#6a6268"), helmet=H("#141014", "#2c2428", "#4a3e44"))),
        # midnight-blue hide, glacier-ice thorns, frosted belly
        "frost": ("Frost Colossus", dict(
            hide=H("#060c24", "#0e1a44"), plates=H("#14285a", "#1e4a8a", "#3c86c8", "#7cc8f0"),
            glow=H("#40d0ff", "#a0f0ff", "#ffffff"), leaf=H("#2a6aa8", "#5cb4e8", "#bfe8ff", "#f4fcff"),
            claw=H("#8aa0b8", "#d8e6f2"), helmet=H("#2a3446", "#4c5c74", "#7a8ca6"))),
        # royal purple hide, gold thorns and crown-helmet, magenta gems
        "emperor": ("Thorn Emperor", dict(
            hide=H("#14061e", "#2a0c3e"), plates=H("#34104e", "#5a1c80", "#8a34b8", "#c070e8"),
            glow=H("#ff2aa0", "#ff80d0", "#ffe0f4"), leaf=H("#8a5a00", "#d8a010", "#ffd84a", "#fff6c0"),
            claw=H("#b08a20", "#f0d060"), helmet=H("#6a4600", "#a87400", "#e0b020"))),
    },
    "cryolith": {
        # dark basalt shell with molten crystals and a white-hot eye
        "molten": ("Molten Heart", dict(
            rock=H("#141012", "#221c1e", "#342a2c", "#5a4a48", "#8a7470"),
            ice=H("#b02a00", "#ff6a10", "#ffc040"), eye=H("#ffd040", "#fff8d0"))),
        # snow-white stone with shimmering aurora crystals
        "aurora": ("Aurora", dict(
            rock=H("#3a4660", "#5c6a88", "#8a98b8", "#c4d0e6", "#f2f6ff"),
            ice="shimmer", eye=H("#8a2ad0", "#d070ff"))),
    },
    "volcobra": {
        # blue-black obsidian coils burning with sapphire fire
        "sapphire": ("Sapphire Blaze", dict(
            rock=H("#0a0e1e", "#141c34", "#1e2a4a", "#26345a"),
            magma=H("#002a8a", "#0050d0", "#1a8aff", "#6ad0ff", "#e0f8ff"),
            head=H("#0a1a5a", "#1840a8"), tongue=H("#5a6ab0", "#a8c0ff"))),
        # pale ash-stone coils with ghostly violet soulfire
        "soulfire": ("Soulfire", dict(
            rock=H("#5a5468", "#8a8498", "#b4aec2", "#cfc9da"),
            magma=H("#3a0870", "#6a14b8", "#a040f0", "#d890ff", "#f6e8ff"),
            head=H("#1a0a2a", "#34144e"), tongue=H("#7a5a9a", "#e0b8ff"))),
    },
    "aquivern": {
        # deep-sea black body, glowing bioluminescent fins
        "abyssal": ("Abyssal Glow", dict(
            body=H("#06081a", "#0e1636", "#1a2a5a", "#3a5490"),
            fins=H("#00806a", "#00d8a8", "#80ffe0"))),
        # warm coral body with sunny golden fins
        "coral": ("Coral Reef", dict(
            body=H("#8a2a3a", "#c8566a", "#ff7a7a", "#ffc0b0"),
            fins=H("#c07a10", "#ffc030", "#fff0a0"))),
    },
    "arbur": {
        # black volcanic glass with a molten gold core
        "obsidian": ("Obsidian Ember", dict(
            crystal=H("#140e1c", "#4a3c66"),
            core=H("#5a1a00", "#b04000", "#ff9a10", "#ffd040", "#fff6b0"))),
        # acid-green shard body around a violet core
        "toxic": ("Toxic Shard", dict(
            crystal=H("#1a500a", "#98e040"),
            core=H("#2a0650", "#5a10a0", "#a030e8", "#c860ff", "#f0c8ff"))),
    },
    "thundroak": {
        # charred black wood crackling with fire-lightning
        "firestorm": ("Firestorm", dict(
            wood=H("#141010", "#2e2624", "#4e423e"),
            bolt=H("#5a0a00", "#8a1a00", "#c83a00", "#ff7a10", "#ffd040"))),
        # pale ghostly birch with eerie green lightning
        "birch": ("Spectral Birch", dict(
            wood=H("#7a8288", "#c4ccd0", "#f4f8fa"),
            bolt=H("#004a20", "#0a6a30", "#00a040", "#20e060", "#a0ffb0"))),
    },
    "skippet": {
        "neon": ("Neon Night", dict(
            body=H("#1e1e48", "#2e2e6a", "#40409a", "#5656c0"), shorts=H("#a0086a", "#ff3ab0"),
            capR=H("#008a9a", "#20f0ff"), capB=H("#8a0aa0", "#e040ff"), capY=H("#5aa000", "#b0ff30"))),
        "sunburst": ("Sunburst", dict(
            body=H("#c0500a", "#e07018", "#f49030", "#ffb45a"), shorts=H("#00504a", "#007a6a"),
            capR=H("#a87400", "#ffd030"), capB=H("#0a5a60", "#10a0a0"), capY=H("#d0d0d0", "#ffffff"))),
        "frost": ("Frost Kick", dict(
            body=H("#9ab8d8", "#bcd4ec", "#d8e8f8", "#f2f8ff"), shorts=H("#0e1e50", "#1c3480"),
            capR=H("#2a6ab0", "#4ab0ff"), capB=H("#5a6478", "#9aa4b8"), capY=H("#bfe8ff", "#ffffff"))),
    },
    "punchimp": {
        "silverback": ("Silverback", dict(
            fur=H("#121214", "#1c1c20", "#2a2a30", "#3e3e46"), face=H("#5a5a64", "#7a7a86", "#a8a8b4"),
            plates=H("#b8c4d0", "#f4f8ff"))),
        "lava": ("Lava Knuckles", dict(
            fur=H("#2a0c08", "#3e120a", "#5a1a0e", "#782614"), face=H("#a04a2a", "#c06a40", "#e09a70"),
            plates=H("#ff6a00", "#ffd040"))),
        "yeti": ("Snow Yeti", dict(
            fur=H("#9aaabc", "#bccada", "#dce6f0", "#f6faff"), face=H("#6a8aa8", "#8aaac6", "#b8d4ea"),
            plates=H("#20a8e0", "#a0f0ff"))),
    },
    "flarrow": {
        "blueblaze": ("Blue Blaze", dict(
            wing=H("#0a4ad0", "#20a0ff"), dark=H("#020a30", "#061a60", "#0a2a90", "#0e3ab8"),
            body=H("#7ad8ff", "#c8f0ff"), head=H("#3a4a60", "#56688a", "#8aa0c0"))),
        "solar": ("Solar Flare", dict(
            wing=H("#e08a00", "#ffc820"), dark=H("#3a1400", "#6a2600", "#9a3a00", "#c85a00"),
            body=H("#fff0a0", "#fffbe0"), head=H("#5a3a1a", "#7a5428", "#a8803e"))),
        "ash": ("Ash Raven", dict(
            wing=H("#2a2a30", "#44444e"), dark=H("#0a0a0c", "#121216", "#1a1a20", "#22222a"),
            body=H("#ff5a10", "#ffa040"), head=H("#16161a", "#22222a", "#3a3a44"))),
    },
    "rexlet": {
        "fossil": ("Fossil", dict(
            body=H("#8a7a5e", "#bcac8a", "#e8dcc0"), spikes=H("#5a4028", "#8a6440"), belly=H("#a89878", "#d4c6a6"))),
        "magma": ("Magma Rex", dict(
            body=H("#0c0a0c", "#1a1416", "#2c2226"), spikes=H("#e04a00", "#ffc020"), belly=H("#8a1a08", "#e05010"))),
    },
    "zaplet": {
        "plasma": ("Plasma", dict(bolt=H("#8a0a6a", "#d0209a", "#ff58c8"), white=H("#a8789a", "#e0b4d0", "#e4b8d4", "#ffe6f6"))),
        "blackout": ("Blackout", dict(bolt=H("#007a9a", "#00b8e0", "#40f0ff"), white=H("#141828", "#283048", "#2a324a", "#4a5678"))),
    },
    "lochlo": {
        "abyss": ("Abyss Loch", dict(body=H("#18306a", "#18306a"), legs=H("#0a1230", "#0a1230"), spikes=H("#00b8a0", "#50ffe0"))),
        "coral": ("Coral Loch", dict(body=H("#ff7aa8", "#ff7aa8"), legs=H("#b8306e", "#b8306e"), spikes=H("#e0a000", "#ffe050"))),
    },
    "stook": {
        "shadow": ("Shadow Imp", dict(body=H("#141218", "#24202c", "#36303e"), arms=H("#b8a8d8", "#b8a8d8"),
                                      horns=H("#a07000", "#c08a00", "#e8b020", "#ffd040"))),
        "idol": ("Golden Idol", dict(body=H("#a06a00", "#d09a10", "#f4c430"), arms=H("#fff4d0", "#fff4d0"),
                                     horns=H("#1a0a2a", "#22103a", "#3a1a5e", "#4a2470"))),
    },
    "malull": {
        "geode": ("Geode", dict(rock=H("#2a2234", "#3e3450", "#5a4c70"), face=H("#5a1a8a", "#9a40d0", "#e0b0ff"), eyes=H("#ffc020", "#ffc020"))),
        "mossy": ("Mossy", dict(rock=H("#242424", "#3a3a3a", "#5a5a5a"), face=H("#1e5a1a", "#3e9a30", "#9ae05a"), eyes=H("#e07a00", "#e07a00"))),
    },
    "frillet": {
        "lava": ("Lava Newt", dict(body=H("#0c080c", "#1e161c", "#2e2228", "#3e3036", "#5a4650"), gills=H("#ff5a00", "#ffc030"))),
        "ghost": ("Ghost Newt", dict(body=H("#8a9ab8", "#aab8d0", "#c8d4e6", "#dce4f0", "#f4f8ff"), gills=H("#00b0d0", "#70f4ff"))),
    },
    "snumpkin": {
        "moonlit": ("Moonlit Gourd", dict(pumpkin=H("#6a7aa0", "#9aaacc", "#c4d0ea", "#e8f0ff"), snake=H("#0a0e2a", "#121a44", "#1c2860"), bow=H("#d0a000", "#ffd040"))),
        "poison": ("Poison Gourd", dict(pumpkin=H("#2a0a40", "#40105e", "#5a1a80", "#7024a0"), snake=H("#2a8a00", "#40c000", "#80ff20"), bow=H("#1a1a1a", "#3a3a3a"))),
        "harvest": ("Golden Harvest", dict(pumpkin=H("#b07a00", "#d8a010", "#f4c430", "#ffe070"), snake=H("#4a0a10", "#6a1018", "#901a24"), bow=H("#e0e0e0", "#ffffff"))),
    },
    "toxipine": {
        "venom": ("Venom Quill", dict(body=H("#0a0a0c", "#141416", "#1e1e22", "#282830", "#32323c", "#44444e"), quills=H("#30a000", "#60e000", "#a0ff40"))),
        "arctic": ("Arctic Quill", dict(body=H("#8a9ab0", "#a4b4c8", "#bccada", "#ccd8e6", "#dce6f0", "#f4f8fc"), quills=H("#0a5ab0", "#1a8ae0", "#50c8ff"))),
        "bloom": ("Desert Bloom", dict(body=H("#7a5a30", "#94703e", "#ae884e", "#bc965a", "#cca468", "#e8c890"), quills=H("#b0106a", "#e02a8a", "#ff60b0"))),
    },
    "moofle": {
        "highland": ("Highland", dict(spots=H("#3a1a08", "#4e260e"), fur=H("#d06a20", "#e8883a"), nose=H("#8a3a2a", "#e0907a", "#f4b8a0"))),
        "moonmoo": ("Moonmoo", dict(spots=H("#1a1650", "#262070"), fur=H("#c4c0ec", "#dcdaf8"), nose=H("#8a5a00", "#f0b020", "#ffd860"))),
    },
    "obsision": {
        "crimson": ("Crimson Specter", dict(body=H("#3a0008", "#7a0010", "#c0101e"), limbs=H("#0e0a0a", "#161212"), face=H("#ff9a9a", "#ffd0d0", "#ffffff"))),
        "spectral": ("Spectral", dict(body=H("#005a6a", "#00a8c0", "#40f0ff"), limbs=H("#0a1430", "#101c3e"), face=H("#a0ffe0", "#d0fff0", "#ffffff"))),
        "golden": ("Golden Shade", dict(body=H("#6a4600", "#b08000", "#f0c020"), limbs=H("#121014", "#1a181c"), face=H("#b00010", "#e02030", "#ff6060"))),
    },
    "embake": {
        "blue": ("Blue Ember", dict(body=H("#061440", "#0a1e5a", "#10307a", "#163c94", "#1a46a8", "#2050c0"), flame=H("#0090d0", "#20c0ff", "#80e8ff", "#c8f6ff"), tongue=H("#a0c0ff", "#d0e0ff"))),
        "ghost": ("Ghostfire", dict(body=H("#7a8290", "#9aa2ae", "#b8bec8", "#ccd2da", "#dce0e6", "#eef0f4"), flame=H("#00a040", "#20d060", "#80ff9a", "#c8ffd0"), tongue=H("#40d080", "#90f0b0"))),
        "shadow": ("Shadowflame", dict(body=H("#0e0a12", "#1a1220", "#24182e", "#2e1e3a", "#382446", "#442c56"), flame=H("#5a10b0", "#8a30e8", "#c070ff", "#e8c0ff"), tongue=H("#b040ff", "#d890ff"))),
    },
    "timbolt": {
        "sakura": ("Sakura", dict(wood=H("#a04a70", "#d07aa0", "#ffc0d8"), bolt=H("#d02a8a", "#ff70c8"))),
        "ebony": ("Ebony Spark", dict(wood=H("#120c0a", "#261a14", "#4a3628"), bolt=H("#e0a000", "#ffe040"))),
    },
    "frostone": {
        "lava": ("Lava Stone", dict(rock=H("#0c0808", "#181010", "#1a1212", "#241818", "#281a1a", "#3a2626", "#4e3434", "#7a5048", "#b08068"), face=H("#c02a00", "#ff6a10", "#ffc040"), eyes=H("#fff080", "#fff080"))),
        "moonstone": ("Moonstone", dict(rock=H("#4a4a62", "#5e5e78", "#62627c", "#74748e", "#787894", "#9a9ab4", "#b4b4cc", "#d2d2e4", "#f0f0fa"), face="shimmer", eyes=H("#7a1ab0", "#7a1ab0"))),
    },
    "rokanock": {
        # cobalt head fading down to a deep-sea tail
        "cobalt": ("Cobalt Viper", dict(body={"fade": H("#3a7aff", "#1a4ad0", "#0e2a8a", "#08164a")}, belly=H("#4a6a8a", "#c8e4ff"),
                                        helmet=H("#141a2a", "#1c2438", "#2a3650"), flame=H("#00b0ff", "#70e0ff", "#d0f8ff"))),
        # magenta at the top melting into orange coils, like a desert sunset
        "sunset": ("Sunset Serpent", dict(body={"fade": H("#c0206a", "#e0405a", "#f47a3a", "#ffb040")}, belly=H("#7a4a10", "#ffe08a"),
                                          helmet=H("#2a1040", "#3e1a5a", "#5a2a7a"), flame=H("#ffd000", "#fff070", "#ffffff"))),
    },
    "aquero": {
        "koi": ("Koi", dict(body=H("#9a8a84", "#c4b8b0", "#ece4dc", "#d4c8c0", "#d6cac2", "#fffaf4"), fins=H("#c83a10", "#c83a10", "#ff8a3a"))),
        "lagoon": ("Lagoon", dict(body=H("#0a4a44", "#0e6a5e", "#14a088", "#4aa094", "#4ca296", "#8ae8d0"), fins=H("#c0407a", "#c0407a", "#ffa0cc"))),
    },
    "felimelon": {
        "honeydew": ("Honeydew", dict(fur=H("#c8b890", "#dccca4", "#f0e4c4"), rind=H("#5a8a2a", "#78a83a", "#94c050"), flesh=H("#a8e080", "#d4f4b0"))),
        "dragonfruit": ("Dragonfruit", dict(fur=H("#141016", "#201a22", "#2e2632"), rind=H("#a0105a", "#d0207a", "#f04a9a"), flesh=H("#e8e8ee", "#ffffff"))),
        "golden": ("Golden Melon", dict(fur=H("#a85a1a", "#c87428", "#e8943a"), rind=H("#0e3a10", "#145a18", "#1c6e20"), flesh=H("#f0b400", "#ffe060"))),
    },
    "drylion": {
        "autumn": ("Autumn", dict(fur=H("#5a2410", "#62281a", "#7a3218", "#96421e", "#b05424", "#c0602a", "#d47a3c"), leaves=H("#a02a00", "#e05a00", "#ffa020"))),
        "sakura": ("Sakura", dict(fur=H("#a8a0a4", "#b2aaae", "#c4bcc0", "#d6ced2", "#e8e2e4", "#f2eef0", "#ffffff"), leaves=H("#c0407a", "#e870a8", "#ffb0d4"))),
        "grove": ("Shadow Grove", dict(fur=H("#0a0a0e", "#0e0e12", "#141418", "#1c1c22", "#26262e", "#2e2e38", "#3c3c48"), leaves=H("#008a7a", "#00d0b0", "#60ffe0"))),
    },
    "ripplet": {
        "nightmare": ("Nightmare", dict(body=H("#121016", "#1c1a22", "#24222c", "#2c2a34", "#36343e"), mane=H("#8a0a00", "#d02a00", "#ff6010", "#ffa030"), hooves=H("#6a6e78", "#9aa0aa", "#d4d8e0"))),
        "aurora": ("Aurora Mane", dict(body=H("#9aa4c4", "#b8c0da", "#cad0e6", "#d6dcee", "#eaeefa"), mane="shimmer", hooves=H("#6a50a8", "#8a6ad0", "#b89cf0"))),
        "sunset": ("Sunset Mare", dict(body=H("#d4906a", "#e4a882", "#eeb894", "#f4c4a2", "#fcd6b8"), mane=H("#8a1a5a", "#d0306a", "#e84a6a", "#ff7a5a"), hooves=H("#6a2a6a", "#8a3a8a", "#b058b0"))),
    },
    "carabix": {
        "scarab": ("Golden Scarab", dict(shell=H("#7a5000", "#a87000", "#c48a10", "#ecb830"), spots=H("#00a0a0", "#40e0d0"))),
        "jewel": ("Jewel Beetle", dict(shell="shimmer", spots=H("#ffd040", "#fff4a0"))),
        "ladybug": ("Ladybug", dict(shell=H("#6a0008", "#9a000e", "#c00a14", "#e81c22"), spots=H("#0e0a0c", "#1a1418"))),
    },
    "zigazolt": {
        "storm": ("Storm Cloud", dict(body=H("#0e1424", "#1a2238", "#24304a", "#26324c", "#3a4a68", "#5a6e90", "#5c7092"), bolt=H("#00a8e0", "#60f0ff"), wings=H("#a8c0d8", "#f0f8ff"))),
        "crimson": ("Crimson Surge", dict(body=H("#0c0a0c", "#181418", "#221c22", "#241e24", "#38303a", "#5a4c5c", "#5c4e5e"), bolt=H("#c0000e", "#ff3a3a"), wings=H("#d07a8a", "#ffc8d0"))),
    },
    "bramblet": {
        "midnight": ("Midnight Bloom", dict(branch=H("#1a1424", "#241c32", "#2c2240", "#36294c", "#423258", "#56446e"), spikes=H("#8a0a5a", "#c0207a", "#ff50a8", "#c8a8e0", "#ece0ff"), body=H("#0e0e2a", "#16163c", "#20205a", "#22225e", "#343488"))),
        "desert": ("Desert Thorn", dict(branch=H("#3a1408", "#4e1c0c", "#5a2410", "#6a2a14", "#7a3418", "#96401e"), spikes=H("#4a6a4a", "#5e8a5e", "#7aa87a", "#c8b890", "#f4ead0"), body=H("#7a6040", "#94764e", "#b89460", "#ba9662", "#dcb87a"))),
    },
    "desacti": {
        "pear": ("Prickly Pear", dict(shell=H("#4a0a30", "#700e48", "#a01a66", "#d02a86"), skin=H("#4a7a3a", "#6a9a4a", "#7aaa56", "#b4e08a"), belly=H("#c8b090", "#fff0d4"), scarf=H("#c05a00", "#ff8a10"), spikes=H("#e0c070", "#fff4c0"), flower=H("#ffffff"))),
        "moonlit": ("Moonlit Desert", dict(shell=H("#0a0c2a", "#121640", "#1c225a", "#283080"), skin=H("#5a5488", "#7a74a8", "#8a84b8", "#c0b8e8"), belly=H("#8a8cb0", "#d4d8f0"), scarf=H("#a07a00", "#e8b820"), spikes=H("#b8c4e0", "#f4f8ff"), flower=H("#a0f0ff"))),
    },
    "obsiblade": {
        # black glass blades that burn hotter toward the edges
        "molten": ("Molten Edge", dict(blades={"tips": H("#120404", "#2a0604", "#5a0c02", "#c03000", "#ff8a10", "#fff080")},
                                       body=H("#100c0c", "#100c0c"), glow=H("#ffd040", "#fff0a0", "#ffffff"))),
        # deep-space blades fading out to starlight tips, gold rings
        "starlight": ("Starlight", dict(blades={"tips": H("#0a0c2a", "#1a2a6a", "#3a6ac0", "#a0d8ff", "#ffffff")},
                                        body=H("#0a0e22", "#0a0e22"), glow=H("#e0a000", "#ffd040", "#fff0b0"))),
        # crystal blades that split light into every colour
        "prism": ("Prism Blade", dict(blades="shimmer", body=H("#141418", "#141418"), glow=H("#ffffff", "#f0f0ff", "#ffffff"))),
    },
    "ringraff": {
        "midnight": ("Midnight Swim", dict(body=H("#1a2050", "#242c6a", "#3a4490", "#5260b0"), spots=H("#00a8c0", "#40f0ff"), tube=H("#6a10a0", "#9a30d0"))),
        "melon": ("Watermelon Float", dict(body=H("#e8607a", "#ff7a92", "#ffa0b2", "#ffc0cc"), spots=H("#1a6a1a", "#2a9a2a"), tube=H("#1a7a2a", "#30a840"))),
        "snow": ("Snow Giraffe", dict(body=H("#c8d0dc", "#e4eaf2", "#f4f8fc", "#ffffff"), spots=H("#5a6a88", "#7a8aaa"), tube=H("#d06000", "#ff8a10"))),
    },
    "jackonda": {
        # night-sky serpent: indigo at the head, fading to starlight down the tail; ghostly pale pumpkins with cyan eyes
        "moonlit": ("Moonlit Ghost", dict(head=H("#05041a", "#0a0a30", "#121444"),
                                          body={"along": H("#140e48", "#26247e", "#3c4ec0", "#7ea8ff", "#d4e6ff")},
                                          pumpkin={"fade": H("#ffffff", "#d8e6ff", "#8aa4ec", "#4a5cae")}, eyes=H("#5ff4ff"))),
        # toxic green coils going acid-bright toward the tail; violet pumpkins with lime eyes
        "poison": ("Poison Patch", dict(head=H("#0a0410", "#140a1e", "#1e0e2c"),
                                        body={"along": H("#04180a", "#0e5a08", "#4cb400", "#a4f020", "#e4ff7a")},
                                        pumpkin={"fade": H("#e890ff", "#b04ae8", "#7a1cb8", "#480a78")}, eyes=H("#c4ff2a"))),
        # paper-lantern festival: ember-red coils glowing gold toward the tail; pumpkins lit from inside with fire eyes
        "harvest": ("Lantern Festival", dict(head=H("#1a0204", "#2a0408", "#3a060c"),
                                             body={"along": H("#3a0208", "#7a0c10", "#c02a10", "#f07a18", "#ffc040")},
                                             pumpkin={"fade": H("#fff8c8", "#ffe060", "#ffb020", "#f07a00")}, eyes=H("#ff2a00"))),
    },
    "papillon": {
        "morpho": ("Blue Morpho", dict(frame=H("#0a0c14", "#161a28"), body=H("#1e2640", "#2e3a5e"), wing=H("#0a5ad8", "#20a8ff"))),
        "luna": ("Luna Moth", dict(frame=H("#6a5a8a", "#8a78ac"), body=H("#e4e0d0", "#f6f4ea"), wing=H("#6ac89a", "#a8f0c8"))),
        "rose": ("Rosewing", dict(frame=H("#c8b8c4", "#e8dce4"), body=H("#8a5a78", "#a8708e"), wing=H("#d0307a", "#ff6aa8"))),
    },
    "blubrus": {
        "arctic": ("Arctic", dict(hide=H("#7a8a9c", "#a4b2c2", "#c8d4e0", "#e4ecf4"), stripes=H("#1a4ab0", "#3a7ae0"))),
        "magma": ("Magma Walrus", dict(hide=H("#0c0a0c", "#181416", "#241e20", "#302628"), stripes=H("#ff5a00", "#ffc030"))),
        "aurora": ("Aurora", dict(hide=H("#060c24", "#0e1838", "#16224a", "#1e2e5e"), stripes="shimmer")),
    },
    "hamflap": {
        "gold": ("Lucky Gold", dict(body=H("#d49a00", "#ffd040"), wings=H("#fff0b0", "#ffffff"), hooves=H("#8a5a00", "#b07a10"))),
        "truffle": ("Truffle Hog", dict(body=H("#7a4a2a", "#a46a42"), wings=H("#e8dcc4", "#fff8ea"), hooves=H("#2a1a10", "#4a3020"))),
        "candy": ("Cotton Candy", dict(body=H("#9a7ae0", "#c0a8ff"), wings=H("#ffc8e8", "#fff0fa"), hooves=H("#5a4a8a", "#7a68b0"))),
    },
    "glacirus": {
        "arctic": ("Arctic", dict(hide=H("#5a6a7c", "#8a9aac", "#a8b6c6", "#c4d0dc"), belly=H("#e0e8f0", "#f8fbff"), ice=H("#0a1a6a", "#10308a", "#1a4ab0", "#3a7ae0", "#8ab8ff"))),
        "magma": ("Magma", dict(hide=H("#060506", "#121012", "#1c1618", "#262022"), belly=H("#3a2a28", "#5a4440"), ice=H("#5a0a00", "#a02000", "#ff5a00", "#ff9a20", "#ffe070"))),
        "aurora": ("Aurora", dict(hide=H("#04081c", "#0a1230", "#121c44", "#1a2858"), belly=H("#6a6ab0", "#9a9ad8"), ice="shimmer")),
    },
    "zappelope": {
        "storm": ("Storm Stag", dict(fur=H("#5a6a8a", "#8a9ab8", "#c8d4ea"), legs=H("#34405a", "#4a5878"), hooves=H("#1e2230", "#2e3448"), bolts=H("#3ad8ff", "#c8f6ff"))),
        "ember": ("Ember Buck", dict(fur=H("#9a2a14", "#d0481e", "#f08a3a"), legs=H("#5a1a0a", "#7a2810"), hooves=H("#2a1a14", "#3e2a20"), bolts=H("#ff8a1a", "#ffe070"))),
        "neon": ("Neon Fawn", dict(fur=H("#6a2a9a", "#9a4ad0", "#d08aff"), legs=H("#3e1460", "#56207e"), hooves=H("#1a1a2a", "#2a2a40"), bolts=H("#6aff3a", "#d8ffb0"))),
    },
    "finnip": {
        "cinder": ("Cinder Cub", dict(body=H("#3a3a44", "#5a5a66"), paws=H("#141418", "#24242c"), mane=H("#5a1a00", "#8a2a00", "#b84a00", "#e07000", "#ff9a1a", "#ffc24a", "#ffe08a"))),
        "frost": ("Frost Cub", dict(body=H("#c8d8e8", "#f0f6ff"), paws=H("#5a7090", "#7a90b0"), mane=H("#1a4a8a", "#2a6ab0", "#3a8ad0", "#5ab0f0", "#8ad0ff", "#b8e8ff", "#e0f6ff"))),
        "toxic": ("Toxic Cub", dict(body=H("#4aa83a", "#7ad85a"), paws=H("#1a4a14", "#2a6a1e"), mane=H("#3a0a5a", "#52107a", "#6a1a9a", "#8a2ac0", "#a85ad8", "#c48ae8", "#e0c0f6"))),
    },
    "cindroar": {
        # teal body darkening toward the paws; the mane burns deep orange at the body out to white-gold tips
        "cinder": ("Solar Flare", dict(body={"fade": H("#5ad8c8", "#2aa8a0", "#147a78", "#0a5458")}, paws=H("#04282c", "#0a4048"),
                                       mane={"tips": H("#a02800", "#d85000", "#ff8a10", "#ffc23a", "#fff0a0", "#ffffff")})),
        # night-sky body; the mane is blue fire that goes white-hot at the tips
        "frost": ("Midnight Blaze", dict(body={"fade": H("#4a52b8", "#2e3488", "#1c205a", "#10123a")}, paws=H("#06061a", "#10102c"),
                                         mane={"tips": H("#0a1a7a", "#1640d0", "#2a7aff", "#6ac0ff", "#c8eeff", "#ffffff")})),
        # pale ghost; violet at the roots of the mane turning to ghostly green fire
        "toxic": ("Spirit Flame", dict(body={"fade": H("#f4f0ff", "#d4cef0", "#aea6d6", "#8a80bc")}, paws=H("#3e2e70", "#5a4a90"),
                                       mane={"tips": H("#3a1a6a", "#2c5a96", "#18a08a", "#3ae69a", "#b4ffd6", "#ffffff")})),
    },
    "baboom": {
        "golden": ("Golden Sage", dict(fur=H("#8a5a00", "#c48a10", "#e0aa30"), skin=H("#e0b070", "#ffd8a0"), robe=H("#c8a050", "#f6e0a0"), staff=H("#7a4a00", "#e0a020"), gold=H("#c83a10", "#e04a1a", "#ff6a3a"))),
        "shadow": ("Shadow Monk", dict(fur=H("#1e1e26", "#34343e", "#4a4a56"), skin=H("#8a7a8a", "#b0a0b0"), robe=H("#2a2034", "#4a3a5a"), staff=H("#4a107a", "#9a3ae0"), gold=H("#6a6a7a", "#8a8a9a", "#b0b0c0"))),
        "jade": ("Jade Staff", dict(fur=H("#5a3a1a", "#7a5428", "#94683a"), skin=H("#dba571", "#f6bf89"), robe=H("#3a7a5a", "#7ac49a"), staff=H("#0a6a4a", "#2ad08a"), gold=H("#8a9a3a", "#aabc4a", "#d0e070"))),
    },
    "nibbat": {
        # the same three looks as Batrix, so the family matches when it grows up
        "bloodmoon": ("Blood Moon", dict(body=H("#180406", "#26080c"), tail={"fade": H("#4a1418", "#2a080c")},
                                         wings={"tips": H("#5a000e", "#c0101a", "#ff9a30")}, mask=H("#d8c8a8", "#f6ecd4"))),
        "moonlit": ("Moonlit", dict(body=H("#101632", "#1a244a"), tail={"fade": H("#3a4a7a", "#1a244a")},
                                    wings={"tips": H("#24247a", "#5a84e0", "#e8f2ff")}, mask=H("#b8c6e0", "#f0f6ff"))),
        "fruit": ("Fruit Bat", dict(body=H("#3e2414", "#56341e"), tail={"fade": H("#8a5a32", "#4a2c16")},
                                    wings={"tips": H("#a02a4a", "#ffa02a", "#fff6a0")}, mask=H("#e6d0a0", "#fff2cc"))),
    },
    "vampyrix": {
        # an old vampire lord: black body, wings bleeding from black to crimson at the tips, gold accents, bone mask
        "crimson": ("Crimson Count", dict(body=H("#0a0204", "#160408"), wings={"tips": H("#140004", "#4a000c", "#8a0014", "#d0101e", "#ff4a2a")},
                                          armor={"fade": H("#5a1a22", "#3e1016", "#2a0a0e", "#16050a")}, mask=H("#d8ccb4", "#eee4d0", "#fff8ea"),
                                          accent={"tips": H("#c86a00", "#ffa010", "#ffd040", "#fff08a", "#ffffff")})),
        # moonlight: midnight blue body, wings fading out to silver-white, icy cyan accents
        "moonshadow": ("Moonshadow", dict(body=H("#060a1a", "#0e1430"), wings={"tips": H("#0a0e2e", "#1c2a6a", "#3a5ab0", "#8ab0f0", "#e8f2ff")},
                                          armor=H("#2a3a5a", "#46587e", "#5e72a0", "#9aaed0", "#c8d6ee"), mask=H("#dfe8f6", "#f0f6ff", "#ffffff"),
                                          accent={"tips": H("#0088c8", "#00c8ff", "#5af0ff", "#b8fcff", "#ffffff")})),
        # the void: black on black, wings flaring violet at the tips, accents that shimmer through every colour
        "void": ("Void Eclipse", dict(body=H("#040208", "#0a0612"), wings={"tips": H("#060210", "#1a0838", "#3a1278", "#7a2ae0", "#c08aff")},
                                      armor=H("#140c22", "#22163a", "#2e1e4e", "#4a3a72", "#6a5a96"), mask=H("#a898d8", "#d0c4f4", "#f4eeff"),
                                      accent="shimmer")),
    },
    "batrix": {
        # black-red body; the wings and tail tip burn from deep crimson at the body to molten gold at the tips; red eye
        "bloodmoon": ("Blood Moon", dict(body={"fade": H("#3a1418", "#26080c", "#180406", "#0c0203")},
                                         wings={"tips": H("#3a0008", "#7a0010", "#c0101a", "#ff3a20", "#ff9a30", "#ffe070")},
                                         mask=H("#d8c8a8", "#f6ecd4"), eye=H("#ff2a1a"))),
        # night sky: navy body, wings from deep indigo out to starlight-white tips, silver mask, glowing cyan eye
        "moonlit": ("Moonlit", dict(body={"fade": H("#2a3a6a", "#1a244a", "#101632", "#080c1e")},
                                    wings={"tips": H("#120a3a", "#24247a", "#3a50c0", "#6a9aff", "#b8dcff", "#ffffff")},
                                    mask=H("#b8c6e0", "#f0f6ff"), eye=H("#5ae8ff"))),
        # tropical fruit bat: warm brown fur; wings ripen from plum at the body through mango to bright yellow tips
        "fruit": ("Fruit Bat", dict(body={"fade": H("#8a5a32", "#6a4222", "#4a2c16", "#2e1a0c")},
                                    wings={"tips": H("#4a0a3a", "#a02a4a", "#e0602a", "#ffa02a", "#ffd84a", "#fff6a0")},
                                    mask=H("#e6d0a0", "#fff2cc"), eye=H("#2a1a0a"))),
    },
    "turtillery": {
        # an old bronze field cannon on an olive shell, with amber lamps
        "bronze": ("Bronze Battery", dict(body=H("#2e3a10", "#46561a", "#627a26"), metal=H("#140c04", "#24160a", "#4a2c10", "#7a4a1a", "#94601e", "#c08a34", "#e8b860"),
                                          lights=H("#a04a00", "#d06a00", "#ff9a10", "#ffb84a", "#ffd890"))),
        # snow camo: white cannon, slate-blue shell, ice-blue lamps
        "arctic": ("Arctic Artillery", dict(body=H("#1e3448", "#2e4c66", "#46708e"), metal=H("#2a3440", "#3e4c5a", "#6a7a8a", "#a0b0bc", "#bccad4", "#dfe8ee", "#ffffff"),
                                            lights=H("#0a6aa0", "#1a8ad0", "#3ab8ff", "#7ad4ff", "#c0eeff"))),
        # matte black cannon, dark camo shell, neon green lamps
        "stealth": ("Stealth Ops", dict(body=H("#1a2014", "#262e1c", "#36402a"), metal=H("#060606", "#0e0e10", "#1a1a1e", "#26262c", "#303038", "#44444e", "#5a5a66"),
                                        lights=H("#108a20", "#20b030", "#3aff4a", "#7aff80", "#c0ffc0"))),
    },
    "divot": {
        # the classic old diving suit: brass helmet, navy knit sweater, canvas trousers, green porthole glass
        "brass": ("Brass Bell", dict(helmet=H("#6a4210", "#8a5a18", "#c08a2a", "#e8c060"), shirt=H("#1a2a4a", "#2a3e6a"), pants=H("#6a5434", "#8a7048"),
                                     visor=H("#1a8a4a", "#4ac07a", "#a0f0c0"), tank=H("#8a3a1a", "#b85a2a"))),
        # down where the light runs out: black suit, glowing lantern-blue porthole
        "abyss": ("Abyss Walker", dict(helmet=H("#1a1a24", "#26263a", "#3a3a54", "#565678"), shirt=H("#0e0e1a", "#1a1a2e"), pants=H("#2a0e3a", "#46185e"),
                                       visor=H("#3ad8ff", "#9af0ff", "#ffffff"), tank=H("#0a5a6a", "#14909e"))),
        # sunny reef diver: white helmet, coral trousers, yellow top
        "reef": ("Reef Diver", dict(helmet=H("#9ab0c0", "#c0d0dc", "#e6eef4", "#ffffff"), shirt=H("#d89a00", "#ffc21a"), pants=H("#d8405a", "#ff6a7a"),
                                    visor=H("#ff7a4a", "#ffa070", "#ffd0b0"), tank=H("#2a9a8a", "#3ad0b8"))),
    },
    "squirk": {
        "silver": ("Silver Knight", dict(cloak=H("#0e1638", "#1a2658"), plume=H("#0a2a8a", "#1240b8", "#1a5ae0", "#4a8aff"), armor=H("#8a94a4", "#d0d8e4"))),
        "black": ("Black Knight", dict(cloak=H("#140a1c", "#22122e"), plume=H("#3a0a5a", "#5a1488", "#7a24b8", "#a050e8"), armor=H("#2e3038", "#4a4e5a"))),
        "paladin": ("Paladin", dict(cloak=H("#c8ccd4", "#eef0f4"), plume=H("#a06a00", "#c88a00", "#e8b010", "#ffd848"), armor=H("#b08410", "#f0c430"))),
    },
}

SRC_FILE = {"moofle": "moofle_female.png"}  # Stars whose picture isn't named after their id

def lum(c): return colorsys.rgb_to_hls(*[v / 255 for v in c])[1]

def ramp(stops, t):
    t = min(1, max(0, t)) * (len(stops) - 1)
    i = min(int(t), len(stops) - 2); f = t - i
    return tuple(round(stops[i][k] + (stops[i + 1][k] - stops[i][k]) * f) for k in range(3))

def shimmer(x, y, t):  # aurora / opal: hue drifts green -> teal -> violet across the sprite
    h = (0.36 + ((x * 0.8 + y) / 90.0) % 0.45) % 1.0
    r, g, b = colorsys.hls_to_rgb(h, 0.45 + 0.3 * t, 0.85)
    return (int(r * 255), int(g * 255), int(b * 255))

def build(star, sid, pal):
    im = Image.open(os.path.join(SRC, SRC_FILE.get(star, f"{star}.png"))).convert("RGBA")
    px = im.load()
    lookup = {}
    for part, cols in PARTS[star].items():
        ls = sorted(lum(c) for c in cols); lo, hi = ls[0], ls[-1]
        for c in cols: lookup[c] = (part, 0.5 if hi == lo else (lum(c) - lo) / (hi - lo))
    # for "tips" palettes: how far each pixel is from the middle of the Star (blade tips glow)
    pts = [(x, y) for y in range(im.height) for x in range(im.width) if px[x, y][3]]
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    top = min(p[1] for p in pts); bot = max(p[1] for p in pts)
    left = min(p[0] for p in pts); right = max(p[0] for p in pts)
    far = {}
    for x, y in pts:
        hit = lookup.get(px[x, y][:3])
        if hit: far[hit[0]] = max(far.get(hit[0], 1), math.hypot(x - cx, y - cy))
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            hit = a and lookup.get((r, g, b))
            if not hit: continue
            part, t = hit
            p = pal[part]
            if isinstance(p, dict) and "along" in p:   # colour runs along the Star from left to right (a snake's length)
                c = ramp(p["along"], 0.8 * (x - left) / max(1, right - left) + 0.2 * t)
            elif isinstance(p, dict) and "fade" in p:   # colour fades from the top of the Star to the bottom
                c = ramp(p["fade"], 0.8 * (y - top) / max(1, bot - top) + 0.2 * t)
            elif isinstance(p, dict) and "tips" in p:   # colour runs from the body out to the tips
                d = math.hypot(x - cx, y - cy) / far[part]
                c = ramp(p["tips"], 0.7 * d ** 1.3 + 0.3 * t)
            elif p == "shimmer":
                c = shimmer(x, y, t)
            else:
                c = ramp(p, t)
            px[x, y] = c + (a,)
    im.save(os.path.join(OUT, f"{star}_{sid}.png"))

if __name__ == "__main__":
    for star, skins in SKINS.items():
        for sid, (name, pal) in skins.items():
            build(star, sid, pal); print(star, sid, name)
