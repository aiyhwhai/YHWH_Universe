# The twenty pilots, the same in every universe: who they are, their colours
# (from fleecefall/src/models.js `sheepLooks`) and their signature piece. Each
# universe draws them its own way; only these facts and the rig contract are
# shared.
#
#   id     game id in src/save/catalog.js (ff.sheep.<id>)
#   node   GLB node prefix (<node>_Body, <node>_Head), the same as the
#          RocketSheep pilots so the rig names read alike
#   look   the signature piece the accessory builders know
CAST = [
    dict(id="god", node="God", name="GodSheep", wool="#fffaf0", face="#3a2d3f", horn="#ffbf2a", iris="#ffb21a", look="god"),
    dict(id="party", node="Party", name="Party Sheep", wool="#ffe6f6", face="#4a2b45", horn="#f2c58a", iris="#ff4fa0", look="party"),
    dict(id="crazy", node="Crazy", name="CrazySheep", wool="#f4ffe6", face="#3e3550", horn="#e9c49b", iris="#43a8ff", look="crazy"),
    dict(id="coat", node="Cool", name="Cool Sheep", wool="#f6efe6", face="#40312b", horn="#d8b48c", iris="#3f9dff", look="cool"),
    dict(id="astro", node="Astro", name="Astronaut", wool="#f3f6ff", face="#33304a", horn="#cfd6e6", iris="#5a7bff", look="astro"),
    dict(id="lab", node="Engineer", name="Engineer Sheep", wool="#f7fbef", face="#353843", horn="#d9bf8e", iris="#3fbf7a", look="engineer"),
    dict(id="sunny", node="Sunny", name="Sunny Sheep", wool="#fff6cf", face="#4b3626", horn="#f0c070", iris="#ff9a1a", look="sunny"),
    dict(id="club", node="Beetjicee", name="BeetjiceeSheep", wool="#efe9ff", face="#2d2640", horn="#c9a7ff", iris="#8a5cff", look="club"),
    dict(id="bonbon", node="Bonbon", name="Bonbon", wool="#ff96c6", face="#5a2b47", horn="#ffd0e6", iris="#ff3d8b", look="bonbon"),
    dict(id="sleet", node="Sleet", name="Sleet", wool="#a4eaff", face="#24405a", horn="#e8fbff", iris="#2fd3ff", look="sleet"),
    dict(id="berry", node="Berrybud", name="Berrybud", wool="#b8ef78", face="#3a4a22", horn="#f7a1c4", iris="#ff4f7a", look="berry"),
    dict(id="quartz", node="Quartz", name="Quartz", wool="#d1a5ff", face="#3b2a5a", horn="#f1e6ff", iris="#b45cff", look="quartz"),
    dict(id="kip", node="Kip", name="Kip", wool="#84eee1", face="#1f4a46", horn="#e9fff9", iris="#16c2b0", look="kip"),
    dict(id="flare", node="Emberhorn", name="Emberhorn", wool="#ff9861", face="#4a2415", horn="#ffd86b", iris="#ff5a1a", look="flare"),
    dict(id="buzz", node="Bumble", name="Bumble", wool="#ffd95b", face="#3a2c12", horn="#2a2a2a", iris="#c98a00", look="buzz"),
    dict(id="bat", node="Velvet", name="Velvet", wool="#9c87de", face="#251c3f", horn="#5e4aa0", iris="#ff4f6a", look="bat"),
    dict(id="lune", node="Lunelle", name="Lunelle", wool="#dce4ff", face="#2c3157", horn="#fff6c9", iris="#9db4ff", look="lune"),
    dict(id="storm", node="Jolt", name="Jolt", wool="#ffda88", face="#3e2a13", horn="#ee5627", iris="#ffb000", look="storm"),
    dict(id="coral", node="Coraline", name="Coraline", wool="#ffa2a7", face="#4b1f2c", horn="#f84d85", iris="#ff6f61", look="coral"),
    dict(id="nova", node="Supernova", name="Supernova", wool="#807afa", face="#1e1b4a", horn="#42f9fc", iris="#42f9fc", look="nova"),
]
# The roster's new pilots (21 to 100), dressed from their traits (parts.py).
from parts import cast_entries
NEW = cast_entries([c["node"] for c in CAST])
# Roster pilots with a look of their own in sheep.py, in place of parts.py's
# reading of their sentence. Sheep Devil (pilot 101) is the wool baron of
# Lowfold: sheep.devil() dresses him.
DEDICATED = {
    "devil": dict(look="devil", horns=False, mean=True, slit=True, sclera="#ffd23f", iris="#ff9d1c", eyeglow=True, tailpuff=False, facelight=0.24,
                  keep=("#b3202a", "#15111a", "#b3261e")),
}
for _c in NEW:
    if _c["id"] in DEDICATED:
        # Built by its own function at full detail: nothing read from the
        # sentence applies.
        for _k in ("parts", "tuft", "tuft2", "wool2", "muzzle", "shut", "hornstripe", "horntip", "legs"):
            _c.pop(_k, None)
        _c.update(DEDICATED[_c["id"]], detail=1.0)
ALL = CAST + NEW
BY_ID = {c["id"]: c for c in ALL}
BY_NODE = {c["node"]: c for c in ALL}
STARTERS = ["god", "party", "crazy", "coat", "astro", "lab", "sunny", "club"]
FLOCK = ["bonbon", "sleet", "berry", "quartz", "kip", "flare", "buzz", "bat", "lune", "storm", "coral", "nova"]
# Portrait file names the wardrobe uses (<art>.webp), from sheepLooks.art.
ART = {"god": "god", "party": "party", "crazy": "crazy", "coat": "cool", "astro": "astro", "lab": "engineer", "sunny": "sunny", "club": "beetjicee",
       "bonbon": "bonbon", "sleet": "sleet", "berry": "berrybud", "quartz": "quartz", "kip": "kip", "flare": "emberhorn", "buzz": "bumble",
       "bat": "velvet", "lune": "lunelle", "storm": "jolt", "coral": "coraline", "nova": "supernova"}
for _c in NEW:
    ART.setdefault(_c["id"], _c["id"])
