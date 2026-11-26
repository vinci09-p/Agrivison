"""Structured agricultural disease knowledge base for AgriVision (10 tomato classes)."""

from dataclasses import dataclass
import re


@dataclass(frozen=True)
class SourceReference:
    """Reputable agricultural extension or university reference source."""

    label: str
    url: str


@dataclass(frozen=True)
class DiseaseKnowledgeEntry:
    """Evidence-based agricultural profile for one PlantVillage tomato class."""

    class_id: str
    common_name: str
    scientific_name: str
    category: str
    risk_level: str
    risk_explanation: str
    summary: str
    symptoms: tuple[str, ...]
    favorable_conditions: tuple[str, ...]
    immediate_management: tuple[str, ...]
    long_term_prevention: tuple[str, ...]
    ipm_guidance: tuple[str, ...]
    when_to_contact_expert: str
    related_classes: tuple[str, ...]
    keywords: tuple[str, ...]
    references: tuple[SourceReference, ...]


KNOWLEDGE_BASE: dict[str, DiseaseKnowledgeEntry] = {
    "Tomato___Bacterial_spot": DiseaseKnowledgeEntry(
        class_id="Tomato___Bacterial_spot",
        common_name="Bacterial Spot",
        scientific_name="Xanthomonas spp. (including X. euvesicatoria, X. perforans, X. gardneri, X. vesicatoria)",
        category="Bacterial",
        risk_level="High",
        risk_explanation=(
            "Warm rain splash and overhead irrigation can rapidly spread bacteria across leaves "
            "and developing fruit, causing defoliation and sunscald."
        ),
        summary=(
            "A bacterial foliage and fruit disease that thrives in warm, wet weather and spreads "
            "primarily through contaminated seed, transplants, and splashing water."
        ),
        symptoms=(
            "Small, water-soaked circular spots on leaves that turn dark brown to black.",
            "Lesions may develop thin yellow halos and centers can tear or drop out (shot-hole look).",
            "Raised, dark, scabby lesions may appear on green fruit.",
        ),
        favorable_conditions=(
            "Warm temperatures (around 24–30 °C) paired with frequent rain or high humidity.",
            "Overhead sprinkler irrigation or wind-driven rain splash.",
            "Handling wet foliage during pruning, tying, or harvesting.",
        ),
        immediate_management=(
            "Avoid working in the crop while leaves are wet to reduce mechanical spread.",
            "Carefully remove and discard severely spotted lower leaves away from the field.",
            "Note that ordinary fungal-only products do not control bacterial pathogens; consult a local extension specialist on approved bactericide options.",
        ),
        long_term_prevention=(
            "Start with certified disease-free seed or inspected, healthy transplants.",
            "Use drip irrigation instead of overhead watering to keep foliage dry.",
            "Rotate out of tomatoes and peppers for at least 2–3 years and control solanaceous weeds.",
        ),
        ipm_guidance=(
            "Combine resistant or tolerant cultivars where available, strict sanitation of stakes/trays, "
            "drip irrigation, and regular scouting starting at the seedling stage before considering bactericide sprays.",
        ),
        when_to_contact_expert=(
            "Contact an agricultural extension agent if spots spread rapidly to fruit or upper stems, "
            "or to confirm bacterial spot vs. bacterial speck or Septoria leaf spot via lab testing."
        ),
        related_classes=("Tomato___Septoria_leaf_spot", "Tomato___Early_blight"),
        keywords=("bacterial spot", "xanthomonas", "scab", "water-soaked", "shot-hole"),
        references=(
            SourceReference(
                "UC IPM — Tomato Bacterial Spot",
                "https://ipm.ucanr.edu/agriculture/tomato/bacterial-spot/",
            ),
            SourceReference(
                "Cornell Vegetable MD Online — Tomato Bacterial Diseases",
                "https://www.vegetables.cornell.edu/pest-management/disease-factsheets/bacterial-spot-speck-and-canker-of-tomato/",
            ),
        ),
    ),
    "Tomato___Early_blight": DiseaseKnowledgeEntry(
        class_id="Tomato___Early_blight",
        common_name="Early Blight",
        scientific_name="Alternaria solani (and related Alternaria species)",
        category="Fungal",
        risk_level="Moderate",
        risk_explanation=(
            "Progresses steadily from older lower leaves upward; heavy defoliation exposes fruit "
            "to sunscald and weakens plant vigor."
        ),
        summary=(
            "A common fungal disease affecting older tomato leaves first, recognized by dark "
            "concentric ring lesions surrounded by yellowing tissue."
        ),
        symptoms=(
            "Dark brown to black spots with concentric target-like rings on older lower foliage.",
            "Yellowing (chlorosis) around lesions before entire lower leaves dry and drop.",
            "Sunken dark leathery lesions may also develop on stems and near the fruit calyx.",
        ),
        favorable_conditions=(
            "Warm temperatures combined with heavy dew, high humidity, or frequent rainfall.",
            "Stressed, nutrient-deficient, or heavily fruiting plants.",
            "Overwintered fungal spores in crop residue or soil splashing onto lower leaves.",
        ),
        immediate_management=(
            "Prune and dispose of badly infected lower leaves; wash hands and sanitize tools afterward.",
            "Apply soil-surface mulch to stop rain or irrigation splash from carrying spores upward.",
            "Maintain balanced plant nutrition and irrigation; seek local extension advice if protective fungicide coverage is needed.",
        ),
        long_term_prevention=(
            "Stake or trellis plants and space rows well to speed morning leaf drying.",
            "Remove tomato plant debris at season end and rotate away from tomatoes/potatoes for 2–3 years.",
            "Choose varieties with improved tolerance to early blight where practical.",
        ),
        ipm_guidance=(
            "Focus on cultural vigor (mulching, drip irrigation, trellising, balanced nitrogen/potassium) "
            "and weekly lower-canopy scouting; reserve protectant fungicides for high-disease-pressure weather.",
        ),
        when_to_contact_expert=(
            "Consult an agronomist or extension office if stem collar rot develops on young transplants "
            "or if lesions spread rapidly up the canopy despite leaf pruning."
        ),
        related_classes=("Tomato___Target_Spot", "Tomato___Septoria_leaf_spot"),
        keywords=("early blight", "alternaria", "concentric", "target rings", "lower leaves"),
        references=(
            SourceReference(
                "Clemson HGIC — Tomato Diseases & Disorders",
                "https://hgic.clemson.edu/factsheet/tomato-diseases-disorders/",
            ),
            SourceReference(
                "UC IPM — Tomato Early Blight",
                "https://ipm.ucanr.edu/agriculture/tomato/early-blight/",
            ),
        ),
    ),
    "Tomato___Late_blight": DiseaseKnowledgeEntry(
        class_id="Tomato___Late_blight",
        common_name="Late Blight",
        scientific_name="Phytophthora infestans",
        category="Oomycete (fungus-like)",
        risk_level="Critical",
        risk_explanation=(
            "An aggressive, community-wide threat capable of collapsing foliage and ruining fruit "
            "within days during cool, wet conditions; airborne spores travel long distances."
        ),
        summary=(
            "A fast-moving oomycete (water mold) disease that attacks leaves, stems, and fruit under "
            "cool, damp weather and requires rapid sanitation."
        ),
        symptoms=(
            "Large, irregular pale-green to dark water-soaked blotches on leaves and stems.",
            "Delicate white downy growth visible around lesion margins on leaf undersides in humid weather.",
            "Firm, dark, greasy brown decay on green and ripe fruit.",
        ),
        favorable_conditions=(
            "Cool to moderate temperatures (roughly 15–22 °C) with prolonged leaf wetness, fog, or rain.",
            "Dense canopies with stagnant air and high relative humidity.",
            "Nearby infected potato or tomato plantings or cull piles releasing airborne sporangia.",
        ),
        immediate_management=(
            "Act promptly: bag and remove heavily infected plants (do not place in home compost piles).",
            "Inspect neighboring tomato and potato plants immediately for water-soaked stem or leaf lesions.",
            "Contact local extension services to verify late blight and obtain region-specific oomycete management guidance.",
        ),
        long_term_prevention=(
            "Plant late-blight-resistant tomato cultivars when available in your area.",
            "Destroy volunteer potato/tomato plants and cull piles before the growing season.",
            "Water at soil level early in the day and maximize airflow in fields or greenhouses.",
        ),
        ipm_guidance=(
            "Monitor regional late blight forecast alerts, eliminate cull-pile inoculum, select resistant "
            "varieties, and verify suspicious lesions quickly before applying targeted oomycete-active products.",
        ),
        when_to_contact_expert=(
            "Contact your local agricultural extension office immediately if you observe white sporulation "
            "under water-soaked lesions, as regional outbreaks require timely verification."
        ),
        related_classes=("Tomato___Early_blight", "Tomato___Leaf_Mold"),
        keywords=("late blight", "phytophthora", "oomycete", "water mold", "greasy", "white mold"),
        references=(
            SourceReference(
                "Cornell Vegetable MD Online — Tomato Late Blight",
                "https://www.vegetables.cornell.edu/pest-management/disease-factsheets/late-blight/",
            ),
            SourceReference(
                "UC IPM — Tomato Late Blight",
                "https://ipm.ucanr.edu/agriculture/tomato/late-blight/",
            ),
        ),
    ),
    "Tomato___Leaf_Mold": DiseaseKnowledgeEntry(
        class_id="Tomato___Leaf_Mold",
        common_name="Leaf Mold",
        scientific_name="Passalora fulva (formerly Fulvia fulva / Cladosporium fulvum)",
        category="Fungal",
        risk_level="Moderate",
        risk_explanation=(
            "Rarely fatal outdoors in dry air, but causes severe defoliation and yield loss in "
            "high-humidity greenhouses, high tunnels, and densely spaced crops."
        ),
        summary=(
            "A humidity-driven fungal foliage disease characterized by yellow upper-leaf patches and "
            "velvety olive-green spore growth on leaf undersides."
        ),
        symptoms=(
            "Pale green to yellow blotches on upper leaf surfaces, often starting on lower leaves.",
            "Velvety olive-green to grayish-purple mold patches on the corresponding underside.",
            "Affected leaves curl, wither, and drop prematurely when humidity stays high.",
        ),
        favorable_conditions=(
            "High relative humidity (above ~85%) and poor air circulation.",
            "Protected cultivation (greenhouses, polyhouses, high tunnels) with overnight condensation.",
            "Overcast weather and dense, unpruned foliage.",
        ),
        immediate_management=(
            "Lower relative humidity promptly via venting, spacing, or air circulation fans.",
            "Remove infected lower leaves carefully and seal them in bags to avoid dispersing dry spores.",
            "Water early in the morning at root level so excess moisture evaporates before nightfall.",
        ),
        long_term_prevention=(
            "Select greenhouse tomato cultivars carrying resistance genes (e.g., Cf resistance) suited to local races.",
            "Sanitize greenhouse framing, benches, and trellises thoroughly between crops.",
            "Prune lower leaves and suckers as plants grow to maintain open airflow.",
        ),
        ipm_guidance=(
            "Environmental humidity control is the primary defense; pair venting and heating/airflow "
            "management with resistant varieties and sanitation rather than relying solely on sprays.",
        ),
        when_to_contact_expert=(
            "Reach out to a protected-culture or extension specialist if mold persists despite humidity "
            "below 80% or if previously resistant varieties develop symptoms."
        ),
        related_classes=("Tomato___Late_blight", "Tomato___Septoria_leaf_spot"),
        keywords=("leaf mold", "passalora", "fulvia", "greenhouse", "velvety", "olive"),
        references=(
            SourceReference(
                "UMass Extension — Tomato Leaf Mold",
                "https://ag.umass.edu/vegetable/fact-sheets/tomato-leaf-mold",
            ),
            SourceReference(
                "Cornell Vegetable MD Online — Greenhouse Tomato Leaf Mold",
                "https://www.vegetables.cornell.edu/pest-management/disease-factsheets/leaf-mold-of-tomato/",
            ),
        ),
    ),
    "Tomato___Septoria_leaf_spot": DiseaseKnowledgeEntry(
        class_id="Tomato___Septoria_leaf_spot",
        common_name="Septoria Leaf Spot",
        scientific_name="Septoria lycopersici",
        category="Fungal",
        risk_level="Moderate",
        risk_explanation=(
            "Causes rapid bottom-up leaf yellowing and loss, weakening plants and exposing "
            "fruit to sunscald even though fruit itself is rarely infected directly."
        ),
        summary=(
            "A widespread foliar fungal disease producing numerous small circular spots with dark "
            "margins and tan/gray centers containing tiny black fruiting bodies."
        ),
        symptoms=(
            "Many small circular spots (roughly 1–3 mm) with dark brown edges and pale tan or gray centers.",
            "Tiny black dot-like pycnidia visible inside mature spot centers with close inspection.",
            "Heavy yellowing and progressive leaf drop from the bottom of the plant upward.",
        ),
        favorable_conditions=(
            "Extended warm, wet weather (around 20–25 °C) and frequent rain or overhead watering.",
            "Spores overwintering on tomato debris or weeds such as horsenettle and black nightshade.",
            "Unmulched bare soil splashing spores onto lower leaves.",
        ),
        immediate_management=(
            "Remove spotted lower leaves carefully and avoid brushing wet foliage.",
            "Apply straw or plastic mulch beneath plants to block soil splash.",
            "Switch to root-zone watering and consult local extension guidance if protectant sprays are warranted.",
        ),
        long_term_prevention=(
            "Remove and dispose of all infected tomato vines at the end of the season.",
            "Rotate out of tomatoes and related solanaceous crops for 3 years where possible.",
            "Control solanaceous weeds around field margins and sanitize stakes/cages.",
        ),
        ipm_guidance=(
            "Combine mulch barriers, weed sanitation, drip irrigation, and timely lower-leaf pruning; "
            "verify spots are fungal Septoria (look for black pycnidia) before choosing a management product.",
        ),
        when_to_contact_expert=(
            "Contact an extension educator if small dark spots lack clear gray centers or if lesions "
            "appear on fruit, which may indicate bacterial spot or speck instead."
        ),
        related_classes=("Tomato___Bacterial_spot", "Tomato___Early_blight"),
        keywords=("septoria", "pycnidia", "gray center", "small circular spots", "defoliation"),
        references=(
            SourceReference(
                "Cornell Vegetable MD Online — Septoria Leaf Spot",
                "https://www.vegetables.cornell.edu/pest-management/disease-factsheets/septoria-leaf-spot-of-tomato/",
            ),
            SourceReference(
                "Clemson HGIC — Tomato Diseases & Disorders",
                "https://hgic.clemson.edu/factsheet/tomato-diseases-disorders/",
            ),
        ),
    ),
    "Tomato___Spider_mites Two-spotted_spider_mite": DiseaseKnowledgeEntry(
        class_id="Tomato___Spider_mites Two-spotted_spider_mite",
        common_name="Two-Spotted Spider Mite",
        scientific_name="Tetranychus urticae",
        category="Arachnid Pest",
        risk_level="Moderate",
        risk_explanation=(
            "Not a fungal or bacterial disease—mites pierce leaf cells and reproduce rapidly in hot, "
            "dry conditions, causing severe bronzing, leaf drop, and plant decline if unchecked."
        ),
        summary=(
            "A sap-feeding arachnid pest that thrives in hot, dry, dusty environments and causes "
            "fine stippling, bronzing, and delicate webbing on foliage."
        ),
        symptoms=(
            "Fine pale-yellow or silvery pinpoint stippling on upper leaf surfaces.",
            "Bronzing, curling, and brittle drying of heavily fed-upon leaves.",
            "Fine silk webbing on leaf undersides and shoot tips; tiny moving mites visible with a 10x hand lens.",
        ),
        favorable_conditions=(
            "Hot, dry weather and drought-stressed tomato plants.",
            "Dusty field edges or dry greenhouse air.",
            "Use of broad-spectrum insecticides that eliminate natural predatory mites and insects.",
        ),
        immediate_management=(
            "Inspect leaf undersides with a hand lens to confirm live mites and webbing (fungicides will not affect mites).",
            "Maintain even soil moisture to reduce heat and drought stress on plants.",
            "In localized infestations, prune heavily webbed leaves into a sealed bag and consult extension advice on soaps, oils, or biological control.",
        ),
        long_term_prevention=(
            "Conserve natural enemies (predatory mites such as Phytoseiulus persimilis, minute pirate bugs) by avoiding unnecessary broad-spectrum insecticides.",
            "Minimize dust around roadways/borders and keep walkways clean in greenhouses.",
            "Scout hot, sunny borders and greenhouse vents weekly during summer.",
        ),
        ipm_guidance=(
            "Confirm pest presence via hand-lens scouting, relieve plant water stress, preserve or release "
            "predatory mites, and use selective least-toxic options (such as horticultural soaps/oils) only when thresholds are reached.",
        ),
        when_to_contact_expert=(
            "Contact an entomologist or extension agent if mite populations surge after spray applications "
            "(possible pesticide resistance or secondary outbreak) or to source biocontrol releases."
        ),
        related_classes=("Tomato___Target_Spot", "Tomato___Tomato_Yellow_Leaf_Curl_Virus"),
        keywords=("spider mite", "tetranychus", "stippling", "webbing", "bronzing", "pest", "mites"),
        references=(
            SourceReference(
                "UC IPM — Tomato Spider Mites",
                "https://ipm.ucanr.edu/agriculture/tomato/spider-mites/",
            ),
            SourceReference(
                "UF/IFAS Extension — Twospotted Spider Mite",
                "https://entnemdept.ufl.edu/creatures/orn/twospotted_mite.htm",
            ),
        ),
    ),
    "Tomato___Target_Spot": DiseaseKnowledgeEntry(
        class_id="Tomato___Target_Spot",
        common_name="Target Spot",
        scientific_name="Corynespora cassiicola",
        category="Fungal",
        risk_level="Moderate",
        risk_explanation=(
            "Causes rapid defoliation in warm, humid climates and can also blemish fruit; "
            "often visually confused with early blight."
        ),
        summary=(
            "A fungal leaf and fruit disease common in warm, humid regions that forms brown, "
            "zoned target-like lesions and leads to premature leaf drop."
        ),
        symptoms=(
            "Small water-soaked spots expanding into brown lesions with concentric rings and yellow halos.",
            "Brittle necrotic lesion centers that may crack or drop out on older leaves.",
            "Dark, sunken, pitted lesions on green or ripening tomato fruit.",
        ),
        favorable_conditions=(
            "Warm temperatures (around 20–30 °C) combined with high humidity or long leaf-wetness periods.",
            "Dense canopies in humid field regions or poorly ventilated greenhouses.",
            "Crop residue left in the field from previous seasons.",
        ),
        immediate_management=(
            "Remove severely spotted lower leaves and avoid overhead irrigation late in the day.",
            "Improve airflow through pruning and spacing where canopy density traps humidity.",
            "Consult local extension specialists for verified fungicide options if disease pressure escalates.",
        ),
        long_term_prevention=(
            "Trellis and space plants adequately to encourage rapid foliage drying.",
            "Remove tomato residue after harvest and rotate away from susceptible hosts.",
            "Use drip irrigation watered in the morning hours.",
        ),
        ipm_guidance=(
            "Pair canopy ventilation, drip irrigation, and crop rotation with accurate identification "
            "(microscopic/extension check if needed to distinguish from early blight or bacterial spot).",
        ),
        when_to_contact_expert=(
            "Contact an extension diagnostic clinic to distinguish Corynespora target spot from "
            "Alternaria early blight, as fungicide resistance profiles can differ."
        ),
        related_classes=("Tomato___Early_blight", "Tomato___Septoria_leaf_spot"),
        keywords=("target spot", "corynespora", "zoned lesions", "cracking centers"),
        references=(
            SourceReference(
                "UF/IFAS Extension — Target Spot of Tomato",
                "https://edis.ifas.ufl.edu/publication/PP356",
            ),
            SourceReference(
                "Clemson HGIC — Tomato Diseases & Disorders",
                "https://hgic.clemson.edu/factsheet/tomato-diseases-disorders/",
            ),
        ),
    ),
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": DiseaseKnowledgeEntry(
        class_id="Tomato___Tomato_Yellow_Leaf_Curl_Virus",
        common_name="Tomato Yellow Leaf Curl Virus (TYLCV)",
        scientific_name="Tomato yellow leaf curl virus (Begomovirus; vectored by silverleaf whitefly, Bemisia tabaci)",
        category="Viral",
        risk_level="Critical",
        risk_explanation=(
            "Early-season infection severely stunts plants and causes dramatic flower drop and yield loss; "
            "viral infections cannot be cured once a plant is infected."
        ),
        summary=(
            "A whitefly-transmitted viral disease causing pronounced upward leaf curling, yellowing "
            "margins, and stunted bushy growth. Cannot be cured by fungicides or bactericides."
        ),
        symptoms=(
            "Marked upward curling and cupping of young upper leaves.",
            "Yellowing along leaf margins and interveinal areas with smaller, thickened, crinkled leaves.",
            "Stunted, bushy growth habit with severe blossom drop and reduced fruit set.",
        ),
        favorable_conditions=(
            "Warm, dry weather supporting rapid buildup of silverleaf whitefly (Bemisia tabaci) populations.",
            "Nearby older infected tomato fields or reservoir weeds harboring whiteflies.",
            "Transplanting seedlings exposed to whiteflies in unprotected nurseries.",
        ),
        immediate_management=(
            "Viral infections are NOT curable by ordinary fungicides or sprays—never treat TYLCV as a fungal disease.",
            "Rogue (carefully pull, bag, and remove) symptomatic young plants promptly to remove the virus source, controlling whiteflies before disturbing plants.",
            "Monitor and manage whitefly vectors using yellow sticky traps and extension-recommended vector control measures.",
        ),
        long_term_prevention=(
            "Plant TYLCV-resistant or tolerant tomato cultivars (e.g., Ty-1/Ty-3 resistance) in whitefly-prone areas.",
            "Raise transplants in whitefly-proof (50-mesh) screened nurseries and inspect seedlings before planting.",
            "Use UV-reflective mulches early in the season and eliminate old tomato stalks and weed hosts immediately after harvest.",
        ),
        ipm_guidance=(
            "Focus on host-plant resistance, whitefly exclusion (screening, reflective mulches), post-harvest "
            "crop-free periods, and vector scouting rather than attempting chemical cures on infected plants.",
        ),
        when_to_contact_expert=(
            "Contact your local agricultural extension office for regional whitefly resistance-management "
            "recommendations and ELISA/PCR confirmation when TYLCV is suspected."
        ),
        related_classes=("Tomato___Tomato_mosaic_virus", "Tomato___Spider_mites Two-spotted_spider_mite"),
        keywords=("tylcv", "yellow leaf curl", "whitefly", "begomovirus", "curling", "stunted", "virus"),
        references=(
            SourceReference(
                "UC IPM — Tomato Yellow Leaf Curl",
                "https://ipm.ucanr.edu/agriculture/tomato/tomato-yellow-leaf-curl/",
            ),
            SourceReference(
                "UF/IFAS Extension — Tomato Yellow Leaf Curl Virus",
                "https://edis.ifas.ufl.edu/publication/PP265",
            ),
        ),
    ),
    "Tomato___Tomato_mosaic_virus": DiseaseKnowledgeEntry(
        class_id="Tomato___Tomato_mosaic_virus",
        common_name="Tomato Mosaic Virus (ToMV)",
        scientific_name="Tomato mosaic virus (Tobamovirus)",
        category="Viral",
        risk_level="High",
        risk_explanation=(
            "Extremely stable and mechanically contagious on hands, tools, stakes, and seed coats; "
            "infected plants remain infected for life and serve as a spread source."
        ),
        summary=(
            "A mechanically transmitted tobamovirus causing mottled light/dark-green leaf patterns and "
            "distorted foliage. Not curable by ordinary fungicides."
        ),
        symptoms=(
            "Alternating light-green and dark-green mosaic mottling across leaf blades.",
            "Narrowed, fern-like, puckered, or distorted young leaves.",
            "Mild stunting, uneven fruit ripening, and occasional internal fruit browning.",
        ),
        favorable_conditions=(
            "Frequent handling during transplanting, pruning, suckering, or staking without tool disinfection.",
            "Contaminated seed, soil debris, greenhouse benches, or tobacco-product residue on workers' hands.",
            "High-density greenhouse or trellis production with shared tools.",
        ),
        immediate_management=(
            "Do NOT apply fungicides expecting a cure—viral infections cannot be cured by ordinary fungicides.",
            "Carefully remove and dispose of symptomatic plants without brushing them against healthy plants.",
            "Wash hands thoroughly with soap and water and disinfect pruning shears, stakes, and trays using extension-recommended virucidal sanitation solutions.",
        ),
        long_term_prevention=(
            "Use certified virus-tested seed and plant cultivars carrying ToMV resistance (such as the Tm-2² gene).",
            "Work in healthy sections before entering suspect areas and sanitize tools between rows.",
            "Prohibit tobacco handling before touching tomato seedlings and sanitize greenhouse surfaces between cycles.",
        ),
        ipm_guidance=(
            "Prevention hinges on resistant genetics, certified clean seed, strict worker/tool hygiene, "
            "and prompt roguing of symptomatic plants rather than chemical spraying.",
        ),
        when_to_contact_expert=(
            "Contact an agricultural extension lab to differentiate ToMV from nutrient deficiencies, "
            "herbicide drift, or other tobamoviruses (such as ToBRFV) requiring strict quarantine sanitation."
        ),
        related_classes=("Tomato___Tomato_Yellow_Leaf_Curl_Virus", "Tomato___healthy"),
        keywords=("mosaic", "tomv", "tobamovirus", "mottled", "fernleaf", "sanitation", "virus"),
        references=(
            SourceReference(
                "Cornell Vegetable MD Online — Tomato Mosaic Virus",
                "https://www.vegetables.cornell.edu/pest-management/disease-factsheets/tobacco-and-tomato-mosaic-virus/",
            ),
            SourceReference(
                "UC IPM — Tobacco/Tomato Mosaic",
                "https://ipm.ucanr.edu/agriculture/tomato/tobacco-mosaic/",
            ),
        ),
    ),
    "Tomato___healthy": DiseaseKnowledgeEntry(
        class_id="Tomato___healthy",
        common_name="Healthy Tomato Leaf",
        scientific_name="No pathogen detected",
        category="Healthy",
        risk_level="Low",
        risk_explanation=(
            "No disease lesions, mosaic patterns, or pest damage detected in this sample; continue "
            "preventive scouting because early infections can begin on lower or hidden leaves."
        ),
        summary=(
            "Normal tomato foliage showing uniform green pigmentation and intact leaf structure "
            "without visible fungal, bacterial, viral, or arthropod symptoms."
        ),
        symptoms=(
            "Uniform green coloration without necrotic spots, yellow halos, or mosaic mottling.",
            "Normal leaf shape without upward cupping, bronzing, or underside mold growth.",
            "Intact epidermis free of fine stippling or silk webbing.",
        ),
        favorable_conditions=(
            "Consistent root-zone irrigation, balanced fertilization, and good canopy airflow.",
            "Clean planting material and proactive weed and pest monitoring.",
        ),
        immediate_management=(
            "No curative intervention needed; do not apply unnecessary fungicides or insecticides.",
            "Continue scouting lower leaves and undersides weekly across the rest of the planting.",
        ),
        long_term_prevention=(
            "Water at the soil line in the morning so foliage stays dry.",
            "Maintain organic mulch, proper trellising, and clean pruning tools between plants.",
            "Practice 2–3 year crop rotation away from solanaceous crops.",
        ),
        ipm_guidance=(
            "Healthy crops rely on preventive IPM: weekly scouting, resistant varieties, drip irrigation, "
            "balanced soil fertility, and conserving beneficial predators.",
        ),
        when_to_contact_expert=(
            "If the overall plant shows wilting, root issues, or poor fruit set despite a healthy-looking "
            "upper leaf, inspect lower leaves/stems and consult a local extension advisor."
        ),
        related_classes=("Tomato___Early_blight", "Tomato___Leaf_Mold"),
        keywords=("healthy", "normal", "no disease", "prevention", "routine care"),
        references=(
            SourceReference(
                "UC IPM — Tomato Pest Management Guidelines",
                "https://ipm.ucanr.edu/PMG/selectnewpest.tomatoes.html",
            ),
            SourceReference(
                "Clemson HGIC — Tomato Cultivation & Disease Prevention",
                "https://hgic.clemson.edu/factsheet/tomato-diseases-disorders/",
            ),
        ),
    ),
}

GENERAL_AGRI_TOPICS: dict[str, dict[str, object]] = {
    "ipm": {
        "title": "Integrated Pest Management (IPM) for Tomatoes",
        "keywords": ("integrated pest management", "ipm", "biocontrol", "scouting", "threshold"),
        "body": (
            "Integrated Pest Management (IPM) is a science-based framework that combines multiple "
            "compatible practices rather than relying on calendar pesticide sprays:\n"
            "1. **Prevention First:** Use certified clean seed, disease-resistant cultivars, crop rotation (2–3 years outside Solanaceae), drip irrigation, and soil mulching.\n"
            "2. **Regular Scouting & Accurate Identification:** Inspect upper and lower leaf surfaces weekly. Confirm whether an issue is fungal, oomycete, bacterial, viral, arachnid (mites), or abiotic before choosing any action.\n"
            "3. **Cultural & Mechanical Controls:** Prune lower leaves for airflow, sanitize tools, remove severely diseased plants, and manage weed reservoirs.\n"
            "4. **Biological & Targeted Interventions:** Conserve natural enemies (such as predatory mites and parasitic wasps) and consult local agricultural extension guidelines only when pest/disease thresholds justify intervention."
        ),
        "references": [
            SourceReference(
                "UC IPM — What is Integrated Pest Management (IPM)?",
                "https://ipm.ucanr.edu/what-is-ipm/",
            ),
            SourceReference(
                "UC IPM — Tomato Pest Management Guidelines",
                "https://ipm.ucanr.edu/PMG/selectnewpest.tomatoes.html",
            ),
        ],
    },
    "cultivation": {
        "title": "General Tomato Cultivation & Disease-Prevention Practices",
        "keywords": (
            "water",
            "watering",
            "irrigation",
            "fertilizer",
            "prune",
            "pruning",
            "spacing",
            "soil",
            "mulch",
            "cultivation",
            "care",
            "grow",
        ),
        "body": (
            "Core cultivation practices that directly reduce foliar and viral disease pressure in tomatoes:\n"
            "- **Watering:** Use drip or furrow irrigation at the base early in the morning; avoid wetting foliage late in the day.\n"
            "- **Spacing & Trellising:** Stake or trellis plants and remove low suckers to increase airflow and reduce leaf-wetness duration.\n"
            "- **Mulching:** Cover bare soil with clean straw or mulch to block splash-borne fungi (Early Blight, Septoria) and bacteria.\n"
            "- **Sanitation:** Avoid working in wet canopies, disinfect shears between plants when viral risk exists, and remove infected debris at season end.\n"
            "- **Crop Rotation:** Avoid planting tomatoes, potatoes, peppers, or eggplants in the same bed for 2–3 consecutive years."
        ),
        "references": [
            SourceReference(
                "Clemson HGIC — Tomato",
                "https://hgic.clemson.edu/factsheet/tomato/",
            ),
        ],
    },
    "differential": {
        "title": "Differentiating Look-Alike Tomato Leaf Conditions",
        "keywords": (
            "difference",
            "differentiate",
            "compare",
            "vs",
            "versus",
            "similar",
            "look like",
            "confuse",
        ),
        "body": (
            "Several tomato leaf conditions look similar in field photos:\n"
            "- **Early Blight vs. Target Spot vs. Septoria Leaf Spot:** Early Blight typically forms larger brown lesions with concentric rings and yellow halos on older leaves; Target Spot can look nearly identical and also pits fruit; Septoria produces many small (1–3 mm) spots with pale tan/gray centers and tiny black specks (pycnidia).\n"
            "- **Late Blight vs. Leaf Mold:** Late Blight produces fast-spreading water-soaked blotches with white downy margins under cool, wet conditions; Leaf Mold shows pale yellow upper patches with velvety olive-green undersides in high-humidity greenhouses.\n"
            "- **Bacterial Spot vs. Septoria:** Bacterial Spot often begins water-soaked and may leave scabby fruit spots or shot-holes, whereas Septoria rarely infects fruit.\n"
            "- **TYLCV vs. ToMV:** TYLCV causes strong upward leaf cupping, marginal yellowing, and stunting (whitefly-vectored), whereas ToMV causes mottled light/dark-green mosaic patterns and distorted fern-like leaves (mechanically spread)."
        ),
        "references": [
            SourceReference(
                "Cornell Vegetable MD Online — Tomato Disease Identification",
                "https://www.vegetables.cornell.edu/pest-management/disease-factsheets/",
            ),
        ],
    },
}


def find_matching_entries(
    message: str, predicted_class: str | None = None, competing_classes: list[str] | None = None
) -> list[DiseaseKnowledgeEntry]:
    """Retrieve matching DiseaseKnowledgeEntry objects from scan context and message text."""
    matched: list[DiseaseKnowledgeEntry] = []
    seen_ids: set[str] = set()

    def _add(class_id: str | None) -> None:
        if class_id and class_id in KNOWLEDGE_BASE and class_id not in seen_ids:
            seen_ids.add(class_id)
            matched.append(KNOWLEDGE_BASE[class_id])

    # Prioritize current scan context class and any close competing classes.
    _add(predicted_class)
    for comp in competing_classes or []:
        _add(comp)

    normalized = re.sub(r"[^a-z0-9\s]", " ", message.lower())
    for entry in KNOWLEDGE_BASE.values():
        if entry.class_id in seen_ids:
            continue
        name_token = entry.common_name.lower()
        if name_token in normalized or any(kw in normalized for kw in entry.keywords):
            _add(entry.class_id)

    return matched


def find_matching_general_topics(message: str) -> list[dict[str, object]]:
    """Return matching general tomato cultivation/IPM topics for a user query."""
    normalized = message.lower()
    hits: list[dict[str, object]] = []
    for topic in GENERAL_AGRI_TOPICS.values():
        keywords = topic["keywords"]
        if any(kw in normalized for kw in keywords):  # type: ignore[iterable]
            hits.append(topic)
    return hits
