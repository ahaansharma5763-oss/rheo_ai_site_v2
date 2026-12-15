// News sites too unreliable to quote in a buyer report (15 Dec 2026, Ahaan: "Yes, block them").
// Data: the Iffy Index of Unreliable Sources by Barrett Golding, https://iffy.news/index/ , version 2.1.2, CC BY 4.0, read
// 15 Dec 2026. Kept here: sites rated Low or Very Low on factual reporting, sites on Wikipedia's fake-news lists, and sites
// Wikipedia both warns about and deprecates; plus pravda.ru, the parent of the listed pravdareport.com.
// NOT used: the index's "Mixed" sites. They include Gulf News, Arab News, Al Arabiya, the Economic Times and BusinessDay,
// the main business press in markets we serve. Do not paste the full index in.

// Skipped by the search itself, so better results take their place. Short on purpose: the search tool refuses long lists.
export const SKIP = ['dailymail.co.uk', 'jw.org', 'rumble.com', 'ria.ru', 'lenta.ru', 'rt.com', '4chan.org', 'gbnews.com', 'dagospia.com', 'breitbart.com', 'newsmax.com', 'zerohedge.com', 'theepochtimes.com', 'newsbreak.com', 'gotquestions.org', 'thegatewaypundit.com', 'bitchute.com', 'cgtn.com', 'patriots.win', 'infowars.com', 'gaia.com', 'pjmedia.com', 'godlikeproductions.com', 'kiwifarms.net', 'beforeitsnews.com', 'thefederalist.com', 'mercola.com', 'draxe.com', 'republicworld.com', 'banned.video', 'focusonthefamily.com', 'friatider.se', 'prageru.com', 'lifesitenews.com', 'brighteon.com', 'oann.com', 'americanthinker.com', 'gettr.com', 'kcreporter.com', 'wnd.com', 'swarajyamag.com', 'goop.com', 'unz.com', 'ninefornews.nl', 'halturnerradioshow.com', 'naturalnews.com', 'globaltimes.cn', 'donaldjtrump.com', 'santeplusmag.com', 'vidmax.com', 'theconservativetreehouse.com', 'moonofalabama.org', 'x22report.com', 'thealternativedaily.com', 'coasttocoastam.com', 'lewrockwell.com', 'dailysceptic.org', 'dailystormer.in', '100percentfedup.com', 'bestnewshere.com', 'pravdareport.com', 'pravda.ru', 'sputniknews.com', 'newsblaze.com', 'visiontimes.com']

const SITES = new Set(`
100percentfedup.com 10news.one 12minutos.com 2020conservative.com 2020electioncenter.com 24jours.com 4chan.org 79days.news 911truth.org aapsonline.org
aattp.org abcbusinessnews.com abovetopsecret.com abqtimes.com acallforanuprising.com acpeds.org actionnews3.com activistpost.com adamscountytimes.com
adflegal.org afa.net aflegal.org afn.net aim4truth.org akronreporter.com albanystandard.com allnewspipeline.com alohastatenews.com alphanews.org
alphanewsmn.com altermedzentrum.com alternativenews.com althealthworks.com altleft.news altrighttv.com americanactionnews.com
americancatholictribune.com americanconservativemovement.com americanfreepress.net americangulag.org americanjournalreview.com
americanlibertyemail.com americanlookout.com americanpartisan.org americanpatriotdaily.com americanpeopledaily.com americanpharmacynews.com
americanpolicy.org americanprinciplesproject.org americansecuritynews.com americansfortruth.com americanthinker.com americantruthtoday.com
americaoutloud.com americasfreedomfighters.com americasfrontlinedoctors.org americasnewssource.com amestoday.com amg-news.com amoskeagtimes.com
amren.com amtvmedia.com ancient-code.com andersonreporter.com anews-24.com annarbortimes.com annearundeltoday.com anokatimes.com anonhq.com
anonymouswire.com antelopevalleytoday.com anyavien.com arizonaindependent.com arizonasuntimes.com ashevillereporter.com askingangels.com
assassinationscience.com athensreporter.com atlanticcotimes.com atlstandard.com auburntimes.com augustarichmondherald.com australiannationalreview.com
australiaoneparty.com avoiceformen.com awarenessact.com azcatholictribune.com baldwintimes.com baltimorecitywire.com banned.video barenakedislam.com
batonrougereporter.com battlecreektimes.com baystatenews.com bb4sp.com beachbroadcastnews.com beantowntimes.com beaverstatenews.com beckernews.com
beforeitsnews.com bentontimes.com bestnewshere.com biggovernment.news bigislandtimes.com bigleaguepolitics.com bigskytimes.com billionbibles.org
biodefense.com bipartisanreport.com bitchute.com blackeyepolitics.com blackgenocide.org blckbx.tv blingnews.com bloomingtonleader.com
bluegrasstimes.com bluntforcetruth.com bonsens.info borderlandalternativemedia.com boulderleader.com bowlinggreentoday.com brandnewtube.com
bransontimes.com breaking911.com breakingchristiannews.com breakingfirst.com breakingnews247.net breitbart.com brevardsun.com bridgeporttimes.com
brighteon.com bristolreporter.com britainfirst.org buckeyereporter.com buckscountystandard.com buffalochronicle.com buffaloledger.com bugout.news
burlingtonreporter.com burlingtonreview.com butlercountytoday.com cabarrustoday.com californiacollapse.news campusinsanity.com canadafreepress.com
cancer.news cantonreporter.com cap-news.com capecodledger.com capitaldistricttimes.com carbondalereporter.com cardinalpine.com carm.org cdc.news
cedarrapidstoday.com cei.org censored.news censorship.news centennialstatenews.com centralbrowardnews.com centralcoloradonews.com
centralfloridapost.com centralgeorgianews.com centraliowatimes.com centralmissourinews.com centralmontanatimes.com centralndnews.com
centraloctimes.com centralohiotoday.com centraloregontimes.com centralpatimes.com centralstlnews.com cfact.org cgtn.com chambanasun.com
chapelhillreview.com chicagocitywire.com chicotimes.com childrenshealthdefense.org childrenshealthdefense.org/defender chlorellafactor.com
christianaction.org christianscience.com christiansfortruth.com cincyreporter.com cityworldnews.com clarionproject.org clashdaily.com claycotimes.com
clayreporter.com clermonttimes.com clevelandreporter.com climate.news climatechangedispatch.com climatedepot.com climatesciencenews.com climatism.blog
cloverchronicle.com cnnsofake.news cnsnews.com coachellatoday.com coastalganews.com coasttocoastam.com cobbnewsga.com cobbreporter.com
coconinonews.com collapse.news collective-evolution.com columbusstandard.com concernedwomen.org concordledger.com conservative-headlines.org
conservativeammo.com conservativebeaver.com conservativedailypost.com conservativefiringline.com conservativefreepress.com conservativeglobe.com
conservativeplaylist.com conservativepost.com conservativerevival.com conspiracydailyupdate.com conspiracyplanet.com constitutionstatenews.com
consumerwellness.org coppercourier.com corbettreport.com cornhuskerstatenews.com corona-transition.org cosmicintelligenceagency.com counterthink.com
covid19criticalcare.com creation.com creationwiki.org crev.info csglobe.com culturewars.com curiousmindmagazine.com currentsciencedaily.com
cyberwar.news dagospia.com dailybuzzlive.com dailycitizen.focusonthefamily.com dailyexpose.co.uk dailyheadlines.net dailyhealthpost.com
dailyinsidernews.com dailymail.co.uk dailyoccupation.com dailypoliticalnewswire.com dailysceptic.org dailystormer.in dailystormer.su dailysurge.com
dakotatimes.com darkjournalist.com dartmouthtimes.com dataasylum.com davidharrisjr.com davidicke.com daytonreporter.com dcclothesline.com
dcdirtylaundry.com dcgazette.com dcweekly.org de.rt.com debunkingskeptics.com decaturtimes.com deepstatejournal.com defconnews.com
defendingtherepublic.org defiantamerica.com dekalbganews.com dekalbtimes.com delawarevalleysun.com delcoreview.com denvercitywire.com
deplorablekel.com desmoinessun.com diamondandsilkinc.com digifection.com disclose.tv discoveries.news discoverthenetworks.org discovery.org
dissident-mag.com distributednews.com djhjmedia.com doctors4covidethics.org donaldjtrump.com downeasttimes.com downrivertoday.com draxe.com
drnorthrup.com drugcartels.news dubuquetimes.com dupagepolicyjournal.com durhamreporter.com duvaltimes.com eaglevalleytimes.com earthpulse.com
eastalamedanews.com eastarapahoenews.com eastarizonanews.com eastcentralreporter.com eastclevelandnews.com eastcontracostanews.com
easternwaynetoday.com easthillsboroughnews.com easthudvalleynews.com eastindynews.com eastkentuckytimes.com eastlakenormannews.com
eastlittlerocktimes.com eastlouisvillenews.com eastmichigannews.com eastnewmexiconews.com eastoregonnews.com eastpanhandlenews.com eastpdxtoday.com
eastpennyroyalnews.com eastsandiegonews.com eastsbvtimes.com eastsfvtoday.com eastsierranews.com eaststarknews.com easttwincities.com
eastventuranews.com eastvolusianews.com eastwaketimes.com ecalabamanews.com ecgeorgianews.com echocheck.org ecindiananews.com eciowanews.com
eckansasnews.com ecmissnews.com ecnebraskanews.com ecnorthcarolinanews.com ecohionews.com ecoklahomanews.com ecology.news educate-yourself.org
educationdailywire.com electroverse.net elizabethtowntimes.com elkharttimes.com emeraldcoasttimes.com empireherald.com empirestatetoday.com
en-volve.com en.metapedia.org en.newsner.com enchantmentstatenews.com endthefed.org escapeallthesethings.com eugenics.news europereloaded.com
eutimes.net everetttimes.com everylegalvote.com evil.news evolutionnews.org ex.24smi.info exopolitics.org explainlife.com expose-news.com
extinction.news extraordinaryinfo.com factcheck.news factcheckingturkey.com fairfieldreporter.com fairus.org fargostandard.com farminsurancenews.com
fayettevillestandard.com fayettevilletoday.com fda.news fdahealthnews.com fdareporter.com fellowshipoftheminds.com findlaytimes.com
fingerlakestoday.com firststatetimes.com flcatholictribune.com floridacapitalstar.com floridaparishnews.com focusonthefamily.com food.news
foodbabe.com foothillsreview.com foreverconscious.com fortherightnews.com fortsmithtimes.com fr.sputniknews.com fr24news.com frankspeech.com frc.org
free-speechfront.info freedom.news freedomadvocates.org freedomainradio.com freedomdaily.com freedomfirstnetwork.com freedomproject.com
freetelegraph.com freeworldnews.tv fresnoleader.com friatider.se fromthetrenchesworldreport.com frontpagemag.com ftwaynetimes.com fury.news
gadsdentoday.com gaia.com galesburgreporter.com gandernewsroom.com gardenstatetimes.com gastoniatimes.com gbnews.com gear.news gellerreport.com
gender.news geneseenews.com geoengineering.news geoengineeringwatch.org geopol.institute georgiamountainnews.com georgiastarnews.com
getholistichealth.com gettr.com girlsjustwannahaveguns.com glaciercountrynews.com glitch.news globalinfotoday.com globalpoliticsnow.com
globalresearch.ca globalskywatch.com globaltimes.cn globemagazine.com gloucestertoday.com gmo.news gnews.org godandscience.org godlikeproductions.com
goldcountrytoday.com goldenstatetoday.com goodgopher.com goodsciencing.com goop.com gotquestions.org govtslaves.com grainoftruth.ca
grandcanyontimes.com grandjunctiontimes.com grandrapidsminews.com grandrapidsreporter.com granitestatetimes.com greatamericandaily.com
greatamericanrepublic.com greatlakeswire.com greatreject.org greenecotimes.com greenmedinfo.com greensbororeporter.com greenvillereporter.com
grundyreporter.com gtrtimes.com gulagbound.com haarp.net hagmannreport.com halturnerradioshow.com hangthebankers.com hannity.com hartfordreporter.com
hawkeyereporter.com healingfoodreference.com healingoracle.ch health-helpline.co.nz health.news healthimpactnews.com healthnutnews.com
healthranger.com healthrangerinventions.com healthrangerreport.com healthy-holistic-living.com healthyfoodhouse.com heartland.org hendersontimes.org
herbreference.com herbs.news hereistheevidence.com hernandoreporter.com hickorysun.com highcountrytimes.com highereducationtribune.com
higherperspectives.com hillsboroughsun.com hindstoday.com hli.org hoggwatch.com hollandreporter.com homevaccineeducationnetwork.com
honolulureporter.com hoosierstatetoday.com hopkinsvilletimes.com hotspringstimes.com houmathibodauxnews.com housatonicvalleynews.com howardconews.com
hrdailywire.com hsionline.com hudsontoday.com humansarefree.com huntsvilleleader.com hutchtoday.com ibxnews.com icandecide.org iceagenow.info icic.law
icr.org idahofreedom.org idahotribune.org identityevropa.com ifapray.org ihatethemedia.com ihealthtube.com ihr.org illicitinfo.com
illinoisvalleytimes.com illuminati-news.com illuminatiwatcher.com ilovemyfreedom.org ilprimatonazionale.it imperialcanews.com independentminute.com
indystandard.com infiniteunknown.net infogalactic.com informationliberation.com inforos.ru infowars.com ingredients.news insuranceratereporter.com
intellihub.com interioralaskanews.com iowacitytoday.com iowaclimate.org ipatriot.com isgp-studies.com israelislamandendtimes.com it.sputniknews.com
jacksonpurchasenews.com jbs.org jedanews.com jeffcitynews.com jeffcotimes.com jeffersonreporter.com jesus-is-savior.com jesusdaily.com jocotoday.com
joebiden.news joeforamerica.com johnstonreporter.com jonesborotimes.com journal-neo.org judicialwatch.org judithcurry.com junkscience.com
justonefocus.org jw.org kalamazootimes.com kanecountyreporter.com kankakeetimes.com katehon.com kauaisun.com kcreporter.com kendallcountytimes.com
kentcountytoday.com kentuckianatimes.com kerncountytimes.com keystonenewsroom.com keywestreporter.com kingscountytimes.com kiwifarms.net kla.tv
knowledgeoftoday.org kokomostandard.com kunstler.com lacrosseleader.org lafayettereporter.com lafayettetimes.com laharbornews.com
lakecountygazette.com lakecountytimes.com lakeregionnews.com laketahoesun.com laneconews.com lansingsun.com larimernews.com larouchepac.com
lastfrontiernews.com lawrencereporter.com laxleader.com lc.org learntherisk.org leftaction.com leftcult.com leftexposed.org legalnewsline.com
lehighnews.org lenta.ru lesmoutonsrebelles.com lewistontimes.com lewrockwell.com liberty.news libertybell.com libertyhangout.org libertynews.com
libertyplanets.com libertyvideos.org libertywire.net libtards.news lickingtoday.com lifenews.com lifesitenews.com lifespa.com limareporter.com
lindelltv.com litchfieldhillstoday.com littleappletimes.com liveaction.org livingstontoday.com londonreal.tv londonwebnews.com loonwatch.com
loraintimes.com louisvillecitywire.com lowedeltanews.com mabusinessdaily.com macombdigest.com macombtoday.com maconreport.com maconreporter.com
macontimes.com macroevolution.net madworldnews.com magapac.com magnoliastatenews.com mainehighlandsnews.com mainelakesnews.com mainstreamfakemedia.com
manateereview.com manilabusinessdaily.com mansfieldtimes.com marinleader.com marionmorrowtimes.com matsutimes.com mauireporter.com mchenrytimes.com
mcleancountytimes.com mdbusinessdaily.com mdstatewire.com mecklenburgherald.com mediafactwatch.com medicalcensorship.com medicalkidnap.com
medicalmedium.com medicine.news medinatoday.com meforum.org mercedtimes.com mercertimes.com mercola.com merica1st.com merrimackvalleynews.com
metricmedianews.com metroeastsun.com metrolexnews.com metrowesttimes.com mexicobusinessdaily.com mgtow.tv miamicourant.com mibusinessdaily.com
micapitolnews.com micatholictribune.com micdroppolitics.com michaelsalla.com michiganindependent.com midcoasttimes.com midcoasttoday.com
midmassnews.com midmichiganstd.com midvalleyreporter.com milehighsentinel.com milwaukeemetrotimes.com mindmatters.ai minneapolisreview.com
minnesotastatewire.com mintpressnews.com mixi.media mnbusinessdaily.com mncatholictribune.com mobilecourant.com mobusinessdaily.com mohavetoday.com
mohawkvalleytimes.com monmouthtimes.com monroenynews.com monroereview.com montereytimes.com montgomerymdnews.com moonbattery.com moonofalabama.org
morningpoll.com morrisleader.com mrctv.org/cnsnews msbusinessdaily.com msgulfnews.com mtbusinessdaily.com mtonews.com munciereporter.com
muskegonsun.com muslimskeptic.com mynewsguru.com myrightamerica.com nantahalanews.com naplesstandard.com nassaustandard.com natall.com
nationaleconomicseditorial.com nationalenquirer.com nationalfile.com nationalinsiders.com nationalrighttolifenews.org nationalsecurity.news
nationalvanguard.org nationandstate.com naturalblaze.com naturalhealth365.com naturalmedicine.news naturalnews.com naturalnewsblogs.com
naturalnewsradio.com naturalpedia.com naturalstatenews.com naturecoasttimes.com naugatucktimes.com navarroreport.com ncarkansasnews.com
ncfloridanews.com ncgeorgianews.com ncindiananews.com nckansasnews.com nckentuckynews.com ncmassnews.com ncminnesotanews.com ncmissnews.com
ncncnews.com ncoklahomanews.com ncunionnews.com ndnorthnews.com nealabamanews.com neatlantanews.com nebergennews.com nebraskabusinessdaily.com
necalinews.com necoloradonews.com neconnnews.com needtoknow.news nefloridanews.com nefranklinnews.com neindiananews.com neiowanews.com
nekansascitynews.com nekansasnews.com nekentuckynews.com nelouisiananews.com nemissnews.com nemissourinews.com nemontananews.com nenebraskanews.com
nenewmexiconews.com nenewyorktoday.com nenorthdakotanews.com neohiotimes.com neoklahomanews.com neonnettle.com nepanhandlenews.com nepiedmontnews.com
nesacramentonews.com nevalleytimes.com newamericannews.com newarkreporter.com newdiscourses.com newmexicosun.com newnation.org newnationalist.net
newsaddicts.com newsblaze.com newsbreak.com newsexaminer.net newsfeedhunter.com newsglobal.com newsheist.com newshourfirst.com newsinsideout.com
newsmax.com newspunch.com newspushed.com newstarget.com newsview.gr newswars.com newswithviews.com newzoh.com nextnewsnetwork.com nhbusinessdaily.com
niagaraleader.com ninefornews.nl njbusinessdaily.com nmbusinessdaily.com nmws.us nolareporter.com nomorefakenews.com noqreport.com northalaskanews.com
northbaltimorejournal.com northbirminghamtimes.com northbluegrassnews.com northbostonnews.com northbrowardnews.com northcharlottetoday.com
northcincynews.com northcoastcanews.com northcoasttoday.com northcolumbusnews.com northcooknews.com northcountryleader.com northcountryreporter.com
northdaytonnews.com northdsmnews.com northeastherald.org northegyptnews.com northernclarkcountyherald.com northernwitimes.com northessexnews.com
northfultontoday.com northguilfordnews.com northgwinnettnews.com northhennepinnews.com northindynews.com northinlandnews.com northiowareporter.com
northiredellnews.com northjeffconews.com northkentnews.com northkentuckynews.com northlaketimes.com northlittlerocktimes.com northmecklenburgnews.com
northmianews.com northmichigannews.com northmiddlesextimes.com northnevadanews.com northnewcastlenews.com northoctimes.com northokcnews.com
northomahatimes.com northorlandonews.com northpalmbeachtoday.com northpanhandlenews.com northpimanews.com northpinellasnews.com northraleightoday.com
northramseynews.com northsactoday.com northsfvtoday.com northsgvnews.com northshorelanews.com northstlnews.com northsummitnews.com
northtrianglenews.com northtulsatoday.com northvegastimes.com northwakenews.com northwichitanews.com notallowedto.com notrickszone.com novitimes.com
now8news.com nowtheendbegins.com npr.news nrlc.org ntd.com nutrientreference.com nvbusinessdaily.com nvic.org nwalabamanews.com nwarkansasnews.com
nwatlantanews.com nwbergennews.com nwclarknews.com nwconnnews.com nwfranklinnews.com nwgeorgianews.com nwillinoisnews.com nwiowanews.com
nwjerseynews.com nwkansasnews.com nwlaketimes.com nwlatimes.com nwlouisiananews.com nwminnesotanews.com nwmissnews.com nwmissouritimes.com
nwmontananews.com nwnewmexiconews.com nwohiotimes.com nwoklahomanews.com nwriversidenews.com nwtwincities.com nwvalleytimes.com nwwaynenews.com
nybusinessdaily.com nycgazette.com nzdsos.com oaklandcitywire.com oaklandtimes.org oann.com oathkeepers.org ocalastandard.com occupydemocrats.com
oceancountyleader.com ohioindependent.com okcstandard.com okeechobeetimes.com okeefemediagroup.com oldnorthnews.com omahacitywire.com oneidatimes.com
onslownews.com organicconsumers.org orinocotribune.com orlandostandard.com other98.com otptribune.com ourhealthguides.com outerbankstimes.com
outragedpatriot.com oxfordreporter.com oye.news pacatholictribune.com pacificpundit.com pakalertpress.com palmcoasttimes.com panamacityreporter.com
pandemic.news pantsonfirenews.com parler.com pascoreporter.com patientdaily.com patribotics.blog patriotfetch.com patriotfires.com patriotfront.us
patrioticpost.com patrioticviralnews.com patriots.win patriots4truth.org paulcraigroberts.org pcmustdie.com pdmj.org peacegardennews.com
peachtreegazette.com peachtreetimes.com pelicanstatenews.com pennsylvaniadailystar.com pennsylvaniaindependent.com pensacolatimes.com
peoriastandard.com personalinterpretation.com personalliberty.com phxreporter.com physiciansforinformedconsent.org piedmonttribune.com pimatimes.com
pinaltoday.com pinebelttimes.com pinehursttoday.com pinellastimes.com pinestatenews.com pjmedia.com planetaprisao.com.br plattenews.com
pointreport.org political-discussion.com politicalmayhem.news politichicks.com politicslive.net politicsonline.net politifact.news polktimes.com
pollution.news pomonavalleynews.com pontiactimes.com pop.org populist.press populistpress.com portagetimes.com portlandcourant.com
portlandmainenews.com powderedwigsociety.com prageru.com prairiestatewire.com pravda.ru pravdareport.com prayingmedic.com prepareforchange.net
preppersdailynews.com presidentialhill.com presscalifornia.com presstv.com preventgenocide2030.org principia-scientific.com principia-scientific.org
prisonplanet.com prntly.com profam.org progressivestoday.com projectveritas.com prophecynewswatch.com prophecytoday.com protrumpnews.com
pulaskitimes.com qanon.pub quincyreporter.com rairfoundation.com randolphcountynews.com randpaul.news rapturenewsnetwork.com react365.com
realclimatescience.com realconservativesunite.com realfarmacy.com realjewnews.com realnews24.com reddingtoday.com redice.tv redpillpodcasts.com
redstatenation.com redstatewatcher.com redvoicemedia.com redwhiteandright.com redwoodempirenews.com reformedmedia.net remnantnewspaper.com
renewamerica.com renoreporter.com rense.com republicworld.com researchantisemitism.ca resistthemainstream.org responsibletechnology.org
returnofkings.com returntonow.net revolutionradio.org ria.ru righterway.com rightsidenews.com rightwing.news rightwingnews.com rightwingtribune.com
rinf.com ripostelaique.com riverbendtimes.com riverparishnews.com riverregiontimes.com rivervalleytoday.com rochesterreporter.com rockfordsun.com
rockinghamjournal.com rockinghamtimes.com rockislandtoday.com rocklandreporter.com rockvalleytimes.com rockymounttoday.com rodong.rep.kp
roguereview.net romereporter.com ronpaulinstitute.org rossiyasegodnya.com rowannews.com rsbnetwork.com rt.com rumble.com rumormillnews.com ruptly.tv
rushlimbaugh.com russia-insider.com ruthinstitute.org sacramentostandard.com salemnewswire.com sandhillstoday.com sandiegocitywire.com
sandovalnews.com sanevax.org sanfransun.com sangamonsun.com sanjoaquintimes.com sanjosestandard.com sanmateosun.com santaclaratoday.com
santacruzstandard.com santafestandard.com santeplusmag.com sarasotareview.com saratogastandard.com savannahsuntimes.com savethemales.ca
scalaskanews.com scconnnews.com science.news scienceclowns.com sciencevibe.com sckansasnews.com scminnesotanews.com scmissnews.com scmissourinews.com
scnebraskanews.com scnewyorknews.com scoklahomanews.com seacoaststandard.org sealaskanews.com searizonanews.com seatlantanews.com sebluegrassnews.com
secoloradonews.com secondamendmentdaily.com seconnnews.com sedenvernews.com segrandrapids.com seillinoisnews.com seindiananews.com seiowanews.com
sekansascitynews.com sekansasnews.com sekentuckynews.com selatimes.com seminnesotanews.com semissourinews.com semontananews.com senebraskanews.com
senorthcarolinanews.com seoaklandnews.com seohiotimes.com seoklahomanews.com setwincities.com sevegasnews.com sfvtoday.com sgtreport.com
sgvstandard.com sheepkillers.com shelbyreview.com shiawasseetimes.com shoalstoday.com shoebat.com showmestatetimes.com shreveportreporter.com
shtfplan.com sickchirpse.com silnews.com siouxcitytimes.com skeptiko.com sloreporter.com smobserved.com snanews.de snopes.news solanosun.com
somersettimes.com sonsoflibertymedia.com soonerstatenews.com sott.net southabqnews.com southalabamatimes.com southalamedanews.com
southashevillenews.com southatlantanews.com southbayleader.com southbaysdnews.com southbendtimes.com southbergennews.com southbirminghamtimes.com
southbrowardnews.com southcentralreporter.com southcharlottetoday.com southcoasttimes.com southcolumbusnews.com southcooknews.com
southcuyahoganews.com southdaytonnews.com southdsmnews.com southeasterntimes.org southerncoloradotimes.com southernindianatoday.com
southfranklinnews.com southfront.org southfultontoday.com southgeorgiatimes.com southguilfordnews.com southgwinnettnews.com southhennepinnews.com
southindynews.com southiowanews.com southjeffconews.com southjerseysun.com southkcnews.com southkentnews.com southlaketoday.com southlouisiananews.com
southmainenews.com southmecklenburgnews.com southmianews.com southmichigannews.com southmiddlesextimes.com southncnews.com southnewcastlenews.com
southoctimes.com southohionews.com southokcnews.com southomahatimes.com southoregonnews.com southorlandonews.com southpalmbeachtoday.com
southpimanews.com southpinellastimes.com southraleighnews.com southsactoday.com southsfbaynews.com southsfvtoday.com southsgvnews.com southstlnews.com
southsummitnews.com southtrianglenews.com southtulsatoday.com southwichitanews.com southwinstonsalemnews.com sovren.media space.news speech-point.com
speisa.com springfieldcitywire.com springfieldstandard.com springstimes.com sputniknews.com squawker.org stanislausnews.com staresattheworld.com
stateofthenation.co stateofthenation2012.com stcharlestimes.com stclairtoday.com stcloudsun.com stillnessinthestorm.com stjoebentonharbor.com
stlouisreporter.com stlrecord.com stlwestnews.com stonecoldtruth.com stormcloudsgathering.com stormer-daily.rw stormfront.org stpaulreporter.com
stpetestandard.com straffordnews.com strategic-culture.org sturgiscoldwaternews.com subjectpolitics.com suffolkreporter.com summerlinreporter.com
summit.news sumtertimes.com sunflowerstatenews.com sunshinesentinel.com supplementreference.com supportisraelnow.com survival.news survivalblog.com
survivethenews.com sussexreview.com sustainablepulse.com swalaskanews.com swampdrain.com swarajyamag.com swarizonanews.com swarkansastimes.com
swbluegrassnews.com swcoloradonews.com swconnnews.com swgeorgianews.com swillinoisnews.com swindiananews.com swiowatimes.com swkansasnews.com
swlouisiananews.com swminnesotatoday.com swmissnews.com swmissourinews.com swmontanatimes.com swnewhampshirenews.com swnewmexiconews.com
swoklahomanews.com swriversidenews.com swvalleytimes.com swvegasnews.com syracusesun.com syrianews.cc takimag.com talknetwork.com tallahasseesun.com
tamparepublic.com tashnews.com tdnewswire.com tdtalliance.com teaparty.org technocracy.news technocrats.news telesurenglish.net tennesseestar.com
tfp.org thealternativedaily.com theamericanmirror.com theautomaticearth.com thebeardedpatriot.com thebl.com thebluestateconservative.com
thebreakingnews.com thecoloradoherald.com thecommonsenseshow.com theconnecticutstar.com theconservativecentral.com theconservativetreehouse.com
thecovidworld.com thedailybell.com thedailyconspiracy.com thedailysheeple.com thedcpatriot.com theduran.com theepochtimes.com theeventchronicle.com
theexpose.uk thefederalist.com thefederalistpapers.org theforbiddenknowledge.com thefreedomtimes.com thefreethoughtproject.com
thefullertoninformer.com thegatewaypundit.com thegoldwater.com thegrayzone.com thehayride.com thehealthyamerican.org thehighwire.com thehornnews.com
theirishsentinel.com thelastamericanvagabond.com thelaughclub.net thelibertybeacon.com thelibertyrevolution.com themichiganstar.com
themillenniumreport.com themindunleashed.com theminnesotasun.com themostimportantnews.com thenationalpatriot.com theohiostar.com thepatriotlight.com
thepatriotnation.net thephaser.com thepoliticalinsider.com thepolitics.online thepublicdiscourse.com thepulse.one thepuristonline.com theqanons.com
theragingpatriot.org theredelephants.com theregionnews.com thereligionofpeace.com therightists.com therightstuff.biz therundownlive.com
thespectator.info thetruedefender.com thetruereporter.com thetruthaboutcancer.com thetruthseeker.co.uk thetruthvoice.net theunionjournal.com
thevaccinereaction.org thevirginiastar.com thewashingtonstandard.com thinkamericana.com thinkinghumanity.com thinkingmomsrevolution.com
thoughtcrimeradio.net threeriversgazette.com thrivemovement.com thumbreporter.com tobacconewswire.com toledoreporter.com topekasun.com
torontotoday.net totalityofevidence.com tpusa.com treason.news treasurecoastsun.com trendingpolitics.com tri-cityrecord.org trianglenews.org
tricitysun.com triconews.com triggerreset.net trueactivist.com truepundit.com trueviralnews.com trumballnews.com trump.news trumptrainnews.com
trunews.com truth11.com truthandaction.org truthinmedia.com truthmonitor.com truthuncensored.net tucsonstandard.com tularetimes.com tulsastandard.com
tuscaloosaleader.com twisted.news tworiversnews.org tyranny.news ukcolumn.org unclesamsmisguidedchildren.com uncoverdc.com understandingthethreat.com
unioncountyreview.com uniteamericafirst.com unz.com upgazette.com upnorthnewswi.com upperdeltanews.com upperpeninsulatimes.com us24news.com
usadailyreview.com usahitman.com usaisonline.com usareally.com usasupreme.com usawatchdog.com usbacklash.org uschronicle.com uslibertywire.com
ussanews.com vaccinedamage.news vaccineimpact.com vaccineinjurynews.com vaccinepapers.org vaccines.news vaccinesafety.info vaccinesandchristianity.org
vaccinesrevealed.com vactruth.com vadogwood.com valleygazette.org vancouvertimes.org vaxxter.com vdare.com verdugosnews.com vernoncoleman.org
veteranstoday.com victorvalleytimes.com vidmax.com vigilantcitizen.com viralhatch.com viralnewsnetwork.net visiontimes.com votefraud.news
wakeup-world.com wakingtimes.com wallbuilders.com warnerrobinstoday.com waronfakes.com warrenclintonnews.com warrensun.com washoegazette.com
washoenews.com waterfordtoday.com waterlootimes.com wattsupwiththat.com waynedupree.com wayneherald.org wcalabamanews.com wcgeorgianews.com
wcindiananews.com wciowanews.com wcmichigannews.com wcminnesotanews.com wcmissnews.com wcmissourinews.com wcnewmexiconews.com wealthmanagementwire.com
welovetrump.com westatlantanews.com westbanklanews.com westcentralreporter.com westchesterreporter.com westclevelandnews.com westcontracostanews.com
westcooknews.com westdsmnews.com westeldoradonews.com westernjournal.com/commentary westernndnews.com westernwaynetoday.com westessexnews.com
westflnews.com westhamiltonnews.com westhillsboroughnews.com westhudvalleynews.com westindynews.com westlakenormannews.com westlatimes.com
westlucasnews.com westmassnews.com westnynews.com westoctimes.com westonaprice.org westpennyroyalnews.com westsbvtimes.com westsfvtoday.com
westsgvnews.com westtwincities.com westventuranews.com westvolusianews.com westwakenews.com wethepeopledaily.com whale.to whatreallyhappened.com
whitehouse.news whydontyoutrythis.com wicatholictribune.com wichitastandard.com willcountygazette.com winecountrytimes.com winepressnews.com
winstonsalemtimes.com winterwatch.net wiregrasstimes.com wisconsindailystar.com wisconsinindependent.com wisconsinlaketimes.com wnd.com
wndnewscenter.org worldaffairsbrief.com worldcouncilforhealth.org worlddoctorsalliance.com worldgreynews.com worldhealth.net worldnewspolitics.com
worldpoliticus.com worldtimetodays.com worldtribune.com worldtruth.tv worldviewweekend.com wyandottetimes.com x22report.com yadkinvalleynews.com
yaliberty.org yavapainews.com yellowhammertimes.com yellowstonetimes.com yesimright.com youngstowntimes.com yournewswire.com yubasuttertimes.com
yumastandard.com z3news.com zenith.news zerohedge.com
`.trim().split(/\s+/))

/** True when the address sits on a listed site, or on a subdomain or listed section of one. @param {string} url */
export function weak(url) {
  let u; try { u = new URL(url) } catch { return true }
  const parts = u.hostname.toLowerCase().replace(/\.$/, '').split('.')
  for (let i = 0; i < parts.length - 1; i++) {
    const host = parts.slice(i).join('.')
    if (SITES.has(host)) return true
    let path = host
    for (const p of u.pathname.toLowerCase().split('/').filter(Boolean).slice(0, 3)) if (SITES.has(path += '/' + p)) return true
  }
  return false
}
