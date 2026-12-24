"""The twelve launch listings. One source for ETSY_LISTINGS.md, etsy-listings.csv and the storefront's products.json. Run: python3 products.py"""
import csv, json, re
from pathlib import Path
H = Path(__file__).resolve().parent
AI = "Drawn from open map data by our own drawing software, which was built with AI coding tools. A person checks each design. No AI image generator is used."
FILES = "A print-ready PDF and a high-resolution image (300 dpi) at the size you choose: 11x14, 16x20, 18x24 or 24x36 in. Files only. Nothing is mailed."
WATER = "This is a picture, not a chart. Any bands of color in the water follow the shore. They are not depths. Do not use it to navigate, swim or dive."
OSM = "Contains map data from OpenStreetMap, available under the Open Database License (openstreetmap.org/copyright). The credit is printed small at the edge of the art and cannot be removed."
USGS = "Terrain from the US Geological Survey 3D Elevation Program, which is public domain. A small credit is printed at the edge."
FONTS = "Lettering uses fonts under the SIL Open Font License, which allows prints and files to be sold."
SQUARE = FILES.replace("11x14, 16x20, 18x24 or 24x36 in", "12x12, 16x16 or 20x20 in, square")
OWN = "For your own home or as a gift. Not for resale."
PLACE, WORDS = "Address or dropped pin to mark", "Main line, up to 40 characters"
P = [
 dict(id='winnipesaukee', design='05-winnipesaukee', group='Lakes and cabins', price=29, name='Lake Winnipesaukee', title="Lake Winnipesaukee Map With Your House Marked, Personalized Cabin Gift, Printable",
  lead="The lake your family knows by heart, with your house marked and your name underneath.",
  body="Every cove and island is drawn from its real shoreline. The water is one strong flat color, so the shape reads from across a room. Tell us where the house or the dock is, and we mark it.",
  ask=[PLACE, "Family name and year", WORDS, "Color: slate, pine or sepia"], tags="lake winnipesaukee,lake house gift,custom lake map,cabin wall art,new hampshire map,lake house decor,family cabin sign,fathers day lake,personalized map,lake map print,cottage decor,printable lake map,dock gift", data='osm+water', diff="Rivals draw a flat outline. This one keeps every island, sets the neighboring lakes back in a pale tint, marks your own house, and comes with a proof."),
 dict(id='squam', design='26-squam', group='Lakes and cabins', price=29, name='Squam Lake', title="Squam Lake Map, Personalized With Your Dock and Family Name, Printable Cabin Art",
  lead="Our end of the lake. Yours, too, once we have marked it.",
  body="A square print that shows the coves you use rather than the whole lake. Your dock is marked, with two names and a year below.",
  ask=[PLACE, "Names and year", WORDS, "Color: sepia, slate or pine"], tags="squam lake,squam lake map,lake house gift,custom lake map,new hampshire lake,cabin wall art,anniversary lake,lake house decor,square map print,personalized map,cottage gift,printable lake map,parents gift", data='osm+water', diff="A small, much-loved lake that big map shops skip or show too small to find your dock."),
 dict(id='ozarks', design='22-ozarks', group='Lakes and cabins', price=29, name='Lake of the Ozarks', title="Lake of the Ozarks Map Print, Personalized With Your Dock, Printable Lake House Gift",
  lead="All those miles of shoreline, and one of them is yours.",
  body="The lake winds like nothing else on a map, so it fills a wall by itself. We mark your dock or cove and add the family name.",
  ask=[PLACE, "Family name", WORDS, "Color: pine, slate or sepia"], tags="lake of the ozarks,ozarks map,lake house gift,custom lake map,missouri lake map,lake house decor,dock gift,cabin wall art,personalized map,boat owner gift,lake map print,printable lake map,family lake sign", data='osm+water', diff="The long, branching shape is drawn edge to edge with every arm kept, not smoothed off."),
 dict(id='moosehead', design='05b-moosehead', group='Lakes and cabins', price=29, name='Moosehead Lake', title="Moosehead Lake Maine Map, Personalized Cabin Print With Your Camp Marked, Printable",
  lead="Last one in does dishes.",
  body="Moosehead in deep green, islands left as bare paper, your camp marked. Use our line or write your own.",
  ask=[PLACE, "Family name and year", WORDS, "Color: pine, slate or sepia"], tags="moosehead lake,moosehead lake map,maine cabin decor,maine camp gift,custom lake map,lake house gift,cabin wall art,maine wall art,personalized map,camp owner gift,lake map print,printable lake map,fathers day lake", data='osm+water', diff="Written for families with a camp, down to the wording."),
 dict(id='tahoe', design='25-tahoe', group='Lakes and cabins', price=29, name='Lake Tahoe', title="Lake Tahoe Map Art, Layered Mountains Print, Personalized Cabin Gift, Printable",
  lead="The water stays cold. We stay late.",
  body="The mountains around Tahoe are stacked as thin layers, like cut paper, with the lake lying flat at the bottom. Add your cabin name and a line of your own.",
  ask=["Cabin or family name", WORDS, "Color: slate, larch or redrock"], tags="lake tahoe map,tahoe wall art,tahoe cabin decor,lake house gift,ski cabin art,topographic map art,custom lake map,mountain wall art,personalized map,california lake,nevada lake art,printable tahoe,cabin owner gift", data='usgs', diff="Shows the bowl of mountains as well as the lake, from public-domain survey data."),
 dict(id='cape-cod', design='23-cape-cod', group='Lakes and cabins', price=29, name='Outer Cape Cod', title="Outer Cape Cod Map Print, Personalized Beach House Gift, Printable Coastal Wall Art",
  lead="Same week, every summer.",
  body="The bare arm of the Cape with tide lines running out from the sand. We add the family name and mark the house you always rent.",
  ask=[PLACE, "Family name", WORDS, "Color: tideline, slate or apricot"], tags="cape cod map,outer cape cod,beach house gift,cape cod wall art,coastal wall art,family vacation map,custom beach map,beach house decor,personalized map,summer house gift,cape cod decor,printable map,beach rental gift", data='osm+water', diff="A holiday week as a print, not a nautical chart copy."),
 dict(id='mount-washington', design='08-washington', group='Mountains', price=29, name='Mount Washington', title="Mount Washington Summit Map, Personalized Hiking Gift, Vintage Hachure Print, Printable",
  lead="For the day you stood on top.",
  body="Before contour lines, mapmakers drew mountains with thousands of short strokes that run downhill. This one is made the same way, from real survey heights. Add the date you got to the top.",
  ask=["Date of the climb", "Name or names", WORDS, "Color: sepia or cyanotype"], tags="mount washington,hiking gift,summit map,white mountains,new hampshire art,topographic map art,hiker gift,mountain wall art,vintage map print,custom hiking map,retirement hiker,personalized map,printable map art", data='usgs', diff="Drawn with hachures, an engraver's method. In one search we found no other shop doing this."),
 dict(id='corner', design='18-this-corner', group='Two people', price=24, name='It started on this corner', title="Where We Met Map, Personalized Street Corner Print, Anniversary Gift, Printable",
  lead="It started on this corner.",
  body="Each line is the shortest walk back to one corner, and the closer it gets the brighter it burns. That corner is where you met. Give us the corner, the date and the names.",
  ask=["The corner or address", "Names", "Date", WORDS, "Color: gilt, oxblood or black and red"], tags="where we met map,anniversary gift,first date map,street corner print,valentines for her,valentines for him,personalized map,couples gift,engagement gift,custom city map,our first date,paper anniversary,printable map art", data='osm', diff="No heart, no pin. The streets themselves point to the place."),
 dict(id='moon', design='07-paris', group='Two people', price=24, name='That night', title="The Night We Met Map With Real Moon Phase, Personalized City Print, Printable Gift",
  lead="The city as it was, under the moon you had.",
  body="A dark city with the river running through it and light around the place you name. The moon in the corner is worked out for your date.",
  ask=["Place in the city", "Date", "Names", WORDS], tags="night we met map,moon phase print,anniversary gift,valentines day gift,proposal gift,engagement map,custom city map,personalized map,first date gift,dark wall art,couples gift,paris map print,printable map art", data='osm', diff="Joins two gifts sold separately, the city map and the moon print, in one drawing."),
 dict(id='two-homes', design='15-two-homes', group='Two people', price=24, name='Yours, mine, ours', title="Two Hometowns One Map, Personalized Wedding Gift for Couple, Overlapping City Print",
  lead="Yours, mine, ours.",
  body="Three places printed over each other in clear inks: where each of you came from, and where you live now. Where they cross, a new color appears.",
  ask=["First place", "Second place", "Third place", "Names and date", WORDS], tags="wedding gift couple,two hometowns map,long distance gift,personalized map,couples gift,engagement gift,custom city map,anniversary gift,first home together,bridal shower gift,three places map,moving in together,printable map art", data='osm', diff="One picture made of three places, not three small maps in a row."),
 dict(id='front-door', design='03-savannah', group='Homes', price=24, name='The front door is here', title="New Home Map Print, Personalized Housewarming Gift, First House Neighborhood Map",
  lead="A picture of the neighborhood, with one house that matters.",
  body="Every building within a short walk is drawn in dark ink and the rest of town fades back, with your home marked in clay. We draw the streets around you, not the whole city, so people find their own corner.",
  ask=["Home address", "Name or names", "Move-in date", WORDS, "Color: oat, pine or slate"], tags="new home gift,housewarming gift,first home gift,neighborhood map,closing gift,personalized map,realtor gift,custom home map,our first home,home address print,moving gift,scandinavian print,printable map art", data='osm', diff="Drawn at neighborhood scale in muted color. Most home maps are black lines on white at city scale."),
 dict(id='three-addresses', design='16-three-addresses', group='Homes', price=24, name='Three addresses in', title="Every Home We Have Lived In Map, Personalized Moving Gift, Family Address Print",
  lead="Three addresses in, still counting.",
  body="Up to three homes on one sheet, joined by a single line in the order you lived in them. Good for a big move, a milestone birthday, or parents who raised you in more than one town.",
  ask=["Homes in order, with years", "Family name", WORDS, "Color: heather, oat or slate"], tags="homes we lived in,moving gift,family address print,personalized map,anniversary gift,parents gift,custom home map,new home gift,milestone birthday,military family gift,three homes map,housewarming gift,printable map art", data='osm', diff="Tells the order you moved in. Most multi-home prints only line up separate maps."),
]
LIC = {'osm': [OSM, FONTS], 'osm+water': [OSM, FONTS], 'usgs': [USGS, FONTS]}
def describe(p):
    files = SQUARE if p['design'][:2] in ('26', '18') else FILES
    parts = [p['lead'], p['body'], "WHAT YOU GET\n" + files + " You see a proof first, and one round of changes is included.", "WHAT TO TELL US\n" + '\n'.join(f"{i}. {a}" for i, a in enumerate(p['ask'], 1)),
             "TIMING\nA proof within two working days." + (" " if not p['price'] else ''), "PRINTING\nPrint the PDF at actual size on matte paper, at home or at a print shop. It fits a standard frame."]
    if 'water' in p['data'] or p['id'] == 'tahoe': parts.append("PLEASE NOTE\n" + WATER)
    parts += ["THE SMALL PRINT\n" + OWN + ' ' + ' '.join(LIC[p['data']]), "HOW IT IS MADE\n" + AI, "The names and dates in the pictures are made up."]
    return '\n\n'.join(s.strip() for s in parts)
for p in P:
    p['tags'] = p['tags'].split(','); assert len(p['title']) <= 140 and len(p['tags']) == 13 and len(set(p['tags'])) == 13 and len(p['ask']) <= 5, p['id']
    for t in p['tags']: assert len(t) <= 20 and re.fullmatch(r"[A-Za-z0-9 '-]+", t), (p['id'], t, len(t))
    p['description'] = describe(p); p['instructions'] = f"Reply with: {'; '.join(a.lower().split(',')[0].split(':')[0] for a in p['ask'])}."
    if len(p['instructions']) > 120: p['instructions'] = 'Please answer each question. We send a proof before anything is final.'
if __name__ == '__main__':
    n = lambda s: len(s.split())
    md = ["# Twelve Etsy listings, ready to paste", "", "**Drafts. Nothing has been published and no Etsy account exists.** Built by `products.py`: change the words there, then run it again.", "",
          "## Before you publish any of them", "",
          "1. **Take one real photo.** Etsy asks for an unedited photo of the actual item. For a file, print one copy and photograph it. Our room scenes are drawn, not photographed, so use them as extra pictures only and call them mockups.",
          "2. **Turn Offsite Ads off**, and opt out of the EU and Northern Ireland for now.",
          "3. **Read the proof yourself.** Etsy bans mass-made listings with no human review.",
          "4. **Set each listing as:** Digital, made to order, with print size as a variation at one price. Designed by a seller. Processing time 1 to 2 days. Renewal: manual.",
          "5. **Search Etsy for the lake's name** before listing it. If the first page is full of it, choose another lake.", "",
          "Titles are under Etsy's 140 characters and near its advice of 15 words. Every tag is 20 characters or fewer.", "",
          "**Pictures.** Ten for each listing are in the Hachure download, in `etsy-images/<listing>/`. Put your real photo first.", ""]
    for i, p in enumerate(P, 1):
        md += [f"## {i}. {p['name']}", "", f"**Title** ({len(p['title'])} characters, {n(p['title'])} words)", "", '> ' + p['title'], "", f"**Price** ${p['price']}. After Etsy fees you keep about ${p['price']-(0.45+0.095*p['price']):.2f}, before your time.", "", "**Tags** " + ', '.join(p['tags']), "",
               "**Personalization questions** " + '; '.join(p['ask']), "", f"**Instructions box** ({len(p['instructions'])} of 120 characters) {p['instructions']}", "", f"**Why this one is different** {p['diff']}", "", "**Description**", "", '```text', p['description'], '```', ""]
    (H / 'ETSY_LISTINGS.md').write_text('\n'.join(md))
    with open(H / 'etsy-listings.csv', 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['listing', 'title', 'price_usd', 'tags', 'personalization_questions', 'instructions', 'description', 'deliverables', 'licensing', 'difference', 'image_folder', 'status'])
        for p in P: w.writerow([p['id'], p['title'], p['price'], ', '.join(p['tags']), ' | '.join(p['ask']), p['instructions'], p['description'], SQUARE if p['design'][:2] in ('26', '18') else FILES, ' '.join(LIC[p['data']]), p['diff'], f"etsy-images/{p['id']}/", 'draft, not published'])
    (H / 'products.json').write_text(json.dumps([{k: p[k] for k in ('id', 'design', 'group', 'price', 'name', 'lead', 'body', 'ask', 'data')} for p in P], indent=1))
    print(len(P), 'listings', [len(p['title'].split()) for p in P])
