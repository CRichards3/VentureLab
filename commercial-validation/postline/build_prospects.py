import csv,collections
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'prospects.csv')
R=[]
NC='not seen in search; check the site'
def p(name,web,city,st,reg,typ,sells,mats,tool,conf,opp,chan,curl,pitch,sc,why,src,chk,flags=''):
    assert len(sc)==5 and sc[0]<=30 and sc[1]<=25 and sc[2]<=20 and sc[3]<=15 and sc[4]<=10
    R.append(dict(name=name,web=web,city=city,st=st,reg=reg,typ=typ,sells=sells,mats=mats,tool=tool,conf=conf,opp=opp,chan=chan,curl=curl,pitch=pitch,sc=sc,why=why,src=src,chk=chk,flags=flags))
NOH='contact page not seen in search; start from the homepage'

p('Western Fence Supply','https://westernfencesupply.com/','Fort Myers','FL','Southeast','Fence supply yard, supply only, 2 yards (Fort Myers, Port Charlotte)','Homeowners, DIY, contractors; site says no minimums','Vinyl/PVC, aluminum, chain link, metal; gates made in-house',
'Quote form with optional layout upload (PDF, JPG or PNG up to 10 MB). Site asks for a sketch labelled with footage and gates and says pricing comes back in 24 hours. Calculator: '+NC,'high',
'The site heads a section with drawing your fence, but the drawing is a hand sketch that staff then turn into quantities.',
'Phone (239) 465-2482 (Fort Myers); sales@westernfencesupply.com',NOH,
'Your quote form asks people to draw their fence, label the footage and gates, and upload it, and your team prices it within 24 hours. I am building a planner that sits on a yard\'s own site and lets the customer draw that layout on screen, so the request arrives with a post, panel and gate count against your own product list. Could I show you one of your vinyl privacy styles set up in it?',
(30,25,17,13,5),'Supply only, sells to DIY and trade, asks for hand sketches, two yards, active site',
'https://westernfencesupply.com/;https://westernfencesupply.com/metal-fence/;https://westernfencesupply.com/fl/lee-county/',
'Phone, email and street number differ between pages (also seen: 239-689-5496, a gmail address, 2611 Fowler St). Use what the live homepage shows.','sketch')

p('AVO Fence & Supply','https://www.avofenceandsupply.com/','Stoughton','MA','Northeast','Fence supply yard, does not install, 3 locations (Stoughton, Hingham, Plymouth)','Homeowners and contractors','Cedar and other wood, vinyl and more; custom fence and gates',
'Online quote request; downloadable custom quote form; customer sketch with each section, corners and gates, sent online, by fax or in person; AVO then writes the materials breakdown. An older blog post describes a Measure My Yard map tool that gives approximate linear feet only.','high',
'The customer already does the layout work twice: once on a map for footage, once on paper for sections. Neither gives a materials list.',
'Phone 781-341-2963 (Stoughton)','https://www.avofenceandsupply.com/request-for-custom-quote/',
'Your custom quote page asks customers to sketch each section with its length, mark corners and gates, and send it in so your team can work out the materials. I am building a planner for fence yards that takes the same information on screen and produces the breakdown from the yard\'s own catalogue before the request reaches staff. Would it be useful to see it with a couple of your cedar styles?',
(30,21,16,13,7),'Supply only, 3 yards, paper sketch process seen in detail; loses gap points for the linear-feet map tool',
'https://www.avofenceandsupply.com/request-for-custom-quote/;https://www.avofenceandsupply.com/homeowners/;https://marketing.avofenceandsupply.com/blog/avo-measure-my-yard-calculator-makes-getting-a-quote-quick-easy;https://marketing.avofenceandsupply.com/blog/4-steps-to-get-your-fence-estimate',
'Check whether Measure My Yard is still live and what it now returns. If it is, mention it; do not say they have no tool.','sketch;pdf;tool')

p('All Star Fence Company','https://allstarfencespokane.com/','Spokane','WA','Pacific Northwest','Fence installer with a DIY materials counter','DIY homeowners (materials); also installs','Prebuilt cedar panels, vinyl, chain link and ornamental steel kits, posts, rails, concrete, hardware',
'Customer sends length, height and style; staff return a materials list and quote, typically within a day. Calculator: '+NC,'high',
'The materials list is made by hand for each DIY request, with a one-business-day promise to keep.',
'Phone (509) 951-6755; info@allstarfencespokane.com','https://allstarfencespokane.com/contact/',
'Your DIY page asks people to send fence length, height and style, and you send back a materials list and quote within about a day. I am building a planner that a fence shop puts on its own site so the customer draws the run and gates, and the request reaches you with the list already filled in from your products. Could I set it up with your cedar panels and show you?',
(26,25,19,12,3),'Hand-made materials lists for DIY, small independent, active DIY page; also an installer',
'https://allstarfencespokane.com/diy-fencing/;https://allstarfencespokane.com/;https://allstarfencespokane.com/contact/',
'Confirm that the one-business-day promise is still on the DIY page.','')

p('Fence & Deck Supply','https://fenceanddecksupply.com/','Salt Lake City','UT','Mountain West','Fence and deck supply yard','DIY homeowners and builders (installation guides and plans on site)','Cedar, Trex, ornamental steel, rail, vinyl (Bufftech, Simtek resources)',
'Request a Quote contact form; a dog-ear cedar materials calculator page that appears to be an exported spreadsheet, based on 99-inch sections; a PDF Simtek estimating worksheet dated 2015; fence plans.','high',
'They have already built a calculator themselves, for one style, where the customer divides each run by 99 inches by hand. Other styles rely on a PDF or a quote request.',
'Phone 801-997-9393; contact form','https://fenceanddecksupply.com/contact-us/',
'You already have a dog-ear cedar calculator on your site, and it asks the customer to divide each fence line by 99 inches and add up the sections. I am building a planner for supply yards where the customer draws the line instead, and the same tool covers cedar, Trex and steel from the yard\'s own product list. I would like to show you your dog-ear section worked both ways.',
(30,21,17,13,4),'Supply yard with DIY guides; visible home-made calculator proves the need but covers one style',
'https://fenceanddecksupply.com/dog-ear-calculator/;https://fenceanddecksupply.com/wp-content/uploads/2015/10/Simtek-3-or-6-estimator-tool.pdf;https://fenceanddecksupply.com/fence-plans/;https://fenceanddecksupply.com/contact-us/',
'Open the dog-ear calculator and confirm it still loads and how it works. Street number differs between pages (460 W and 465 W).','pdf;tool')

p('Fence Supply Center','https://fencesupplycenter.com/','Anaheim','CA','California','Fence supply yard','Contractors, homeowners and DIY','Vinyl, aluminum, hardware and other fence materials',
'Quote form with drawing upload: draw the line and gates, photograph it, upload it; staff calculate materials and send an estimate. Calculator: '+NC,'high',
'Every quote starts with a photo of a drawing that someone has to read and count.',
'Phone 657-230-8338; quotes@fencesupplycenter.com','https://fencesupplycenter.com/contact/',
'Your site asks customers to draw the fence line and gates, take a photo and upload it, and your team works out the materials. I am building a planner for fence yards that lets them draw it on the page instead, so you receive measured runs, gate widths and a first count of posts and panels. Could I show you how one of your vinyl styles would look in it?',
(28,25,19,11,2),'Independent yard, DIY welcome, photo-of-a-sketch quote process',
'https://fencesupplycenter.com/;https://fencesupplycenter.com/faqs/;https://fencesupplycenter.com/contact/;https://fencesupplycenter.com/fence-materials/',
'Suite is C on most pages and B in the privacy policy.','sketch')

p('Dallas Cedar and Lumber Company','https://www.dallascedar.com/','Garland','TX','Texas','Independent cedar lumber yard, 2 yards (Garland, Arlington)','Homeowners and trade in Dallas-Fort Worth','Cedar pickets, posts, rails and lumber; custom milling',
'Request A Quote form; an article invites customers to bring a sketch and measurements to either yard for a full material list. Calculator: '+NC,'high',
'They publish the counting method as an article and still offer to do the count at the counter.',
'Phone (972) 494-2518 (Garland)','https://www.dallascedar.com/contact/',
'Your article on estimating fence lumber walks through posts, rails and pickets, then invites people to bring a sketch to Garland or Arlington for a full material list. I am building a planner a lumber yard puts on its own site that does that count from a drawn fence line, including board-on-board overlap and a waste allowance the yard sets. Would you look at it with your own picket sizes loaded?',
(24,25,18,13,5),'Lumber yard that promotes fencing and counts from sketches; fencing is only part of the range',
'https://www.dallascedar.com/how-to-estimate-lumber-fence-project/;https://www.dallascedar.com/contact/;https://www.dallascedar.com/location/garland-tx-building-materials/',
'Two forms of the Arlington number were seen; use the Garland number or check the site.','sketch')

p('Fence Supply Inc.','https://fencesupplyinc.com/','Sunnyvale','TX','Texas','Fence supply yard, one location','Homeowners and contractors; refers buyers to installers','Wood, iron, chain link, PVC, farm and ranch, handrails, gates and operators',
'Published picket formulas with a multiplier table, post spacing and depth charts, a Drawing Center of static plans, product-page forms, phone and email estimates. Interactive calculator: '+NC,'high',
'The formulas are on the page, but the customer still does the arithmetic. The DIY hub address includes the words tools and calculators.',
'Phone (972) 226-0004; toll free (888) 201-2564','https://fencesupplyinc.com/contact-us/',
'Your site publishes picket formulas with a multiplier for each picket width, plus post spacing charts for North Texas wind. I am building a planner that lets the customer draw the fence and applies rules like those automatically, using the yard\'s own items. I would like to load your side-by-side and board-on-board figures and let you check my count against yours.',
(28,23,17,14,2),'Large DIY content section and formulas but no interactive tool seen; one yard',
'https://fencesupplyinc.com/wood/picket-estimation-formulas/;https://fencesupplyinc.com/drawings/;https://fencesupplyinc.com/contact-us/;https://fencesupplyinc.com/our-story/',
'Open the DIY hub and confirm there is no interactive calculator on it. The contact page in the index is very old.','')

p('Circle A Fences, Inc.','https://www.circleafencesinc.com/','Marietta','GA','Southeast','Fence supply yards, 5 stores (Marietta, Rome, Conyers, Gainesville, Newnan); makes chain link fabric','Homeowners on DIY projects and professional installers','Chain link, wood panels, metal, aluminum, vinyl, farm fence, gate openers; tool rental',
'Free materials estimate by phone or form; pages say the team helps with quantity take-offs. Calculator: '+NC,'high',
'Take-off help is offered store by store; five counters are answering the same how-much-do-I-need question.',
'Phone (770) 424-7862 (main line)','https://www.circleafencesinc.com/contact-us',
'Your Gainesville and Conyers pages offer to help customers work out quantities for posts, rails, pickets and fasteners. I am building a planner that a supply yard puts on its own site so the customer draws the fence first and the nearest store receives the layout with a draft materials list. With five stores, could one of them be a fair place to try it?',
(29,22,15,11,7),'Five stores, DIY and trade, staff-run take-offs; decision may be made above store level',
'https://www.circleafencesinc.com/contact-us;https://www.circleafencesinc.com/wood-fence-installation-gainesville-ga;https://www.circleafencesinc.com/fencing-supplies-conyers-ga;https://www.circleafencesinc.com/fence-materials-rome-ga',
'Several phone numbers appear across pages. The five-store count comes from the site; confirm all are open.','')

p('Legacy Builder Supply Austin','https://www.lbsaustin.com/','Pflugerville','TX','Texas','Independent building and fence supply store','Homeowners and contractors','Cedar pickets, panels, posts, ranch fencing, treated lumber, stain, hardware; online catalogue with prices',
'Quote form asking name, phone, email and which materials; promises a custom quote within four hours. Calculator: '+NC,'high',
'The form fields seen do not ask for length, height or gates, so staff probably need a second contact before they can price.',
'Phone (512) 766-3471','https://www.lbsaustin.com/contactus',
'Your wood fencing page promises a custom quote within four hours, and the form asks which materials the customer wants. I am building a planner that a fence supply store puts on its own site, so the same request arrives with the drawn layout, gate widths and a draft count of pickets, posts and rails. Could I show you one built from items already in your online shop?',
(27,23,18,13,2),'Priced online catalogue makes set-up easy; fast-quote promise; one store',
'https://www.lbsaustin.com/wood-fencing;https://www.lbsaustin.com/contactus;https://www.lbsaustin.com/shop/category/fencing-2',
'Open the form and confirm its fields and the four-hour promise.','')

p('Imperial Fence Supply','https://imperialfencesupply.com/','East Point','GA','Southeast / Midwest','Fence supply yards in GA, TN, IN and AL; does not install','Homeowners and contractors','Vinyl, wood, chain link, aluminum, hardware, gates',
'Quote form: contact details, city, nearest yard, what are you fencing, optional project details. Written quote. Calculator: '+NC,'high',
'The form fields seen have no place for a measured layout except a free-text box.',
'Phone (404) 330-8618 (Georgia)','https://imperialfencesupply.com/get-a-quote',
'Your quote form asks for the nearest yard and what the customer is fencing, with an optional box for project details. I am building a planner for supply yards that lets a homeowner draw the runs and gates, then sends the yard they picked a layout and a draft materials list. Since you supply and do not install, would a clearer request save your counters time?',
(29,22,12,12,8),'Supply only, several states, DIY welcome; larger group so harder to reach the decision maker',
'https://imperialfencesupply.com/get-a-quote;https://imperialfencesupply.com/;https://imperialfencesupply.com/southeastern-fence-company',
'Yard count is unclear in the extracts (five addresses seen, a sixth yard claimed). Do not state a number.','')

p('H&J Fence Supply Company','https://sjfencesupply.com/','South Jersey (street address not seen)','NJ','Northeast','Family-owned vinyl and aluminum fence supplier serving NJ, DE and PA','DIY homeowners and contractors','Vinyl, aluminum, wood, chain link',
'Request-a-quote page with a prompt to upload a layout or material list. Vinyl page and several town pages advertise an Instant Price Tool (cost in about 90 seconds; not seen working). A contractor page lists a fence calculator marked Coming Soon.','medium',
'They advertise a price tool for homeowners, and listed a contractor calculator they had not launched when the page was indexed.',
'Contact form (phone numbers conflict between pages)','https://sjfencesupply.com/contact/',
'Your contractor page lists a fence calculator as coming soon, next to your survey tool. I am building a branded fence planner for supply yards: the customer draws the layout and you receive a materials list from your own vinyl and aluminum lines, not only a price. If the calculator is still on your list, could I show you this before you build one?',
(28,16,16,11,4),'Unlaunched calculator is a clear sign of intent, but an instant price tool is also advertised; contact details unclear',
'https://sjfencesupply.com/contractor-home/;https://sjfencesupply.com/vinyl-fence-supply/;https://sjfencesupply.com/request-a-quote/;https://sjfencesupply.com/smyrna-de/',
'Open the contractor page first. If the calculator is live, the pitch is wrong. Also try the Instant Price Tool and see whose software it is. Two phone numbers seen (856-373-4902 and 856-595-4553). Most pages are about three years old.','sketch;tool')

p('Academy Fence Company','https://www.academyfence.com/','Orange','NJ','Northeast','Fence supplier with online store; also installs','DIY customers and trade in the NJ, NY and PA area','Chain link systems, wood, vinyl, aluminum',
'Get a Quote page that teaches the customer to draw a layout and count footage, terminal posts and gates, then upload the drawing; printable fax quote sheets for chain link and wood. Automatic calculation from the drawing: '+NC,'high',
'The page includes a worked example the customer has to copy by hand: 86 feet, 8 terminals, one 3-foot gate.',
'Phone (973) 674-0600','https://www.academyfence.com/contact',
'Your quote page shows customers how to draw a layout and count total footage, terminal posts and gates, using an 86-foot example. I am building a planner that does that count as the customer draws, then sends you the layout with your own chain link system selected. I would like to run your 86-foot example through it and show you the result.',
(28,20,17,14,3),'Online store, DIY focus, fax sheets still published; the guided quote page narrows the gap',
'https://www.academyfence.com/get-a-quote;https://www.academyfence.com/orderforms;https://www.academyfence.com/storage/categories/pdfs/1757960943_woodfencingfaxquotesheet.pdf;https://www.academyfence.com/contact',
'Use the get-a-quote page to see whether it calculates a price. The email address was masked in the search extract, so none is given.','sketch;pdf')

p('GreenWay Fence & Railing Supply','https://www.greenwayfence.com/','New Holland','PA','Northeast','Vinyl fence and railing maker and supplier','Homeowners and contractors; has a where-to-buy page','Vinyl, aluminum, railing, gates, decking',
'Free quote by phone or online form. A blog post mentions vinyl fence cost estimators, which reads as a staff service. Calculator: '+NC,'medium',
'A maker with its own line and more than one route to the buyer could use one planner on its own site and offer it to resellers.',
'Phone 717-354-8098; sales@greenwayfence.com',NOH,
'You make your own vinyl fence in Lancaster County and take quotes by phone or form from both homeowners and contractors. I am building a planner that a fence supplier puts on its own site: the customer draws the yard, picks one of your styles, and you receive the panel, post and gate count with the request. Could I set up one of your privacy styles as an example?',
(27,21,16,13,5),'In-house product line, DIY and trade, active blog; exact quote process less clear',
'https://www.greenwayfence.com/;https://www.greenwayfence.com/fencing/vinyl-fence;https://www.greenwayfence.com/where-to-buy;https://www.greenwayfence.com/blog/fence-planning/vinyl-fence-costs-are-the-lowest-in-years',
'Follow the estimator link in the blog post and see whether it is a form or a tool.','')

p('Apex Vinyl','https://apexvinyl.com/','Rigby','ID','Mountain West','Vinyl fence supplier; DIY kits shipped nationwide, local installation, dealer programme','DIY homeowners; dealers','Vinyl privacy, ranch rail, pool, wood grain',
'DIY quote questionnaire: fence type, size range or footage, optional hand sketch, photo or PDF up to 10 MB; staff send a custom material list. Calculator: '+NC,'high',
'The DIY quote ends in a list written by staff, and a dealer programme means the same tool could serve resellers.',
'Phone (208) 987-7179; sales@apexvinyl.com','https://apexvinyl.com/apex_contact.html',
'Your DIY quote page accepts a hand sketch or a photo of the yard, and your team builds the material list from it. I am building a planner that lets the customer draw the fence on the page, so the list starts from measured runs and your own panel widths. You also take dealer applications, so could a version your dealers put on their sites be worth a look?',
(24,23,17,14,3),'DIY kits and hand-built lists; also installs locally; dealer route adds reach',
'https://apexvinyl.com/diy-quote;https://apexvinyl.com/request-a-quote;https://apexvinyl.com/fence-guides/how-to-measure-for-your-fence;https://apexvinyl.com/apex_contact.html',
'Older product pages show two other phone numbers. Use the contact page number.','sketch')

p('Fence Specialties','https://fencespecialties.com/','Riverside','CA','California','Fence supply yards, 4 branches (Riverside, Sacramento, San Jose, Oceanside)','Contractors and homeowners; site says same yard price','Wood, vinyl, composite, chain link, concrete, steel, lodge pole, decking',
'Request a quote by property, linear footage and style; a written guide on measuring and estimating; a printable layout planner for one steel product. Calculator: '+NC,'high',
'A page titled as a fence material calculator guide appears to teach the arithmetic without a calculator.',
'Phone (800) 427-0882','https://fencespecialties.com/find-a-branch/',
'Your guide for homeowners explains panel counts, gate deductions and extra concrete, and your wood page asks for the property, footage and style before you quote. I am building a planner that a supply yard puts on its own site and that does those steps from a drawn fence line, then sends the request to the right branch. Would one branch be willing to compare it with a few recent quotes?',
(28,22,11,12,8),'Four yards and DIY pricing; written guide but no tool seen; bigger organisation',
'https://fencespecialties.com/measuring-estimating-fence-materials-homeowners/;https://fencespecialties.com/products/fencing/wood/;https://fencespecialties.com/find-a-branch/',
'Open the calculator guide page: its title says calculator. Riverside address and hours vary between pages.','pdf')

p('Cedar Supply','https://www.cedarsupply.com/','Fort Collins','CO','Mountain West','Independent lumber and fence supply yard','Homeowners and contractors in northern Colorado','Cedar, split rail, chain link, agricultural fencing, lumber',
'Services page offers free estimates and take-offs with a full list of materials, done by staff; split rail page invites customers to come in with measurements. Calculator: '+NC,'medium',
'The free take-off is staff time; online, customers only get a rough per-foot material range.',
'Phone 970-663-2828',NOH,
'You offer free take-offs, and your split rail page invites people to come in with their measurements. I am building a planner that a lumber yard puts on its own site, so the customer draws the runs and gates at home and your staff start from a draft list built from your sizes. Could I set up your split rail and cedar privacy as a test?',
(26,24,17,11,2),'Independent yard, several fence lines, free staff take-offs',
'https://cedarsupply.com/services/index.html;https://www.cedarsupply.com/fencing/split-rail-and-green-dowel/index.html;https://www.cedarsupply.com/fencing/cedar/index.html;https://www.cedarsupply.com/fencing/index.html',
'Address and hours come from a blog post about five years old. An online order option was mentioned; see what it does.','')

p('Cedar Factory Outlet','https://cedarfactoryoutlet.com/','Battle Ground','WA','Pacific Northwest','Independent cedar and fence supply yard','Homeowners, contractors, DIY','Cedar boards, pickets, post and rail; vinyl; chain link; custom gates',
'Free fence or deck package estimates and current cedar prices by contact. Calculator: '+NC,'medium',
'Package estimates are free and appear to be prepared by staff on request.',
'Phone 360-573-2550','https://cedarfactoryoutlet.com/index.php/contact-cfo/',
'Your contact page offers free fence package estimates and current cedar pricing on request. I am building a planner for independent yards that lets the customer draw the fence and send you a layout with a draft package, so you only have to check it and add your price. Could I show you one of your cedar styles worked through?',
(28,23,18,8,2),'Independent yard, DIY and trade, staff-prepared estimates; older site',
'https://cedarfactoryoutlet.com/;https://cedarfactoryoutlet.com/index.php/contact-cfo/;https://cedarfactoryoutlet.com/index.php/fence-styles-2/',
'Some pages are about 900 days old; confirm hours and that estimates are still free.','')

p('Atlantic Fence Supply','https://afsfence.com/','Ashland','VA','Southeast / Mid-Atlantic','Fence supply distributor','Contractors; homeowner sales implied, not stated','Ornamental aluminum (Alumi-Guard), vinyl, wood, chain link, railing, kennels, hardware',
'Customer calls with footage, or faxes or emails a sketch with all measurements and gate locations; staff send a detailed quote. Calculator: '+NC,'medium',
'Fax and email sketches are the stated route to a detailed quote.',
'Phone (804) 798-8011 or 1-888-798-8833; contactus@afsfence.com','https://afsfence.com/contact-us/',
'Your site asks for the footage, or a sketch with all measurements and gate locations by fax or email, before you send a detailed quote. I am building a planner that a fence supplier puts on its own site so that sketch arrives already measured, with a draft count of sections, posts and gates. Would it help your quoting desk if I showed it with one of your in-stock ornamental styles?',
(26,25,17,8,3),'Sketch by fax or email is the clearest gap; site looks old and DIY sales are not confirmed',
'https://afsfence.com/wood-fence/;https://afsfence.com/in-stock-ornamental-fence/;https://afsfence.com/;https://afsfence.com/contact-us/',
'Confirm they sell to homeowners. Do not confuse with Atlantic Fence Supply in Bellingham, MA, a different website. Pages are three to four years old.','sketch')

p('Acme Fence','https://acmefenceokc.com/','Oklahoma City','OK','Texas / South Central','Fence supply warehouse','General public for DIY; contractors','Chain link, posts, gates, security fence and other types',
'Online order form; chain link page asks customers to send a material list through the contact form. Calculator: '+NC,'high',
'The site expects the customer to arrive with a material list, which many DIY buyers cannot write.',
'Phone (405) 232-6255','https://acmefenceokc.com/contact-us/',
'You sell fence supplies to the public, and your chain link page asks people to send in their material list. I am building a planner that a supply house puts on its own site so a homeowner can draw the fence and get that list, in your fabric heights and gauges, ready to send to you. Could I show you a chain link example?',
(26,23,17,11,2),'Public sales stated, single warehouse, material list expected from the customer',
'https://acmefenceokc.com/contact-us/;https://acmefenceokc.com/chain-link-fence-supplier/;https://acmefenceokc.com/fence-post/',
'Chain link has its own counting rules (terminals, top rail, ties). Check the product handles them before pitching.','')

p('General Fence (Explorer Vinyl Fence Supply)','https://explorerfence.com/','Chino','CA','California','Vinyl fence supplier; distribution in Chino, manufacturing address in Columbus, GA','Homeowners, contractors, HOAs; retail or by the pallet','White vinyl privacy panels, posts, rails, caps, gates',
'Homepage offers a free calculator that counts panels, posts and gates (inputs not seen). Quotes by phone or email ask for linear feet, gate count and width, corner and end post count.','high',
'The quote step still asks homeowners to count their own corner and end posts.',
'Phone 678-798-8888; sales@explorerfence.com',NOH,
'Your site has a free calculator for panels, posts and gates, and your San Bernardino page asks buyers for footage, gate widths and corner and end post counts. I am building a planner for fence suppliers that takes those counts from a drawn layout and sends you the drawing with the request. Would seeing the layout save you a call back?',
(26,13,13,13,5),'Short product line and an existing calculator; the gap is the drawing and the request that follows',
'https://explorerfence.com/;https://explorerfence.com/service-areas/san-bernardino/;https://explorerfence.com/about/',
'One caption mentions a South El Monte warehouse. The phone area code is Georgia. Confirm the trading name, and try the calculator first.','tool')

p('Domestic Wholesale Fence','https://www.domesticwholesalefence.com/','Medford','NY','Northeast','Fence materials supplier, not an installer','Homeowners, contractors, landscapers, builders','Vinyl, wood and cedar, aluminum, chain link, railing',
'Call for inventory and a quote. Calculator: '+NC,'high',
'The site routes every quote through a phone call.',
'Phone (631) 846-6493; fenc444@gmail.com','https://www.domesticwholesalefence.com/contact-us',
'Your PVC page asks people to call to check stock and get a quote. I am building a planner that a fence supplier puts on its own site, so a homeowner can draw the yard in the evening and you open the next morning to a request with panels, posts and gates listed. Could I put a few of your PVC styles in and show you?',
(28,22,18,8,2),'Supply only, open to homeowners, phone quoting, small independent',
'https://www.domesticwholesalefence.com/;https://www.domesticwholesalefence.com/products/pvc-vinyl;https://www.domesticwholesalefence.com/contact-us',
'The contact page may have a form that the search did not show.','')

p('Shiloh Fence & Gate Supply','https://www.shilohfencesupply.com/','Springdale','AR','Texas / South Central','Fence and gate supply, wholesale and retail','DIY and professional installers','Chain link, wood, vinyl, ornamental, gate automation',
'Request-a-quote form with staff follow-up. Calculator: '+NC,'high',
'A general quote form is the only online route seen.',
'Phone 479-435-4414; sales@shilohfencesupply.com','https://www.shilohfencesupply.com/contact',
'You sell wholesale and retail across northwest Arkansas and northeast Oklahoma, and quotes start with a form that your team follows up. I am building a planner that a fence supply business puts on its own site, so the form arrives with a drawn layout, gate openings and a draft list from your stock. Would you be open to a short look at it?',
(25,22,18,10,2),'Independent, wholesale and retail, form-only quoting',
'https://www.shilohfencesupply.com/request-a-quote;https://www.shilohfencesupply.com/contact;https://www.shilohfencesupply.com/ornamental-fencing',
'See what the quote form asks for.','')

p("Augie's Fence Supply",'https://augiesfencesupply.com/','San Tan Valley','AZ','Southwest','Wholesale vinyl and iron fence supplier','Homeowners, contractors, builders, property managers','Vinyl (Duramax drawings on site), iron, chain link, wood; online product pages by post type',
'On-page vinyl calculator: customer enters total footage plus end, corner, tee and gate counts, and it fills in sections, line posts and caps. Staff also work from a plat map or rough sketch.','high',
'The calculator needs the buyer to count ends, corners and tees first; a drawn layout would supply those.',
'Phone (480) 665-0741',NOH,
'Your vinyl page has a calculator that fills in sections, line posts and caps once the buyer enters footage and counts the ends, corners and tees. I am building a planner that starts one step earlier: the customer draws the fence and those counts come from the drawing. Do buyers often get the corner and tee counts wrong today?',
(25,12,18,13,1),'Already invested in a calculator and an itemised catalogue; the gap is only the drawing step',
'https://augiesfencesupply.com/privacy-vinyl-style/;https://augiesfencesupply.com/;https://augiesfencesupply.com/2-rail-vinyl-style/;https://augiesfencesupply.com/iron/;https://augiesfencesupply.com/product/5x5x84-end-post-4/',
'Use their calculator before writing. Do not say they have no tool.','sketch;tool')

p('Guier Fence Co.','https://guierfence.com/','Blue Springs','MO','Midwest','Fence installer with a retail supply store','DIY homeowners (store pickup or delivery); installation customers','Wood, vinyl, metal, chain link; posts, panels, hardware, gate kits',
'Contact form asks for location, order type, material and estimated footage. Calculator: '+NC,'high',
'The form asks for one estimated footage number, which is not enough to build a DIY order.',
'Phone (816) 229-2047','https://guierfence.com/contact/',
'You run a retail store for DIY fence materials in Blue Springs as well as your installation work, and your form asks for the material and an estimated footage. I am building a planner that a fence store puts on its own site, so a DIY customer can draw the fence and send you the runs, gates and a draft list. Could it save your store staff some counting?',
(23,22,16,11,2),'Real DIY store, one site; installation is the main business',
'https://guierfence.com/diy/;https://guierfence.com/contact/;https://guierfence.com/',
'Confirm the DIY store is still open and its hours.','')

p('Wholesale Fence of Long Island','https://wholesalefenceofli.com/','Ronkonkoma','NY','Northeast','Fence material distribution warehouse, open to the public','Individuals and contractors','PVC, estate/aluminum, cedar and other wood, chain link',
'Phone and counter; vinyl page asks customers to send a material list ahead for pickup or delivery. Calculator: '+NC,'medium',
'Asks for a finished material list from people who may never have made one.',
'Phone 631-615-4700 or 1-855-LI-FENCE',NOH,
'Your vinyl page suggests sending a material list ahead so the order is ready for pickup in Ronkonkoma. I am building a planner that a fence warehouse puts on its own site, so a homeowner can draw the yard and send you that list without knowing post types. Would you like to see it with your PVC panels?',
(27,22,17,6,2),'Open to the public, independent, needs a customer-made list; small, thin site',
'https://wholesalefenceofli.com/;https://wholesalefenceofli.com/vinyl;https://wholesalefenceofli.com/wood',
'Page dates are unknown. Call to confirm it is trading.','')

p('Capital Lumber','https://capitallumber.co/','Boise','ID','Mountain West','Independent lumber yard','Homeowners and contractors','Cedar and Sugi pickets, 4x4 cedar posts, 2x4 rails, concrete, fasteners',
'Material estimator on the fencing page: enter linear feet, post spacing, rails and picket type; returns posts, pickets, rails, concrete, brackets and screws. It warns that gates and corners may change the result. Yard also accepts lists or plans.','high',
'The estimator works from one length, and its own note says gates and corners can change the count.',
'Phone (208) 470-7888','https://capitallumber.co/contact',
'Your fencing page has an estimator for posts, pickets, rails and concrete from a total length, with a note that gates and corners may change the numbers. I am building a planner for lumber yards where the customer draws the runs, corners and gates, so those are counted too, and the list goes to your counter as a request. Could I run the same backyard through both and send you the comparison?',
(22,13,15,14,1),'Already built an estimator, so sees the need; the gap is corners, gates and the request; one yard',
'https://capitallumber.co/blog/cedar-fence-planning-treasure-valley;https://www.capitallumber.co/products/fencing;https://capitallumber.co/contact',
'Several unrelated lumber firms use the Capital name. This is the Boise yard on W State St. Use the estimator before writing.','tool')

p('Red Star Fence','https://redstarfence.com/','Las Vegas','NV','Southwest','Fence company with material sales counter','DIY customers for materials; installation customers','Chain link, pipe, fittings, T posts, ornamental iron panels',
'Email a diagram for a free quote; staff build the fence on paper and give a complete material list free, with instructions. Calculator: '+NC,'medium',
'The free service is exactly the job a planner does, done by hand.',
'Phone 702-733-7827; estimate@redstarfence.com','https://redstarfence.com/contact-us/',
'Your material sales page offers to build a customer\'s fence on paper and hand over a complete material list free. I am building a planner that does the first draft of that on your own site: the customer draws the diagram and you check the list before it goes out. Could I run one of your typical chain link jobs through it for you to mark up?',
(22,25,17,7,2),'Closest match to the manual service; site is old and materials are a side line',
'https://redstarfence.com/material-sales/;https://redstarfence.com/;https://redstarfence.com/contact-us/',
'The material sales page is about 13 years old in the index. Confirm the service still exists before mentioning it.','sketch')

p('PVC Fence Supply','https://pvcfencesupply.com/','Riviera Beach','FL','Southeast','Vinyl fence supplier serving South Florida','Contractors and DIY','Vinyl privacy, semi-privacy, wood grain; composite and aluminum',
'Free quote by phone or form; staff work from blueprints, surveys or sketches. Calculator: '+NC,'medium',
'Staff choose style, layout and materials from whatever drawing the customer has.',
'Phone (561) 249-3937',NOH,
'One of your city pages says your staff can work from blueprints, surveys or sketches to settle layout and materials. I am building a planner that a fence supplier puts on its own site, so the customer turns the survey into measured runs and gates before the request reaches you. Could I show you a South Florida lot with one of your privacy styles?',
(24,22,14,10,3),'DIY and trade, sketch-based quoting; contact details conflict and many pages are templated',
'https://pvcfencesupply.com/;https://landing.pvcfencesupply.com/;https://pvcfencesupply.com/wood-grain-vinyl-pvc-fence/fort-lauderdale/',
'Three addresses and two phone numbers seen. Confirm the current one.','sketch')

p('Hulme Fence','https://hulmefence.com/','Methuen','MA','Northeast','Wholesale distributor and installer with a DIY section','DIY customers, contractors, installation customers','Vinyl, aluminum, chain link, wood, decking',
'Online contact form or phone; DIY customers get guidance, brochures and pickup or delivery. Calculator: '+NC,'high',
'The DIY page offers guidance by contact; no planning step seen online.',
'Phone (978) 258-3915; office@hulmefence.com','https://hulmefence.com/contact/',
'Your DIY page offers product guidance, brochures and pickup from Methuen, and quotes start with a form or a call. I am building a planner that a fence distributor puts on its own site, so a DIY customer can draw the fence and send you a layout with a draft list. Would it be useful for the DIY side of your business?',
(22,22,16,11,2),'DIY and wholesale pages, independent; installation is a large part of the site',
'https://hulmefence.com/fences/diy/;https://hulmefence.com/fences/wholesale/;https://hulmefence.com/fences/residential-fencing/',
'Look for an instant-quote page: several similar installer sites have one.','')

p("Rick's Custom Fencing & Decking",'https://www.ricksfencing.com/','Hillsboro and 5 other locations','OR/WA','Pacific Northwest','Regional fence and deck company, 6 locations in OR and WA','DIY homeowners (material-only packages) and installation customers','Cedar, vinyl, aluminum and other fence, decking, patio covers',
'Get a quote for materials only button; bring in measurements for a material package; downloadable DIY instructions. An address ending in fence-calculator shows a page titled Material Only Packages. Calculator: '+NC,'medium',
'Their web address still says fence calculator, but the page indexed there is about material-only packages.',
'Location phone numbers conflict; use the location page','https://www.ricksfencing.com/find-a-location/',
'You sell material-only packages at your store locations, and your promotions page asks people to bring in measurements so your staff can build the package. I am building a planner that goes on a fence company\'s own site, so the customer draws the fence and picks a cedar style, and the right location receives the draft package. Who looks after material-only sales?',
(24,19,8,13,9),'Several locations and real DIY material sales; larger company, may have or have had a calculator',
'https://www.ricksfencing.com/fences/;http://www.ricksfencing.com/fence-calculator;https://www.ricksfencing.com/promotions-offers/;https://www.ricksfencing.com/find-a-location/',
'Open the fence-calculator address first. Head office city was not confirmed: Hillsboro is one of six listed locations.','')

p('Alabama Fence Wholesale','https://www.alfencewholesale.us/','Phenix City','AL','Southeast','Fence wholesaler','Contractors and homeowners in Columbus, GA and east Alabama','Galvanized chain link, ornamental, vinyl, fittings',
'Get a Quote section on the homepage; pickup when ready. Calculator: '+NC,'medium',
'A simple quote box is the only online step seen.',
'Phone (334) 560-1444',NOH,
'You offer wholesale rates to homeowners as well as contractors around Columbus and east Alabama, and quotes start from the box on your homepage. I am building a planner that a fence wholesaler puts on its own site, so a homeowner can draw the fence and you get the footage, gates and a draft parts list. Could I show you a chain link example?',
(27,20,18,7,1),'Small independent, homeowners welcome; two-page site suggests little web spend',
'https://www.alfencewholesale.us/;https://www.alfencewholesale.us/products',
'The email printed on the site is spelled differently from its domain, so it is left out here. Phone first.','')

p('R&M Fence','https://www.randmfence.com/','Walton','KY','Midwest','Fence installer that also sells materials','DIY homeowners and contractors in KY, IN and Greater Cincinnati','Aluminum, vinyl, chain link, wood',
'Request form asks fence type, lineal footage, height and gate types; materials page offers help with quantities. Calculator: '+NC,'high',
'Materials buyers and installation buyers appear to share one estimate form.',
'Phone 859-485-9198','https://www.randmfence.com/free-estimate/',
'Your materials page says you help DIY homeowners choose products and quantities, with pickup or delivery from Walton. I am building a planner that goes on a fence company\'s own site, so a materials buyer can draw the fence and send you runs, gates and a draft list. Would that help on the materials side?',
(22,21,17,10,2),'Clear DIY materials page, independent; installation comes first',
'https://www.randmfence.com/materials/;https://www.randmfence.com/free-estimate/;https://www.randmfence.com/',
'See whether materials buyers have a separate form.','')

p('Estherlee Fence Co.','https://estherlee.info/','North Lima','OH','Midwest','Fence company with a DIY store','DIY installers; residential and commercial installation in OH, PA, WV','Chain link, ornamental, vinyl, custom wood, gate operators',
'DIY page: itemised material list, or email, fax or bring in a job sketch. Calculator: '+NC,'high',
'Fax and walk-in sketches are still a stated way to order.',
'Phone (330) 549-9863 (from BBB and BuildZoom listings)',NOH,
'Your DIY page invites people to email, fax or bring in a job sketch. I am building a planner that a fence store puts on its own site so that sketch is drawn on screen, with lengths and gates marked and a draft material list attached. Could I show you one of your vinyl or chain link jobs done that way?',
(21,25,16,7,2),'Sketch by fax or in person; DIY is part of a wider installation business; plain site',
'https://estherlee.info/diy;https://estherlee.info/;https://www.bbb.org/us/oh/north-lima/profile/fence-contractors/estherlee-fence-co-inc-0432-1309',
'Some directories list (888) 549-9863. Confirm the phone on the website.','sketch')

p('Area Wide Fencing & Deck Supplies','https://areawidefencing.com/','Warsaw','IN','Midwest','Fence installer and wholesale supply yard','DIY homeowners, contractors, builders in northern Indiana','Vinyl and chain link for pickup; aluminum pool panels; steel posts; railing',
'Request a quote form, reply within one business day; call ahead for stock. Calculator: '+NC,'medium',
'Stock checks and quotes both need a call or a reply.',
'Phone (574) 388-0115','https://areawidefencing.com/contact/',
'Your wholesale page keeps vinyl and chain link for pickup in Warsaw and asks people to call ahead about specific items. I am building a planner that a fence yard puts on its own site, so the call starts with a drawn layout and a draft list from what you stock. Could I show you a vinyl privacy example?',
(22,20,18,10,1),'Open to DIY, small and independent; installs too',
'https://areawidefencing.com/wholesale/;https://areawidefencing.com/contact/;https://areawidefencing.com/',
'Hours differ between pages. A demo copy of this site exists on another address, so the site may have just been rebuilt.','')

p('AFSCO Fence Supply Company','https://afsco-fence.com/','Latham','NY','Northeast','Fence supplier and installer with several showrooms (Latham, Queensbury, Saratoga Springs, Plattsburgh)','DIY homeowners, contractors, installation customers','Wood, vinyl, chain link, ornamental and commercial fence',
'Contractor and DIY page has a Material Order Form with pickup or delivery and a free-text project description. A residential page advertises a free instant estimate button; what it opens was not seen.','medium',
'The DIY route is a text box, separate from the instant estimate offered to installation customers.',
'Phone 518-783-0395 (Latham)','https://afsco-fence.com/contact-afsco-fence/',
'Your contractor and DIY page has a material order form with a box to describe the project. I am building a planner that a fence supplier puts on its own site, so a DIY order arrives as a drawn layout with a draft list of posts, sections and gates. Could I show you how it would sit beside the estimate button you already have?',
(25,14,14,11,6),'Several showrooms and a real DIY page; probably already has an estimate tool for installs',
'https://afsco-fence.com/contractor-sales-diy/;https://afsco-fence.com/get-a-free-residential-fence-estimate/;https://afsco-fence.com/visit-a-showroom/',
'Click the instant estimate button first and see what it does. Showroom count differs between sources (three or four).','tool')

p('Schmidt Fencing','https://schmidtfencing.com/','Louisville','KY','Midwest','Fence installer that sells materials','DIY and contractors in Louisville and southern Indiana','Wood, aluminum, vinyl, chain link; names brands such as Barrette',
'Phone, email or contact form; quote follows a discussion of the project. Calculator: '+NC,'medium',
'Materials quotes need a conversation first.',
'Phone 502-873-8365 (from a service-area page)',NOH,
'Your material sales page asks DIY customers to contact you about the project before you quote materials. I am building a planner that goes on a fence company\'s own site, so that first message includes the drawn fence, gates and a draft list. Would it be worth a look for the materials side of your business?',
(20,21,16,10,1),'Separate materials page, independent; mainly an installer',
'https://schmidtfencing.com/fences/material-sales/;https://schmidtfencing.com/;https://www.schmidtfencing.com/radcliff-kyfencecontractor',
'Phone was seen on one page only. Look for an instant-quote page.','')

p('Danielle Fence & Outdoor Living','https://daniellefence.com/','Mulberry','FL','Southeast','Fence manufacturer, retailer and installer','Homeowners (material-only pickup specials and installs)','Vinyl, wood, aluminum, composite, simulated stone',
'Estimate form: fence type, product, linear footage, style, height, gates, removal; suggests attaching a survey and photos. Calculator: '+NC,'high',
'Material-only specials are priced online, but the estimate form is written for installation.',
'Phone (863) 425-3182','https://daniellefence.com/request-a-quote/',
'Your specials page prices material-only panels for pickup, while the estimate form asks about installation and removal. I am building a planner that a fence maker puts on its own site, so a pickup customer can draw the yard and see how many of your panels, posts and gates it takes. Is materials-only a part of the business you want to grow?',
(21,19,12,12,4),'Maker with DIY specials; detailed form already; installation leads the site',
'https://daniellefence.com/specials/;https://www.daniellefence.com/request-fences-and-gates-estimate/;https://daniellefence.com/request-a-quote/',
'Phone comes from third-party listings and the company\'s social account. Specials change; do not quote a price.','sketch')

p('Butte Fence','https://www.buttefence.com/','Meridian','ID','Mountain West','Fence installer and stocking dealer (Meridian, Kimberly)','DIY homeowners (pickup) and installation customers','Vinyl, ornamental iron, wood, aluminum, chain link, concrete stone',
'Free estimate through contact page; a cost article with a quick estimator that multiplies length by low and high per-foot figures. Materials calculator: '+NC,'medium',
'The estimator seen gives a price range, not a list of parts.',
'Contact form (phone not seen in search)',NOH,
'You sell materials to do-it-yourselfers for pickup, and your cost article gives a per-foot range for a given length. I am building a planner that goes on a fence dealer\'s own site and turns a drawn fence into a parts list from the dealer\'s stock. Would that help your pickup customers?',
(21,17,13,13,4),'Large stocking dealer with active content; installs first; some estimating content exists',
'https://www.buttefence.com/faq/;https://www.buttefence.com/fence-cost-rupert-burley-idaho/;https://www.buttefence.com/installation-tips/',
'Pages disagree on whether materials are delivered; the FAQ says not at present.','tool')

p('National Fence Supply','https://nationalfencesupplyinc.com/','Morris','IL','Midwest','Wholesale fence distributor','Wholesale; homeowner sales not stated','PVC, wood including cedar, chain link, aluminum',
'Phone and showroom only in search. Quote form and calculator: '+NC,'medium',
'Little online beyond product pages, so contractors probably call for counts.',
'Phone (815) 200-4555',NOH,
'You distribute PVC, wood, chain link and aluminum from Morris. I am building a planner that a fence distributor puts on its own site: a contractor or homeowner draws the layout and you receive a request with a draft list from your lines. Do you take enough small orders for that to be useful?',
(21,20,17,6,3),'Independent distributor with four product lines; thin site; DIY sales unknown',
'https://nationalfencesupplyinc.com/;https://nationalfencesupplyinc.com/aluminum',
'Confirm they sell to small contractors or the public.','')

p('San Diego Fence Company','https://www.sandiegofence.com/','Santee','CA','California','Fence installer with supply yard','Do-it-yourselfers and contractors','Chain link, wood, vinyl, iron; Trex partner; site delivery',
'Get a Quote button and free phone estimates. Calculator: '+NC,'medium',
'DIY supply is offered, but the quote route seen is the general one.',
'Phone 1-877-733-3623; sdfence@sandiegofence.com',NOH,
'You supply fence materials to do-it-yourselfers as well as contractors, and can drop them at the job site. I am building a planner that goes on a fence company\'s own site, so a DIY customer draws the fence and you get the layout with a draft list to price. Would it help with materials orders?',
(21,20,15,9,1),'States DIY supply; one site; installation first',
'https://www.sandiegofence.com/fencing-material;https://www.sandiegofence.com/fence-supply-san-diego;https://www.sandiegofence.com/',
'See what the Get a Quote button opens.','')

p('Binford Supply','https://binfordsupply.com/','Dallas area (HQ city not confirmed)','TX','Texas / South Central','Regional fence distributor and manufacturer; branches listed in TX, OK, CO and AR','Mainly fence contractors','Wood, chain link, vinyl, ornamental, access controls, pipe and tube',
'Request a Quote form: product line, nearest location, whether you have an account. Calculator: '+NC,'medium',
'A distributor could offer the planner to its contractor customers, but that is a bigger sale.',
'Phone 844-424-6367 (844-4-BINFORD)','https://binfordsupply.com/contact-us/',
'Your quote form asks for the product line, the nearest branch and whether the customer has an account. I am building a planner that a distributor puts on its own site, so small contractors can draw a job and send the branch a measured layout with a draft list. Would one branch be interested in testing it with a few account customers?',
(18,21,6,11,10),'Most branches on this list but contractor-led and hard to reach a decision maker',
'https://binfordsupply.com/quote/;https://binfordsupply.com/contact-us/locations/;https://binfordsupply.com/texas-fence-supply/',
'Branch pages are five to six years old. Do not state a branch count.','')

p('Westside Fence Company','https://www.westsidefence.com/','Gretna','LA','Southeast / Gulf','Fence installer with supply open to the public','DIY homeowners and contractors','Chain link, cedar, ornamental steel and aluminum, vinyl, posts and tubing',
'Get a Quote page has an instant tool: enter address, draw the fence, choose a style, get an estimate. Materials-only requests go through a separate form, and the supply page offers to price a sketch.','medium',
'The drawing tool serves installation. DIY materials buyers still go through a form or sketch.',
'Phone 504-392-1292; info@westsidefence.com','https://www.westsidefence.com/contact-us/',
'Your instant quote lets a homeowner draw the fence for an installed estimate, while materials-only buyers use a separate request form. I am building a planner aimed at that second group: it returns a parts list from the yard\'s own stock instead of an installed price. Do you get enough materials-only requests for that to matter?',
(25,12,16,9,2),'Sells to the public and has a materials form, but already pays for or uses a draw tool',
'https://www.westsidefence.com/get-a-quote/;https://www.westsidefence.com/contact-us/request-a-materials-quote/;https://www.westsidefence.com/fence-supply/',
'Pages are over two years old. Use the instant tool and note the vendor name; it was not visible in search.','sketch;tool')


# ---- ownership corrections, 2026-12-24 ----
FSG={'Fence & Deck Supply','Cedar Supply','Fence Supply Inc.','Atlantic Fence Supply','Binford Supply'}
assert FSG<={r['name'] for r in R}
R=[r for r in R if r['name'] not in FSG]
D={r['name']:r for r in R}
def u(n,**k):
    r=D[n]
    for a,b in k.items():
        if a=='addchk': r['chk']=(r['chk']+' '+b).strip()
        elif a=='addsrc': r['src']+=';'+b
        else:
            assert a in r,a; r[a]=b
u('H&J Fence Supply Company',web='https://hjfencesupply.com/',city='Paulsboro',
 tool='Vinyl page advertises an Instant Price Tool: project cost in 90 seconds or less, and a link to 3 or more contractors (advert seen, tool not seen working). Quote page prompts for a layout or material list upload. An older site on another address, sjfencesupply.com, listed a contractor fence calculator marked Coming Soon; the newer contractor page did not show it in search.',
 opp='The price tool reads as an installed-project estimate that hands the buyer to contractors. No materials list for a DIY buyer was seen.',
 chan='Phone 856-595-4553; orders@sjfencesupply.com',curl='https://hjfencesupply.com/contact/',
 pitch='Your vinyl page offers a price tool that gives a project cost in about 90 seconds and connects people with contractors. I am building a planner for fence suppliers aimed at the buyer who wants materials only: they draw the layout, and you receive a parts list from your own vinyl and aluminum lines. Do you get enough DIY buyers for that to be useful?',
 sc=(28,15,17,12,4),why='Has invested in a price tool and once listed a calculator as coming soon; addresses and web domains conflict',
 chk='Two web addresses appear to belong to this business (same phone and email). Contact page shows 195 Borelli Blvd, Paulsboro; other listings show Woodbury Heights. Try the Instant Price Tool and note whose software it is.',
 addsrc='https://hjfencesupply.com/contact/;https://hjfencesupply.com/vinyl-fence-supply/;https://hjfencesupply.com/contractor/')
u("Rick's Custom Fencing & Decking",city='Hillsboro',st='OR',typ='Regional fence and deck company, 6 locations listed in OR and WA; private-equity investment reported in 2025',
 sc=(24,19,5,13,9),why='Several locations and real DIY material sales; investor-backed, so a slower and more formal sale',
 chk='Open the fence-calculator address first. Third-party reports say Tenex Capital Management invested in 2025 and that there are five branches; the site lists six locations. Do not state a number.',
 addsrc='https://www.privateequityinternational.com/tenex-invests-in-ricks-custom-fencing-decking/')
u('Fence Supply Center',sc=(27,25,18,11,2),why='DIY welcome, photo-of-a-sketch quote process; may be linked to an installer at the same address',
 chk='Suite is C on most pages and B in the privacy policy. An installer, A G Vinyl Fencing, is listed at Suite B of the same building; a link is possible but not confirmed. Do not call them independent.',
 addsrc='https://agvinylfencing.com/')
u('AVO Fence & Supply',addchk='The company says it is locally owned; PitchBook lists a parent called AVO Acquisition. Do not mention ownership.')
u('Shiloh Fence & Gate Supply',addchk='BBB shows an installer, Modern Fence of NWA, as a related business, so do not describe them as supply only.',addsrc='https://www.bbb.org/us/ar/springdale/profile/fence-sales/shiloh-fence-gate-supply-0935-90408873')
u('GreenWay Fence & Railing Supply',addchk='One data site lists a 2024 sale of the company; its figures contradict each other and nothing else supports it.')
u('San Diego Fence Company',tool='Get a Quote page leads to a call from a specialist and then a quote; free phone estimates. Calculator: '+NC,
 opp='A DIY materials buyer has to wait for a call before getting a price.',chk='Look at the Get a Quote page before writing.',addsrc='https://www.sandiegofence.com/quote')
u('PVC Fence Supply',addchk='One city page advertises an instant free quote; no tool was described. Open the estimate page and check.',curl='https://pvcfencesupply.com/get-an-estimate/',addsrc='https://pvcfencesupply.com/get-an-estimate/')
u('Danielle Fence & Outdoor Living',addchk='BBB lists new ownership dated September 2023.')
u('Imperial Fence Supply',addchk='Owner-run according to directories; no parent company found.')
for r in R:
    r['reg']={'Texas':'South Central','Texas / South Central':'South Central'}.get(r['reg'],'Southeast' if r['reg'].startswith('Southeast') else r['reg'])
for r in R: r['score']=sum(r['sc'])
R.sort(key=lambda r:(-r['score'],r['name']))
cols='rank business_name website city state region business_type sells_to fence_materials_seen existing_estimating_functionality observation_confidence specific_observed_opportunity contact_channel contact_page_url suggested_pitch priority_score score_reason source_urls how_read check_before_sending'.split()
with open(OUT,'w',newline='',encoding='utf-8') as f:
    w=csv.writer(f,quoting=csv.QUOTE_ALL); w.writerow(cols)
    for i,r in enumerate(R,1):
        a=r['sc']
        w.writerow([i,r['name'],r['web'],r['city'],r['st'],r['reg'],r['typ'],r['sells'],r['mats'],r['tool'],r['conf'],r['opp'],r['chan'],r['curl'],r['pitch'],r['score'],
          f"{r['why']}. Fit {a[0]}/30, gap {a[1]}/25, reach {a[2]}/20, web {a[3]}/15, volume {a[4]}/10",r['src'],'[search] [vendor] company pages seen as search extracts on 2026-12-24; not opened',r['chk']])
if __name__=='__main__':
    print(len(R))
    for i,r in enumerate(R,1): print(i,r['score'],r['name'],r['st'],r['flags'])
    for k in('sketch','pdf','tool'): x=[r['name'] for r in R if k in r['flags'].split(';')]; print(k,len(x),x)
    print(collections.Counter(r['reg'] for r in R)); print(collections.Counter(r['conf'] for r in R)); print(len({r['st'] for r in R}))
    print([ (r['name'],len(r['pitch'].split('. '))) for r in R if len(r['pitch'].split('. '))>3])
