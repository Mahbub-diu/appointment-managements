import React, { useState, useMemo } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowUpRight,
} from 'lucide-react';

/* ---------------------------------------------------------------
   TOKENS
--------------------------------------------------------------- */
const C = {
  navyDeep: '#0A1F35',
  navyMid: '#123152',
  navySoft: '#1B4066',
  teal: '#1F8A82',
  tealSoft: '#DCEEEC',
  gold: '#B8935A',
  goldSoft: '#E4D3B4',
  ivory: '#F5F2E9',
  ivoryDeep: '#EDE8D8',
  ink: '#1A2530',
  inkSoft: '#4B5A68',
  line: '#D8D2BF',
  rust: '#B5533C',
  rustSoft: '#EFD9D0',
  brown: '#5C4430',
};

const serif = { fontFamily: "Cambria, Georgia, 'Times New Roman', serif" };
const sans = { fontFamily: "Calibri, 'Segoe UI', system-ui, sans-serif" };
const mono = { fontFamily: "Consolas, 'SF Mono', ui-monospace, monospace" };

/* ---------------------------------------------------------------
   DATA — 16 categories, growing condition set
--------------------------------------------------------------- */
const CATEGORIES = [
  {
    id: 'OC',
    name: 'Odontogenic Cysts',
    blurb: 'Epithelial cysts of tooth-forming origin',
  },
  {
    id: 'OT',
    name: 'Odontogenic Tumors',
    blurb: 'Neoplasms of odontogenic apparatus',
  },
  {
    id: 'BP',
    name: 'Bone Pathology',
    blurb: 'Fibro-osseous and giant cell lesions of the jaws',
  },
  {
    id: 'SG',
    name: 'Salivary Gland Lesions',
    blurb: 'Benign and malignant salivary pathology',
  },
  {
    id: 'OM',
    name: 'Oral Mucosal Lesions',
    blurb: 'Reactive, premalignant and dermatologic mucosal disease',
  },
  {
    id: 'TM',
    name: 'TMJ Disorders',
    blurb: 'Internal derangement and joint hypermobility',
  },
  {
    id: 'MI',
    name: 'Maxillofacial Infections',
    blurb: 'Odontogenic and fascial space infections',
  },
  {
    id: 'INF',
    name: 'Oral Infections',
    blurb: 'Fungal and viral infections of the oral cavity',
  },
  {
    id: 'PW',
    name: 'Pigmented & White Lesions',
    blurb: 'Mucosal discoloration and keratotic change',
  },
  {
    id: 'SP',
    name: 'Orofacial Pain & Oral Medicine',
    blurb: 'Neuropathic pain, systemic and premalignant disease',
  },
  {
    id: 'SY',
    name: 'Systemic & Hematologic Oral Medicine',
    blurb: 'GI, hematologic and granulomatous disease affecting the mouth',
  },
  {
    id: 'PD',
    name: 'Periodontal Disease',
    blurb: 'Inflammatory disease of the tooth-supporting apparatus',
  },
  {
    id: 'IM',
    name: 'Implant Surgery',
    blurb:
      'Implant Mini Residency curriculum — six-session surgical & prosthetic protocol',
  },
  {
    id: 'RX',
    name: 'Pharmacology & Prescribing',
    blurb: 'Drug selection and prescribing safety for dental practice',
  },
  {
    id: 'GL',
    name: 'Clinical Guidelines',
    blurb: 'Evidence-based practice guidelines for OMFS decision-making',
  },
  {
    id: 'IP',
    name: 'Implant Planning',
    blurb:
      'Predictive models and digital protocols for implant treatment planning',
  },
  {
    id: 'OP',
    name: 'Orofacial Pain',
    blurb:
      'AAOP-guideline headache, neuropathic, and musculoskeletal pain disorders of the head and face',
  },
];

const CONDITIONS = [
  {
    code: 'OC-01',
    cat: 'OC',
    name: 'Radicular Cyst',
    who: 'Inflammatory odontogenic cyst',
    overview:
      'The most common odontogenic cyst, arising from proliferation of the epithelial rests of Malassez within a periapical granuloma secondary to pulpal necrosis.',
    clinical: [
      'Associated with a non-vital tooth',
      'Usually asymptomatic; found on routine radiographs',
      'May present as a slow-growing swelling if large',
      'Anterior maxilla most frequently affected',
    ],
    radiology:
      'Well-defined, unilocular radiolucency with a corticated (often sclerotic) margin at the apex of a non-vital tooth. Root resorption may be seen in long-standing lesions.',
    histopath:
      'Cyst lined by non-keratinized stratified squamous epithelium of variable thickness, with a chronically inflamed fibrous capsule; cholesterol clefts and Rushton bodies may be present.',
    management:
      'Root canal treatment with enucleation, or extraction of the offending tooth with curettage. Marsupialization considered for large lesions near vital structures.',
    citation: 'Neville, Oral & Maxillofacial Pathology, 4th ed.',
  },
  {
    code: 'OC-02',
    cat: 'OC',
    name: 'Dentigerous Cyst',
    who: 'Developmental odontogenic cyst',
    overview:
      'Arises from separation of the follicle from around the crown of an unerupted tooth, most commonly the mandibular third molar or maxillary canine.',
    clinical: [
      'Associated tooth is unerupted or impacted',
      'Often asymptomatic; discovered incidentally',
      'Can cause displacement of adjacent teeth',
      'Second most common odontogenic cyst',
    ],
    radiology:
      'Unilocular radiolucency attached at the cemento-enamel junction, enveloping the crown of an unerupted tooth. Margins are well-corticated.',
    histopath:
      'Thin, non-keratinized epithelial lining (2–3 cell layers) with a loose, uninflamed fibrous wall unless secondarily infected.',
    management:
      'Enucleation with removal of the associated tooth; marsupialization is an option for very large lesions to allow decompression and possible eruption.',
    citation:
      'Shear & Speight, Cysts of the Oral and Maxillofacial Regions, 4th ed.',
  },
  {
    code: 'OC-03',
    cat: 'OC',
    name: 'Odontogenic Keratocyst (OKC)',
    who: 'WHO 2022: reclassified as a cyst (formerly KCOT)',
    overview:
      'A developmental cyst with a distinctive parakeratinized lining and high recurrence potential, arising from remnants of the dental lamina.',
    clinical: [
      'Often asymptomatic; discovered on routine imaging',
      'Can grow to large size with minimal bony expansion',
      'Associated with Gorlin (nevoid basal cell carcinoma) syndrome when multiple',
      'Posterior mandible is the classic site',
    ],
    radiology:
      'Unilocular or multilocular radiolucency with scalloped, corticated margins; tends to grow along the medulla with less buccolingual expansion than other cysts of similar size.',
    histopath:
      'Thin, uniform parakeratinized stratified squamous epithelium (6–8 cell layers) with a palisaded, hyperchromatic basal layer; corrugated luminal surface; satellite cysts in the wall.',
    management:
      "Enucleation with peripheral ostectomy or Carnoy's solution application; marsupialization or resection for large/recurrent lesions. Long-term follow-up required given recurrence rates of 25–60%.",
    citation: 'WHO Classification of Head and Neck Tumours, 5th ed. (2022)',
  },
  {
    code: 'OT-01',
    cat: 'OT',
    name: 'Ameloblastoma',
    who: 'Benign but locally aggressive odontogenic epithelial tumor',
    overview:
      'The most clinically significant odontogenic tumor, characterized by slow but relentless local growth and a marked tendency to recur if inadequately treated.',
    clinical: [
      'Painless swelling of the jaw, most often posterior mandible',
      'Can cause cortical expansion, tooth mobility and malocclusion',
      'Peak incidence 3rd–5th decade',
      'Conventional (solid/multicystic), unicystic and peripheral variants',
    ],
    radiology:
      "Classic 'soap-bubble' or 'honeycomb' multilocular radiolucency with well-defined, often scalloped borders; root resorption of adjacent teeth is common.",
    histopath:
      'Follicular pattern: islands of odontogenic epithelium with peripheral palisaded columnar ameloblast-like cells surrounding stellate reticulum-like cells; plexiform pattern also seen.',
    management:
      'Segmental or marginal resection with adequate bony margins for conventional type; enucleation may suffice for the unicystic luminal variant. Long-term radiographic follow-up given recurrence risk.',
    citation: 'Reichart & Philipsen, Odontogenic Tumors and Allied Lesions',
  },
  {
    code: 'OT-02',
    cat: 'OT',
    name: 'Odontoma (Compound / Complex)',
    who: 'Most common odontogenic tumor (hamartoma)',
    overview:
      'A benign, self-limiting hamartomatous malformation composed of enamel, dentin, cementum and pulp tissue, classified as compound (tooth-like structures) or complex (disorganized mass).',
    clinical: [
      'Usually discovered on radiograph investigating a delayed or impacted tooth',
      'Compound type favors anterior maxilla; complex type favors posterior jaws',
      'Typically asymptomatic unless secondarily infected',
    ],
    radiology:
      'Compound: cluster of small, tooth-like radiopaque structures surrounded by a radiolucent rim. Complex: a single irregular radiopaque mass of similar density to tooth structure with a radiolucent capsule.',
    histopath:
      'Organized (compound) or disorganized (complex) deposition of enamel, dentin and cementum recapitulating normal odontogenesis, enclosed by a thin fibrous capsule.',
    management:
      'Surgical enucleation, typically with preservation of the associated unerupted tooth where feasible; excellent prognosis with negligible recurrence.',
    citation: 'Neville, Oral & Maxillofacial Pathology, 4th ed.',
  },
  {
    code: 'OT-03',
    cat: 'OT',
    name: 'Ameloblastic Fibroma',
    who: 'Mixed odontogenic tumor of children/young adults',
    overview:
      'A rare, benign mixed tumor composed of proliferating odontogenic epithelium within a cellular, primitive ectomesenchymal stroma, without hard tissue formation.',
    clinical: [
      'Typically affects patients under 20 years',
      'Painless swelling, posterior mandible predominant',
      'May be associated with an unerupted tooth',
    ],
    radiology:
      'Well-defined unilocular or multilocular radiolucency, often pericoronal to an unerupted tooth; margins are typically corticated.',
    histopath:
      'Strands and islands of odontogenic epithelium resembling dental lamina within a cellular, myxoid mesenchymal stroma reminiscent of the dental papilla, without dentin or enamel formation.',
    management:
      'Conservative enucleation and curettage with follow-up; malignant transformation to ameloblastic fibrosarcoma is rare but reported, particularly after repeated recurrence.',
    citation: 'WHO Classification of Head and Neck Tumours, 5th ed. (2022)',
  },
  {
    code: 'BP-01',
    cat: 'BP',
    name: 'Fibrous Dysplasia',
    who: 'Benign fibro-osseous developmental anomaly',
    overview:
      'A sporadic developmental condition in which normal bone is replaced by immature, poorly organized woven bone within a fibrous stroma, due to a post-zygotic GNAS mutation.',
    clinical: [
      'Painless, slow unilateral swelling, typically presenting in the first two decades',
      'Maxilla affected more often than mandible',
      'Monostotic form most common; polyostotic form may be part of McCune-Albright syndrome',
    ],
    radiology:
      "Classic 'ground-glass' appearance with ill-defined, blending borders that merge imperceptibly with surrounding normal bone; no true cortical demarcation.",
    histopath:
      "Irregular trabeculae of immature woven bone ('Chinese character' pattern) without osteoblastic rimming, set within a cellular fibrous stroma.",
    management:
      'Conservative contouring surgery for cosmetic/functional concerns once growth has stabilized; active lesions are typically monitored, as growth tends to slow after puberty.',
    citation:
      'El-Naggar et al., WHO Classification of Head and Neck Tumours, 5th ed.',
  },
  {
    code: 'BP-02',
    cat: 'BP',
    name: 'Florid Cemento-Osseous Dysplasia (FCOD)',
    who: 'Reactive fibro-osseous lesion',
    overview:
      'A benign, multifocal fibro-osseous process affecting the tooth-bearing alveolar bone, believed to arise from periodontal ligament-derived tissue rather than being a true neoplasm.',
    clinical: [
      'Strong predilection for middle-aged Black women',
      'Typically bilateral and multiquadrant',
      'Usually asymptomatic unless secondarily infected via exposure to the oral cavity',
    ],
    radiology:
      "Multiple mixed radiolucent-radiopaque lesions with a lobulated, well-defined 'cotton-wool' appearance, typically in the periapical regions of multiple quadrants.",
    histopath:
      'Irregular trabeculae of metaplastic bone and cementum-like calcifications within a cellular fibrous connective tissue stroma; overlaps histologically with other cemento-osseous dysplasias.',
    management:
      'Generally managed conservatively with observation and good oral hygiene; surgery reserved for symptomatic, infected, or exposed lesions given risk of poor healing and osteomyelitis.',
    citation: 'Summerlin & Tomich, Oral Surg Oral Med Oral Pathol',
  },
  {
    code: 'BP-03',
    cat: 'BP',
    name: 'Central Giant Cell Granuloma',
    who: 'Benign intraosseous giant cell lesion',
    overview:
      'A benign but occasionally locally aggressive proliferative lesion of the jaws composed of multinucleated giant cells within a vascular, cellular fibrous stroma.',
    clinical: [
      'Predilection for children and young adults, female > male',
      'Anterior mandible crossing the midline is a classic site',
      'Non-aggressive form: slow growth, asymptomatic. Aggressive form: pain, rapid growth, root resorption, cortical perforation',
    ],
    radiology:
      "Unilocular or multilocular radiolucency, often with a 'soap-bubble' pattern; may show cortical thinning, perforation or root resorption in aggressive forms.",
    histopath:
      'Multinucleated giant cells scattered irregularly within a cellular, vascular fibrous stroma with hemosiderin deposits and areas of hemorrhage.',
    management:
      'Curettage with peripheral ostectomy for most lesions; intralesional corticosteroid injection, calcitonin or denosumab used as adjunct/alternative therapy for aggressive lesions.',
    citation: 'de Lange et al., Oral Oncology',
  },
  {
    code: 'SG-01',
    cat: 'SG',
    name: 'Pleomorphic Adenoma',
    who: 'Most common salivary gland neoplasm',
    overview:
      'A benign mixed tumor showing both epithelial and myoepithelial differentiation set in a variably chondromyxoid stroma, most frequently affecting the parotid gland.',
    clinical: [
      'Slow-growing, painless, firm mass — parotid tail is the classic site',
      'Minor salivary gland involvement favors the palate',
      'Facial nerve function typically preserved even with large parotid lesions',
    ],
    radiology:
      'On ultrasound/MRI: well-defined, lobulated, hypoechoic/T2-hyperintense mass; MRI is preferred for delineating deep lobe extension relative to the facial nerve plane.',
    histopath:
      'Biphasic tumor of epithelial and myoepithelial cells arranged in ducts, sheets and strands within a variable chondromyxoid or hyalinized stroma; true capsule often incomplete.',
    management:
      'Superficial or partial parotidectomy with a margin of normal tissue and facial nerve preservation; enucleation alone is avoided due to high recurrence risk from capsular pseudopod extensions.',
    citation: 'Ellis & Auclair, Tumors of the Salivary Glands, AFIP Atlas',
  },
  {
    code: 'SG-02',
    cat: 'SG',
    name: 'Mucoepidermoid Carcinoma',
    who: 'Most common salivary gland malignancy',
    overview:
      'A malignant salivary gland tumor composed of mucous, epidermoid and intermediate cells, with behavior ranging from indolent to aggressive depending on histologic grade.',
    clinical: [
      'Parotid gland most common site; palate most common intraoral site',
      'Low-grade tumors present as slow-growing, painless masses',
      'High-grade tumors may show rapid growth, pain, facial nerve involvement or ulceration',
    ],
    radiology:
      'Variable imaging appearance correlating with grade; low-grade lesions appear well-circumscribed, while high-grade tumors show infiltrative margins and may show nodal involvement on cross-sectional imaging.',
    histopath:
      'Mixture of mucin-secreting, epidermoid and intermediate cells forming cystic and solid nests; grading (low/intermediate/high) is based on cystic architecture, mitotic activity, necrosis and cellular atypia.',
    management:
      'Wide local excision with grade-appropriate margins; neck dissection and adjuvant radiotherapy considered for high-grade or advanced-stage disease.',
    citation: 'WHO Classification of Head and Neck Tumours, 5th ed. (2022)',
  },
  {
    code: 'SG-03',
    cat: 'SG',
    name: 'Mucocele / Ranula',
    who: 'Mucous extravasation or retention phenomenon',
    overview:
      'A common minor salivary gland lesion resulting from ductal rupture and mucin extravasation into surrounding tissue (or true retention within a dilated duct); a ranula is a mucocele of the floor of mouth involving the sublingual gland.',
    clinical: [
      'Lower lip is the most common site, frequently following trauma from biting',
      'Fluctuant, translucent bluish swelling',
      'History of recurrent rupture and refilling is characteristic',
    ],
    radiology:
      'Not typically imaged unless a plunging ranula is suspected, in which case ultrasound or MRI shows a well-defined cystic collection that may extend through the mylohyoid into the neck.',
    histopath:
      'Extravasation type: pool of mucin surrounded by granulation/inflammatory tissue without a true epithelial lining. Retention type: mucin within a duct lined by ductal epithelium.',
    management:
      'Excision of the mucocele along with the associated minor salivary gland lobule to prevent recurrence; marsupialization is the typical approach for a plunging ranula.',
    citation: 'Neville, Oral & Maxillofacial Pathology, 4th ed.',
  },
  {
    code: 'OM-01',
    cat: 'OM',
    name: 'Oral Lichen Planus',
    who: 'Chronic T-cell mediated mucocutaneous disease',
    overview:
      'An immunologically mediated inflammatory condition targeting basal keratinocytes of the oral mucosa, with a small but recognized potential for malignant transformation.',
    clinical: [
      'Bilateral, often symmetric buccal mucosa involvement is classic',
      "Reticular (Wickham's striae), erosive, atrophic, plaque and bullous clinical subtypes",
      'Erosive/atrophic forms may be symptomatic with burning pain',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis confirmed clinically and histopathologically rather than by imaging.',
    histopath:
      'Band-like subepithelial lymphocytic infiltrate hugging the epithelium-connective tissue interface, basal cell liquefactive degeneration, and saw-tooth rete ridges; Civatte bodies may be seen.',
    management:
      'Topical corticosteroids as first line for symptomatic disease; long-term surveillance recommended given a reported malignant transformation rate, particularly for erosive/atrophic forms.',
    citation: 'Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'OM-02',
    cat: 'OM',
    name: 'Leukoplakia',
    who: 'Potentially malignant oral disorder (clinical diagnosis of exclusion)',
    overview:
      'A predominantly white patch or plaque of the oral mucosa that cannot be characterized as any other definable lesion, carrying variable risk of epithelial dysplasia and malignant transformation.',
    clinical: [
      'Homogeneous (flat, uniform white) vs non-homogeneous (nodular, verrucous, erythroleukoplakic) subtypes',
      'Buccal mucosa, tongue and floor of mouth are common sites',
      'Floor-of-mouth and ventral tongue lesions carry higher dysplasia/malignancy risk',
    ],
    radiology:
      'Not applicable — assessment is clinical, with incisional biopsy required to establish histologic grade before any imaging is indicated for staging of confirmed malignancy.',
    histopath:
      'Hyperkeratosis with variable epithelial dysplasia, ranging from mild architectural disturbance to carcinoma in situ; grading follows a mild/moderate/severe dysplasia framework.',
    management:
      'Incisional biopsy is mandatory for diagnosis and dysplasia grading; excision considered for dysplastic lesions, with regular clinical review for non-dysplastic leukoplakia given recurrence potential.',
    citation: 'Warnakulasuriya et al., Oral Diseases, 2021',
  },
  {
    code: 'OM-03',
    cat: 'OM',
    name: 'Pyogenic Granuloma',
    who: 'Reactive vascular hyperplastic lesion',
    overview:
      'A common reactive, exophytic lesion of the oral mucosa composed of proliferating vascular tissue, arising in response to chronic low-grade local irritation or trauma.',
    clinical: [
      'Gingiva is by far the most common site',
      'Deep red to purple, often ulcerated, bleeds readily on manipulation',
      "Increased incidence during pregnancy ('pregnancy tumor/epulis') due to hormonal influence",
    ],
    radiology:
      'Not applicable — purely a soft tissue lesion; imaging is not routinely indicated unless bony involvement is clinically suspected.',
    histopath:
      'Lobular proliferation of capillaries and venules (lobular capillary hemangioma pattern) within an edematous, often ulcerated stroma with mixed inflammatory infiltrate.',
    management:
      'Conservative surgical excision down to the periosteum with removal of local irritants (calculus, overhangs); recurrence is common if the causative irritant is not eliminated.',
    citation: 'Neville, Oral & Maxillofacial Pathology, 4th ed.',
  },
  {
    code: 'TM-01',
    cat: 'TM',
    name: 'TMJ Internal Derangement',
    who: 'Disc-condyle positional disorder',
    overview:
      'An abnormal relationship between the articular disc and the condyle-fossa complex, most commonly anterior disc displacement, representing one of the most frequent causes of TMD.',
    clinical: [
      'Disc displacement with reduction: reciprocal clicking on opening/closing',
      "Disc displacement without reduction: limited mouth opening, deflection to the affected side ('closed lock')",
      'May be associated with myofascial pain and joint sounds',
    ],
    radiology:
      "MRI is the gold standard: T1/PD sagittal images assess disc position relative to the 12 o'clock condylar position; CBCT/CT assesses osseous changes such as flattening or osteophyte formation.",
    histopath:
      'Not routinely biopsied; imaging-based diagnosis. Advanced cases may show disc thinning, perforation and fibrocartilaginous degeneration on histology if surgically sampled.',
    management:
      'Conservative management first line: patient education, physiotherapy, occlusal splints and NSAIDs; arthrocentesis or arthroscopy for refractory disc displacement without reduction.',
    citation:
      'Schiffman et al., DC/TMD Consortium, J Oral Facial Pain Headache',
  },
  {
    code: 'TM-02',
    cat: 'TM',
    name: 'TMJ Subluxation / Hypermobility',
    who: 'Excessive translational joint mobility',
    overview:
      'A condition in which the condyle translates anterior to the articular eminence during maximal opening, with self-reduction, reflecting ligamentous laxity or eminence morphology.',
    clinical: [
      "Recurrent sensation of the jaw 'catching' or 'popping out' at wide opening",
      'May progress to frank dislocation requiring manual reduction',
      'Often bilateral; associated with generalized joint hypermobility in some patients',
    ],
    radiology:
      'CBCT is used to assess eminence steepness/height and condylar morphology; dynamic MRI or video fluoroscopy can capture condylar position through the full range of opening.',
    histopath:
      'Not applicable — a biomechanical/positional diagnosis rather than a histopathologic one.',
    management:
      'Conservative measures (habit modification, limiting wide opening) first line; escalation to sclerotherapy/prolotherapy, eminectomy or eminence augmentation for recurrent, refractory cases.',
    citation: 'Akinbami, Head & Face Medicine, 2011',
  },
  {
    code: 'MI-01',
    cat: 'MI',
    name: "Ludwig's Angina",
    who: 'Rapidly spreading bilateral cellulitis of the floor of mouth',
    overview:
      'A potentially life-threatening bilateral cellulitis involving the submandibular, sublingual and submental spaces simultaneously, most often of odontogenic origin, with high risk of airway compromise.',
    clinical: [
      "Bilateral, firm, 'woody' submandibular swelling with elevation of the floor of mouth and tongue",
      "Trismus, dysphagia, drooling and muffled ('hot potato') voice",
      'Rapid progression; airway obstruction is the primary life-threatening concern',
    ],
    radiology:
      'Contrast-enhanced CT of the neck is used to delineate the extent of fascial space involvement and identify drainable collections versus diffuse phlegmon, while never delaying airway management.',
    histopath:
      'Not applicable for acute diagnosis — a clinical and radiologic diagnosis; any surgically obtained tissue shows nonspecific acute suppurative inflammation.',
    management:
      'Airway is the first priority (may require awake fibre-optic intubation or tracheostomy), followed by empirical broad-spectrum IV antibiotics, surgical decompression of involved spaces, and removal of the odontogenic source.',
    citation: 'Flynn, Oral Maxillofac Surg Clin North Am',
  },
  {
    code: 'MI-02',
    cat: 'MI',
    name: 'Odontogenic Osteomyelitis',
    who: 'Suppurative or non-suppurative infection of jaw bone/marrow',
    overview:
      'An inflammatory condition of the medullary bone and marrow, most commonly of dental origin, ranging from acute suppurative to chronic sclerosing forms depending on host factors and virulence.',
    clinical: [
      'Deep, persistent pain, swelling and paresthesia (mandible) are common',
      'Chronic forms may show intraoral/extraoral sinus tracts and sequestration',
      'Risk factors include diabetes, immunosuppression and bisphosphonate/antiresorptive therapy',
    ],
    radiology:
      "Early disease may show minimal radiographic change; established disease shows a mixed radiolucent-radiopaque 'moth-eaten' pattern with sequestra, involucrum formation and periosteal reaction.",
    histopath:
      'Necrotic bone with empty osteocyte lacunae, bacterial colonization, and a mixed acute/chronic inflammatory infiltrate within the marrow spaces; chronic forms show reactive new bone formation.',
    management:
      'Culture-directed antibiotic therapy combined with surgical debridement/sequestrectomy and removal of the odontogenic source; hyperbaric oxygen considered as an adjunct in refractory or radiation-associated cases.',
    citation: 'Baltensperger & Eyrich, Osteomyelitis of the Jaws',
  },
  {
    code: 'OC-04',
    cat: 'OC',
    name: 'Nasopalatine Duct Cyst',
    who: 'Most common non-odontogenic developmental cyst',
    overview:
      'A developmental cyst arising from remnants of the nasopalatine duct within the incisive canal, representing the most common non-odontogenic cyst of the oral cavity.',
    clinical: [
      'Swelling of the anterior palate, often near the midline',
      'May be asymptomatic or cause a salty discharge if it drains intraorally',
      'Occurs across a wide age range, peak in the 4th–6th decade',
    ],
    radiology:
      "Well-defined, corticated radiolucency in the midline of the anterior maxilla, classically described as 'heart-shaped' when superimposed over the nasal spine; must be distinguished from a normal enlarged incisive canal.",
    histopath:
      'Lined by variable epithelium — respiratory (ciliated pseudostratified columnar), stratified squamous, or a mixture — reflecting its origin near the junction of oral and nasal cavities; contains neurovascular bundles from the incisive canal in the wall.',
    management:
      'Surgical enucleation via a palatal approach; recurrence is uncommon and prognosis is excellent.',
    citation: 'Neville, Oral & Maxillofacial Pathology, 4th ed.',
  },
  {
    code: 'OC-05',
    cat: 'OC',
    name: 'Calcifying Odontogenic Cyst (Gorlin Cyst)',
    who: 'Developmental cyst with ghost cell keratinization',
    overview:
      "An uncommon developmental cystic lesion characterized by an odontogenic epithelial lining with distinctive 'ghost cell' keratinization, occasionally associated with an odontoma.",
    clinical: [
      'Wide age range; often diagnosed in the 2nd–3rd decade',
      'Anterior jaws affected more than posterior, maxilla and mandible roughly equal',
      'Presents as a slow-growing, usually painless swelling',
    ],
    radiology:
      'Well-defined unilocular radiolucency, sometimes with scattered radiopaque foci if calcification or an associated odontoma is present; may cause displacement of adjacent teeth.',
    histopath:
      "Ameloblastoma-like basal cell layer with an overlying stellate reticulum-like layer, and characteristic 'ghost cells' (eosinophilic, anucleate epithelial cells) that may calcify.",
    management:
      'Conservative enucleation with curettage; recurrence is rare, but the rare associated dentinogenic ghost cell tumor variant warrants more aggressive excision.',
    citation: 'WHO Classification of Head and Neck Tumours, 5th ed. (2022)',
  },
  {
    code: 'OT-04',
    cat: 'OT',
    name: 'Odontogenic Myxoma',
    who: 'Locally infiltrative odontogenic mesenchymal tumor',
    overview:
      'A benign but locally infiltrative tumor thought to arise from the dental papilla or follicle, composed of spindle and stellate cells within an abundant myxoid matrix, lacking a true capsule.',
    clinical: [
      'Peak incidence 2nd–3rd decade',
      'Painless expansion of the jaw, mandible more common than maxilla',
      'Teeth may be displaced or show root resorption; can grow to large size before detection',
    ],
    radiology:
      "Multilocular radiolucency with a characteristic 'soap-bubble', 'honeycomb' or 'tennis racket' trabecular pattern; margins are typically non-corticated, reflecting the infiltrative nature of the lesion.",
    histopath:
      'Loosely arranged spindle- and stellate-shaped cells with long, fine cytoplasmic processes set in an abundant myxoid/mucoid stroma with scant collagen; islands of odontogenic epithelial rests may be seen.',
    management:
      'Wide local excision or segmental resection is preferred over simple curettage given the infiltrative growth pattern and high recurrence rate with conservative treatment.',
    citation: 'Reichart & Philipsen, Odontogenic Tumors and Allied Lesions',
  },
  {
    code: 'OT-05',
    cat: 'OT',
    name: 'Adenomatoid Odontogenic Tumor (AOT)',
    who: 'Benign, encapsulated odontogenic epithelial tumor',
    overview:
      "A benign, slow-growing, well-encapsulated tumor often described by the '2/3 rule' — two-thirds occur in young females, two-thirds in the maxilla, and two-thirds are associated with an unerupted canine.",
    clinical: [
      'Typically diagnosed in the 2nd decade of life',
      'Painless swelling, frequently discovered when investigating a delayed-erupting canine',
      'Anterior jaws strongly favored over posterior',
    ],
    radiology:
      "Well-defined unilocular radiolucency surrounding the crown (and often part of the root) of an unerupted tooth, occasionally containing fine radiopaque flecks ('snowflake' calcifications).",
    histopath:
      'Encapsulated tumor composed of spindle-shaped epithelial cells arranged in whorled nodules, rosette-like structures, and duct-like structures lined by columnar cells; eosinophilic material and small calcifications are common.',
    management:
      "Conservative enucleation is curative; the tumor's true capsule makes complete removal straightforward with essentially no recurrence.",
    citation: 'Philipsen & Reichart, Oral Oncology',
  },
  {
    code: 'OT-06',
    cat: 'OT',
    name: 'Calcifying Epithelial Odontogenic Tumor (Pindborg Tumor)',
    who: 'Locally invasive odontogenic epithelial tumor',
    overview:
      'A rare, benign but locally invasive tumor characterized by sheets of polyhedral epithelial cells and distinctive amyloid-like material that undergoes concentric (Liesegang ring) calcification.',
    clinical: [
      'Typically diagnosed in the 4th–5th decade',
      'Painless swelling, posterior mandible most common site',
      'Roughly half of cases are associated with an impacted tooth',
    ],
    radiology:
      "Unilocular or multilocular radiolucency with variable amounts of scattered radiopaque calcifications, sometimes producing a 'driven-snow' pattern; margins may be poorly defined, reflecting local invasiveness.",
    histopath:
      'Sheets and islands of polyhedral epithelial cells with distinct intercellular bridges and nuclear pleomorphism (without atypical mitoses); eosinophilic amyloid-like material shows concentric Liesegang-ring calcification.',
    management:
      'Wide local excision with a margin of normal bone due to local infiltrative behavior; recurrence rates are higher than AOT but lower than ameloblastoma.',
    citation: 'Reichart & Philipsen, Odontogenic Tumors and Allied Lesions',
  },
  {
    code: 'BP-04',
    cat: 'BP',
    name: 'Ossifying Fibroma',
    who: 'True benign fibro-osseous neoplasm',
    overview:
      'A benign, well-demarcated fibro-osseous neoplasm of periodontal ligament origin, distinguished from fibrous dysplasia by its true neoplastic nature and well-defined margins that allow enucleation.',
    clinical: [
      'Predilection for females in the 3rd–4th decade',
      'Posterior mandible most common site',
      'Slow-growing, painless expansion; the juvenile variant can grow more aggressively in children',
    ],
    radiology:
      'Well-defined, often corticated radiolucent-to-mixed lesion that may show a radiolucent rim; unlike fibrous dysplasia, it has a distinct border that separates it from surrounding normal bone.',
    histopath:
      'Cellular fibrous stroma containing varying proportions of woven bone trabeculae (often with osteoblastic rimming) and/or cementum-like spherules; well demarcated from adjacent normal bone.',
    management:
      "Enucleation or local excision, made feasible by the lesion's clear demarcation from surrounding bone; recurrence is uncommon for the conventional adult form.",
    citation:
      'El-Naggar et al., WHO Classification of Head and Neck Tumours, 5th ed.',
  },
  {
    code: 'BP-05',
    cat: 'BP',
    name: 'Osteoma',
    who: 'Benign osteogenic neoplasm',
    overview:
      'A slow-growing benign tumor composed of mature compact or cancellous bone, occurring centrally, peripherally on the cortical surface, or extraskeletally in soft tissue.',
    clinical: [
      'Often asymptomatic and discovered incidentally',
      'Peripheral osteomas favor the mandible (angle, condyle, lingual surface) and paranasal sinuses',
      'Multiple osteomas, especially of the jaws, warrant screening for Gardner syndrome',
    ],
    radiology:
      'Well-circumscribed, densely radiopaque, sclerotic mass; peripheral lesions appear as a pedunculated or sessile bony protuberance on the cortical surface.',
    histopath:
      'Mature, dense lamellar (compact-type) or cancellous (trabecular-type) bone with minimal fibrovascular marrow; no significant cellular atypia.',
    management:
      'Observation for small, asymptomatic lesions; surgical excision reserved for lesions causing functional impairment, asymmetry, or diagnostic uncertainty.',
    citation: 'Neville, Oral & Maxillofacial Pathology, 4th ed.',
  },
  {
    code: 'SG-04',
    cat: 'SG',
    name: 'Warthin Tumor',
    who: 'Benign papillary cystadenoma lymphomatosum',
    overview:
      'The second most common benign salivary gland tumor, almost exclusively arising in the parotid gland, with a strong association with cigarette smoking.',
    clinical: [
      'Strong male and smoker predilection historically, though the gap is narrowing',
      'Slow-growing, soft, fluctuant mass in the tail of the parotid',
      'Bilateral or multifocal presentation in up to 10–15% of cases',
    ],
    radiology:
      'On ultrasound: well-defined, hypoechoic mass with cystic spaces; on CT/MRI, characteristically shows increased uptake on technetium-99m pertechnetate scintigraphy, a feature relatively specific among salivary tumors.',
    histopath:
      'Bilayered oncocytic (eosinophilic) epithelial cells lining papillary cystic structures, set within a dense lymphoid stroma that often contains germinal centers.',
    management:
      'Superficial parotidectomy or extracapsular dissection; excellent prognosis with low recurrence, largely related to multifocality rather than true recurrence.',
    citation: 'Ellis & Auclair, Tumors of the Salivary Glands, AFIP Atlas',
  },
  {
    code: 'SG-05',
    cat: 'SG',
    name: 'Adenoid Cystic Carcinoma',
    who: 'Malignant salivary gland tumor with neurotropism',
    overview:
      'A malignant salivary gland tumor notorious for perineural invasion, slow but relentless local growth, and a propensity for late distant (particularly pulmonary) metastasis even after apparently successful treatment.',
    clinical: [
      'Minor salivary glands (palate) and major glands both affected',
      'Pain and facial nerve/paresthesia symptoms are disproportionately common due to perineural spread',
      'Indolent course but poor long-term survival due to late recurrence/metastasis',
    ],
    radiology:
      'MRI is preferred to trace perineural spread along major nerve trunks (e.g., along the facial or trigeminal nerve courses); cross-sectional imaging also assesses bony invasion and regional/distant spread.',
    histopath:
      "Cribriform ('Swiss cheese'), tubular, and solid growth patterns of basaloid cells with hyperchromatic nuclei; pseudocysts contain basement membrane-like material; marked perineural invasion is characteristic.",
    management:
      'Wide surgical excision with attention to nerve margins, frequently combined with adjuvant radiotherapy given the propensity for perineural spread and positive margins; long-term surveillance is essential given late metastatic potential.',
    citation: 'WHO Classification of Head and Neck Tumours, 5th ed. (2022)',
  },
  {
    code: 'OM-04',
    cat: 'OM',
    name: 'Pemphigus Vulgaris',
    who: 'Autoimmune intraepithelial blistering disease',
    overview:
      'A potentially life-threatening autoimmune disease in which IgG autoantibodies against desmoglein 3 (and often desmoglein 1) cause loss of keratinocyte adhesion (acantholysis), frequently presenting first in the oral cavity.',
    clinical: [
      'Oral lesions are often the first sign, preceding skin involvement by weeks to months',
      'Painful, easily ruptured bullae leaving irregular erosions',
      'Positive Nikolsky sign (extension of a blister with lateral pressure on adjacent skin/mucosa)',
    ],
    radiology:
      'Not applicable — diagnosis relies on clinical examination, histopathology and direct immunofluorescence rather than imaging.',
    histopath:
      "Suprabasal intraepithelial acantholysis producing a split just above the basal layer, with basal cells remaining attached to the basement membrane in a 'row of tombstones' pattern; direct immunofluorescence shows intercellular IgG and C3 deposition.",
    management:
      'Systemic corticosteroids remain the mainstay, often combined with steroid-sparing immunosuppressants (e.g., rituximab, azathioprine, mycophenolate); managed jointly with dermatology given systemic risk.',
    citation: 'Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'OM-05',
    cat: 'OM',
    name: 'Recurrent Aphthous Stomatitis',
    who: 'Recurrent idiopathic ulcerative mucosal condition',
    overview:
      'One of the most common oral mucosal conditions, characterized by recurrent, painful, round-to-ovoid ulcers of unknown definitive etiology, with minor, major and herpetiform clinical subtypes.',
    clinical: [
      'Minor aphthae: <10mm, heal within 10–14 days without scarring, most common subtype',
      'Major aphthae: >10mm, deeper, may take weeks to heal and can scar',
      'Confined to non-keratinized, movable mucosa (labial/buccal mucosa, floor of mouth, soft palate, ventral tongue)',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis made on clinical grounds and history of recurrence.',
    histopath:
      'Non-specific ulceration with a fibrinopurulent membrane overlying granulation tissue and a mixed inflammatory infiltrate; histology is used mainly to exclude other diagnoses rather than to confirm RAS.',
    management:
      "A stepwise, severity-tiered approach. First: identify and correct contributing factors — hematinic deficiency (iron, B12, folate), which reduces recurrence when repleted, and screening for systemic disease (celiac, IBD, Behçet's, cyclic neutropenia, HIV) in atypical, severe, or refractory cases. First-line topical therapy: high-potency topical corticosteroids (e.g., clobetasol or fluocinonide 0.05% gel, or a dexamethasone rinse) applied directly to the ulcer, most effective when started at the prodrome; amlexanox 5% oral paste is a purpose-approved option shown in trials to reduce pain and time to healing. Symptom control: topical coating/analgesic agents (benzydamine rinse, viscous lidocaine used cautiously) and chlorhexidine rinse to limit secondary infection, though rinses do not reduce recurrence. A single application of chemical (silver nitrate) or diode laser cauterization can give rapid pain relief for an individual ulcer. For major or herpetiform disease refractory to topical measures: intralesional corticosteroid injection, or systemic therapy (colchicine, pentoxifylline, or — for severe refractory cases under specialist supervision given teratogenicity and neuropathy risk — thalidomide, all supported by controlled trial or strong case-series evidence).",
    citation: 'Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'OM-06',
    cat: 'OM',
    name: 'Chronic Ulcerative Stomatitis',
    who: 'Immune-mediated, corticosteroid-refractory disorder mimicking erosive OLP',
    overview:
      'A rare, chronic immune-mediated disorder causing painful oral erosions and ulcers that closely mimic erosive oral lichen planus (OLP) clinically and histologically, but are characteristically refractory to corticosteroid therapy. Chronic ulcerative stomatitis (CUS) is strongly female-predominant (93% of the roughly 73 reported cases), typically affecting middle-aged to older women, and is defined immunologically by a stratified epithelium-specific antinuclear antibody (SES-ANA) targeting the ΔNp63α isoform of p63. Skin involvement occurs in about 22.5% of cases and can precede or follow oral disease by years to decades. The condition is underrecognized, with a mean diagnostic delay of roughly 6 years from onset, largely because of its clinical overlap with erosive OLP.',
    clinical: [
      'Chronic, painful oral erosions and ulcers, often with white hyperkeratotic striae radiating from the ulcer border, closely resembling erosive OLP',
      'Most common intraoral sites: buccal mucosa, gingiva (presenting as desquamative gingivitis), and tongue (ventral and lateral borders); less commonly the labial mucosa and hard palate; the soft palate and oropharynx are essentially never involved',
      'Mean age at diagnosis approximately 62 years; a positive Nikolsky sign is reported in a minority of cases',
      'Cutaneous involvement in roughly a quarter of cases (lichen planus-like or non-specific skin/nail lesions), which may precede or follow oral disease by years to decades',
      'The defining clinical clue is a poor or absent response to topical and systemic corticosteroid therapy — a feature that should prompt reconsideration of a working diagnosis of erosive OLP',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue disease diagnosed by clinical, histopathologic, and immunologic criteria rather than imaging.',
    histopath:
      'Routine H&E findings are non-specific and frequently indistinguishable from erosive OLP: lichenoid interface change with a band-like subepithelial infiltrate, saw-tooth rete ridges, basal cell vacuolar degeneration, and Civatte bodies. The most useful histologic clue is the composition of the infiltrate — a mixed population of lymphocytes AND plasma cells (seen in roughly two-thirds of cases) rather than the predominantly pure T-lymphocytic infiltrate typical of OLP, though this overlap is not fully reliable in isolation. Direct immunofluorescence (DIF) is the diagnostic gold standard, showing a distinctive speckled pattern of IgG deposition confined to the lower third of the epithelium against nuclei of basal and parabasal keratinocytes — the SES-ANA. The target autoantigen (CUSP) has been identified as ΔNp63α, a p63 isoform essential for maintaining basal-layer epithelial integrity; disrupted ΔNp63α function is proposed to underlie the poor epithelial healing and chronic ulceration characteristic of the disease.',
    management:
      "Diagnosis requires the clinical major criterion (chronic painful oral erosions/ulcers) plus either the DIF major criterion (typical speckled SES-ANA pattern) or, when DIF is unavailable or inconclusive, four supporting minor criteria spanning clinical, histopathologic, indirect immunofluorescence/laboratory, and therapeutic features, per the proposed updated diagnostic criteria. Corticosteroids — topical or systemic — are characteristically disappointing, with the large majority of cases showing no or only partial, relapsing response; this poor response is itself a key diagnostic clue distinguishing the disease from erosive OLP. In contrast, antimalarial therapy — particularly hydroxychloroquine at 200mg/day or higher (up to 400–800mg/day in refractory cases) — produces good, often dramatic clinical response, alone or combined with low-dose corticosteroids, and is considered first-line therapy. Long-term maintenance is typically required given the chronic relapsing course, with periodic monitoring for hydroxychloroquine toxicity (retinopathy) during extended treatment. Any biopsy-confirmed 'erosive OLP' that fails to respond to corticosteroids as expected should prompt DIF testing to exclude this condition and avoid the substantial diagnostic delay commonly reported in the literature.",
    citation:
      'Azzi et al., Chronic Ulcerative Stomatitis: A Comprehensive Review and Proposal for Diagnostic Criteria, Oral Diseases 25:1465–1491 (2019)',
  },
  {
    code: 'TM-03',
    cat: 'TM',
    name: 'TMJ Osteoarthritis',
    who: 'Degenerative joint disease of the TMJ',
    overview:
      'A degenerative condition of the temporomandibular joint characterized by breakdown of articular cartilage and remodeling of subchondral bone, often occurring secondary to chronic internal derangement or parafunction.',
    clinical: [
      'Crepitus (grinding/grating joint sound) is characteristic, distinguishing it from the clicking of disc displacement',
      'Pain with function, morning stiffness, and gradually reduced range of motion',
      'More common in older patients and those with a history of long-standing TMD',
    ],
    radiology:
      'CBCT/CT shows flattening, erosion, osteophyte formation, and subchondral sclerosis or cyst formation of the condylar head; MRI can concurrently assess disc position and joint effusion.',
    histopath:
      'Not routinely biopsied; when sampled, shows fibrillation and loss of articular cartilage, subchondral bone remodeling, and osteophyte formation with fibrocartilaginous repair tissue.',
    management:
      'Conservative management (patient education, soft diet, NSAIDs, physiotherapy, splints) is first line; intra-articular corticosteroid or hyaluronic acid injections and, rarely, joint replacement are reserved for refractory advanced disease.',
    citation:
      'Schiffman et al., DC/TMD Consortium, J Oral Facial Pain Headache',
  },
  {
    code: 'TM-04',
    cat: 'TM',
    name: 'Juvenile TMJ Anterior Disc Displacement (Yang Staging System)',
    who: 'MRI-based staging of juvenile ADD and condylar resorption',
    overview:
      'A five-stage (0–4) MRI-based staging system developed for juvenile anterior disc displacement (ADD), designed to link the degree of condylar resorption and disc status directly to a treatment protocol rather than describing disc position alone. In a cohort of 522 juvenile patients (780 joints), the system showed significantly better prognostic stratification than the Wilkes classification, with higher stages and absence of treatment both independently predicting deterioration (C-index 0.87). Stages 3 and 4 are proposed to represent what has traditionally been termed idiopathic condylar resorption.',
    clinical: [
      'Stage 0: basic disc shape with normal condylar shape/height and normal subchondral marrow',
      'Stage 1: basic disc shape with mild/local condylar resorption but preserved height, and top-of-condyle marrow reduction',
      'Stage 2: basic disc shape with moderate condylar resorption and reduced condylar height; mildly reduced marrow',
      'Stage 3 (A/B): basic or distorted disc with severe condylar resorption and moderately reduced marrow, subdivided by disc shape/length',
      'Stage 4 (A/B): same condylar/disc findings as stage 3 but with inflammatory marrow change, severe reduction, or total marrow absence',
    ],
    radiology:
      'MRI is the primary staging tool. Subchondral bone marrow signal is graded relative to brain intensity on the same study: normal (hyperintense to brain), mild (isointense), moderate (hypointense), and severe (no signal) — a reference scale that tracks the ability of the condyle to regenerate.',
    histopath:
      'Not applicable — a staging system based entirely on MRI signal and morphology rather than tissue biopsy.',
    management:
      'Stages 0, 1, 2 and 3A: disc reposition treatment (functional splint therapy, or arthroscopic/open disc repositioning surgery). Stage 3B: repeat MRI at 6–12 months to confirm whether resorption has stopped; if stable, dentofacial deformity is corrected with orthodontics/orthognathic surgery without TMJ intervention; if resorption continues, manage as stage 4. Stage 4: condylar bone marrow regeneration is considered unlikely, so the condyle is resected and reconstructed with a costochondral graft or total alloplastic TMJ replacement.',
    citation:
      'Shen, Xie, Ma, Abdelrehem, Zhang & Yang, Scientific Reports 9:5644 (2019)',
  },
  {
    code: 'TM-05',
    cat: 'TM',
    name: 'TMJ Internal Derangement (Hegab MRI/Clinical Classification)',
    who: 'Combined MRI and clinical staging guiding nonsurgical treatment',
    overview:
      'A staging system for TMJ internal derangement built on the original Wilkes classification but extended to incorporate lateral pterygoid muscle (LPM) pathology, joint effusion, direction of disc displacement (anterior versus posterior), condylar degenerative change, and integrity of the posterior attachment (pseudodisk formation) — factors the authors argue are needed because disc displacement and clinical symptoms do not always correlate. Validated in 435 patients (747 joints) with a dedicated nonsurgical treatment protocol mapped to each stage/substage, the system produced significant improvement in mouth opening, pain (VAS), and joint sounds across nearly all subgroups at 12 months.',
    clinical: [
      'Stage 0: normal condyle-disc-fossa relationship, normal LPM, no effusion',
      'Stage 1A/1B: normal disc position with LPM pathology/effusion (1A) or disc degeneration, perforation, or stuck disc with condylar degenerative change (1B)',
      'Stage 2A/2B/2C: anterior disc displacement WITH reduction on opening — subdivided by effusion/LPM change (2A), degenerative bone/disc change (2B), or condylar hypertranslation (2C)',
      'Stage 3A/3B/3C: anterior disc displacement WITHOUT reduction — subdivided by effusion/LPM change (3A), degenerative bone/disc change (3B), or pseudodisk formation with or without perforation (3C)',
      'Stage 4: posterior disc displacement, typically with more severe condylar degenerative change',
    ],
    radiology:
      'Bilateral oblique sagittal T1- and T2-weighted MRI in closed- and open-mouth position (plus proton-density sequences) is used to assess disc position and direction, joint effusion (high T2 signal in the joint space), LPM signal change (hypertrophy, contracture, or fatty atrophy), condylar flattening/erosion/osteophytes, and posterior attachment perforation or pseudodisk formation.',
    histopath:
      'Not applicable — a combined imaging and clinical staging system rather than a tissue diagnosis.',
    management:
      'A hard maxillary occlusal splint (thickness graded 3–6mm by stage/severity) worn continuously except while eating is the primary nonsurgical modality at every stage, combined with functional modification (habit awareness, avoiding wide yawning/hard biting) and physiotherapy for muscle-related substages. Chondroitin sulfate/glucosamine is added for substages with mild degenerative change. Arthrocentesis with hyaluronic acid injection is used for stuck disc/disc degeneration substages, platelet-rich plasma (PRP) injection for moderate-to-severe degenerative bone change, and autologous blood injection (with the splint left in place) for condylar hypertranslation/hypermobility substages.',
    citation:
      'Hegab, Abd Al Hameed & Karam, Scientific Reports 11:20917 (2021)',
  },
  {
    code: 'MI-03',
    cat: 'MI',
    name: 'Medication-Related Osteonecrosis of the Jaw (MRONJ)',
    who: 'Antiresorptive/antiangiogenic drug-associated bone necrosis',
    overview:
      'Exposed, necrotic jaw bone persisting for more than eight weeks in a patient with current or prior exposure to antiresorptive (bisphosphonate, denosumab) or antiangiogenic therapy, without a history of radiation to the jaws.',
    clinical: [
      'Exposed necrotic bone intraorally or extraorally, often following extraction or denture trauma',
      'May be asymptomatic initially or present with pain, swelling, suppuration and sinus tract formation',
      'Staged 0–3 based on clinical and radiographic findings',
    ],
    radiology:
      "Panoramic/CBCT imaging shows sclerotic bone, widened periodontal ligament space in early stages, and sequestrum formation with a 'moth-eaten' pattern of bone destruction in advanced disease.",
    histopath:
      'Necrotic bone with empty osteocyte lacunae and bacterial colonization (often Actinomyces), similar in appearance to osteomyelitis, reflecting impaired bone turnover and healing capacity.',
    management:
      'Conservative management for early stages (antimicrobial mouth rinse, systemic antibiotics for infection, minimizing further trauma); surgical debridement/resection reserved for advanced, refractory disease. Elective dentoalveolar surgery is minimized in at-risk patients, ideally with a drug-holiday discussion with the prescribing physician where appropriate.',
    citation: 'AAOMS Position Paper on MRONJ, 2022 Update',
  },
  {
    code: 'INF-01',
    cat: 'INF',
    name: 'Oral Candidiasis',
    who: 'Opportunistic fungal infection',
    overview:
      'An opportunistic infection caused by overgrowth of Candida species, most commonly C. albicans, favored by local (denture wear, xerostomia, inhaled steroids) or systemic (immunosuppression, antibiotic use, diabetes) predisposing factors.',
    clinical: [
      'Pseudomembranous type: removable white plaques that leave an erythematous base when wiped',
      'Erythematous type: red, often symptomatic patches, classically under a denture (denture stomatitis) or on the dorsal tongue',
      'Angular cheilitis: fissuring and erythema at the oral commissures, often a mixed candidal/bacterial process',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue infection diagnosed clinically, with confirmation by smear, culture, or biopsy rather than imaging.',
    histopath:
      'Superficial fungal hyphae and yeast forms (best seen with PAS stain) invading the parakeratin layer, accompanied by a mixed inflammatory infiltrate and epithelial hyperplasia in chronic forms.',
    management:
      'Correction of predisposing factors (denture hygiene, inhaler technique, glycemic control) alongside topical antifungals (nystatin, clotrimazole) for localized disease; systemic azoles reserved for refractory, extensive, or immunocompromised cases.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'INF-02',
    cat: 'INF',
    name: 'Herpes Simplex Virus Infection',
    who: 'Primary and recurrent HSV-1/HSV-2 oral disease',
    overview:
      'Primary infection (typically HSV-1) most often presents as acute herpetic gingivostomatitis in children, after which the virus establishes latency in the trigeminal ganglion with potential for recurrent reactivation.',
    clinical: [
      'Primary infection: widespread painful vesicles/ulcers, gingival erythema, fever and lymphadenopathy in children',
      'Recurrent disease: herpes labialis (vesicles at the vermilion border) or, less commonly, recurrent intraoral lesions confined to keratinized mucosa (hard palate, attached gingiva)',
      'Triggers for reactivation include sun exposure, stress, and immunosuppression',
    ],
    radiology:
      'Not applicable — a mucocutaneous viral diagnosis made clinically, with viral culture, PCR, or Tzanck smear used for confirmation when needed.',
    histopath:
      'Intraepithelial vesicles with acantholysis and multinucleated epithelial giant cells showing characteristic nuclear molding and margination of chromatin (Tzanck cells).',
    management:
      'This entry covers HSV-1/HSV-2 disease broadly; see Primary Herpetic Gingivostomatitis (INF-09) for the detailed, evidence-based management of the primary pediatric presentation. In brief: primary infection is managed with supportive care (hydration, analgesia) and early antiviral therapy in children presenting within the first few days of onset. Recurrent disease (herpes labialis or intraoral recurrence): topical or short-course systemic antivirals (acyclovir/valacyclovir/famciclovir) started at the prodrome shorten lesion duration; daily suppressive antiviral therapy is used for patients with frequent (≥6/year) or severe recurrences.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'INF-03',
    cat: 'INF',
    name: 'Varicella Zoster Virus (Herpes Zoster)',
    who: 'Reactivation of latent VZV within a sensory ganglion',
    overview:
      'Herpes zoster represents reactivation of latent varicella zoster virus (following primary chickenpox infection) within a dorsal root or cranial nerve ganglion, producing a dermatomal vesicular eruption; trigeminal nerve involvement can produce intraoral lesions.',
    clinical: [
      'Unilateral, dermatomal distribution strictly respecting the midline — a key distinguishing clinical feature',
      'Prodromal pain, burning, or paresthesia often precedes the vesicular eruption by 1–4 days',
      'Ophthalmic division involvement (Hutchinson sign on the nose tip) signals risk of ocular complications; Ramsay Hunt syndrome describes geniculate ganglion involvement with facial palsy and ear/oral vesicles',
    ],
    radiology:
      'Not applicable — a clinical diagnosis based on the characteristic dermatomal distribution, supported by PCR or direct fluorescent antibody testing when needed.',
    histopath:
      'Intraepithelial vesicle formation with acantholysis and multinucleated giant cells, histologically indistinguishable from HSV; clinical distribution is the key differentiator.',
    management:
      'Systemic antiviral therapy (acyclovir, valacyclovir, or famciclovir), ideally started within 72 hours of onset, together with analgesia; postherpetic neuralgia is the most significant long-term complication, more common in older patients.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-01',
    cat: 'PW',
    name: 'Leukoedema',
    who: 'Benign variant of normal oral mucosa',
    overview:
      'An extremely common, benign developmental variant of the buccal mucosa caused by intracellular edema of spinous epithelial cells, with a strong association with tobacco use though it is not itself premalignant.',
    clinical: [
      'Diffuse, filmy, greyish-white opalescent change of the buccal mucosa, usually bilateral',
      'Classic diagnostic feature: the whiteness disappears when the mucosa is stretched, distinguishing it from true leukoplakia',
      'More pronounced and more frequently reported in individuals with darker mucosal pigmentation',
    ],
    radiology:
      'Not applicable — a benign mucosal variant diagnosed on clinical examination alone.',
    histopath:
      'Thickened epithelium with marked intracellular edema of spinous cells, parakeratosis, and broad, elongated rete ridges; no dysplasia is present.',
    management:
      'No treatment is required; reassurance and stretch-test demonstration are sufficient once the diagnosis is confirmed clinically.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-02',
    cat: 'PW',
    name: 'Hairy Tongue',
    who: 'Benign filiform papillary hypertrophy',
    overview:
      'A benign condition characterized by elongation (hypertrophy) and delayed desquamation of the filiform papillae on the dorsal tongue, which then trap bacteria, fungi, and debris leading to surface discoloration.',
    clinical: [
      'Elongated, matted papillae on the posterior-mid dorsal tongue, often black or brown but occasionally yellow/green (chromogenic bacteria) or white',
      'Associated with poor oral hygiene, tobacco use, antibiotic therapy, xerostomia, and soft diet',
      'Usually asymptomatic, though halitosis or an altered/metallic taste may be reported',
    ],
    radiology:
      'Not applicable — a clinical diagnosis based on the characteristic dorsal tongue appearance.',
    histopath:
      'Marked elongation of filiform papillae with hyperparakeratosis and surface colonization by bacteria and fungal organisms; rarely biopsied given the characteristic clinical picture.',
    management:
      'Mechanical debridement (tongue scraping/brushing), correction of predisposing factors, and discontinuation of the offending agent where possible; resolves once contributing factors are addressed.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-03',
    cat: 'PW',
    name: 'Melanotic Macule',
    who: 'Benign focal mucosal pigmentation',
    overview:
      'A benign, flat, well-demarcated area of increased melanin deposition in the oral mucosa, analogous to a labial or cutaneous freckle, occurring in the absence of an increased number of melanocytes.',
    clinical: [
      'Solitary, uniformly brown-to-black macule, most common on the lower lip vermilion and gingiva',
      'Typically small (<1cm) with well-defined borders and stable size over time',
      'Multiple melanotic macules may prompt consideration of Peutz-Jeghers or Laugier-Hunziker syndromes',
    ],
    radiology:
      'Not applicable — a pigmented soft tissue lesion evaluated clinically and, when indicated, histopathologically.',
    histopath:
      'Increased melanin pigment within the basal keratinocyte layer with a normal number of melanocytes, and melanin incontinence with melanophages in the superficial lamina propria.',
    management:
      'Biopsy is recommended for any pigmented lesion with atypical features (irregular borders, rapid growth, elevation, recent onset in an adult) to exclude melanoma; classic stable macules may be followed clinically or biopsied for definitive reassurance.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-04',
    cat: 'PW',
    name: 'Amalgam Tattoo',
    who: 'Iatrogenic foreign body pigmentation',
    overview:
      'The most common cause of solitary oral pigmentation, resulting from traumatic implantation of dental amalgam particles into the soft tissue during restorative procedures, extractions, or apicoectomies.',
    clinical: [
      'Flat, blue-grey to black macule with well-defined or slightly irregular borders',
      'Gingiva, alveolar mucosa, and buccal mucosa adjacent to a restored or previously restored tooth are the most common sites',
      'Stable in size over time; asymptomatic',
    ],
    radiology:
      'Amalgam particles are radiopaque and may occasionally be visualized as fine radiopaque flecks on a periapical or panoramic radiograph overlying the soft tissue.',
    histopath:
      'Fine, dark brown-black granules of amalgam deposited along collagen bundles and around blood vessels and nerves, sometimes eliciting a foreign-body giant cell reaction.',
    management:
      'No treatment necessary once diagnosis is confirmed by history, stability, and correlating radiograph; biopsy reserved for lesions without a clear amalgam source or with atypical features to exclude melanocytic pathology.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-05',
    cat: 'PW',
    name: 'Kaposi Sarcoma',
    who: 'HHV-8-associated vascular neoplasm',
    overview:
      'A vascular neoplasm driven by human herpesvirus-8 (HHV-8) infection, occurring predominantly in the setting of HIV/AIDS-related immunosuppression, though also seen in other immunosuppressed states and endemic/classic forms.',
    clinical: [
      'Oral lesions are often an early sign of HIV-associated Kaposi sarcoma',
      'Hard palate and gingiva are the most common intraoral sites',
      'Progresses through macular (flat, red-purple), plaque, and nodular stages; may ulcerate and bleed',
    ],
    radiology:
      'Not applicable for oral lesions — diagnosis is clinical and histopathologic; cross-sectional imaging may be used to assess disseminated disease when systemic involvement is suspected.',
    histopath:
      'Proliferation of spindle-shaped endothelial cells forming slit-like vascular spaces with extravasated red blood cells and hemosiderin deposition; HHV-8 immunohistochemistry (LANA-1) confirms the diagnosis.',
    management:
      'Management centers on restoring immune function (antiretroviral therapy in HIV-associated disease); intralesional chemotherapy, radiotherapy, or systemic chemotherapy is used for symptomatic or extensive disease.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-01',
    cat: 'SP',
    name: 'Trigeminal Neuralgia',
    who: 'Paroxysmal neuropathic facial pain disorder',
    overview:
      'A chronic neuropathic pain condition characterized by sudden, severe, electric shock-like pain along one or more branches of the trigeminal nerve, most often attributed to vascular compression of the nerve root.',
    clinical: [
      'Paroxysmal, unilateral, brief (seconds) but intensely severe episodes of shooting/electric pain',
      'Triggered by light touch to defined trigger zones — chewing, talking, brushing teeth, or even a light breeze',
      'Pain-free intervals between attacks; V2/V3 divisions most frequently affected',
    ],
    radiology:
      'MRI is used to identify neurovascular compression at the trigeminal root entry zone and to exclude secondary causes such as a cerebellopontine angle tumor or multiple sclerosis plaque.',
    histopath:
      'Not applicable — a clinical neurologic diagnosis; nerve biopsy is not part of routine workup.',
    management:
      'Carbamazepine or oxcarbazepine are first-line pharmacologic therapy; microvascular decompression, stereotactic radiosurgery, or ablative procedures are considered for medically refractory cases.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-02',
    cat: 'SP',
    name: 'Burning Mouth Syndrome',
    who: 'Idiopathic chronic orofacial pain disorder',
    overview:
      'A chronic pain condition characterized by a burning sensation of the oral mucosa in the absence of any identifiable mucosal, dental, or laboratory abnormality, disproportionately affecting perimenopausal and postmenopausal women.',
    clinical: [
      'Bilateral burning sensation, classically affecting the anterior two-thirds of the tongue, though palate and lips may be involved',
      'Often accompanied by dysgeusia (altered taste) and subjective xerostomia despite normal salivary flow',
      'Symptoms typically worsen through the day and may improve with eating/distraction',
    ],
    radiology:
      'Not applicable — a diagnosis of exclusion made after ruling out local and systemic causes (candidiasis, hematinic deficiency, diabetes, medication effects, parafunction) rather than by imaging.',
    histopath:
      'Not applicable — no consistent histopathologic abnormality is identified; biopsy is reserved for excluding an alternative mucosal diagnosis rather than confirming BMS.',
    management:
      'Exclusion and correction of identifiable local/systemic contributors first; topical clonazepam, alpha-lipoic acid, or low-dose tricyclic antidepressants/gabapentinoids used for symptom control, alongside patient education and reassurance.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-03',
    cat: 'SP',
    name: 'Sjögren Syndrome',
    who: 'Chronic autoimmune exocrinopathy',
    overview:
      'A chronic autoimmune disorder characterized by lymphocytic infiltration and progressive destruction of the salivary and lacrimal glands, occurring as a primary condition or secondary to another connective tissue disease (most often rheumatoid arthritis or lupus).',
    clinical: [
      'Xerostomia and xerophthalmia (dry mouth and dry eyes) are the cardinal features',
      'Bilateral, often persistent parotid gland swelling may occur',
      'Increased risk of dental caries, oral candidiasis, and — notably — mucosa-associated lymphoid tissue (MALT) lymphoma of the salivary glands',
    ],
    radiology:
      "Salivary gland ultrasound shows a heterogeneous, hypoechoic 'salt and pepper' parenchymal pattern; sialography (less commonly used now) may show sialectasis.",
    histopath:
      'Minor labial salivary gland biopsy is the diagnostic gold standard, showing focal lymphocytic sialadenitis with a focus score (≥1 focus of ≥50 lymphocytes per 4mm² of gland tissue) supporting the diagnosis.',
    management:
      'Symptomatic management of dryness (saliva substitutes, sialogogues such as pilocarpine/cevimeline, preservative-free artificial tears), rigorous caries prevention, and long-term surveillance for lymphoma; systemic immunomodulatory therapy for extraglandular manifestations.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-04',
    cat: 'SP',
    name: 'Behçet Disease',
    who: 'Multisystem inflammatory vasculitis',
    overview:
      'A chronic, relapsing multisystem inflammatory disorder of unknown cause, classically defined by the triad of recurrent oral aphthous ulcers, genital ulcers, and ocular inflammation (uveitis), with a strong HLA-B51 association.',
    clinical: [
      'Recurrent, often multiple, painful oral aphthous-type ulcers — frequently the presenting feature',
      'Genital ulceration, uveitis, and cutaneous lesions (erythema nodosum, pathergy) support the diagnosis',
      'Systemic involvement can include vascular, articular, gastrointestinal, and neurologic manifestations',
    ],
    radiology:
      'Not applicable to the oral lesions themselves; systemic imaging (e.g., vascular imaging, MRI for neuro-Behçet) is directed by extraoral manifestations rather than the oral findings.',
    histopath:
      'Oral ulcers show nonspecific ulceration with a mixed inflammatory infiltrate; a leukocytoclastic vasculitis may be identified on biopsy of associated cutaneous lesions, supporting the diagnosis.',
    management:
      'Managed jointly with rheumatology; topical corticosteroids for oral ulcers, with systemic colchicine, immunomodulators (azathioprine), or biologic therapy for more severe or multisystem disease.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-05',
    cat: 'SP',
    name: 'Mucous Membrane Pemphigoid',
    who: 'Autoimmune subepithelial blistering disease',
    overview:
      'A chronic autoimmune disease in which autoantibodies target proteins of the basement membrane zone, producing subepithelial (rather than intraepithelial) blistering, with a predilection for mucosal surfaces including the gingiva, conjunctiva, and other mucosae.',
    clinical: [
      'Desquamative gingivitis — diffuse erythema and peeling of the attached gingiva — is a hallmark presentation',
      'Intact bullae are more often seen than with pemphigus, as the subepithelial split makes blisters more durable before rupture',
      'Ocular involvement (conjunctival scarring, symblepharon) carries risk of blindness and requires ophthalmologic co-management',
    ],
    radiology:
      'Not applicable — diagnosis relies on clinical examination, histopathology, and direct immunofluorescence rather than imaging.',
    histopath:
      'Subepithelial split with the full thickness of epithelium separating intact from the underlying connective tissue; direct immunofluorescence shows linear deposition of IgG and/or C3 along the basement membrane zone.',
    management:
      'Topical or intralesional corticosteroids for mild, localized gingival disease; systemic immunosuppressive therapy for more severe, multi-site, or ocular disease, with prompt ophthalmology referral given the risk of scarring-related vision loss.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-06',
    cat: 'SP',
    name: 'Oral Squamous Cell Carcinoma',
    who: 'Most common oral malignancy',
    overview:
      'The most common malignant neoplasm of the oral cavity, arising from the surface epithelium and strongly associated with tobacco and alcohol use, with betel quid and, increasingly, HPV implicated in subsets of disease.',
    clinical: [
      'Lateral/ventral tongue and floor of mouth are the highest-risk sites',
      'May present as a non-healing ulcer, exophytic mass, red/white patch, or induration; pain and referred otalgia occur with advanced disease',
      'Cervical lymphadenopathy at presentation is common and carries prognostic significance',
    ],
    radiology:
      'CT/MRI of the head and neck assesses local extent, bony/perineural invasion, and nodal status; PET-CT is used for staging and detecting distant metastasis in advanced disease.',
    histopath:
      'Invasive nests and cords of atypical squamous epithelial cells with varying keratinization, showing invasion through the basement membrane into the underlying connective tissue; graded well, moderately, or poorly differentiated.',
    management:
      'Surgical resection with margin control and neck dissection for the primary treatment of most resectable disease, with adjuvant radiotherapy ± chemotherapy for adverse pathologic features (positive margins, extranodal extension, perineural/lymphovascular invasion).',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-07',
    cat: 'SP',
    name: 'Erythroplakia',
    who: 'High-risk potentially malignant oral disorder',
    overview:
      'A clinical term for a red patch of the oral mucosa that cannot be attributed to any other definable cause, carrying a substantially higher likelihood of dysplasia or invasive carcinoma at the time of biopsy than leukoplakia.',
    clinical: [
      'Velvety red patch with well-demarcated margins, often on the floor of mouth, ventral tongue, or soft palate',
      'Frequently asymptomatic, which can delay presentation despite its high-risk nature',
      'May occur admixed with white areas as erythroleukoplakia, which also carries high dysplasia risk',
    ],
    radiology:
      'Not applicable — assessment is clinical, with biopsy essential to establish histologic grade before any staging imaging is pursued for confirmed malignancy.',
    histopath:
      'The majority of biopsies show severe epithelial dysplasia, carcinoma in situ, or frankly invasive squamous cell carcinoma — substantially higher-grade findings than typically seen in leukoplakia.',
    management:
      'Incisional biopsy is mandatory given the high pretest probability of dysplasia/malignancy; complete excision with clear margins and close follow-up is indicated once high-grade dysplasia or carcinoma is confirmed.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-08',
    cat: 'SP',
    name: 'Oral Submucous Fibrosis',
    who: 'Chronic potentially malignant fibrotic condition',
    overview:
      'A chronic, progressive, potentially malignant condition characterized by juxta-epithelial fibrosis of the oral mucosa, strongly and causally linked to areca (betel) nut chewing, common in South and Southeast Asian populations.',
    clinical: [
      'Progressive burning sensation with spicy food intolerance is often an early symptom',
      'Progressive trismus due to fibrous banding, particularly affecting the buccal mucosa and retromolar area',
      'Blanching, leathery texture of the mucosa with palpable fibrous bands; tongue mobility may also become restricted in advanced disease',
    ],
    radiology:
      'Not applicable for diagnosis of the mucosal fibrosis itself — a clinical diagnosis supported by biopsy; imaging is reserved for assessing suspected malignant transformation.',
    histopath:
      'Juxta-epithelial hyalinization and fibrosis of the lamina propria with progressive atrophy of the overlying epithelium and obliteration of blood vessels; epithelial dysplasia may be superimposed.',
    management:
      'Cessation of areca nut use is essential; intralesional corticosteroids and other pharmacologic agents may improve symptoms in early disease, while surgical release with physiotherapy is used for established trismus. Regular surveillance is required given documented malignant transformation potential.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'INF-04',
    cat: 'INF',
    name: 'Hand-Foot-and-Mouth Disease & Herpangina',
    who: 'Coxsackievirus A infections',
    overview:
      'Two related self-limiting childhood illnesses caused predominantly by Coxsackievirus A16 (and increasingly enterovirus A71), transmitted by the oro-fecal and respiratory routes and occurring in seasonal community clusters.',
    clinical: [
      'Hand-foot-and-mouth disease: a maculopapular/vesicular skin rash on the palms and soles alongside oral vesicles and ulcers',
      'Herpangina: vesicles and shallow ulcers confined to the posterior oral cavity (soft palate, tonsillar pillars, uvula), typically in summer and early autumn',
      'Both present with prodromal fever and malaise; oral lesions alone are not specific and must be interpreted alongside the extraoral findings',
    ],
    radiology:
      'Not applicable — a clinical viral exanthem/enanthem diagnosed on history and examination.',
    histopath:
      'Not routinely biopsied; intraepithelial vesicle formation with nonspecific inflammatory changes would be seen if sampled, similar to other enteroviral vesicular eruptions.',
    management:
      'Supportive and symptomatic care (hydration, analgesia, bland mouth rinses); both conditions are self-limiting within a week to ten days without specific antiviral therapy.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'INF-05',
    cat: 'INF',
    name: 'Oral Tuberculosis',
    who: 'Secondary mucosal manifestation of Mycobacterium tuberculosis',
    overview:
      'Oral tuberculosis is almost always secondary to active pulmonary disease, resulting from self-inoculation of the oral mucosa by infected sputum rather than primary oral infection, and should be considered in any chronic, non-healing oral ulcer.',
    clinical: [
      'Chronic, indurated, irregular, non-healing ulcer, classically on the tongue',
      'Pain is often disproportionately mild relative to the size of the lesion',
      'Associated systemic symptoms of active pulmonary disease (cough, weight loss, night sweats) are usually present',
    ],
    radiology:
      'Chest imaging (rather than oral imaging) is central to diagnosis, showing findings consistent with active or prior pulmonary tuberculosis; oral imaging plays little role unless bony involvement is suspected.',
    histopath:
      'Granulomatous inflammation with central caseous necrosis and Langhans-type multinucleated giant cells; acid-fast bacilli are demonstrated with Ziehl-Neelsen or Fite staining.',
    management:
      'Standard multidrug antituberculous chemotherapy directed by pulmonology/infectious disease; oral lesions resolve as the systemic infection is treated, with biopsy reserved for diagnostic confirmation rather than definitive treatment.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'INF-06',
    cat: 'INF',
    name: 'Oral Syphilis',
    who: 'Treponema pallidum infection with oral manifestations at any stage',
    overview:
      'A sexually transmitted spirochetal infection that can produce oral lesions at each of its three clinical stages, as well as characteristic dental stigmata when transmitted congenitally.',
    clinical: [
      'Primary stage: a solitary, painless, indurated ulcer (chancre) at the site of inoculation, which can occur intraorally',
      'Secondary stage: mucous patches or condyloma latum, often multiple and highly infectious',
      'Tertiary stage: gumma formation, classically producing palatal perforation; congenital syphilis produces Hutchinson incisors and mulberry molars',
    ],
    radiology:
      'Not applicable for mucosal lesions — periapical or panoramic imaging may show palatal bone destruction in tertiary gummatous disease.',
    histopath:
      'Primary/secondary lesions show a dense plasma cell infiltrate with endarteritis obliterans; darkfield microscopy or silver staining (Warthin-Starry) demonstrates spirochetes.',
    management:
      'Penicillin remains first-line therapy at all stages; screening for other sexually transmitted infections and partner notification are integral to management, coordinated with infectious disease/genitourinary medicine.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'INF-07',
    cat: 'INF',
    name: 'Deep Fungal Infections (Histoplasmosis, Blastomycosis, Coccidioidomycosis)',
    who: 'Systemic mycoses with secondary oral involvement',
    overview:
      'A group of systemic fungal infections acquired by inhalation of environmental spores, in which oral lesions typically represent secondary seeding from an underlying pulmonary infection rather than primary oral disease.',
    clinical: [
      'Chronic, indurated, non-healing oral ulcers, often clinically mimicking malignancy',
      'Concurrent or preceding pulmonary symptoms (cough, fever, weight loss) are common',
      'Endemic geography (e.g., Ohio/Mississippi river valleys for histoplasmosis) is an important epidemiologic clue',
    ],
    radiology:
      'Chest imaging shows pulmonary infiltrates, nodules, or cavitation reflecting the primary pulmonary focus; oral imaging is non-contributory except to assess for underlying bone involvement.',
    histopath:
      'Granulomatous inflammation with pseudoepitheliomatous hyperplasia of the overlying epithelium; special stains (GMS, PAS) demonstrate the causative fungal organisms within the granulomas.',
    management:
      'Systemic antifungal therapy (amphotericin B for severe disease, azoles for milder presentations), managed jointly with infectious disease given the systemic nature of the underlying infection.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'INF-08',
    cat: 'INF',
    name: 'Mucormycosis (Opportunistic Fungal Infection)',
    who: 'Angioinvasive opportunistic fungal infection',
    overview:
      'An aggressive, angioinvasive fungal infection caused by Mucorales species, occurring almost exclusively in medically compromised hosts (poorly controlled diabetes, hematologic malignancy, immunosuppression), with a propensity to invade blood vessels and cause rapid tissue necrosis.',
    clinical: [
      'Rapidly progressive facial pain, swelling, and palatal ulceration/necrosis, often with a black eschar',
      'Can extend from the sinonasal region into the orbit and intracranially, producing a medical/surgical emergency',
      'Poorly controlled diabetes with ketoacidosis is a classic predisposing factor',
    ],
    radiology:
      'CT/MRI is used emergently to define the extent of sinonasal, orbital, and intracranial extension, guiding the urgency and extent of surgical debridement.',
    histopath:
      'Broad, non-septate (or sparsely septate) hyphae branching at wide angles, with angioinvasion causing vascular thrombosis and tissue infarction; distinguished from Aspergillus by hyphal morphology.',
    management:
      'A true emergency requiring urgent, aggressive surgical debridement of necrotic tissue combined with systemic amphotericin B and correction of the underlying predisposing condition (e.g., glycemic control); mortality remains high despite treatment.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-06',
    cat: 'PW',
    name: 'White Sponge Nevus',
    who: 'Hereditary keratin disorder',
    overview:
      'A benign, autosomal dominant condition caused by mutations in keratin 4 or keratin 13 genes, producing a thickened, spongy white change of the oral mucosa that is present from early childhood.',
    clinical: [
      'Diffuse, symmetric, thickened, corrugated white plaques, most often on the buccal mucosa',
      'Can also involve other non-oral mucosal surfaces (nasal, esophageal, anogenital) given the shared keratin defect',
      'Asymptomatic and stable over time; family history is often positive',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue condition diagnosed clinically and, when needed, genetically or histologically.',
    histopath:
      'Marked epithelial hyperplasia and parakeratosis with a characteristic pattern of perinuclear eosinophilic condensation within the spinous layer.',
    management:
      'No treatment is required given the benign, non-progressive nature of the condition; reassurance and correlation with family history are usually sufficient for diagnosis.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-07',
    cat: 'PW',
    name: 'Oral Hairy Leukoplakia',
    who: 'EBV-associated white lesion of immunosuppression',
    overview:
      'A white lesion of the lateral tongue caused by Epstein-Barr virus replication within the epithelium, occurring almost exclusively in the setting of significant immunosuppression, most classically HIV/AIDS.',
    clinical: [
      "Corrugated or 'hairy' white plaque with vertical folds on the lateral tongue border, extending onto the ventral surface",
      'Does not wipe off, distinguishing it clinically from pseudomembranous candidiasis',
      'Serves as a marker of HIV disease progression, viral load, and antiretroviral treatment effectiveness',
    ],
    radiology:
      'Not applicable — a mucosal lesion diagnosed clinically and, when needed, by biopsy or EBV in-situ hybridization.',
    histopath:
      "Hyperparakeratosis with characteristic 'koilocyte-like' balloon cells in the upper spinous layer containing EBV viral inclusions; minimal underlying inflammation, unlike candidiasis.",
    management:
      'No specific treatment is typically required, as the lesion is asymptomatic; addressing the underlying immunosuppression (e.g., initiating or optimizing antiretroviral therapy) typically leads to resolution.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-08',
    cat: 'PW',
    name: 'Nicotine Stomatitis',
    who: 'Heat and smoke-induced palatal keratosis',
    overview:
      'A benign keratotic change of the hard palate resulting from chronic exposure to the heat and chemical irritants of pipe or cigar smoking, notable for carrying minimal malignant potential despite its dramatic appearance.',
    clinical: [
      'Diffuse whitish, thickened, fissured change of the hard palate',
      'Multiple small red-centered papules represent the inflamed, dilated openings of minor salivary gland ducts, standing out against the surrounding keratosis',
      'Reflects heavy smoking exposure but does not itself carry significant malignant transformation risk',
    ],
    radiology: 'Not applicable — a palatal mucosal change assessed clinically.',
    histopath:
      'Hyperkeratosis and acanthosis of the palatal epithelium with squamous metaplasia of minor salivary gland duct openings and mild chronic inflammation.',
    management:
      'Smoking cessation counseling and patient education; no specific treatment of the mucosal change itself is required, though regular follow-up is prudent given the underlying tobacco exposure.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-09',
    cat: 'PW',
    name: 'Smokeless Tobacco Keratosis',
    who: 'Site-specific keratosis from smokeless tobacco use',
    overview:
      'A white, wrinkled mucosal change occurring at the specific site where smokeless tobacco (snuff, chew, gutka, paan) is habitually held, carrying a recognized potential for malignant transformation to squamous cell or verrucous carcinoma.',
    clinical: [
      'Wrinkled, corrugated white patch localized to the vestibular sulcus where tobacco is placed',
      'Often accompanied by localized gingival recession and staining of adjacent teeth from direct product contact',
      'Appearance and severity vary considerably depending on the specific product and its tobacco content',
    ],
    radiology:
      'Not applicable — a mucosal lesion diagnosed clinically, with biopsy indicated for any area of induration, ulceration, or verrucous change.',
    histopath:
      'Hyperkeratosis and epithelial hyperplasia with variable degrees of epithelial dysplasia; chevron-like keratin morphology is a described feature at the site of chronic tobacco contact.',
    management:
      'Cessation of smokeless tobacco use is essential; incisional biopsy of any area with atypical features (induration, ulceration, red component) to exclude dysplasia or carcinoma, with regular clinical follow-up.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-10',
    cat: 'PW',
    name: 'Peutz-Jeghers Syndrome',
    who: 'Hereditary hamartomatous polyposis syndrome',
    overview:
      'An autosomal dominant syndrome caused by STK11 mutations, characterized by mucocutaneous melanotic macules and gastrointestinal hamartomatous polyposis, carrying an increased lifetime risk of both gastrointestinal and extraintestinal malignancy.',
    clinical: [
      'Multiple small, discrete brown-to-black macules around the lips, perioral skin, and buccal mucosa, often present from infancy',
      'Intestinal hamartomatous polyps carry a risk of intussusception and gastrointestinal bleeding, in addition to malignant potential',
      'Perioral pigmentation may fade in adulthood even though the intestinal polyposis persists',
    ],
    radiology:
      'Endoscopic and capsule endoscopy/MR enterography imaging of the gastrointestinal tract is used for polyp surveillance rather than any oral imaging.',
    histopath:
      'The oral macules show increased basal melanin without an increased number of melanocytes, identical to melanotic macules; the diagnostic finding is the hamartomatous polyp architecture seen on intestinal biopsy.',
    management:
      'Recognition of the perioral pigmentation pattern should prompt referral for gastrointestinal evaluation and genetic counseling; long-term surveillance for gastrointestinal and other associated malignancies is required.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-11',
    cat: 'PW',
    name: 'Neurofibromatosis Type 1',
    who: 'Autosomal dominant neurocutaneous syndrome (NF1 gene)',
    overview:
      'A neurocutaneous syndrome caused by mutations in the NF1 tumor suppressor gene, characterized by multiple neurofibromas, café-au-lait skin macules, and a range of oral and craniofacial manifestations.',
    clinical: [
      'Six or more café-au-lait macules greater than 1.5cm is a diagnostic criterion',
      'Multiple cutaneous and, less commonly, intraoral neurofibromas (tongue, buccal mucosa) may occur',
      'Enlargement of fungiform papillae and mandibular canal enlargement are recognized oral/radiographic findings',
    ],
    radiology:
      'Panoramic imaging may show enlargement of the mandibular canal or inferior alveolar nerve; MRI is used to characterize plexiform neurofibromas and assess for optic pathway or other central nervous system involvement.',
    histopath:
      'Neurofibromas show a proliferation of spindle-shaped Schwann cells, fibroblasts, and wavy collagen bundles within a myxoid stroma, without a true capsule.',
    management:
      'Managed by a multidisciplinary team; oral neurofibromas are excised only if symptomatic, functionally problematic, or showing signs suggestive of malignant transformation (rapid growth, pain), which occurs in a minority of plexiform lesions.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-12',
    cat: 'PW',
    name: 'Hereditary Hemorrhagic Telangiectasia (Osler-Weber-Rendu Syndrome)',
    who: 'Autosomal dominant vascular dysplasia',
    overview:
      'An autosomal dominant disorder of vascular development causing abnormal, fragile dilated capillaries and arteriovenous malformations in the skin, mucosa, and viscera, with a tendency toward recurrent hemorrhage.',
    clinical: [
      'Multiple small, blanchable red macules or papules on the lips, tongue, and oral mucosa',
      'Recurrent epistaxis is often the earliest and most consistent feature',
      'Chronic slow bleeding from mucosal telangiectasias can produce iron deficiency anemia over time',
    ],
    radiology:
      'Cross-sectional imaging (CT/MR angiography) is used to screen for pulmonary, hepatic, and cerebral arteriovenous malformations, which carry risks of serious hemorrhage or shunting.',
    histopath:
      'Dilated, thin-walled capillaries and venules with minimal surrounding smooth muscle, reflecting a structural defect in vessel wall maturation.',
    management:
      'Local measures (laser therapy, cautery) for bothersome or bleeding mucocutaneous lesions; systemic screening for visceral arteriovenous malformations and iron deficiency anemia management are essential components of care.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PW-13',
    cat: 'PW',
    name: 'Oral Vascular Anomalies (Hemangioma & Vascular Malformation)',
    who: 'Endothelial proliferation vs. structural vascular anomaly',
    overview:
      'Hemangiomas are true benign neoplasms of proliferating endothelial cells that typically show rapid growth in infancy followed by involution, while vascular malformations are structural anomalies of blood vessel morphogenesis present at birth that grow proportionally with the patient and do not involute.',
    clinical: [
      'Hemangiomas: rapid postnatal growth followed by a slow involutional phase over years, often on the tongue or lip',
      'Vascular malformations: present at birth, grow commensurately with the child, and persist into adulthood without spontaneous regression',
      'Dyascopy (blanching on pressure with a glass slide) helps confirm a vascular origin and distinguish these lesions from extravasated blood (hematoma), which does not blanch',
    ],
    radiology:
      'MRI is the imaging modality of choice to characterize flow characteristics, extent, and any deep or bony involvement, which is particularly important for treatment planning of malformations.',
    histopath:
      'Hemangiomas show lobules of proliferating capillary-type endothelial cells; vascular malformations show histologically mature, abnormally structured vascular channels (capillary, venous, arteriovenous, or lymphatic) without endothelial proliferation.',
    management:
      'Many infantile hemangiomas are observed given their tendency to involute, with propranolol used for problematic lesions; vascular malformations are managed with sclerotherapy, laser therapy, or surgical excision depending on type and extent, as they do not resolve spontaneously.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SG-06',
    cat: 'SG',
    name: 'Necrotizing Sialometaplasia',
    who: 'Reactive ischemic salivary gland lesion',
    overview:
      'A benign, self-limiting reactive lesion resulting from ischemic necrosis of minor salivary gland lobules, most often following local anesthetic injection, trauma, or surgery, that can clinically and histologically mimic malignancy.',
    clinical: [
      'Deep, crateriform, often painless ulcer, classically on the posterior hard palate',
      'History of a recent local anesthetic injection, dental procedure, or other palatal trauma is a key clue',
      'Heals spontaneously over several weeks despite its alarming clinical appearance',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue lesion; imaging is not routinely required unless underlying bone involvement is suspected.',
    histopath:
      'Squamous metaplasia of salivary ductal epithelium combined with lobular necrosis of salivary acini and pseudoepitheliomatous hyperplasia of the overlying epithelium — a combination that can be mistaken for squamous cell or mucoepidermoid carcinoma if the clinical context is not considered.',
    management:
      'Reassurance and observation, as the lesion resolves spontaneously within 5–10 weeks; biopsy is often performed to confirm the diagnosis and definitively exclude malignancy given the histologic overlap.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SG-07',
    cat: 'SG',
    name: 'Viral Sialadenitis (Mumps)',
    who: 'Paramyxovirus infection of the salivary glands',
    overview:
      'An acute viral infection of the salivary glands, most often the parotid, caused by the mumps paramyxovirus and transmitted by direct contact with infected saliva droplets.',
    clinical: [
      'Painful, often bilateral parotid swelling, with pain classically worsened by eating due to partial ductal obstruction from glandular swelling',
      'Preceded by prodromal fever, malaise, and headache typical of a viral illness',
      'Potential complications include orchitis, oophoritis, pancreatitis, encephalitis, and sensorineural hearing loss',
    ],
    radiology:
      'Ultrasound may show diffuse glandular enlargement with heterogeneous echotexture; imaging is rarely necessary given the classic clinical presentation.',
    histopath:
      'Not routinely biopsied; interstitial lymphocytic infiltration with acinar cell necrosis would be seen if sampled.',
    management:
      'Supportive care (hydration, analgesia, rest) as the mainstay, since the infection is self-limiting; corticosteroids are used cautiously, if at all, and only once active viral replication has passed, given the risk of worsening complications if given too early.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SG-08',
    cat: 'SG',
    name: 'Acute Bacterial Sialadenitis',
    who: 'Ascending bacterial infection of a salivary gland',
    overview:
      'An acute suppurative infection resulting from retrograde (ascending) bacterial migration up a salivary duct into the gland parenchyma, most often affecting the parotid gland in the setting of reduced salivary flow.',
    clinical: [
      "Painful unilateral glandular swelling, worsened at mealtimes, with purulent discharge expressible from the duct orifice on gentle massage ('milking' the gland)",
      'Predisposing factors include xerostomia, sialolithiasis, dehydration, and post-surgical states that reduce the normal flushing action of saliva',
      'Staphylococcus aureus and Streptococcus pyogenes are the most commonly implicated organisms',
    ],
    radiology:
      'Ultrasound or CT can identify an underlying obstructing sialolith or abscess formation requiring drainage.',
    histopath:
      'Not routinely biopsied; acute suppurative inflammation with neutrophilic infiltration would be seen if sampled.',
    management:
      'Adequate hydration, gland massage, and empiric antibiotics targeting the likely organisms, escalating to incision and drainage if an abscess has formed; addressing the underlying predisposing cause (e.g., sialolith removal) prevents recurrence.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SG-09',
    cat: 'SG',
    name: 'Sialolithiasis',
    who: 'Calcified salivary duct stone',
    overview:
      'The formation of a calcified stone within a salivary gland duct, most commonly affecting the submandibular gland (Wharton duct) due to its longer, more tortuous course and more viscous, alkaline secretions.',
    clinical: [
      "Intermittent, mealtime-associated pain and swelling of the affected gland ('meal-time syndrome') as saliva backs up against the obstruction",
      'May be palpable bimanually along the floor of the mouth for submandibular stones',
      'Can predispose to secondary ascending bacterial sialadenitis if obstruction is prolonged',
    ],
    radiology:
      'Occlusal or panoramic radiographs often show a radiopaque stone if sufficiently calcified; ultrasound or sialography can identify radiolucent stones and characterize the degree of ductal dilation.',
    histopath:
      'Not typically biopsied — the stone itself is composed of concentric layers of calcium phosphate deposited around a nidus of debris or bacteria; any associated gland tissue may show secondary chronic inflammatory changes.',
    management:
      'Conservative measures (hydration, sialogogues, gland massage) for small, distally located stones; sialendoscopy-assisted removal or surgical excision (including gland excision for recurrent, proximal, or large stones) for stones that do not pass spontaneously.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SY-01',
    cat: 'SY',
    name: 'Oral Manifestations of Celiac Disease',
    who: 'Gluten-sensitive enteropathy with oral findings',
    overview:
      'An autoimmune enteropathy triggered by dietary gluten (specifically the gliadin fraction), causing villous atrophy of the small intestine and a range of secondary oral findings related to chronic malabsorption.',
    clinical: [
      'Recurrent aphthous-type oral ulceration is a recognized association',
      'Enamel developmental defects (hypoplasia, opacities) reflecting disease activity during tooth development, and delayed tooth eruption',
      'Glossitis and angular cheilitis secondary to iron, B12, and folate malabsorption',
    ],
    radiology:
      'Not applicable to the oral findings themselves — small bowel imaging/endoscopy with biopsy is the diagnostic standard for the underlying enteropathy.',
    histopath:
      'Oral lesions show nonspecific findings; the diagnostic histopathology is intestinal, showing villous atrophy, crypt hyperplasia, and intraepithelial lymphocytosis on small bowel biopsy.',
    management:
      'Strict lifelong gluten-free diet is the cornerstone of treatment, which typically resolves the enteropathy and associated oral findings; correction of any hematinic deficiencies and serologic monitoring (anti-tissue transglutaminase, anti-endomysial antibodies) confirm dietary compliance.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SY-02',
    cat: 'SY',
    name: 'Orofacial Granulomatosis (including Oral Crohn Disease)',
    who: 'Non-caseating granulomatous inflammation of the orofacial soft tissues',
    overview:
      'A clinical descriptor for granulomatous inflammation affecting the lips and oral mucosa, encompassing oral Crohn disease, oral sarcoidosis, foreign body reactions, and idiopathic cases, unified by the finding of non-caseating granulomas without an identifiable microorganism.',
    clinical: [
      'Firm, persistent, often painless swelling of the lips (typically the upper lip first, then lower lip, then cheeks)',
      "Cobblestoning of the buccal mucosa and linear 'fissure' ulcers are characteristic when related to Crohn disease",
      'May precede the diagnosis of intestinal Crohn disease by months to years, making oral findings an important early clue',
    ],
    radiology:
      'Not applicable to the oral soft tissue findings directly; gastrointestinal imaging/endoscopy is pursued when Crohn disease is suspected as the underlying cause.',
    histopath:
      'Non-caseating granulomas composed of epithelioid histiocytes and multinucleated giant cells, with lymphedema and perivascular lymphocytic infiltration in the lamina propria — clean granulomas, unlike the caseating, organism-containing granulomas of tuberculosis or deep fungal infection.',
    management:
      'Identification and treatment of an underlying systemic cause (Crohn disease, sarcoidosis) where present; intralesional or systemic corticosteroids and other immunomodulators for symptomatic swelling, with surgical cheiloplasty considered for cosmetically significant, stable lip enlargement.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SY-03',
    cat: 'SY',
    name: 'Systemic Lupus Erythematosus (Oral Manifestations)',
    who: 'Autoimmune connective tissue disease with oral involvement',
    overview:
      'A multisystem autoimmune disease driven by immune complex deposition, in which oral mucosal lesions — clinically resembling oral lichen planus but with distinct histologic features — occur in both the discoid (cutaneous-limited) and systemic forms.',
    clinical: [
      'Oral lesions resemble lichen planus but typically show less prominent striations and are often less painful',
      "Systemic disease features the classic malar ('butterfly') rash and Raynaud phenomenon, alongside multisystem involvement (renal, articular, hematologic)",
      'Discoid lupus is limited to skin/mucosa (sun-exposed skin with scarring alopecia) but can evolve into systemic disease over time',
    ],
    radiology:
      'Not applicable to the oral lesions; systemic imaging and laboratory workup (ANA, anti-dsDNA, complement levels) are directed by extraoral disease activity.',
    histopath:
      "Similar band-like lymphocytic infiltrate and basal cell degeneration to lichen planus, but with deeper perivascular lymphocytic infiltrate and, on direct immunofluorescence, granular deposits of immunoglobulin and complement at the basement membrane (the 'lupus band test').",
    management:
      'Topical corticosteroids for isolated oral/discoid disease; systemic corticosteroids and immunosuppressive/immunomodulatory therapy (hydroxychloroquine and others) for systemic disease, managed jointly with rheumatology.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SY-04',
    cat: 'SY',
    name: 'Oral Manifestations of Anemia',
    who: 'Mucosal findings of reduced red cell mass/hemoglobin',
    overview:
      'A reduction in red blood cell count or hemoglobin concentration, most commonly due to iron deficiency, that produces characteristic oral mucosal changes related to reduced tissue oxygenation and epithelial turnover.',
    clinical: [
      'Pallor of the oral mucosa, often most visible on the tongue, lips, and gingiva',
      "Atrophic, smooth, depapillated tongue ('bald tongue') due to filiform papillary atrophy",
      'Angular cheilitis and burning mouth sensation; Plummer-Vinson syndrome (iron deficiency anemia, dysphagia, esophageal web) represents a notable severe presentation',
    ],
    radiology:
      'Not applicable to the mucosal findings; a complete blood count with red cell indices (mean corpuscular volume) is the key diagnostic test, distinguishing microcytic (iron deficiency), macrocytic (B12/folate deficiency), and normocytic (chronic disease) patterns.',
    histopath:
      'Atrophic, thinned epithelium with reduced rete ridge formation on the dorsal tongue, corresponding to the clinical loss of filiform papillae.',
    management:
      'Identification and treatment of the underlying cause of anemia (iron, B12, or folate repletion; investigation for occult blood loss where indicated); oral symptoms typically improve as the underlying anemia is corrected.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SY-05',
    cat: 'SY',
    name: 'Oral Manifestations of Polycythemia',
    who: 'Mucosal findings of increased red cell mass',
    overview:
      'An increase in red blood cell count, hemoglobin, and hematocrit — either a true (absolute) increase in red cell production or a relative increase from reduced plasma volume — producing increased blood viscosity and characteristic mucosal engorgement.',
    clinical: [
      "Deep red to purplish discoloration ('plethora') of the oral mucosa and gingiva reflecting the elevated hematocrit",
      'Increased risk of spontaneous gingival bleeding related to abnormal platelet function seen in primary polycythemia vera',
      'Systemic symptoms (headache, dizziness, tinnitus) reflect the increased blood viscosity and associated thrombotic risk',
    ],
    radiology:
      'Not applicable to the oral findings; a complete blood count with hematocrit is the key diagnostic test, with further workup (erythropoietin level, JAK2 mutation testing) to distinguish primary from secondary causes.',
    histopath:
      'Not applicable — a hematologic rather than a mucosal histopathologic diagnosis.',
    management:
      'Identification of the underlying cause (polycythemia vera versus secondary causes such as chronic hypoxia or smoking); dental procedures should be deferred or coordinated with hematology in poorly controlled disease given the elevated risk of thrombosis and bleeding.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SY-06',
    cat: 'SY',
    name: 'Granulomatosis with Polyangiitis (Wegener Granulomatosis)',
    who: 'ANCA-associated necrotizing vasculitis',
    overview:
      'A systemic small-vessel vasculitis associated with anti-neutrophil cytoplasmic antibodies (ANCA), classically affecting the upper respiratory tract, lungs, and kidneys, with a distinctive oral presentation that can be an early diagnostic clue.',
    clinical: [
      "'Strawberry gingivitis' — a florid, granular, hemorrhagic gingival enlargement — is a highly characteristic oral finding",
      'Oral ulceration and, in advanced disease, palatal perforation from progressive necrotizing destruction',
      'Systemic features include sinusitis, pulmonary nodules/hemorrhage, and rapidly progressive glomerulonephritis',
    ],
    radiology:
      'Chest imaging shows pulmonary nodules, infiltrates, or cavitation; sinus imaging shows mucosal thickening and, in advanced disease, bony destruction of the nasal septum or palate.',
    histopath:
      'Necrotizing granulomatous vasculitis affecting small-to-medium vessels, distinguishing it from the clean, non-necrotizing granulomas of sarcoidosis or Crohn disease; c-ANCA (anti-proteinase 3) is positive in most cases.',
    management:
      'Managed jointly with rheumatology; induction immunosuppression (typically rituximab or cyclophosphamide combined with corticosteroids) followed by maintenance therapy, given the risk of life-threatening pulmonary and renal involvement if untreated.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SY-07',
    cat: 'SY',
    name: 'Sarcoidosis (Oral and Salivary Involvement)',
    who: 'Multisystem non-caseating granulomatous disease',
    overview:
      'A multisystem inflammatory disease of unknown cause characterized by non-caseating granuloma formation, most classically affecting the lymphoid tissue and lungs, with recognized oral, salivary gland, and orofacial manifestations.',
    clinical: [
      'Bilateral, painless parotid gland enlargement is a well-recognized presentation, sometimes with concurrent xerostomia mimicking Sjögren syndrome',
      'Oral mucosal nodules or gingival enlargement may occur, reflecting granulomatous infiltration',
      'Heerfordt syndrome (uveoparotid fever) — parotid enlargement, anterior uveitis, facial nerve palsy, and fever — is a distinctive though uncommon presentation',
    ],
    radiology:
      'Chest imaging classically shows bilateral hilar lymphadenopathy; salivary gland ultrasound may show heterogeneous glandular enlargement.',
    histopath:
      "Non-caseating ('clean') granulomas composed of epithelioid histiocytes and giant cells without an identifiable causative organism, distinguishing sarcoidosis from tuberculosis or deep fungal infection; elevated serum ACE, calcium, and lysozyme support the diagnosis.",
    management:
      'Observation for mild, asymptomatic disease; systemic corticosteroids for symptomatic or progressive disease, with management coordinated across pulmonology, rheumatology, and ophthalmology depending on the pattern of organ involvement.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-09',
    cat: 'SP',
    name: 'Linear IgA Disease',
    who: 'Autoimmune subepithelial blistering disease (IgA-mediated)',
    overview:
      'A rare autoimmune vesiculobullous disease in which IgA autoantibodies target a 97/120 kDa basement membrane zone antigen, producing subepithelial blistering that can affect both skin and oral mucosa.',
    clinical: [
      "Tense vesicles and bullae that can affect the oral mucosa alongside a characteristic annular or 'cluster of jewels' skin eruption",
      'Can be idiopathic or drug-induced (vancomycin is a well-recognized trigger)',
      'Overlaps clinically with mucous membrane pemphigoid, requiring immunofluorescence for definitive distinction',
    ],
    radiology:
      'Not applicable — diagnosis relies on histopathology and direct immunofluorescence rather than imaging.',
    histopath:
      'Subepithelial blister formation with a neutrophil-predominant infiltrate; direct immunofluorescence shows a linear band of IgA deposition along the basement membrane zone, distinguishing it from the granular IgA pattern of dermatitis herpetiformis.',
    management:
      'Dapsone is typically first-line therapy; topical or systemic corticosteroids are used as adjuncts, and any identified triggering medication is discontinued.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-10',
    cat: 'SP',
    name: 'Dermatitis Herpetiformis',
    who: 'Gluten-associated autoimmune blistering skin disease',
    overview:
      'An intensely pruritic, chronic vesiculobullous skin condition strongly associated with gluten-sensitive enteropathy (celiac disease), representing a cutaneous manifestation of the same underlying gluten sensitivity.',
    clinical: [
      'Grouped, intensely pruritic vesicles and papules classically on the extensor surfaces — elbows, knees, buttocks, and shoulders',
      'Oral involvement is uncommon compared to the skin findings',
      'Nearly all patients have an associated, sometimes subclinical, gluten-sensitive enteropathy',
    ],
    radiology:
      'Not applicable — a mucocutaneous and gastrointestinal diagnosis made by histopathology, immunofluorescence, and celiac serology.',
    histopath:
      'Subepithelial blister formation with neutrophilic microabscesses at the tips of dermal/connective tissue papillae; direct immunofluorescence shows granular (rather than linear) deposits of IgA at the basement membrane zone, the key feature distinguishing it from linear IgA disease.',
    management:
      'A strict gluten-free diet addresses the underlying trigger and is the cornerstone of long-term management; dapsone provides more rapid symptomatic control of the skin eruption while the dietary response takes effect.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-11',
    cat: 'SP',
    name: 'Epidermolysis Bullosa',
    who: 'Hereditary mechanobullous disease',
    overview:
      'A group of inherited disorders caused by defects in structural proteins of the basal keratinocytes, hemidesmosomes, or underlying connective tissue, resulting in extreme skin and mucosal fragility with blister formation from minor mechanical trauma or friction.',
    clinical: [
      'Onset in infancy or early childhood, with bullae forming at sites of friction or trauma that rupture and heal with scarring',
      'Progressive limitation of mouth opening (microstomia) and hand contractures from repeated blistering and scarring',
      'Hypoplastic or absent tooth development where gingival bullae disrupt normal tooth eruption; malnutrition secondary to limited oral intake and esophageal involvement',
    ],
    radiology:
      'Panoramic imaging may show hypoplastic dentition and, in some subtypes, other developmental dental anomalies; imaging plays a supportive rather than diagnostic role.',
    histopath:
      'Findings vary by subtype based on the level of tissue separation (intraepidermal, junctional, or dermolytic/dystrophic), determined by immunofluorescence antigen mapping or genetic testing of the specific structural protein defect.',
    management:
      'Meticulous avoidance of mechanical trauma, supportive wound care, nutritional support, and management of secondary complications; no cure exists, and care is centered on minimizing blister formation and its sequelae.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'SP-12',
    cat: 'SP',
    name: 'Chronic Hyperplastic Candidiasis (Candidal Leukoplakia)',
    who: 'Fixed, non-wipeable form of chronic oral candidiasis',
    overview:
      'A chronic form of oral candidal infection presenting as a fixed white plaque that does not wipe off, clinically and histologically overlapping with leukoplakia and early squamous cell carcinoma, and carrying genuine malignant potential.',
    clinical: [
      'Firm, adherent white plaque, most often on the buccal mucosa or tongue, that cannot be wiped away with gauze (distinguishing it from pseudomembranous candidiasis)',
      'Predisposing factors are not always identifiable, unlike other candidal presentations',
      'Median rhomboid glossitis (a diamond-shaped depapillated area on the posterior dorsal tongue) and denture-related chronic atrophic candidiasis are related chronic presentations',
    ],
    radiology:
      'Not applicable — a mucosal lesion requiring biopsy rather than imaging for diagnosis.',
    histopath:
      'Epithelial hyperplasia with parakeratosis and candidal hyphae invading the superficial parakeratin layer (best visualized with PAS staining); biopsy is required, as a cytology smear is not reliable enough to exclude coexisting epithelial dysplasia or early carcinoma.',
    management:
      'Incisional biopsy to establish the diagnosis and exclude dysplasia/malignancy, combined with correction of any identifiable predisposing factors and a course of antifungal therapy; persistent lesions after antifungal treatment warrant re-biopsy.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PD-01',
    cat: 'PD',
    name: 'Periodontitis',
    who: 'Chronic multifactorial inflammatory disease of the tooth-supporting apparatus',
    overview:
      'A dysbiotic, plaque-induced inflammatory disease that causes progressive destruction of the periodontal ligament and alveolar bone, staged and graded under the 2018 EFP/AAP classification by severity/complexity (Stage I–IV, based on interdental clinical attachment loss, radiographic bone loss, and tooth loss) and by rate of progression and risk profile (Grade A–C, informed by smoking status, diabetes control, and case-progression evidence).',
    clinical: [
      'Bleeding on probing and periodontal pockets ≥4mm with clinical attachment loss are the diagnostic hallmarks, distinguishing periodontitis from gingivitis (inflammation without attachment loss)',
      'Gingival recession, pathologic tooth migration/drifting, increasing mobility, and furcation involvement mark more advanced (Stage III–IV) disease',
      'Grade is adjusted upward (faster progression) for current smokers and patients with poorly controlled diabetes (HbA1c ≥7%), both direct-evidence grading modifiers',
    ],
    radiology:
      'Periapical/bitewing radiographs and panoramic imaging show horizontal or angular (vertical) alveolar crestal bone loss and furcation radiolucencies; percentage bone loss relative to root length at the worst site is a primary criterion for staging (Stage I: <15%; Stage II: coronal third; Stage III–IV: middle/apical third, often with a history of tooth loss due to periodontitis).',
    histopath:
      'Not routinely biopsied for diagnosis; when sampled, shows a dense subepithelial plasma cell- and lymphocyte-predominant inflammatory infiltrate, apical migration of junctional epithelium, and active osteoclastic resorption of alveolar bone.',
    management:
      'The EFP S3-level clinical practice guideline (2020) defines a stepwise approach. Step 1 (all patients): supragingival biofilm control through oral hygiene instruction/motivation, professional mechanical plaque removal, and control of local/systemic risk factors — smoking cessation and glycemic control are given the strongest evidence grade of any single intervention. Step 2: subgingival instrumentation (scaling and root planing), performed hand or ultrasonic; adjunctive local or systemic antimicrobials are NOT recommended routinely and are reserved for specific indications (e.g., generalized Stage III/IV Grade C disease in younger patients), given concerns over antimicrobial resistance. Step 3 (for sites not responding, residual pockets ≥6mm): repeated subgingival instrumentation, access flap surgery for residual deep pockets, resective/regenerative surgery (enamel matrix derivative or guided tissue regeneration) for intrabony and furcation defects. Step 4: supportive periodontal care at individualized recall intervals for life, since periodontitis is a chronic disease managed rather than cured, with recall interval and re-treatment need driven by ongoing risk assessment.',
    citation:
      'Sanz et al., EFP S3-Level Clinical Practice Guideline, J Clin Periodontol 47:4–60 (2020); Tonetti, Greenwell & Kornman, 2018 EFP/AAP Classification, J Clin Periodontol 45:S149–S161',
  },
  {
    code: 'PD-02',
    cat: 'PD',
    name: 'Gingivitis',
    who: 'Reversible, plaque-induced inflammation of the gingiva without attachment loss',
    overview:
      'The most common periodontal condition — a dental biofilm-induced inflammatory response confined to the gingiva, fully reversible with adequate plaque control and, critically, distinguished from periodontitis by the complete absence of clinical attachment loss or radiographic bone loss. The 2018 EFP/AAP classification defines it on both an intact periodontium and a reduced-but-stable periodontium (successfully treated periodontitis), with a case definition requiring bleeding on probing at ≥10% of sites (localized: 10–30%; generalized: >30%).',
    clinical: [
      'Gingival erythema, edema, and bleeding on gentle probing or brushing, without loss of periodontal attachment',
      "May present with gingival enlargement creating false ('pseudo') pockets, but probing depth increase here is due to swelling, not apical migration of attachment",
      'Reversible: signs resolve within days to a few weeks of effective plaque control, unlike the permanent attachment loss of periodontitis',
    ],
    radiology:
      'No radiographic bone loss is present by definition; imaging is not required to diagnose gingivitis and is used mainly to rule out coexisting periodontitis.',
    histopath:
      'Non-specific chronic inflammatory infiltrate (lymphocytes, plasma cells) confined to the gingival connective tissue, with the junctional epithelium still attached at or near the cementoenamel junction and no apical migration.',
    management:
      'Guidance from the EFP workshop on managing gingivitis (Chapple et al.) and the 2018 case-definition paper (Trombelli et al.) centers on mechanical biofilm control as the primary intervention. First: patient-administered mechanical plaque removal — toothbrushing technique/frequency and interdental cleaning (floss or interdental brushes) reinforced through individualized oral hygiene instruction, which is the single most evidence-supported intervention. Second: professional supragingival scaling and polishing to remove plaque-retentive calculus, combined with correction of local plaque-retentive factors (restoration overhangs, ill-fitting margins). Third: adjunctive chemical plaque control (chlorhexidine mouthrinse for short-term use, or essential-oil/cetylpyridinium chloride/stannous fluoride formulations for longer-term use) where mechanical control alone is insufficient. Risk factor modification (smoking cessation) and reinforcement/reassessment at recall are used to confirm resolution — since untreated gingivitis is the necessary precursor to periodontitis in susceptible individuals, timely resolution is itself the preventive strategy against attachment loss.',
    citation:
      'Chapple et al., 11th European Workshop on Periodontology, J Clin Periodontol 42(S16):S71–S76 (2015); Trombelli, Farina, Silva & Tatakis, J Clin Periodontol 45(S20):S44–S67 (2018)',
  },
  {
    code: 'INF-09',
    cat: 'INF',
    name: 'Primary Herpetic Gingivostomatitis',
    who: 'Primary HSV-1 infection of early childhood',
    overview:
      'The clinically apparent form of primary HSV-1 infection, most common in children between 6 months and 5 years as maternal antibody protection wanes; the large majority of primary HSV-1 infections are actually subclinical, and gingivostomatitis represents the minority that become symptomatic. It is a distinct clinical entity from recurrent herpes labialis, both in distribution and in the age group affected.',
    clinical: [
      'Fever, malaise, irritability, and cervical lymphadenopathy typically precede oral lesions by 1–2 days',
      'Widespread vesicles rupture into shallow ulcers affecting BOTH keratinized and non-keratinized mucosa (gingiva, tongue, lips, buccal and palatal mucosa) — unlike recurrent herpes labialis, which is confined to keratinized (vermilion/perioral) skin',
      'Marked, diffuse gingival erythema and edema with bleeding is a defining feature, giving the condition its name',
      'Drooling and refusal to eat or drink from odynophagia create a real risk of dehydration in young children',
    ],
    radiology:
      'Not applicable — a clinical mucocutaneous diagnosis; viral PCR or culture is reserved for atypical presentations or immunocompromised patients.',
    histopath:
      'Intraepithelial vesicles with acantholysis and ballooning degeneration of keratinocytes, containing multinucleated giant cells with marginated chromatin (Tzanck cells); rarely biopsied given the classic clinical picture.',
    management:
      'Supportive care is the foundation: hydration is the priority given the real risk of dehydration from painful oral intake, with weight-appropriate acetaminophen or ibuprofen for pain and fever. A landmark placebo-controlled RCT (Amir et al., BMJ 1997) showed that oral aciclovir suspension (15mg/kg five times daily for 7 days), started within 3 days of symptom onset, significantly shortens the duration of oral lesions, fever, and eating/drinking difficulty, and reduces viral shedding — it is recommended for children presenting early, particularly those struggling to maintain oral intake. Valaciclovir is a reasonable alternative in patients able to swallow tablets. Topical anesthetics should be used cautiously and sparingly in young children (benzocaine-containing products are avoided given a methemoglobinemia risk); antibiotics are not indicated unless secondary bacterial infection is suspected. Hospitalization for IV fluids is reserved for significant dehydration. The condition is self-limiting over 10–14 days even without antivirals, but treatment meaningfully reduces morbidity when started early.',
    citation:
      'Amir, Harel, Smetana & Varsano, BMJ 314:1800 (1997); Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PD-03',
    cat: 'PD',
    name: 'Gingival Hyperplasia (Drug-Induced & Hereditary Gingival Overgrowth)',
    who: 'Non-neoplastic enlargement of gingival tissue bulk',
    overview:
      'A fibrous or edematous increase in gingival volume arising from several overlapping mechanisms: plaque-associated inflammatory enlargement, drug-induced gingival overgrowth (the classic triad of phenytoin, cyclosporine, and calcium channel blockers — particularly nifedipine and amlodipine), hormonally influenced enlargement (pregnancy, puberty), and hereditary gingival fibromatosis. Drug-induced overgrowth reflects a combination of a direct drug effect on gingival fibroblast activity and a plaque-induced inflammatory component, which is why its severity correlates strongly with oral hygiene status.',
    clinical: [
      'Interdental papilla enlargement is typically the earliest sign, beginning within 1–3 months of starting the causative drug and potentially progressing to cover the clinical crowns',
      'Pregnancy-associated gingival enlargement fluctuates with hormonal levels across trimesters and characteristically regresses postpartum',
      'Hereditary gingival fibromatosis presents as firm, pink, non-hemorrhagic enlargement, often noted around tooth eruption, and may be isolated or part of a syndrome (e.g., Zimmermann-Laband syndrome)',
    ],
    radiology:
      'Not applicable to the soft tissue enlargement itself; imaging plays no diagnostic role, though severe enlargement can be documented clinically for its effect on tooth eruption or occlusion.',
    histopath:
      'Variable by cause: plaque-associated inflammatory enlargement shows a dense chronic inflammatory infiltrate with vascular proliferation; drug-induced and hereditary fibromatosis show dense fibrous connective tissue with increased collagen and fibroblast numbers, plus epithelial hyperplasia with elongated rete ridges and comparatively less inflammation unless a plaque-induced component is superimposed.',
    management:
      'Oral hygiene optimization and professional plaque/calculus removal is first-line and reduces severity even when the causative drug is continued, as trial evidence across phenytoin-, cyclosporine-, and calcium channel blocker-induced overgrowth consistently shows plaque control lowers enlargement scores. Medical consultation regarding drug substitution is pursued jointly with the prescribing physician where clinically feasible — for example, replacing nifedipine with an alternative antihypertensive class, or substituting tacrolimus for cyclosporine in transplant patients, which carries a substantially lower reported incidence of gingival overgrowth. Surgical gingivectomy/gingivoplasty (or a flap procedure for more extensive disease) is indicated for enlargement that persists despite optimized hygiene and drug modification, or that interferes with function, eruption, or esthetics; diode/CO2 laser gingivectomy is increasingly favored, with trials showing less intraoperative bleeding and faster healing than conventional excision. For hereditary gingival fibromatosis, surgical excision is the mainstay since there is no hygiene- or drug-based cure, though recurrence is common — particularly in earlier-onset, more severe familial forms — making the timing of surgery (often deferred toward the permanent dentition) and long-term follow-up important. Pregnancy-associated enlargement is managed with reassurance and reinforced hygiene, with definitive excision deferred to the postpartum period unless the lesion bleeds excessively or interferes with function.',
    citation:
      'American Academy of Periodontology, Position Paper on Drug-Associated Gingival Enlargement, J Periodontol 75:1424–1431 (2004); Seymour, Ellis & Thomason, J Clin Periodontol',
  },
  {
    code: 'IM-01',
    cat: 'IM',
    name: 'Session 01 — Foundations, Anatomy & Treatment Planning',
    who: 'Biological, anatomic and diagnostic foundations of implant therapy',
    overview:
      'The opening session of the Implant Mini Residency, establishing the biological and diagnostic groundwork before any surgical technique is introduced — osseointegration science, regional anatomy, imaging-based risk assessment, and the treatment-planning frameworks that every later session builds on. Format: lecture and case review, closing with a CBCT tracing and virtual implant placement workshop.',
    clinical: [
      'L1 — Advanced Osseointegration Biology: bone-to-implant contact (BIC), primary vs. secondary stability, ISQ targets',
      'L2 — Craniofacial Anatomy Deep Dive: inferior alveolar nerve and mental foramen variants, maxillary sinus, vascular danger zones',
      'L3 — Radiographic & CBCT Analysis: bone density/quality classification (Lekholm & Zarb, Misch)',
      'L4 — Risk Stratification & Medical History: systemic conditions, bisphosphonates, anticoagulants, immunosuppressants',
      'L5 — Advanced Treatment Planning Frameworks: immediate, early and delayed placement protocols; loading timelines',
      'L6 — Implant System Selection: platform switching, connection types, surface topographies',
    ],
    radiology:
      'CBCT is positioned as the primary planning tool of the session: cross-sectional bone density/quality grading, mapping of the IAN canal and mental foramen course, and sinus floor assessment directly inform implant selection and placement protocol before surgery is planned.',
    histopath:
      'Osseointegration biology is framed around bone-to-implant contact (BIC) at the light-microscopic level, and the biologic distinction between primary stability (mechanical, from bone-implant friction at placement) and secondary stability (biological, from new bone remodeling around the fixture over subsequent weeks).',
    management:
      'Treatment planning proceeds from risk stratification (medical history, bisphosphonate/anticoagulant/immunosuppressant exposure) through timing decision (immediate vs. early vs. delayed placement, with corresponding loading protocol) to implant system selection matched to the bone quality and connection type indicated by the CBCT findings — establishing the case-planning sequence used throughout the remaining five sessions.',
    citation:
      'Implant Mini Residency Programme curriculum, Dr. Sarwer Jamal Biplob, ODC Healthcare (2026)',
  },
  {
    code: 'IM-02',
    cat: 'IM',
    name: 'Session 02 — Surgical Techniques I: Standard & Flapless Placement',
    who: 'Core surgical protocol for implant placement',
    overview:
      'The first hands-on surgical session, covering the standard drilling sequence and flap-based placement alongside flapless technique, primary stability, immediate placement protocols, and the zero bone loss concept. Format: lecture plus typodont and flapless soft-tissue-model workshop.',
    clinical: [
      'L1 — Surgical Armamentarium & Sequence: drilling protocol, speed, irrigation, torque values',
      'L2 — Flap Design Principles: crestal vs. paramarginal incisions, papilla preservation, tension-free closure',
      'L3 — Flapless Implant Placement: indications, contraindications, tissue punch technique',
      'L4 — Achieving & Measuring Primary Stability: ISQ, insertion torque, bone condensing techniques',
      'L5 — Immediate Implant Placement: socket classification, immediate molar implant, socket shield technique',
      'L6 — Zero Bone Loss Concept: evidence and clinical application',
    ],
    radiology:
      'Intraoperative and immediate postoperative periapical/CBCT imaging confirms drill and fixture trajectory against the pre-surgical plan; socket classification for immediate placement is assessed on both clinical and radiographic bone wall integrity.',
    histopath:
      'Primary stability is a mechanical (bone-implant friction) phenomenon rather than a biological one, which is why insertion torque and ISQ are used as its surrogate measures; the zero bone loss concept is grounded in preserving the biologic width and peri-implant soft tissue seal from the moment of placement, reducing the early crestal bone remodeling classically seen with earlier implant-abutment designs.',
    management:
      'Standard drilling sequence with controlled speed/irrigation to avoid thermal bone injury, flap design selected to preserve papilla and vascularity, and flapless technique reserved for cases with adequate keratinized tissue and a favorable ridge profile confirmed on CBCT. Immediate placement protocol is matched to socket wall integrity (socket classification), with the socket shield technique considered to preserve the labial plate in esthetic zone cases; primary stability (ISQ/torque) is confirmed before deciding on immediate vs. delayed loading.',
    citation:
      'Implant Mini Residency Programme curriculum, Dr. Sarwer Jamal Biplob, ODC Healthcare (2026)',
  },
  {
    code: 'IM-03',
    cat: 'IM',
    name: 'Session 03 — Hard & Soft Tissue Augmentation',
    who: 'Bone and soft tissue grafting protocols supporting implant placement',
    overview:
      'Covers the graft materials and regenerative techniques used to build adequate hard and soft tissue volume before or during implant placement — guided bone regeneration, sinus augmentation (lateral and transcrestal), ridge augmentation, and soft tissue management. Format: lecture plus live surgery and cadaveric hands-on (Nobel Biocare systems).',
    clinical: [
      'L1 — Bone Biology & Graft Materials: autograft, allograft, xenograft, alloplast — evidence review',
      'L2 — Guided Bone Regeneration (GBR): membrane selection, tenting screws, simultaneous vs. staged approach',
      'L3 — Sinus Augmentation: lateral window technique — surgical steps, complications, alternatives',
      'L4 — Transcrestal Sinus Lifting: hydraulic and balloon methods, indications',
      'L5 — Vertical & Horizontal Ridge Augmentation: split crest, distraction osteogenesis, block grafting',
      'L6 — Soft Tissue Management: biotype modification, connective tissue and free gingival grafts, tunnel technique',
    ],
    radiology:
      'CBCT sinus floor height and residual crestal bone volume/width determine the choice between transcrestal and lateral window sinus augmentation, and between simultaneous vs. staged GBR; postoperative CBCT is used to confirm graft volume stability before implant placement in staged protocols.',
    histopath:
      'Graft material choice reflects a biologic hierarchy — autograft alone is osteogenic, osteoinductive and osteoconductive; allograft and xenograft are primarily osteoconductive (with variable osteoinductive potential for demineralized allograft); alloplasts are purely osteoconductive space-maintainers — which underlies the evidence review comparing materials by resorption rate and new bone formation.',
    management:
      'Membrane and graft material selection for GBR is matched to defect morphology (contained vs. non-contained), with tenting screws used to maintain space in larger defects. Sinus augmentation route (transcrestal vs. lateral window) is chosen by residual bone height and the extent of elevation required, weighing the lower morbidity of the transcrestal/hydraulic approach against the greater visibility and graft volume achievable through a lateral window. Vertical/horizontal deficiencies are addressed with split-crest, block grafting, or distraction osteogenesis depending on defect severity, and soft tissue biotype is optimized (connective tissue graft, free gingival graft, or tunnel technique) to secure long-term peri-implant tissue stability.',
    citation:
      'Implant Mini Residency Programme curriculum, Dr. Sarwer Jamal Biplob, ODC Healthcare (2026)',
  },
  {
    code: 'IM-04',
    cat: 'IM',
    name: 'Session 04 — Prosthetics I: Single Units & Partial Restorations',
    who: 'Restorative planning and technique for single-tooth and partial implant cases',
    overview:
      'Transitions from surgical to restorative phase, covering prosthetic component selection, impression technique, occlusal concepts specific to implants, and the cement- vs. screw-retention decision for single-unit and partial restorations. Format: lecture plus live surgery and cadaveric hands-on (Osstem systems).',
    clinical: [
      'L1 — Prosthetic Components Demystified: implant-level vs. abutment-level impressions, emergence profile',
      'L2 — Abutment Selection: stock vs. custom, titanium vs. zirconia, screw-retained vs. cement-retained',
      'L3 — Impression Techniques: open vs. closed tray, digital scanning (IOS workflow), verification jigs',
      'L4 — Occlusal Concepts in Implant Prosthetics: axial loading, cantilever risk, group function vs. mutually protected occlusion',
      'L5 — Material Science for Implant Crowns: PFM, zirconia, PEEK, hybrid ceramics — wear and fracture resistance',
      'L6 — Cement- vs. Screw-Retained Restorations: retrievability, excess-cement complications, clinical decision matrix',
    ],
    radiology:
      'Verification jig radiographs confirm a fully seated custom impression coping/abutment before fabrication proceeds; periapical imaging post-cementation or post-torque is used to rule out cement excess extruding subgingivally, a recognized contributor to peri-implant disease.',
    histopath:
      'Not directly applicable — this session addresses restorative material science and biomechanics (fracture resistance, wear behavior of PFM/zirconia/PEEK/hybrid ceramics) rather than tissue pathology; occlusal loading concepts are grounded in the absence of a periodontal ligament around implants, which removes the proprioceptive feedback and shock absorption present around natural teeth.',
    management:
      'Because implants lack a periodontal ligament, axial loading and controlled/avoided cantilevering are prioritized to protect the bone-implant interface from excessive lateral force. Abutment and retention method (cement vs. screw) are selected on a case-by-case basis: screw retention is favored where retrievability matters, while cement retention can offer better esthetics/passive fit at the cost of the excess-cement risk addressed explicitly in L6. Digital (IOS) or conventional open/closed-tray impressions are chosen based on case complexity, always verified before the restoration is fabricated.',
    citation:
      'Implant Mini Residency Programme curriculum, Dr. Sarwer Jamal Biplob, ODC Healthcare (2026)',
  },
  {
    code: 'IM-05',
    cat: 'IM',
    name: 'Session 05 — Prosthetics II: Full Arch & Complex Reconstructions',
    who: 'Full-arch, overdenture, zygomatic and digitally guided implant rehabilitation',
    overview:
      'Extends restorative planning to edentulous and near-edentulous rehabilitation — All-on-4/6 concepts, full-arch prosthetic protocol, overdentures, zygomatic implants, and the digital (guided surgery) workflow. Format: lecture plus case planning, live surgery and cadaveric hands-on (MegaGen systems).',
    clinical: [
      'L1 — All-on-4 / All-on-6 Concepts: implant angulation, cantilever biomechanics, Nobel vs. Malo protocol',
      'L2 — Full Arch Prosthetic Protocol: immediate loading, provisional design, framework planning',
      'L3 — Implant-Supported Overdentures: ball attachment, Locator, bar-retained — selection criteria',
      'L4 — Zygomatic Implant Protocol: indications, surgical outline, prosthetic considerations',
      'L5 — Digital Workflow for Guided Implant Surgery (Basic): CBCT + intraoral scan merge, surgical guides, CAD/CAM milling',
      'L6 — Guided Implant Cases Outline: case examples, workflow review, outcome analysis',
    ],
    radiology:
      'CBCT is central to full-arch planning: it defines available bone for angled (tilted) posterior implants in All-on-4/6 protocols, informs zygomatic implant trajectory planning, and — merged with an intraoral/digital scan — generates the surgical guide used in the digital guided-surgery workflow.',
    histopath:
      'Not directly applicable — the biomechanical basis of All-on-4/6 concerns cantilever length and angled-implant load distribution across a rigid full-arch framework rather than a tissue-level process; the rationale for tilting posterior implants is to engage available bone anterior to the sinus/nerve while shortening the distal cantilever.',
    management:
      'Case selection between All-on-4/6, a removable overdenture (ball/Locator/bar-retained), and zygomatic implants is driven primarily by residual bone volume, with zygomatic implants reserved for severe maxillary atrophy where conventional grafting is impractical. Immediate loading full-arch protocols require confirmed high primary stability across the implant set and a rigid provisional framework; the digital guided-surgery workflow (CBCT/IOS merge → surgical guide → guided placement) is used to transfer the virtual plan to the operating field with precision, particularly for angled and zygomatic cases.',
    citation:
      'Implant Mini Residency Programme curriculum, Dr. Sarwer Jamal Biplob, ODC Healthcare (2026)',
  },
  {
    code: 'IM-06',
    cat: 'IM',
    name: 'Session 06 — Maintenance, Complications & Advanced Case Review',
    who: 'Peri-implant disease management, failure, and medico-legal practice',
    overview:
      'The closing session, covering peri-implant disease diagnosis and management, implant failure and explantation, medico-legal considerations, and general surgical complications — the long-term maintenance counterpart to the surgical and prosthetic sessions preceding it. Format: lecture plus case presentations and an international delegate session.',
    clinical: [
      'L1 — Peri-Implant Disease: peri-implant mucositis vs. peri-implantitis — classification, prevalence, pathogenesis',
      'L2 — Non-Surgical Management of Peri-Implantitis: mechanical/chemical decontamination protocols, adjunctive laser therapy',
      'L3 — Surgical Re-Entry for Peri-Implantitis: resective vs. regenerative approaches, decision criteria',
      'L4 — Implant Failure: early vs. late failure etiology, explantation technique, site rehabilitation',
      'L5 — Medico-Legal Considerations: consent, record-keeping, failure documentation, referral obligations',
      'L6 — Surgical Complications: nerve injury, sinus/nasal perforation, implant displacement',
    ],
    radiology:
      'Peri-implant bone loss is confirmed and quantified on periapical/CBCT imaging against baseline post-placement films (progressive radiolucency around the fixture); implant displacement into the sinus or submandibular space, and proximity of a malpositioned implant to the IAN canal in cases of nerve injury, are both CBCT-confirmed complications addressed in this session.',
    histopath:
      'Peri-implant mucositis is a reversible, plaque-induced inflammatory process confined to the peri-implant soft tissue, directly analogous to gingivitis; peri-implantitis extends this inflammation to include progressive loss of supporting bone — analogous to periodontitis but around a fixture rather than a natural tooth, and importantly WITHOUT a periodontal ligament to buffer the inflammatory-bone-loss cascade, which is part of why peri-implantitis can progress faster once initiated.',
    management:
      "Peri-implant mucositis is managed non-surgically with mechanical/chemical biofilm decontamination (analogous to gingivitis management) and is reversible with adequate plaque control. Peri-implantitis follows a stepped approach: non-surgical decontamination (with adjunctive laser or antimicrobial therapy) first, escalating to surgical re-entry — resective (osseous recontouring) for horizontal defects or regenerative (bone graft/membrane) for contained vertical defects — when non-surgical therapy fails to resolve inflammation and further bone loss. Early implant failure (before osseointegration) versus late failure (after functional loading) point to different causative work-ups and explantation approaches; medico-legal practice throughout emphasizes documented informed consent, objective baseline and follow-up imaging, and a clear referral pathway when complications exceed the treating clinician's scope.",
    citation:
      'Implant Mini Residency Programme curriculum, Dr. Sarwer Jamal Biplob, ODC Healthcare (2026)',
  },
  {
    code: 'RX-01',
    cat: 'RX',
    name: 'Analgesic (Pain Killer) Selection in Dentistry',
    who: 'Evidence-based selection of analgesics for acute dental/orofacial pain',
    overview:
      'Acute dental pain (post-extraction, pulpitis, post-surgical) is predominantly inflammatory in origin, which is why NSAIDs — not opioids — form the evidence-based first line of management. Systematic reviews consistently rank an NSAID/paracetamol combination above any single-agent opioid or NSAID-opioid combination for post-surgical dental pain intensity, reshaping prescribing guidance away from routine opioid use.',
    clinical: [
      'First-line: ibuprofen 400mg + paracetamol 1000mg in combination — outperforms either agent alone and outperforms opioid-containing combinations in randomized dental pain trials',
      'NSAID alone (ibuprofen 400mg every 6–8h) is reasonable first-line monotherapy for mild-moderate pain without contraindication',
      'Paracetamol alone (1000mg every 6h, max 4g/day) is first-line where NSAIDs are contraindicated — renal impairment, active peptic ulcer disease, late pregnancy, aspirin-sensitive asthma, high bleeding risk',
      'Opioids (codeine, tramadol) are NOT recommended as routine first- or second-line therapy given misuse/dependence risk and inferior efficacy versus NSAID/paracetamol combinations — reserved for genuinely refractory pain, short course only',
      'Preemptive dosing before local anesthesia wears off improves postoperative pain control after surgical extractions',
    ],
    radiology:
      'Ibuprofen 400mg PO every 6–8 hours (max 2400mg/day); Paracetamol 1000mg PO every 6 hours (max 4g/day, reduce to 3g/day in hepatic impairment or low body weight); combination regimen typically taken together or staggered at fixed intervals; short courses of 3–5 days are usually sufficient to cover the acute inflammatory window after extraction or surgery.',
    histopath:
      "NSAIDs inhibit cyclooxygenase (COX-1/COX-2), reducing prostaglandin-mediated peripheral sensitization of nociceptors at the site of tissue injury — directly targeting the inflammatory mechanism of most dental pain. Paracetamol's mechanism includes central COX inhibition and modulation of descending serotonergic pathways; its combination with an NSAID provides analgesia through complementary, non-overlapping mechanisms, explaining the additive effect seen in trials.",
    management:
      'Stepwise approach: (1) NSAID + paracetamol combination first-line for moderate-severe acute dental pain without contraindication; (2) NSAID or paracetamol monotherapy where the other is contraindicated or not tolerated; (3) short-course, closely monitored opioid addition only for genuinely refractory pain, avoiding routine post-extraction opioid prescribing; (4) address the underlying odontogenic cause (pulp extirpation, incision and drainage, extraction) promptly, since analgesics alone do not resolve an active infective/inflammatory source.',
    citation:
      'Moore, Derry & Wiffen, Cochrane Database Syst Rev (ibuprofen/paracetamol combination for acute pain); ADA Statement on Opioid Prescribing (2018); Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'RX-02',
    cat: 'RX',
    name: 'Antibiotic Selection in Dentistry',
    who: 'Evidence-based antibiotic prescribing for odontogenic infection',
    overview:
      'Antibiotics are adjunctive to, not a substitute for, definitive dental treatment (drainage, pulp extirpation, extraction) in odontogenic infection. Guideline bodies increasingly restrict antibiotic use to cases with systemic involvement or spreading infection, reflecting antimicrobial stewardship and evidence that a localized, drainable infection resolves with operative treatment alone.',
    clinical: [
      'Indicated with systemic involvement (fever, malaise, lymphadenopathy), spreading infection (cellulitis, trismus, dysphagia/dyspnea), immunocompromise, or when immediate source control cannot be achieved',
      'NOT routinely indicated for a localized, drainable dental abscess in an otherwise well patient where definitive treatment is performed',
      'First-line: amoxicillin 500mg 8-hourly — narrow-enough spectrum, good oral bioavailability, well tolerated; amoxicillin-clavulanate reserved for more severe or non-responding infection',
      'Penicillin allergy: clindamycin 300mg 6-hourly or a macrolide (azithromycin/clarithromycin, though rising resistance limits reliability)',
      'Metronidazole added, or used alone, for anaerobic-predominant infection, or combined with amoxicillin for more severe polymicrobial spread',
      'Culture- and sensitivity-guided (not empirical) therapy for infections not responding to first-line treatment after 48–72 hours',
    ],
    radiology:
      "Amoxicillin 500mg PO 8-hourly for 5 days (first line); amoxicillin-clavulanate 625mg PO 8-hourly for more severe/spreading infection; clindamycin 300mg PO 6-hourly for penicillin allergy; metronidazole 400mg PO 8-hourly as an anaerobic-cover adjunct; IV therapy reserved for hospitalized patients with severe spreading infection (e.g., Ludwig's angina) alongside urgent surgical drainage.",
    histopath:
      'Odontogenic infections are typically polymicrobial — facultative anaerobic streptococci (Streptococcus anginosus group) plus strict anaerobes (Prevotella, Fusobacterium, Peptostreptococcus) from the oral flora — the rationale for beta-lactam ± metronidazole coverage rather than narrow single-organism-targeted therapy. Antibiotic penetration into a well-localized abscess cavity is inherently limited by poor vascular perfusion of purulent/necrotic tissue, the biological basis for prioritizing surgical drainage over antibiotics.',
    management:
      "Definitive dental source control (incision and drainage, pulp extirpation/root canal access, or extraction) is the primary treatment and should not be delayed by or substituted with antibiotics. Antibiotics are reserved for systemic signs, spreading cellulitis, trismus, dysphagia/dyspnea, or immunocompromise — amoxicillin first line, clindamycin for penicillin allergy, metronidazole added for anaerobic-predominant or more severe polymicrobial spread. Severe spreading infection (Ludwig's angina, fascial space involvement) requires urgent hospital referral for airway assessment, IV antibiotics, and surgical decompression rather than outpatient oral antibiotics alone.",
    citation:
      'Lockhart et al., ADA Council on Scientific Affairs evidence-based guideline on antibiotic use for dental infections, JADA 150:906–921 (2019); Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'RX-03',
    cat: 'RX',
    name: 'Drug Selection in Dentistry for Pregnancy & Lactation',
    who: 'Safe prescribing for the pregnant or breastfeeding dental patient',
    overview:
      'Dental treatment and necessary prescribing should not be withheld during pregnancy or lactation — untreated dental infection poses a greater fetal/maternal risk than appropriately selected dental drugs. The key is choosing agents with the best-established safety record, at the lowest effective dose and shortest duration, while avoiding known teratogens or agents with significant milk transfer.',
    clinical: [
      'Local anesthesia: lidocaine with epinephrine is considered safe throughout pregnancy and lactation at standard dental doses — the best-studied and preferred agent',
      'Analgesia: paracetamol is first-line throughout pregnancy and lactation; ibuprofen is acceptable for short courses in the 1st/2nd trimester but AVOIDED in the 3rd trimester (premature ductus arteriosus closure, reduced amniotic fluid); aspirin avoided at analgesic doses throughout pregnancy',
      'Antibiotics: penicillins, cephalosporins and clindamycin are safe in pregnancy/lactation; metronidazole is acceptable in dental short courses beyond the 1st trimester per most guidance; tetracyclines/doxycycline are CONTRAINDICATED throughout pregnancy and during breastfeeding (fetal tooth discoloration, bone effects); fluoroquinolones generally avoided',
      'Dental radiography with appropriate shielding carries negligible fetal risk and should not be withheld when clinically indicated',
      'Elective treatment is ideally scheduled in the 2nd trimester, but urgent/emergency treatment (infection, pain) should never be deferred to a later trimester or postpartum',
    ],
    radiology:
      "First trimester: LA + necessary emergency treatment only, minimizing elective drug exposure during organogenesis. Second trimester: safest window for elective dental treatment. Third trimester: avoid NSAIDs; avoid prolonged supine positioning (aortocaval compression) — use left lateral tilt/semi-reclined positioning. Lactation: standard dental drugs (lidocaine, paracetamol, amoxicillin, clindamycin) are compatible with breastfeeding at standard doses; timing a less-preferred agent's dose immediately after a feed minimizes infant exposure.",
    histopath:
      "Teratogenic risk is highest during organogenesis (weeks 3–8), underlying the preference for deferring elective drug exposure to the second trimester. NSAID avoidance in the third trimester reflects prostaglandin-mediated maintenance of ductus arteriosus patency — NSAID-induced prostaglandin inhibition can cause premature ductal closure. Tetracycline's contraindication reflects chelation with calcium in developing dentition/bone, causing permanent tooth discoloration and enamel hypoplasia when exposure occurs during odontogenesis.",
    management:
      'Use the lowest effective dose for the shortest necessary duration, favoring the best-studied agents: lidocaine with epinephrine for LA, paracetamol first-line for analgesia (ibuprofen acceptable only in 1st/2nd trimester), and amoxicillin or clindamycin first-line for antibiotics, avoiding tetracyclines throughout pregnancy and lactation. Necessary dental treatment and indicated radiography should proceed regardless of trimester when there is active infection or pain, since untreated odontogenic infection carries a documented risk of adverse pregnancy outcomes that outweighs the risk of appropriately selected dental treatment. Obstetric consultation is reasonable for complex cases but should not delay urgent care.',
    citation:
      'ACOG & ADA Oral Health Care During Pregnancy Expert Workgroup Report (2012); Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'RX-04',
    cat: 'RX',
    name: 'Contraindicated & Cautioned Drugs in Liver Disease',
    who: 'Hepatic-impairment-adjusted prescribing for dental practice',
    overview:
      'Hepatic impairment reduces first-pass and phase I/II drug metabolism and impairs synthesis of clotting factors, altering both drug dosing/half-life and bleeding risk. Dental prescribing in significant liver disease requires dose reduction or avoidance of hepatotoxic or hepatically-metabolized agents, guided by severity (e.g., Child-Pugh class).',
    clinical: [
      'Paracetamol: reduce maximum dose to 2–3g/day (from 4g/day) in significant hepatic impairment given hepatotoxicity risk via the NAPQI pathway, amplified when hepatic glutathione reserves are depleted',
      'NSAIDs: used cautiously or avoided in decompensated liver disease — impaired clotting factor synthesis increases bleeding risk, and NSAIDs can precipitate fluid retention/hepatorenal syndrome in cirrhotic patients with ascites',
      'Amide local anesthetics (lidocaine): hepatically metabolized — reduce dose/total volume in significant impairment given systemic toxicity risk from accumulation',
      'Amoxicillin generally safe; amoxicillin-clavulanate carries a rare risk of cholestatic hepatitis, used cautiously with any history of clavulanate-associated liver injury; metronidazole dose-reduced in severe impairment given prolonged half-life',
      'Benzodiazepines: prolonged half-life and risk of precipitating hepatic encephalopathy in significant liver disease — reduced dose or avoided; short-acting agents preferred if sedation is essential',
    ],
    radiology:
      'Paracetamol max 2–3g/day in significant hepatic impairment; lidocaine total dose reduced (consider ~50% reduction of maximum) in severe impairment; amoxicillin standard dosing generally acceptable; metronidazole dose reduced by ~50% in severe (Child-Pugh C) impairment; avoid amoxicillin-clavulanate with a prior history of clavulanate-associated cholestatic injury.',
    histopath:
      'The liver is the principal site of Phase I (cytochrome P450) and Phase II (conjugation) drug metabolism; reduced hepatocyte mass and portosystemic shunting in cirrhosis reduce first-pass clearance, prolonging half-life and increasing systemic exposure at standard doses. Reduced hepatic synthesis of clotting factors (II, VII, IX, X) independently elevates surgical bleeding risk, compounding any NSAID-induced platelet dysfunction.',
    management:
      "Assess severity (compensated vs. decompensated; Child-Pugh class where known) before prescribing. Favor paracetamol at reduced maximum dose over NSAIDs for analgesia in significant liver disease. Reduce local anesthetic total dose in severe impairment. Amoxicillin is generally the safest antibiotic choice; use metronidazole and amoxicillin-clavulanate cautiously with dose adjustment or avoidance in decompensated disease. Check coagulation status before invasive procedures in significant hepatic impairment, and liaise with the patient's hepatologist for elective invasive treatment in decompensated disease.",
    citation:
      'British National Formulary, Prescribing in Hepatic Impairment; Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'RX-05',
    cat: 'RX',
    name: 'Contraindicated & Cautioned Drugs in Kidney Disease',
    who: 'Renal-function-adjusted prescribing for dental practice',
    overview:
      'Reduced glomerular filtration impairs elimination of renally-cleared drugs and their active metabolites, and NSAIDs carry specific nephrotoxic risk in impaired renal function. Prescribing should be adjusted to the degree of chronic kidney disease (CKD, by eGFR), with several dental drug classes requiring dose reduction, interval extension, or avoidance.',
    clinical: [
      "NSAIDs: relatively contraindicated in moderate-severe CKD — disrupted afferent arteriolar vasodilation risks acute kidney injury on top of existing impairment, particularly with concurrent ACE inhibitor/ARB and diuretic use ('triple whammy')",
      'Paracetamol is the preferred analgesic in renal impairment at standard doses, with caution/interval extension only in severe impairment',
      'Amoxicillin and amoxicillin-clavulanate require dose/interval adjustment in significant renal impairment (accumulation risk); metronidazole generally needs no adjustment (hepatically metabolized) but reduction is considered in severe impairment; clindamycin requires no renal adjustment (hepatically eliminated) — a useful option',
      'Standard dental doses of lidocaine are generally safe (predominantly hepatic metabolism), though caution is prudent in end-stage renal disease due to altered protein binding and accumulation over repeated dosing',
      'Aspirin/NSAIDs also carry additive risk given common CKD comorbidities (diabetes, hypertension)',
    ],
    radiology:
      'Amoxicillin: reduce dose/extend interval when eGFR <30mL/min (e.g., 500mg 12-hourly instead of 8-hourly); metronidazole: standard dosing generally acceptable, consider reduction when eGFR <10mL/min or on dialysis; clindamycin: no renal adjustment needed; paracetamol: standard dosing generally safe, extend interval in severe impairment (eGFR <10); avoid NSAIDs when eGFR <60mL/min or with additional renal risk factors.',
    histopath:
      'Prostaglandins (particularly PGE2) maintain afferent renal arteriolar vasodilation to preserve glomerular perfusion, especially when renal blood flow is already compromised; NSAID-mediated prostaglandin inhibition removes this compensatory vasodilation, risking acute-on-chronic kidney injury — the mechanistic basis for relative NSAID contraindication in CKD. Renally-eliminated drugs accumulate when filtration is reduced, prolonging half-life and increasing dose-dependent toxicity risk if standard dosing is used unadjusted.',
    management:
      'Avoid NSAIDs in patients with eGFR persistently below 60mL/min or additional renal risk factors; use paracetamol as first-line analgesia. Adjust amoxicillin dose/interval according to eGFR; clindamycin is a useful antibiotic requiring no renal adjustment. Confirm current renal function before prescribing in any patient with known CKD, and consult a nephrology/pharmacy reference or the treating physician for dosing in advanced CKD (eGFR <30) or dialysis-dependent patients.',
    citation:
      'British National Formulary, Prescribing in Renal Impairment; Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'RX-06',
    cat: 'RX',
    name: 'Contraindicated & Cautioned Drugs in Respiratory Disease',
    who: 'Prescribing considerations for asthma and COPD',
    overview:
      'Certain analgesics can precipitate bronchospasm in susceptible patients (aspirin-exacerbated respiratory disease), and sedative/opioid agents carry a specific risk of respiratory depression in patients with reduced respiratory reserve (severe COPD). Dental prescribing requires attention to both of these distinct risk mechanisms.',
    clinical: [
      "NSAIDs/aspirin: contraindicated with a history of aspirin-exacerbated respiratory disease (AERD/Samter's triad: asthma + nasal polyps + NSAID sensitivity) — cross-reactive bronchospasm can occur with any NSAID",
      'Most asthmatics WITHOUT a history of NSAID sensitivity tolerate NSAIDs normally — blanket avoidance in all asthmatics is not evidence-based, but a specific drug-trigger history must always be screened for',
      'Opioids and benzodiazepines: used cautiously or avoided in severe COPD given respiratory depression risk in patients with reduced respiratory reserve; if sedation is necessary, use the lowest effective dose with pulse oximetry monitoring',
      'Macrolides (erythromycin, clarithromycin, azithromycin) interact significantly with theophylline, raising levels and toxicity risk — check current respiratory medications before prescribing',
      'LA with epinephrine is generally safe; sulfite preservatives in some epinephrine-containing cartridges can rarely trigger bronchospasm in sulfite-sensitive, severe corticosteroid-dependent asthma',
    ],
    radiology:
      "Screen specifically for NSAID/aspirin-triggered respiratory symptoms in every asthmatic patient before prescribing an NSAID — a negative history allows standard use; a positive history mandates paracetamol with strict NSAID avoidance. Confirm current theophylline use before prescribing a macrolide. Have the patient's reliever inhaler available at the appointment for any patient with active asthma/COPD.",
    histopath:
      'Aspirin-exacerbated respiratory disease results from NSAID-mediated COX-1 inhibition shunting arachidonic acid metabolism toward the lipoxygenase pathway, overproducing bronchoconstrictive cysteinyl leukotrienes — a pharmacologic mechanism explaining cross-reactivity across essentially all NSAIDs. Opioid/benzodiazepine-induced respiratory depression reflects direct central respiratory center suppression, clinically significant when baseline respiratory reserve is already reduced by severe obstructive lung disease.',
    management:
      "Take a specific NSAID/aspirin-reaction history in every asthmatic patient before prescribing an NSAID; use paracetamol as the default safe analgesic when this history is unclear or positive. Avoid or minimize sedative and opioid use in severe COPD, monitoring oxygen saturation if sedation is used. Check for theophylline use before macrolide prescription. Ensure the patient's reliever medication is accessible during treatment for any patient with active respiratory disease.",
    citation:
      'British Thoracic Society/SIGN Asthma Guideline; Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'RX-07',
    cat: 'RX',
    name: 'Contraindicated & Cautioned Drugs in Cardiac Disease',
    who: 'Prescribing considerations for cardiovascular disease',
    overview:
      'NSAIDs carry a well-established cardiovascular risk signal (increased myocardial infarction risk, heart failure exacerbation, hypertension), particularly relevant in established ischemic heart disease or heart failure. Epinephrine-containing local anesthetic requires judicious, not avoided, use in significant cardiac disease, and several drug-interaction considerations with cardiac medications apply.',
    clinical: [
      'NSAIDs: avoided or used cautiously for the shortest possible course in ischemic heart disease, heart failure, or uncontrolled hypertension — increase cardiovascular event risk, can precipitate fluid retention/decompensation, and blunt ACE inhibitor/ARB/diuretic efficacy',
      'LA with epinephrine is NOT contraindicated in most cardiac disease at standard dental doses — untreated pain/inadequate anesthesia generally poses greater catecholamine-release risk than a standard 1–2 cartridge dose; elective treatment is deferred in unstable angina, MI within 6 months, uncontrolled arrhythmia, or uncontrolled severe hypertension',
      'Macrolides and azole antifungals can prolong the QT interval and interact with cardiac drugs (e.g., statin interaction via clarithromycin) — used cautiously with QT-prolonging medication or known arrhythmia',
      'Anticoagulant/antiplatelet therapy for cardiac indications is generally continued for routine dental procedures per current guidance, using local hemostatic measures rather than interrupting cardioprotective therapy',
      'Vasoconstrictor-containing LA used cautiously (reduced dose, careful aspiration) with non-selective beta-blockers given a theoretical unopposed alpha-mediated hypertension risk, though rarely clinically significant at standard dental doses',
    ],
    radiology:
      'Defer elective treatment in unstable angina, MI within 6 months, uncontrolled arrhythmia, or uncontrolled severe hypertension (>180/110mmHg) — manage only urgent needs in cardiology consultation. For stable cardiac disease, standard LA with epinephrine (up to 2 cartridges of 1:100,000) is considered safe. Avoid NSAID courses beyond a few days in heart failure/ischemic heart disease; paracetamol preferred for longer analgesic needs.',
    histopath:
      'NSAID-associated cardiovascular risk reflects COX-2 inhibition disrupting the balance between prostacyclin (vasodilatory, antithrombotic) and thromboxane A2 (vasoconstrictive, prothrombotic), shifting hemostasis toward a prothrombotic state, alongside NSAID-induced fluid retention that can precipitate heart failure decompensation. The low cardiac risk of standard-dose dental epinephrine reflects the small local dose compared to endogenous catecholamine surge from pain/anxiety/inadequate anesthesia — meaning avoiding epinephrine altogether can paradoxically increase cardiac risk through inadequate pain control.',
    management:
      "Confirm cardiac disease stability before elective treatment; defer non-urgent care in unstable disease. Use standard-dose epinephrine-containing LA in stable cardiac disease rather than avoiding it. Minimize NSAID duration/dose in ischemic heart disease/heart failure, favoring paracetamol; use macrolides cautiously with attention to interacting cardiac medications; continue the patient's antiplatelet/anticoagulant therapy for routine procedures per current bleeding-risk guidance rather than interrupting cardioprotective treatment without cardiology input.",
    citation:
      'American Heart Association scientific statements on NSAID cardiovascular risk; Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'RX-08',
    cat: 'RX',
    name: 'Contraindicated & Cautioned Drugs in Bleeding Disorders',
    who: 'Prescribing and periprocedural management for anticoagulant/antiplatelet or inherited bleeding disorder patients',
    overview:
      'Most routine dental procedures can be performed safely WITHOUT interrupting anticoagulant or antiplatelet therapy, since the thromboembolic risk of stopping these medications generally exceeds the bleeding risk of the dental procedure when local hemostatic measures are used — a significant shift from older practice that routinely interrupted these drugs.',
    clinical: [
      "Warfarin: continue at the usual dose for routine extractions/minor oral surgery provided INR is checked and within the patient's stable therapeutic range (typically ≤4.0) within 24–72 hours of the procedure — do NOT routinely stop for simple extractions",
      'DOACs (apixaban, rivaroxaban, dabigatran, edoxaban): continue as normal for most routine extractions, or time the procedure to trough drug level; full interruption reserved for more extensive surgery in consultation with the prescribing physician',
      'Antiplatelet therapy (aspirin, clopidogrel, or dual antiplatelet therapy): continued as normal for routine extractions/periodontal procedures — interruption risks stent thrombosis/thromboembolic event and is NOT recommended for routine dental treatment',
      'NSAIDs avoided or used cautiously given additive bleeding risk and, for aspirin/clopidogrel patients, additional antiplatelet effect; paracetamol is the preferred analgesic',
      'Aspirin as an analgesic is avoided in known bleeding disorders (hemophilia, von Willebrand disease) given its irreversible antiplatelet effect for the platelet lifespan (~7–10 days)',
      'Inherited bleeding disorders or significant thrombocytopenia require hematology consultation and factor/DDAVP or platelet support planning before elective invasive treatment',
    ],
    radiology:
      'Check INR within 24–72 hours before extraction in warfarin patients (proceed if ≤4.0 and stable); local hemostatic measures for anticoagulated/antiplatelet patients include suturing, resorbable hemostatic agents (oxidized cellulose, gelatin sponge) or tranexamic acid mouthwash/gauze, and minimally traumatic technique. Consult the prescribing physician/hematologist before ANY interruption of anticoagulant/antiplatelet therapy or before invasive treatment in a patient with a known inherited bleeding disorder.',
    histopath:
      "Warfarin, DOACs, and antiplatelet agents each act on different points of the hemostatic cascade (vitamin K-dependent factor synthesis, direct factor Xa/thrombin inhibition, and platelet aggregation respectively), but all are amenable to adequate local hemostasis for the small, directly visualized surgical field of routine dental extractions — unlike deep surgical bleeding, oral cavity bleeding is locally controllable, the clinical basis for the modern 'continue, don't interrupt' guidance.",
    management:
      'For routine extractions/minor oral surgery: continue warfarin (check INR first), DOACs, and antiplatelet therapy rather than interrupting, relying on local hemostatic measures. Reserve any drug interruption for more extensive surgery, only after consultation with the prescribing physician/cardiologist/hematologist — interrupting anticoagulation is a medical, not dental, decision given competing thromboembolic risk. Use paracetamol rather than NSAIDs/aspirin for postoperative analgesia in all anticoagulated or bleeding-disorder patients. Inherited bleeding disorders require hematology-coordinated factor/DDAVP cover for invasive procedures.',
    citation:
      'SDCEP Guidance on Management of Dental Patients Taking Anticoagulants/Antiplatelets (2022); Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'RX-09',
    cat: 'RX',
    name: 'Contraindicated & Cautioned Drugs in Diabetes Mellitus',
    who: 'Prescribing considerations for diabetes mellitus',
    overview:
      'Diabetes does not contraindicate most standard dental drugs, but active dental infection significantly disrupts glycemic control — a bidirectional relationship between periodontal/dental infection and diabetes — and a small number of specific interactions apply, particularly antibiotic urgency during acute infection and glucose effects of steroids/epinephrine.',
    clinical: [
      'Active odontogenic infection raises blood glucose and can precipitate diabetic ketoacidosis in poorly controlled patients — prompt, adequately dosed antibiotic therapy (when indicated) and definitive source control are especially important',
      'Corticosteroids, if used, transiently raise blood glucose — minimize dose/duration with glucose monitoring, particularly in insulin-dependent patients',
      'Epinephrine in LA can transiently raise blood glucose via glycogenolysis, but this is not clinically significant at standard dental doses and does NOT warrant avoiding epinephrine-containing LA',
      'NSAIDs used with the same renal caution as the general population — diabetic nephropathy is common, and NSAIDs are avoided or used very cautiously with any degree of renal impairment',
      'No antibiotic is specifically contraindicated by diabetes; standard odontogenic infection principles apply, with a lower threshold to prescribe given impaired immune response',
    ],
    radiology:
      'Schedule appointments to avoid peak insulin action times and ensure the patient has eaten normally and taken usual diabetic medication before the appointment, reducing hypoglycemia risk. Have a fast-acting glucose source available at the appointment. Check blood glucose before extensive procedures if the patient reports hypo/hyperglycemia symptoms.',
    histopath:
      'The relationship between diabetes and dental infection is bidirectional: hyperglycemia impairs neutrophil function and wound healing, predisposing to more severe, slower-resolving odontogenic infection, while the infection/inflammation releases pro-inflammatory cytokines that worsen insulin resistance and glycemic control — a self-reinforcing cycle underlying the need for prompt, effective treatment of dental infection in diabetic patients.',
    management:
      "Treat active dental infection promptly and effectively, following standard antibiotic selection with a lower threshold to prescribe given impaired host response; good glycemic control is a treatment goal alongside definitive dental source control. Continue standard epinephrine-containing LA at normal doses. Use corticosteroids at the lowest effective dose/shortest duration if required, with glucose monitoring. Apply standard renal-function-based NSAID caution given the prevalence of diabetic nephropathy. Schedule appointments around the patient's normal meal/medication schedule.",
    citation:
      'Australian Therapeutic Guidelines: Oral and Dental, 2023; American Diabetes Association Standards of Medical Care',
  },
  {
    code: 'RX-10',
    cat: 'RX',
    name: 'Contraindicated & Cautioned Drugs in Hypertension',
    who: 'Prescribing considerations for hypertension',
    overview:
      'The main prescribing concerns in hypertension are NSAID-induced blunting of antihypertensive efficacy and fluid retention, and the largely theoretical interaction between epinephrine-containing local anesthetic and antihypertensive medication, particularly non-selective beta-blockers.',
    clinical: [
      'NSAIDs reduce the effectiveness of most antihypertensive classes (ACE inhibitors, ARBs, diuretics, beta-blockers) via renal prostaglandin inhibition and sodium/fluid retention — even short dental courses can measurably raise blood pressure; used cautiously and briefly, with paracetamol preferred for longer courses or poorly controlled hypertension',
      'LA with epinephrine (up to 2 cartridges of 1:100,000) is safe at standard dental doses in well-controlled hypertension; caution with non-selective beta-blockers given a theoretical unopposed alpha-vasoconstriction/reflex bradycardia risk, rarely clinically significant at standard doses',
      'Elective treatment deferred for severely uncontrolled hypertension (systolic ≥180mmHg or diastolic ≥110mmHg) until better controlled, given increased perioperative cardiovascular risk',
      'No antibiotic is specifically contraindicated by hypertension; standard selection principles apply',
      'Diuretic-treated patients may have electrolyte disturbance relevant to sedation safety in extreme cases, though not a routine concern for standard treatment',
    ],
    radiology:
      'Measure blood pressure before invasive/surgical procedures in any patient with known or suspected hypertension; defer elective treatment if systolic ≥180 or diastolic ≥110mmHg and refer for medical assessment. Standard-dose epinephrine-containing LA is appropriate in well-controlled hypertension. Limit NSAID courses to the shortest effective duration (ideally ≤3–5 days), monitoring blood pressure if a longer course is unavoidable.',
    histopath:
      'NSAIDs inhibit renal prostaglandin synthesis (PGE2, prostacyclin), which normally counterbalances vasoconstrictor tone to maintain renal blood flow and sodium excretion; this inhibition promotes sodium/water retention and increases peripheral vascular resistance, directly opposing most antihypertensive drug mechanisms and explaining the measurable blood pressure rise seen even with short NSAID courses.',
    management:
      'Measure blood pressure before surgical dental treatment and defer elective care in severely uncontrolled hypertension. Use standard-dose epinephrine-containing LA in well-controlled hypertension rather than avoiding it. Minimize NSAID dose and duration, favoring paracetamol for analgesia beyond a few days or in poorly controlled hypertension. Standard antibiotic selection principles apply without specific hypertension-related restriction.',
    citation:
      'Australian Therapeutic Guidelines: Oral and Dental, 2023; American Heart Association scientific statements on NSAIDs and blood pressure',
  },
  {
    code: 'RX-11',
    cat: 'RX',
    name: 'Contraindicated & Cautioned Drugs in Thyroid Disease',
    who: 'Prescribing considerations for hyperthyroidism and hypothyroidism',
    overview:
      'The primary prescribing concern relates to poorly controlled hyperthyroidism, where excess catecholamine sensitivity raises a theoretical concern about epinephrine-containing local anesthetic precipitating thyrotoxic crisis; well-controlled thyroid disease of either type carries minimal specific dental prescribing restriction.',
    clinical: [
      'Epinephrine-containing LA is used cautiously (or an epinephrine-free alternative substituted) in poorly controlled/undiagnosed hyperthyroidism given theoretical thyrotoxic crisis risk from additive catecholamine effect; well-controlled (euthyroid on treatment) patients tolerate standard-dose epinephrine-containing LA without significant restriction',
      'Elective treatment is deferred in uncontrolled/undiagnosed hyperthyroidism (tachycardia, tremor, heat intolerance, weight loss) until medically stabilized',
      'Hypothyroidism (including well-controlled, levothyroxine-treated patients) carries minimal specific restriction; severe, uncontrolled/untreated hypothyroidism increases sensitivity to sedative and opioid agents (slowed metabolism) — used cautiously at reduced dose',
      'No antibiotic is specifically contraindicated by thyroid disease; standard selection principles apply',
      'NSAIDs and paracetamol used per standard principles without thyroid-specific restriction in well-controlled disease',
    ],
    radiology:
      'Screen for symptoms/signs of uncontrolled hyperthyroidism (resting tachycardia, tremor, exophthalmos, heat intolerance) before using epinephrine-containing LA in any patient with a thyroid history; if present or status is unclear/undiagnosed, use an epinephrine-free local anesthetic or defer elective treatment for medical assessment. Well-controlled, euthyroid patients require no specific LA modification.',
    histopath:
      'Hyperthyroidism increases beta-adrenergic receptor density and sensitivity in cardiac and vascular tissue, amplifying the physiologic response to circulating and exogenous catecholamines; in uncontrolled disease, this heightened sensitivity is the mechanistic basis for the theoretical concern that even a standard dental epinephrine dose could contribute to precipitating thyrotoxic crisis in an already catecholamine-sensitized patient.',
    management:
      'Confirm thyroid status and control before using epinephrine-containing LA; use an epinephrine-free alternative or defer elective treatment in poorly controlled/undiagnosed hyperthyroidism. Well-controlled hyperthyroid and hypothyroid patients on appropriate medical therapy require no specific restriction on standard dental drugs. Use reduced-dose sedative/opioid agents cautiously in severe, uncontrolled hypothyroidism. Standard antibiotic and analgesic selection otherwise applies.',
    citation:
      'Australian Therapeutic Guidelines: Oral and Dental, 2023; British National Formulary, Prescribing in Thyroid Disease',
  },
  {
    code: 'GL-01',
    cat: 'GL',
    name: 'Management of Mandibular Third Molars',
    who: 'RCS (FDS) 2020 parameters of care for M3M surgery',
    overview:
      "The Faculty of Dental Surgery, Royal College of Surgeons of England, updated its parameters of care for mandibular third molar (M3M) surgery in 2020, moving away from the blanket discouragement of prophylactic removal set out in NICE's 2000 guidance. Growing evidence that routine non-removal delays inevitable surgery and allows preventable distal caries in the adjacent second molar prompted a shift toward individualized, risk-stratified decision-making — including a formal role for active surveillance and coronectomy alongside conventional extraction.",
    clinical: [
      'Assessment: history, clinical exam (eruption status, angulation relative to the second molar, occlusion/function, periodontal and caries status of both the M3M and adjacent second molar) — routine radiographic screening of asymptomatic, disease-free unerupted third molars is NOT recommended',
      'Therapeutic indications for removal: infection (pericoronitis, osteomyelitis, osteonecrosis, osteoradionecrosis), caries in the M3M or adjacent second molar, periapical abscess, periodontal disease, cysts/tumours, and (rarely) external resorption',
      "'High risk' position: horizontally or mesially angulated (30–90°) partially erupted M3Ms carry a significantly increased risk of distal caries and periodontal detriment to the adjacent second molar — intervention is favored sooner rather than later in this group",
      'Clinical review (for erupted/functional or symptomatic teeth, using standard caries/periodontal radiographic criteria) is distinct from active surveillance (a structured, scheduled programme of clinical AND radiographic follow-up specifically for retained, asymptomatic M3Ms)',
      'Surgical indications: the M3M lies within a planned surgical field (orthognathic surgery, mandibular fracture management, resection of disease)',
      'Medical indications: threshold for removal is lowered before bisphosphonate/antiangiogenic/chemotherapy or head & neck radiotherapy, to reduce MRONJ/osteoradionecrosis risk, and before immunosuppressant therapy',
      'Patient factors: complications and recovery time increase with patient age; restricted future access to care (military deployment, long-term travel) may favor earlier intervention; deeply impacted M3Ms with no associated disease should be left, and other causes of regional pain (TMD, parotid disease, migraine, referred cardiac/cervical pain, oropharyngeal malignancy) should be excluded before attributing symptoms to the M3M',
    ],
    radiology:
      'Panoramic radiography is standard once surgical intervention is being considered, assessing disease presence, root/tooth anatomy, and relationship to the inferior alveolar nerve (IAN) canal and adjacent second molar. The three most significant plain-film signs of direct IAN contact are: diversion of the canal, darkening of the root, and interruption of the cortical white line. CBCT is NOT recommended routinely — preoperative CBCT has not been shown to reduce IAN neurosensory disturbance despite higher radiation dose and cost — and is reserved for carefully selected cases where plain film shows a close IAN relationship AND the findings are expected to change management (e.g., extraction versus coronectomy).',
    histopath:
      "Third molar disease is fundamentally infective in origin — pericoronitis, caries, periapical disease, or local bone infection account for most extraction indications, the rationale for individualized rather than blanket-avoidance decision-making. The guideline's updated 2020 Cochrane evidence review found insufficient evidence to prefer envelope vs. triangular flap design, lingual retractor use, chisel vs. surgical handpiece bone removal, irrigation method/volume, or primary vs. secondary wound closure for reducing alveolar osteitis, infection, or altered sensation; low-certainty evidence that platelet-rich plasma/fibrin placed in the socket may reduce dry socket incidence; and insufficient reliable comparative data between coronectomy and complete tooth removal.",
    management:
      'Coronectomy is recommended specifically for third molars in close approximation to the IAN canal, effectively reducing IAN injury risk. It is contraindicated with a non-vital tooth, caries risking pulpal involvement, tooth mobility, apical disease, associated cystic tissue unlikely to resolve with the root retained, tumours, immunocompromise, prior/planned head & neck radiotherapy, neuromuscular disorders, diabetes mellitus, or where reliable follow-up cannot be arranged. Evidence-supported adjunctive perioperative care: ibuprofen + paracetamol combination for optimal postoperative analgesia; parenteral preoperative corticosteroid to reduce postoperative pain, trismus and swelling; routine antibiotic prophylaxis is NOT supported by the evidence and should be used selectively rather than routinely; chlorhexidine (gel more effective than rinse) reduces alveolar osteitis incidence, with patients counselled on recognized adverse effects (staining, altered taste, rare mucosal reactions); preoperative smoking cessation reduces complication rates. Patient involvement in the decision (Montgomery-principle shared decision-making) with clear documentation of material risks — including the risks of declining or deferring surgery — is emphasized throughout.',
    citation:
      'Renton, Coulthard, Chiu et al., Parameters of Care for Patients Undergoing Mandibular Third Molar Surgery, Faculty of Dental Surgery, Royal College of Surgeons of England (2020)',
  },
  {
    code: 'IP-01',
    cat: 'IP',
    name: 'Five-Thread Guideline (5-TG) for Primary Stability',
    who: 'Digital-planning-based predictor of primary implant stability in fresh extraction sites',
    overview:
      "Stanley's Five-Thread Guideline (5-TG) proposes that visualizing and achieving engagement of at least five implant threads within native (non-socket, non-grafted) bone during digital treatment planning correlates strongly with high primary stability at immediate implant placement — an alternative to relying on intraoperative insertion torque alone. The model was introduced by Dr. Robert Stanley (Stanley Institute) in a retrospective cohort study published in the Journal of Oral Implantology. As a single-center retrospective cohort, it is a promising, statistically significant predictive framework rather than an established multi-center consensus guideline, and independent prospective validation is awaited.",
    clinical: [
      'Core principle: engaging ≥5 implant threads in native bone beyond the socket walls, confirmed on digital planning, correlates strongly with achieving high primary stability at placement',
      "Retrospective cohort of 150 immediate implant cases; stability categorized as high, moderate, low, or none; a Fisher's exact test showed a highly significant association between thread engagement and stability category (p = 0.0000207)",
      'Among implants achieving primary stability at placement, 95.1% went on to successfully osseointegrate, with a mean ISQ of approximately 71',
      'Stability was predictable across both anterior and posterior sites in the cohort',
      'Many stable, successfully integrated cases showed wide variability in insertion torque — over half of successful cases fell below the traditional 30Ncm torque threshold historically cited as necessary — challenging torque-alone as the primary predictor of stability',
      'Positioned as one component of a broader digital workflow: CBCT-guided planning, fully guided surgical execution, atraumatic extraction technique, gap grafting protocols, and provisionalization decision-making',
    ],
    radiology:
      'Preoperative CBCT is used to virtually visualize thread engagement of the planned implant within native bone at the intended site before surgery, applying the 5-TG threshold (≥5 threads in native bone) as a criterion supporting immediate placement versus staged/delayed placement with site development. This shifts part of the stability decision from an intraoperative, torque-dependent judgment call to a preoperative, visualization-based prediction made during digital case planning.',
    histopath:
      'The proposed mechanism is that thread engagement in native, non-remodeling bone provides mechanical primary stability relatively independently of insertion torque, which can be confounded by localized cortical density, buccal plate thickness at the specific insertion depth, and technique variability — meaning torque alone can both overestimate stability (high torque against a thin, fragile buccal plate) and underestimate it (moderate torque with excellent thread engagement in dense native bone). Evidence level: a single-center retrospective cohort study (150 cases) — statistically significant and internally consistent, but not yet replicated in an independent or multi-center prospective trial.',
    management:
      'Incorporate 5-TG assessment into preoperative CBCT-based digital planning for immediate implant placement in fresh extraction sites: virtually confirm engagement of at least five implant threads in native bone beyond the socket walls before committing to immediate placement. Where fewer than five threads can be predictably engaged, consider staged placement with site development (grafting) rather than proceeding to immediate placement on the assumption that intraoperative torque alone will confirm adequate stability. Communicate the predicted stability level to the patient preoperatively as part of informed consent and provisionalization planning, and continue to combine this assessment with standard fully guided surgical protocol, atraumatic extraction technique, and gap grafting where indicated. As with any single-cohort predictive model, treat the 5-TG threshold as a planning aid alongside — not a replacement for — established clinical judgment and intraoperative assessment.',
    citation:
      "Stanley R, Journal of Oral Implantology (2025); summarized in Stanley Institute News & Events, 'Introducing Stanley's Five-Thread Guideline: A Predictive Model for Primary Stability' (December 15, 2025)",
  },
  {
    code: 'OC-06',
    cat: 'OC',
    name: 'Glandular Odontogenic Cyst',
    who: 'Rare developmental cyst with salivary-gland-like differentiation',
    overview:
      'An uncommon developmental odontogenic cyst showing focal glandular/salivary differentiation within an otherwise odontogenic epithelial lining, notable clinically for a recurrence rate and growth behavior that overlaps with the odontogenic keratocyst.',
    clinical: [
      'Mandible, especially the anterior segment, is strongly favored over the maxilla',
      'Peak incidence in the 5th–7th decade, slight male predilection',
      'Often multilocular and can reach a large size before detection, sometimes with cortical expansion',
    ],
    radiology:
      'Well-defined unilocular or multilocular radiolucency, frequently crossing the midline in the anterior mandible; margins are usually corticated but the lesion can mimic a central mucoepidermoid carcinoma radiographically.',
    histopath:
      'Variable epithelial thickness with cuboidal-to-columnar eosinophilic surface cells, intraepithelial gland-like or duct-like spaces, and focal mucous cell metaplasia; distinguishing it from low-grade central mucoepidermoid carcinoma can be histologically difficult and is a key differential.',
    management:
      'Enucleation and curettage is standard, but recurrence rates (around 20–30%) are appreciably higher than most odontogenic cysts, so long-term radiographic follow-up is required; more aggressive resection is reserved for large or repeatedly recurrent lesions.',
    citation: 'WHO Classification of Head and Neck Tumours, 5th ed. (2022)',
  },
  {
    code: 'OT-07',
    cat: 'OT',
    name: 'Squamous Odontogenic Tumor',
    who: 'Rare benign locally-derived epithelial odontogenic tumor',
    overview:
      'A rare, benign odontogenic tumor thought to arise from the epithelial rests of Malassez or remnants of the dental lamina, composed of bland, well-differentiated squamous epithelium without the peripheral palisading characteristic of ameloblastoma.',
    clinical: [
      'Wide age range, most often diagnosed in the 2nd–4th decade',
      'Localized gingival swelling, tooth mobility, or root divergence over the affected area is common',
      'Can occur in either jaw, adjacent to the roots of erupted teeth',
    ],
    radiology:
      'Well-defined, often triangular or semicircular radiolucency along the lateral root surface of an erupted tooth, sometimes causing root divergence; margins are typically sclerotic.',
    histopath:
      'Islands of bland, well-differentiated squamous epithelium within a fibrous stroma, lacking the peripheral columnar palisading and stellate reticulum-like core seen in ameloblastoma — the key distinguishing feature on biopsy.',
    management:
      'Conservative local excision or curettage is curative in the great majority of cases; recurrence is uncommon, though a small number of cases have shown local aggressiveness, warranting routine follow-up.',
    citation: 'Reichart & Philipsen, Odontogenic Tumors and Allied Lesions',
  },
  {
    code: 'BP-06',
    cat: 'BP',
    name: 'Cherubism',
    who: 'Hereditary bilateral fibro-osseous jaw disorder (SH3BP2 mutation)',
    overview:
      'A rare autosomal dominant fibro-osseous condition caused by gain-of-function mutations in SH3BP2, producing bilateral, self-limiting expansile lesions of the jaws that typically progress during childhood and stabilize or partially regress after puberty.',
    clinical: [
      'Painless, symmetric bilateral swelling of the posterior mandible (and sometimes maxilla), typically noted between ages 2–7',
      'Progressive expansion through childhood can displace developing tooth buds, causing malocclusion, premature exfoliation, or failure of eruption',
      "Characteristic upward-turned eyes with visible sclera below the iris ('eyes to heaven') when maxillary involvement is extensive; most cases stabilize or regress in early adulthood",
    ],
    radiology:
      "Bilateral, well-defined multilocular 'soap-bubble' radiolucencies of the posterior mandible (± maxilla), often displacing unerupted teeth; lesions are typically symmetric, a key distinguishing feature from other multilocular jaw lesions.",
    histopath:
      'Numerous multinucleated giant cells within a richly vascular, cellular fibrous stroma, histologically similar to central giant cell granuloma; perivascular eosinophilic cuffing is a described but non-universal feature.',
    management:
      'Active surgical intervention is generally deferred during the growth phase given the tendency for spontaneous stabilization/regression after puberty; contouring surgery is reserved for residual deformity in adulthood or for lesions causing significant functional compromise.',
    citation:
      'El-Naggar et al., WHO Classification of Head and Neck Tumours, 5th ed.',
  },
  {
    code: 'TM-06',
    cat: 'TM',
    name: 'TMJ Ankylosis',
    who: 'Fibrous or bony fusion of the temporomandibular joint',
    overview:
      'A condition in which fibrous or bony tissue forms within the joint space, restricting or eliminating normal condylar movement; most commonly a sequela of prior trauma (particularly intracapsular condylar fracture) or, less often, infection or juvenile inflammatory arthritis.',
    clinical: [
      'Progressive, often severe restriction of mouth opening, which can become fixed',
      "Facial asymmetry and mandibular growth disturbance when onset occurs in childhood, given the condyle's role as a mandibular growth center",
      'Difficulty with oral hygiene, speech, and nutrition in longstanding, severe cases',
    ],
    radiology:
      'CT is the modality of choice, showing loss of the normal joint space with bony bridging between condyle and fossa in true bony ankylosis, or a narrowed but still-present joint space with abnormal fibrous tissue in fibrous ankylosis.',
    histopath:
      'Bony ankylosis shows mature trabecular bone bridging the joint space, replacing the disc and articular surfaces; fibrous ankylosis shows dense fibrous adhesions with residual, disorganized cartilaginous or disc remnants.',
    management:
      'Surgical release (gap arthroplasty or interpositional arthroplasty) is the mainstay for established ankylosis, often combined with costochondral grafting in growing patients to restore both function and mandibular growth potential; aggressive early postoperative physiotherapy is essential to prevent reankylosis.',
    citation:
      'Kaban et al., Journal of Oral and Maxillofacial Surgery, protocol for TMJ ankylosis management',
  },
  {
    code: 'MI-04',
    cat: 'MI',
    name: 'Osteoradionecrosis (ORN)',
    who: 'Radiation-associated jaw bone necrosis',
    overview:
      'Exposed, non-healing irradiated bone persisting for at least three months in a field of prior head and neck radiotherapy, without evidence of recurrent tumor, resulting from radiation-induced hypovascularity, hypoxia, and impaired bone turnover.',
    clinical: [
      'Mandible is affected far more often than maxilla, given its comparatively poorer vascular supply',
      'Exposed necrotic bone, pain, foul odor, and intraoral or extraoral fistula formation; can be triggered by an extraction or trauma within the irradiated field',
      'Risk increases with higher radiation dose, larger field, and dental extractions performed after (rather than before) radiotherapy',
    ],
    radiology:
      "Panoramic/CBCT imaging shows a mixed lucent-sclerotic, 'moth-eaten' pattern of bone destruction within the prior radiation field, with poorly defined margins and possible pathologic fracture in advanced cases; distinguishing ORN from tumor recurrence can require biopsy.",
    histopath:
      'Hypocellular, hypovascular bone with empty osteocyte lacunae and minimal reparative or inflammatory response, reflecting the underlying radiation-induced fibro-atrophic process rather than primary infection.',
    management:
      'Prevention is paramount — pre-radiotherapy dental assessment with extraction of hopeless teeth before treatment; established ORN is managed with conservative debridement, antibiotics for secondary infection, and pentoxifylline-tocopherol therapy for early/moderate disease, with resection and free-flap reconstruction reserved for advanced, refractory cases. Hyperbaric oxygen is used selectively as an adjunct, with evidence for benefit more established in prevention than in treating established, advanced disease.',
    citation:
      'AAOMS Position Paper on MRONJ, 2022 Update; Marx, Osteoradionecrosis: A New Concept',
  },
  {
    code: 'MI-05',
    cat: 'MI',
    name: 'Cervicofacial Actinomycosis',
    who: 'Chronic suppurative infection by Actinomyces species',
    overview:
      "A chronic, slowly progressive suppurative and granulomatous infection caused by Actinomyces species (normal oral commensals that become pathogenic after mucosal breach), classically producing multiple draining sinus tracts that discharge characteristic 'sulfur granules'.",
    clinical: [
      'Often follows dental extraction, jaw trauma, or a period of poor oral hygiene',
      "Indurated, 'woody' swelling of the cervicofacial soft tissue that can cross normal fascial planes, with multiple chronic draining sinus tracts",
      'Classically indolent and slowly progressive rather than acutely painful, distinguishing it clinically from typical odontogenic abscess',
    ],
    radiology:
      'Imaging is nonspecific — CT may show a soft tissue mass with adjacent bone involvement mimicking malignancy; imaging is used mainly to define extent rather than to confirm the diagnosis.',
    histopath:
      'Sulfur granules — basophilic bacterial colonies with peripheral eosinophilic (Splendore-Hoeppli) radiating filaments — surrounded by a dense neutrophilic and granulomatous inflammatory infiltrate; Gram stain shows branching, filamentous Gram-positive organisms.',
    management:
      "Prolonged high-dose penicillin therapy (initially intravenous, transitioning to an extended oral course of weeks to months) is first-line, combined with surgical drainage/debridement of sinus tracts and necrotic tissue; response can be slow given the organism's tendency to wall itself within fibrotic tissue.",
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'OM-07',
    cat: 'OM',
    name: 'Geographic Tongue (Benign Migratory Glossitis)',
    who: 'Benign inflammatory condition of the dorsal tongue',
    overview:
      'A common, benign, idiopathic inflammatory condition of the dorsal tongue characterized by depapillated, erythematous patches with well-defined, often serpiginous white-yellow borders, whose pattern characteristically migrates and changes shape over days to weeks.',
    clinical: [
      'Irregular, map-like erythematous patches with a raised, whitish-yellow scalloped border on the dorsal/lateral tongue',
      'Lesions change size, shape, and location over time — the defining clinical feature',
      'Usually asymptomatic, though some patients report mild burning or sensitivity to spicy/acidic foods; may be associated with fissured tongue',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis made entirely on the characteristic migrating clinical appearance.',
    histopath:
      'Loss of filiform papillae in affected areas with a psoriasiform pattern of epithelial hyperplasia, neutrophilic microabscesses within the epithelium reminiscent of pustular psoriasis, and a mixed subepithelial inflammatory infiltrate.',
    management:
      'Reassurance is usually sufficient, as the condition is benign and self-limiting in each episode though prone to recurrence; topical corticosteroids or antihistamine rinses can be used for symptomatic relief in patients with associated burning or sensitivity.',
    citation: 'Bruch & Treister, Clinical Oral Medicine and Pathology, 2nd ed.',
  },
  {
    code: 'PD-04',
    cat: 'PD',
    name: 'Necrotizing Periodontal Diseases',
    who: 'Necrotizing gingivitis / periodontitis / stomatitis spectrum',
    overview:
      'A spectrum of acute, painful, necrotizing infections of the periodontium associated with a fusospirochetal bacterial complex, strongly linked to immunosuppression, psychological stress, malnutrition, and smoking, ranging from necrotizing gingivitis to the more extensive necrotizing periodontitis and, in severely compromised hosts, necrotizing stomatitis.',
    clinical: [
      "Punched-out, cratered interdental papillae covered by a grey-white pseudomembrane ('necrotic slough') is the hallmark finding",
      'Intense gingival pain, spontaneous bleeding, and a characteristic strong fetid odor',
      'Systemic symptoms (fever, lymphadenopathy, malaise) are more prominent as disease extends from gingivitis toward periodontitis/stomatitis; risk factors include HIV/immunosuppression, malnutrition, stress, and smoking',
    ],
    radiology:
      'Radiographs are typically unremarkable in necrotizing gingivitis; rapid alveolar bone loss can be seen radiographically once the process extends to necrotizing periodontitis.',
    histopath:
      'Non-specific acute ulceration with a fibrinopurulent pseudomembrane overlying necrotic tissue infiltrated by fusiform bacilli and spirochetes; diagnosis is clinical rather than histopathologic.',
    management:
      'Gentle superficial debridement (aggressive instrumentation avoided acutely given pain and friability), chlorhexidine rinses, and systemic metronidazole for more extensive or systemically symptomatic disease; underlying predisposing factors (nutrition, smoking, immune status, stress) must be addressed, and HIV testing should be considered in atypical or severe presentations.',
    citation: 'Australian Therapeutic Guidelines: Oral and Dental, 2023',
  },
  {
    code: 'PD-05',
    cat: 'PD',
    name: 'Peri-Implant Mucositis & Peri-Implantitis',
    who: 'Inflammatory disease of the peri-implant tissues',
    overview:
      'A biofilm-driven inflammatory disease spectrum affecting the soft and, in peri-implantitis, hard tissues surrounding a dental implant — peri-implant mucositis is reversible inflammation confined to the soft tissue, while peri-implantitis additionally involves progressive loss of supporting peri-implant bone.',
    clinical: [
      'Peri-implant mucositis: bleeding and/or suppuration on gentle probing around the implant, without radiographic bone loss beyond initial remodeling',
      'Peri-implantitis: bleeding/suppuration on probing plus progressive radiographic bone loss beyond expected initial remodeling, with increasing probing depths relative to baseline',
      'Risk factors mirror periodontitis — poor oral hygiene, smoking, history of periodontitis, and lack of regular maintenance — with insufficient keratinized mucosa also implicated',
    ],
    radiology:
      'Serial periapical radiographs compared against a baseline taken at prosthesis placement are essential, since peri-implantitis is defined partly by progressive bone loss relative to that baseline rather than by an absolute bone level alone.',
    histopath:
      'Dense plasma-cell- and lymphocyte-predominant inflammatory infiltrate in the soft tissue, extending apically into peri-implant bone in peri-implantitis; the infiltrate in peri-implantitis is typically larger and extends closer to the bone crest than in comparable periodontitis lesions.',
    management:
      'Peri-implant mucositis: mechanical biofilm removal and reinforced oral hygiene, which is typically reversible. Peri-implantitis: non-surgical debridement (with adjunctive antiseptic/antimicrobial therapy) for early lesions, escalating to surgical access with implant surface decontamination and, where indicated, resective or regenerative therapy for more advanced bone loss; implant removal is considered when progressive bone loss threatens implant survival despite treatment.',
    citation:
      'Berglundh et al., 2017 World Workshop on the Classification of Periodontal and Peri-Implant Diseases',
  },
  {
    code: 'GL-02',
    cat: 'GL',
    name: 'Antibiotic Prophylaxis for Infective Endocarditis',
    who: 'Guideline for antibiotic prophylaxis before invasive dental procedures',
    overview:
      'Contemporary guidelines have substantially narrowed the population for whom antibiotic prophylaxis before invasive dental procedures is recommended, reserving it for patients at the highest risk of an adverse outcome from infective endocarditis (IE) rather than all patients with any cardiac risk factor, reflecting evidence that prophylaxis prevents very few cases relative to the cumulative bacteremia of daily activities like toothbrushing.',
    clinical: [
      'Prophylaxis is recommended only for the highest-risk cardiac conditions: prosthetic heart valves/prosthetic material used in valve repair, previous infective endocarditis, certain unrepaired or incompletely repaired congenital heart disease, and cardiac transplant recipients who develop valvulopathy',
      'Procedures triggering consideration of prophylaxis are those involving manipulation of gingival tissue, the periapical region of teeth, or perforation of the oral mucosa',
      'Prophylaxis is NOT recommended for most other cardiac conditions previously considered moderate-risk (e.g., isolated mitral valve prolapse, most repaired congenital heart disease)',
    ],
    radiology:
      'Not applicable — prophylactic decision-making is based on cardiac history and planned procedure type rather than imaging.',
    histopath:
      'Not applicable — the guideline is a clinical risk-stratification and prescribing protocol rather than a tissue-based diagnosis.',
    management:
      'For eligible highest-risk patients undergoing an eligible procedure: a single dose of amoxicillin 2g orally one hour before the procedure is standard first-line prophylaxis, with clindamycin or an alternative used for penicillin allergy per current guideline-specific recommendations, which have shifted over recent revisions given clindamycin-associated C. difficile concerns. Good routine oral hygiene and regular dental review are emphasized as more effective long-term IE risk reduction than episodic antibiotic prophylaxis.',
    citation:
      'American Heart Association / American Dental Association joint guidance on antibiotic prophylaxis for infective endocarditis',
  },
  {
    code: 'IP-02',
    cat: 'IP',
    name: 'Bone Density Classification for Implant Site Assessment (Lekholm & Zarb)',
    who: 'Radiographic/tactile classification guiding implant site planning',
    overview:
      'A widely used four-category classification (Type I–IV) describing the ratio and quality of cortical to trabecular bone at a proposed implant site, used to anticipate primary stability, guide drilling protocol modification, and set expectations for healing time before loading.',
    clinical: [
      'Type I: the jaw is composed almost entirely of homogeneous compact bone — dense but relatively avascular, more common in the anterior mandible',
      'Type II: a thick layer of compact bone surrounds a core of dense trabecular bone — generally considered the most favorable density for primary stability',
      'Type III: a thin layer of cortical bone surrounds dense trabecular bone of favorable strength, common in the posterior maxilla',
      'Type IV: a thin layer of cortical bone surrounds a core of low-density trabecular bone — the most challenging for achieving primary stability, most often encountered in the posterior maxilla',
    ],
    radiology:
      'Preoperative CBCT is used to estimate bone density (often correlated with Hounsfield unit-like greyscale values) and cortical thickness at the planned site; tactile resistance during osteotomy preparation intraoperatively corroborates the preoperative radiographic estimate.',
    histopath:
      'Not applicable — a radiographic and intraoperative tactile classification of bone architecture rather than a histopathologic diagnosis.',
    management:
      'Drilling protocol and implant selection are adapted by density type: under-preparation of the osteotomy and use of a self-tapping/wider or tapered implant design is favored in low-density Type IV bone to maximize primary stability, while standard or slightly wider preparation is appropriate in dense Type I–II bone to avoid excessive compressive necrosis; healing/loading time is often extended in Type IV bone given slower expected osseointegration.',
    citation:
      'Lekholm & Zarb, in Tissue-Integrated Prostheses: Osseointegration in Clinical Dentistry',
  },
  {
    code: 'IP-03',
    cat: 'IP',
    name: 'Implant Placement Timing Classification (Immediate–Delayed)',
    who: 'Framework for timing of implant placement relative to extraction',
    overview:
      'A widely used framework categorizing implant placement timing relative to tooth extraction into four types, balancing considerations of treatment duration, soft and hard tissue preservation, and site-specific risk of complication, used to guide case-by-case treatment planning rather than to mandate a single universally preferred timing.',
    clinical: [
      'Type 1 (immediate): implant placed at the same visit as extraction, into the fresh socket — shortest overall treatment time but technique-sensitive, particularly regarding primary stability and buccal plate integrity',
      'Type 2 (early, soft tissue healing): placement at approximately 4–8 weeks post-extraction, allowing soft tissue closure while most socket bone remodeling has not yet occurred',
      'Type 3 (early, partial bone healing): placement at approximately 12–16 weeks, allowing substantial socket bone fill while still limiting the total ridge resorption that continues over the following months',
      'Type 4 (delayed/late): placement after full socket healing, generally 6 months or more post-extraction, when maximum but non-progressing ridge resorption has already occurred, often necessitating separate site development/grafting',
    ],
    radiology:
      'CBCT assessment of buccal plate integrity, socket morphology, and residual infection at the extraction site is central to selecting a timing category, since a compromised or absent buccal plate favors delayed placement with staged grafting over immediate placement.',
    histopath:
      'Not applicable — a treatment-timing framework based on clinical and radiographic site assessment rather than a tissue diagnosis; the underlying rationale draws on known socket bone remodeling and buccal plate resorption dynamics following extraction.',
    management:
      'Timing selection weighs site-specific factors: an intact buccal plate, adequate primary stability achievable at the time of extraction, and absence of active infection favor immediate (Type 1) placement; compromised buccal plate, active infection, or inadequate keratinized tissue favor early (Type 2/3) or delayed (Type 4) placement with staged hard/soft tissue grafting. Across all types, provisionalization strategy and patient expectations regarding total treatment time are discussed as part of informed consent.',
    citation:
      'Hämmerle, Chen & Wilson, International Team for Implantology Consensus Statements on implant placement timing',
  },
  {
    code: 'OM-08',
    cat: 'OM',
    name: 'Traumatic Ulcer (Reactive & Factitial)',
    who: 'The most common cause of oral ulceration',
    overview:
      'Ulceration resulting from exposure to habits, chemicals, heat, or repeated mechanical friction — including iatrogenic mucosal injury during dental treatment — or, less commonly, from a self-induced (factitial) parafunctional habit such as picking at the gingiva with a fingernail.',
    clinical: [
      'Can occur at any age and in either sex, at the site of an identifiable mechanical, thermal, or chemical irritant',
      'Iatrogenic injury can follow contact with sharp dental composite material or mucosal trauma sustained while a patient is still anesthetized',
      'Factitial injury is rare and notoriously difficult to diagnose, typically presenting as localized gingival recession and ulceration from a habitual picking or scratching behavior',
      'A genuinely traumatic ulcer resolves within 2 weeks of removing the source of injury',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis made on history and identification of a causative local irritant or habit.',
    histopath:
      'Non-specific ulceration with a fibrinopurulent surface and underlying granulation tissue; biopsy is reserved for any ulcer that fails to resolve within 2 weeks of removing the suspected cause, specifically to exclude malignancy.',
    management:
      'Identify and eliminate the causative irritant (sharp restoration, appliance, habit); the ulcer should resolve within 2 weeks. Any unexplained ulcer that persists beyond 2 weeks despite removal of the suspected cause must be biopsied for microscopic analysis rather than assumed to remain traumatic in origin.',
    citation:
      'Siu, Landon & Ramos, Differential Diagnosis and Management of Oral Ulcers, Semin Cutan Med Surg 34:171-177 (2015)',
  },
  {
    code: 'OM-09',
    cat: 'OM',
    name: 'Erythema Multiforme',
    who: 'Acute mucocutaneous hypersensitivity reaction',
    overview:
      'An acute hypersensitivity reaction producing distinctive target-like skin lesions that can be accompanied by erosions of the oral and/or genital mucosa; erythema multiforme minor is a response to HSV infection with no mucosal presentation, while erythema multiforme major involves both cutaneous and mucous membrane disease and is typically a drug reaction.',
    clinical: [
      'Large pseudomembrane-covered ulcers on the buccal mucosa, ventral tongue, and labial vestibule',
      'Hemorrhagic crusting of the vermillion border of the lips is a characteristic finding',
      'Typically affects young adults with a slight male predilection; cutaneous target lesions or macule-type lesions usually accompany the oral findings',
      'Stevens-Johnson syndrome (<10% skin detachment) and toxic epidermal necrolysis (>30% skin detachment) are now considered more severe manifestations of bullous EM, carrying significant sepsis risk',
    ],
    radiology:
      'Not applicable — a mucocutaneous diagnosis made clinically; blood, wound, and mucosal cultures are indicated in suspected SJS/TEN given the high risk of bacterial superinfection and sepsis (S. aureus, P. aeruginosa), and Mycoplasma pneumoniae should be assessed for in children.',
    histopath:
      'Not routinely the basis for diagnosis; when sampled, shows epithelial necrosis with subepithelial and intraepithelial vesiculation and a mixed inflammatory infiltrate, thought to reflect antigen-antibody complex formation rather than a single well-defined mechanism.',
    management:
      'Corticosteroids and, in HSV-associated (minor) disease, acyclovir are used for both minor and major EM. Suspected SJS/TEN warrants urgent multidisciplinary/burn-unit-level care given the risk of sepsis and septic shock; appropriate cultures should be obtained from blood, wounds, and mucosal lesions, and any offending drug should be identified and withdrawn.',
    citation:
      'Siu, Landon & Ramos, Differential Diagnosis and Management of Oral Ulcers, Semin Cutan Med Surg 34:171-177 (2015)',
  },
  {
    code: 'OM-10',
    cat: 'OM',
    name: 'EBV-Positive Mucocutaneous Ulcer',
    who: 'Immunosuppression-associated ulcer driven by Epstein-Barr virus',
    overview:
      'An unusual, self-limited oral (or cutaneous/gastrointestinal) ulcerative disorder occurring in immunosuppressed individuals, distinct from hairy leukoplakia, in which EBV drives a localized polymorphous B-cell proliferation that can histologically mimic lymphoma.',
    clinical: [
      'Occurs in the setting of immunosuppression (iatrogenic, age-related immune senescence, or underlying immunodeficiency)',
      'Presents as a solitary, indolent oral mucosal ulcer rather than a white/leukoplakic lesion, distinguishing it from EBV-associated hairy leukoplakia',
      'Generally self-limited and responds well to conservative management, in contrast to the more aggressive course suggested by its histologic appearance',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis established histologically and by EBV in-situ hybridization rather than by imaging.',
    histopath:
      'A polymorphous inflammatory infiltrate with atypical large B-cell blasts, some showing Hodgkin/Reed-Sternberg-like morphology; the B cells show strong CD30 and EBER (EBV-encoded small RNA) positivity, sometimes with reduced CD20 expression, within a background of abundant T cells — an appearance that can be mistaken for lymphoma if the clinical context and self-limited course are not considered.',
    management:
      'Conservative management (reduction of immunosuppression where feasible, watchful observation) is generally sufficient given the self-limited course; the main clinical importance lies in recognizing the entity to avoid overtreatment as lymphoma based on histology alone.',
    citation:
      'Siu, Landon & Ramos, Differential Diagnosis and Management of Oral Ulcers, Semin Cutan Med Surg 34:171-177 (2015)',
  },
  {
    code: 'OM-11',
    cat: 'OM',
    name: 'HIV-Associated Oral Ulcers',
    who: 'Necrotic oral ulceration of unknown etiology in HIV infection',
    overview:
      'Severe, painful, necrotic oral ulcers of unknown etiology occurring in the setting of HIV infection, most commonly affecting the buccal and pharyngeal mucosa; an underlying cytomegalovirus etiology was initially suspected but has not been consistently established.',
    clinical: [
      'Painful necrotic ulceration, most often of the buccal and pharyngeal mucosa',
      'Can cause dysphagia significant enough to impair nutrition',
      'Occurs in the broader context of HIV-associated oral disease (which also includes candidiasis, hairy leukoplakia, and Kaposi sarcoma) and should prompt consideration of HIV status when the presentation is otherwise unexplained',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis; biopsy and viral studies are used to exclude specific infectious causes (CMV, HSV) and malignancy rather than imaging.',
    histopath:
      'Non-specific necrotic ulceration with a mixed inflammatory infiltrate; the etiology remains unclear in many cases even after biopsy, and diagnosis is often one of exclusion after ruling out CMV, HSV, and other identifiable causes.',
    management:
      'Anti-inflammatory agents such as thalidomide or a tumor necrosis factor-alpha (TNFα) blocker have been used for these ulcers; optimizing antiretroviral therapy and addressing nutritional impact from dysphagia are important components of overall management.',
    citation:
      'Siu, Landon & Ramos, Differential Diagnosis and Management of Oral Ulcers, Semin Cutan Med Surg 34:171-177 (2015)',
  },
  {
    code: 'OM-12',
    cat: 'OM',
    name: 'Angular Cheilitis',
    who: 'Multifactorial infective inflammation of the oral commissures',
    overview:
      'A common inflammatory condition of the corners of the mouth, most often driven by an endogenous microbial reservoir — roughly a third of cases involve Candida species, a third Staphylococcus species (typically from anterior nasal carriage), and a third a mixture of both — frequently compounded by an underlying haematinic deficiency or denture-related factors.',
    clinical: [
      'Erythema, fissuring, and yellow crusting at one or both oral commissures',
      'Denture/appliance wearers more often show a candida-predominant picture from spread of denture-associated candida to the angles, while dentate patients more often show a staphylococcal picture seeded from anterior nasal carriage',
      'Up to half of patients have an underlying haematological abnormality (low iron or B12, or raised glucose) on investigation, so angular cheilitis often signals a systemic contributor worth identifying',
      'Can be mistaken clinically for herpes labialis or lichen planus involving the commissure',
    ],
    radiology:
      'Not applicable — a mucocutaneous soft tissue diagnosis; microbiological sampling (swab/smear of each angle, anterior nares, and the denture fitting surface or an oral rinse if no appliance is worn) and haematological screening (full blood count, ferritin, B12, folate, HbA1c) guide targeted treatment.',
    histopath:
      'Not routinely biopsied; a clinical and microbiological diagnosis rather than a histopathologic one.',
    management:
      'Treatment is matched to the organism identified: topical sodium fusidate 2% or mupirocin 2% for staphylococcal infection (applied to both the angles and the anterior nares, since the nose is the usual bacterial reservoir); topical miconazole 2% for candidal infection, or miconazole/hydrocortisone combination cream for mixed infection with an inflammatory component — noting miconazole must be avoided in patients taking warfarin or a statin. Denture hygiene, reduction of local predisposing factors, and correction of any identified haematinic deficiency are essential alongside topical therapy, with review at 4 weeks to confirm resolution or prompt further microbiological/haematological workup.',
    citation:
      'Lewis & Lamey, Oral Medicine in Primary Dental Care, 4th ed. (2019)',
  },
  {
    code: 'OM-13',
    cat: 'OM',
    name: 'Median Rhomboid Glossitis',
    who: 'Candida-associated erythematous lesion of the posterior dorsal tongue',
    overview:
      'A smooth, well-demarcated area of erythema at the junction of the anterior two-thirds and posterior one-third of the dorsal tongue; once thought to be a developmental defect from persistence of the tuberculum impar, it is now understood to be a chronic candidal infection given that lesions typically contain candida and resolve with systemic antifungal therapy.',
    clinical: [
      'Rhomboid or oval, smooth, erythematous patch centered on the posterior midline dorsal tongue, with loss of filiform papillae',
      'Usually asymptomatic and discovered incidentally on examination',
      'Rarely seen in children, arguing against the older developmental theory of a persistent tuberculum impar',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis; an imprint culture from the tongue is used to confirm candidal involvement rather than imaging.',
    histopath:
      'Biopsy is not indicated unless the diagnosis is in doubt; when sampled, shows loss of filiform papillae with epithelial hyperplasia and candidal hyphae on special stain.',
    management:
      'Systemic antifungal therapy (e.g., fluconazole) produces clinical resolution in most cases; biopsy is reserved only for atypical presentations where the diagnosis is uncertain.',
    citation:
      'Lewis & Lamey, Oral Medicine in Primary Dental Care, 4th ed. (2019)',
  },
  {
    code: 'OM-14',
    cat: 'OM',
    name: 'Oral Lichenoid Reaction',
    who: 'Contact or drug-induced lesion clinically resembling lichen planus',
    overview:
      'A white/erosive mucosal reaction that closely resembles idiopathic oral lichen planus clinically and histologically but has an identifiable local or systemic cause — most classically direct contact with a dental amalgam restoration, or, less commonly, a systemic drug — distinguishing it as a distinct, potentially reversible entity rather than true OLP.',
    clinical: [
      'Contact (amalgam) lichenoid reaction: a localized white/erosive change in direct topographic contact with an amalgam restoration, typically asymmetric (unlike the more symmetric, bilateral distribution typical of idiopathic OLP)',
      'Composite restorations have also been reported to trigger a similar localized reaction',
      'Drug-induced lichenoid reaction: most frequently implicated agents are NSAIDs, ACE inhibitors, beta-blockers, oral hypoglycaemic agents, and antimalarials; onset can lag starting the drug by many months, making the causal link easy to miss',
      'Skin involvement can occur in lichenoid reactions just as in lichen planus, further complicating clinical distinction',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis; patch testing (for mercury/ammoniated mercury in amalgam-associated reactions) can support the diagnosis when contact allergy is suspected.',
    histopath:
      'Closely resembles lichen planus (band-like lymphocytic infiltrate, basal cell degeneration); an experienced oral pathologist can sometimes identify features favoring a lichenoid reaction over idiopathic OLP (e.g., a more mixed or perivascular infiltrate), but the distinction is often not straightforward on histology alone.',
    management:
      'Amalgam/composite-associated reactions typically resolve within a few weeks of replacing the implicated restoration with an alternative material (e.g., covering amalgam with a porcelain crown). Drug-induced reactions are managed by identifying the likely causative agent from the medication history and liaising with the prescriber regarding substitution where clinically appropriate; resolution after stopping the drug (and, rarely, recurrence on rechallenge) supports the diagnosis.',
    citation:
      'Lewis & Lamey, Oral Medicine in Primary Dental Care, 4th ed. (2019)',
  },
  {
    code: 'OM-15',
    cat: 'OM',
    name: 'Fordyce Granules (Ectopic Sebaceous Glands)',
    who: 'Benign developmental variant, universal to some degree',
    overview:
      'Ectopic sebaceous glands occurring to varying degrees on the oral mucosa of essentially all individuals, sometimes mistaken for mucosal disease when unusually numerous or prominent, particularly on the buccal mucosa and lips, and tend to become more conspicuous with age.',
    clinical: [
      'Multiple small, pinhead-sized, pale yellow papules, most often on the buccal mucosa and upper lip vermilion',
      'Become more prominent with increasing age, sometimes prompting concern about malignancy in older patients',
      'Entirely asymptomatic; clinical appearance is characteristically diagnostic',
    ],
    radiology:
      'Not applicable — a benign mucosal variant diagnosed on clinical appearance alone.',
    histopath:
      'Normal, mature sebaceous gland lobules situated ectopically within the lamina propria beneath intact oral epithelium, without an associated hair follicle.',
    management:
      'No treatment is required; reassurance regarding the benign nature of the finding is sufficient, particularly for older patients concerned about malignancy.',
    citation:
      'Lewis & Lamey, Oral Medicine in Primary Dental Care, 4th ed. (2019)',
  },
  {
    code: 'OM-16',
    cat: 'OM',
    name: 'Dyskeratosis Congenita',
    who: 'Inherited premature-ageing syndrome with high-risk oral leukoplakia',
    overview:
      'A rare inherited syndrome (X-linked or autosomal dominant/recessive) characterized by premature cellular ageing, reticulated skin hyperpigmentation, dystrophic nails, and a strong predisposition to malignancy, including a substantial risk of malignant transformation within the oral leukoplakia lesions it produces.',
    clinical: [
      'Clinical manifestations become evident within the first decade of life',
      'Reticulated hyperpigmentation of the upper chest skin and dystrophic nail changes are the classic cutaneous/nail triad findings alongside oral mucosal disease',
      'Intraorally: mucosal erosions and areas of leukoplakia, which are potentially malignant — approximately 30% of the leukoplakic lesions progress to oral cancer over 10–30 years',
      'Rapidly progressing periodontal disease, thrombocytopenia, and aplastic anaemia may also occur as part of the syndrome',
    ],
    radiology:
      'Not applicable to the oral mucosal lesions directly; systemic haematologic monitoring (for aplastic anaemia/thrombocytopenia) and periodontal radiographic monitoring are part of overall surveillance.',
    histopath:
      'Non-specific on biopsy — hyperkeratosis with epithelial atrophy and dysplasia of varying severity; the diagnosis rests primarily on the characteristic history and clinical triad rather than on biopsy findings alone.',
    management:
      'There is no curative treatment for the syndrome itself; management is symptomatic, with careful longitudinal observation of the oral mucosa and prompt biopsy of any suspicious area given the substantial malignant transformation risk, coordinated with haematology and dermatology given the systemic disease burden.',
    citation:
      'Lewis & Lamey, Oral Medicine in Primary Dental Care, 4th ed. (2019)',
  },
  {
    code: 'OM-17',
    cat: 'OM',
    name: 'Angina Bullosa Haemorrhagica',
    who: 'Benign recurrent intraoral blood blister',
    overview:
      'A benign condition producing a solitary blood-filled blister that develops within seconds, classically on the soft palate during eating (though it can arise spontaneously), of unknown pathological basis and without any identifiable immunological abnormality despite a histologic appearance that can mimic mucous membrane pemphigoid.',
    clinical: [
      "Sudden appearance of a solitary intraoral blood blister, often during eating, occasionally large enough to cause a choking sensation ('angina')",
      'The blister ruptures spontaneously (or is deliberately burst by the alarmed patient) within about 24 hours, leaving a self-limited ulcerated, haemorrhagic area',
      'Patients typically experience roughly eight episodes over 2–3 years before the condition remits spontaneously; a history of inhaled or systemic corticosteroid use is a proposed but inconsistent predisposing factor',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis made on the characteristic sudden-onset history.',
    histopath:
      'An intact, blood-filled blister shows a subepithelial split identical in appearance to mucous membrane pemphigoid, but direct immunofluorescence is negative in ABH — the key feature distinguishing it from true pemphigoid.',
    management:
      'No active treatment is required beyond a topical antiseptic (e.g., chlorhexidine 0.2% spray) and reassurance; the lesion resolves fully within 7–10 days. A full blood count to exclude thrombocytopenia is mandatory if the presentation is not classical for ABH.',
    citation:
      'Lewis & Lamey, Oral Medicine in Primary Dental Care, 4th ed. (2019)',
  },
  {
    code: 'OM-18',
    cat: 'OM',
    name: 'Denture Material Hypersensitivity Reaction',
    who: 'Rare contact allergy to acrylic or cobalt-chromium denture components',
    overview:
      'A rare true hypersensitivity reaction to denture-base or framework materials — most often methyl methacrylate in acrylic dentures, or nickel within cobalt-chromium alloy — producing erythematous, erosive mucosal change confined to the tissue in contact with the appliance.',
    clinical: [
      'Erythematous and erosive changes of the mucosa in direct contact with the denture-bearing surface',
      'Confirmed by patch testing to methyl methacrylate (acrylic dentures) or nickel (cobalt-chromium dentures)',
      'True allergic hypersensitivity to denture materials is rare relative to the much more common denture-related candidal stomatitis, which should be excluded first',
    ],
    radiology:
      'Not applicable — a mucosal contact-reaction diagnosis; dermatological patch testing (rather than imaging) confirms the specific material sensitivity.',
    histopath:
      'Non-specific erythematous/erosive mucosal changes; biopsy is not required for diagnosis once patch testing confirms the relevant material allergy.',
    management:
      'Replacement with an alternative denture material — polycarbonate or nylon for confirmed methyl methacrylate allergy, or nickel-free cobalt-chromium alloy for confirmed nickel allergy — resolves the reaction.',
    citation:
      'Lewis & Lamey, Oral Medicine in Primary Dental Care, 4th ed. (2019)',
  },
  {
    code: 'OM-19',
    cat: 'OM',
    name: 'Drug-Induced Oral Ulceration',
    who: 'Adverse drug reaction presenting as oral mucosal ulceration',
    overview:
      'Systemic drug therapy can produce oral ulceration as an adverse drug reaction, with severity ranging widely; a classic, well-recognized example is the ulceration associated with nicorandil, a potassium-channel activator used for long-term angina prevention, which characteristically resolves within a few weeks of drug discontinuation.',
    clinical: [
      'Oral ulceration temporally associated with a systemic medication, most classically nicorandil',
      'Ulceration can be superficial or, in some cases, deep and persistent while the causative drug continues to be taken',
      'A thorough medication history is essential in any unexplained or atypical oral ulceration, since the range of implicated drugs is broad and continually expanding',
    ],
    radiology:
      'Not applicable — a mucosal soft tissue diagnosis established by temporal association with drug therapy and resolution on withdrawal, rather than by imaging.',
    histopath:
      'Non-specific ulceration; biopsy is used mainly to exclude other causes when the diagnosis is not clear from the medication history and clinical course.',
    management:
      'Discontinuation of the causative drug (in liaison with the prescribing physician, considering therapeutic alternatives) leads to resolution, typically within a few weeks; the ulcer should not simply be treated symptomatically without addressing the underlying medication where a causal drug is identified.',
    citation:
      'Lewis & Lamey, Oral Medicine in Primary Dental Care, 4th ed. (2019)',
  },
  {
    code: 'OM-20',
    cat: 'OM',
    name: 'Oral Ulceration in Leukaemia & Myeloproliferative Disorders',
    who: 'Neutropenia-related atypical oral ulceration',
    overview:
      'Oral ulceration can be a presenting or associated feature of acute or chronic leukaemia and other myeloproliferative disorders, where the accompanying neutropenia predisposes to unusual, persistent forms of oral ulceration — often involving herpes group viruses or gram-negative bacteria — and ulceration has also been reported in non-Hodgkin lymphoma.',
    clinical: [
      'Persistent, atypical oral ulceration that fails to follow the expected course of a simple traumatic or aphthous ulcer',
      'Underlying neutropenia predisposes to opportunistic ulceration from herpes group viruses, gram-negative bacteria, or EBV in the context of associated immune suppression',
      'Should prompt consideration of an underlying haematologic malignancy, particularly when ulceration is unusually severe, persistent, or accompanied by other systemic features (fatigue, bleeding, recurrent infection)',
    ],
    radiology:
      'Not applicable to the oral ulceration itself; full blood count and blood film are the key initial investigations, with haematology referral and bone marrow assessment as indicated for a suspected underlying myeloproliferative disorder.',
    histopath:
      'Non-specific ulceration on oral biopsy; the diagnostic findings are haematologic (peripheral blood film, bone marrow biopsy) rather than from the oral mucosa itself.',
    management:
      'Management is directed at the underlying haematologic disorder in conjunction with haematology; oral ulceration is treated symptomatically (topical analgesics, antimicrobial/antiviral cover as indicated for the identified opportunistic organism) while the systemic disease is addressed, with meticulous oral hygiene to reduce secondary infection risk during periods of neutropenia.',
    citation:
      'Lewis & Lamey, Oral Medicine in Primary Dental Care, 4th ed. (2019)',
  },
  {
    code: 'OM-21',
    cat: 'OM',
    name: 'Chapped/Cracked Lips',
    who: 'Irritant inflammation of the vermilion border',
    overview:
      'A common condition resulting from alternate wetting and drying of the lip surface, leading to inflammation and possible secondary infection of the vermilion border; lip-licking habits and irritant cosmetic products (e.g., lipstick sensitivity) are frequent contributing factors.',
    clinical: [
      'Rough, peeling surface of the vermilion border, which may be ulcerated with crusting in more severe cases',
      'Often related to a habitual lip-licking pattern or sensitivity to a lip cosmetic product',
      'Chronic cases can predispose to secondary infection',
    ],
    radiology:
      'Not applicable — a clinical diagnosis of the lip vermilion made on examination.',
    histopath:
      'Biopsy is not routinely indicated; reserved for lesions that fail to resolve with removal of the irritating factor, to rule out dysplastic or malignant actinic change.',
    management:
      'Interrupting the irritating factor (lip-licking habit, offending cosmetic product) and allowing healing is the mainstay. OTC lip moisturizers (unflavored balm, petrolatum, lanolin, or cocoa butter) are used for maintenance, avoiding desiccant ingredients such as phenol or alcohol. A brief course of a topical corticosteroid ointment (e.g., betamethasone valerate 0.1%, or a nystatin-triamcinolone combination if candidal involvement is suspected) applied after meals and at bedtime can be used for more inflamed presentations, limiting continuous corticosteroid use to under 2 weeks. Persistent lesions despite treatment warrant biopsy to exclude dysplasia or malignancy.',
    citation:
      "AAOM Clinician's Guide to Treatment of Common Oral Conditions, 7th ed. (2009)",
  },
  {
    code: 'OM-22',
    cat: 'OM',
    name: 'Actinic (Solar) Cheilitis',
    who: 'Sun-induced premalignant change of the lower lip vermilion',
    overview:
      'A premalignant condition of the lower lip vermilion resulting from prolonged sunlight exposure, producing irreversible degenerative epithelial change with a recognized potential to progress to dysplasia, carcinoma in situ, or invasive squamous cell carcinoma.',
    clinical: [
      'The normal red, translucent vermilion with regular fine vertical fissuring is replaced by a flat white or irregular scaly surface, with periodic ulceration in more advanced cases',
      'Almost exclusively affects the lower lip, given its greater sun exposure relative to the upper lip',
      'An indistinct, blurred margin between the vermilion border and adjacent skin is a feature of concern',
      'Fair-skinned individuals with a history of chronic outdoor sun exposure are at greatest risk',
    ],
    radiology:
      'Not applicable — a clinical diagnosis of the lip vermilion; biopsy (not imaging) is required for any persistent or clinically suspicious area to rule out dysplasia or malignancy.',
    histopath:
      'Solar elastosis of the underlying connective tissue with epithelial atrophy or hyperplasia and variable epithelial dysplasia; biopsy grading follows the same dysplasia framework used for other potentially malignant oral lesions.',
    management:
      'Elimination of further UV exposure is essential, with patient education on the malignant potential of the condition. Daily use of a sunscreen-containing lip protectant (SPF 15–30, non-PABA formulations for PABA-sensitive patients, zinc oxide products preferred for patients with a prior lip malignancy) applied before and during sun exposure is the mainstay of prevention. Any persistent lesion despite sun protection requires biopsy to rule out dysplasia, carcinoma in situ, or squamous cell carcinoma; more advanced field change may be managed with vermilionectomy or other ablative therapy in conjunction with a specialist.',
    citation:
      "AAOM Clinician's Guide to Treatment of Common Oral Conditions, 7th ed. (2009)",
  },
  {
    code: 'OM-23',
    cat: 'OM',
    name: 'Denture Sore Mouth (Denture Stomatitis)',
    who: 'Multifactorial inflammation of denture-bearing mucosa',
    overview:
      'Discomfort and erythema of the tissue beneath a removable oral prosthesis resulting from a combination of candidal infection, poor denture hygiene, an occlusive/overextension issue, and excessive appliance movement; true allergy to denture material is a rare cause that is often invoked incorrectly.',
    clinical: [
      'Erythematous, smooth or granular mucosa confined to the tissue-bearing area of the appliance, most often the palate under an upper denture',
      'May be asymptomatic or associated with a burning sensation',
      'Can occasionally represent a pressure neuropathy from advanced mandibular alveolar resorption exposing the mental foramen, rather than a purely mucosal process',
      'Patients who leave dentures in overnight are at particular risk',
    ],
    radiology:
      'Not applicable — a clinical soft tissue diagnosis; assessment of denture fit and retention (rather than imaging) is central to identifying the mechanical contributor.',
    histopath:
      'Biopsy or a short trial of topical steroid therapy is reserved for cases that fail standard treatment, to rule out contact mucositis (allergic reaction to denture material) or, when malignancy is part of the differential, to obtain a definitive diagnosis.',
    management:
      'Institute appropriate antifungal therapy, improve oral and appliance hygiene (leaving the denture out overnight, soaking in a commercial denture cleanser or 1% sodium hypochlorite solution for 15 minutes with thorough rinsing), and reline, rebase, or replace an ill-fitting appliance. An artificial saliva or oral lubricant gel applied to the tissue-contact surface of the denture can reduce frictional trauma. Persistent symptoms despite these measures warrant a biopsy or steroid trial to exclude contact mucositis, and any presentation where a premalignant or malignant process cannot be excluded should proceed directly to biopsy.',
    citation:
      "AAOM Clinician's Guide to Treatment of Common Oral Conditions, 7th ed. (2009)",
  },
  {
    code: 'OM-24',
    cat: 'OM',
    name: 'Oral Mucositis (Chemotherapy/Radiation-Induced)',
    who: 'Cytotoxic therapy-associated mucosal injury',
    overview:
      "Painful, inflamed, and ulcerated oral mucosa resulting from cytotoxic cancer therapy's impact on rapidly dividing oral epithelial cells, and/or from reduced saliva volume and antimicrobial protein content when a major salivary gland lies within a head and neck radiation field — a distinct process from osteoradionecrosis, which affects bone rather than mucosa.",
    clinical: [
      'Red, inflamed, and/or ulcerated oral mucosa, with saliva that may be viscous or absent',
      'Disruption of the normal oral flora balance allows overgrowth of opportunistic organisms, particularly Candida albicans',
      'A preradiation oral evaluation to eliminate infection sources is essential, with 14 days of healing time allowed after any oral surgical procedure before radiation therapy begins whenever possible',
    ],
    radiology:
      'Not applicable to diagnosis of the mucositis itself; a preradiation dental/radiographic evaluation is performed to identify and treat any odontogenic source of infection before therapy begins.',
    histopath:
      'Not routinely biopsied; the diagnosis is clinical, made in the context of ongoing or recent cytotoxic cancer therapy.',
    management:
      "Management is symptomatic and supportive: topical anesthetics (viscous lidocaine, dyclonine lozenges) and coating agents (sucralfate suspension, a diphenhydramine/antacid rinse) for oral discomfort; artificial saliva and oral moisturizing gels for dryness; nystatin or clotrimazole preparations for fungal overgrowth; chlorhexidine rinses for plaque and candidosis control; and topical fluoride for caries prevention. Palifermin is FDA-approved specifically for reducing mucositis severity in hematologic malignancy patients undergoing bone marrow transplant. Alcohol-containing rinses should be avoided, and close cooperation with the patient's oncology team is important throughout treatment.",
    citation:
      "AAOM Clinician's Guide to Treatment of Common Oral Conditions, 7th ed. (2009)",
  },
  {
    code: 'OM-25',
    cat: 'OM',
    name: 'Taste and Smell Disorders (Chemosensory Disorders)',
    who: 'Altered gustatory or olfactory function affecting oral perception',
    overview:
      'Disturbances of taste acuity, which should be distinguished from alterations in flavor perception (primarily smell-derived), arising from a wide range of causes including nasal/sinus disease, viral infection, oral candidiasis, malnutrition, metabolic disturbance, physical or chemical trauma, medications, and radiation sequelae.',
    clinical: [
      'Complaints of taste loss (hypogeusia/ageusia) or distorted taste (dysgeusia), which must be distinguished clinically from a primarily olfactory (smell) disturbance',
      'Reduced salivary flow can concentrate electrolytes in saliva, producing a salty or metallic taste',
      'Medications — notably ACE inhibitors and lithium carbonate — are recognized causes of taste alteration',
      'Zinc deficiency, though rare, has been associated with taste and smell loss',
    ],
    radiology:
      'Not applicable directly; quantitative tests assessing salivary flow and the ability to identify/discriminate odorants and taste stimuli, along with laboratory studies for trace element deficiencies, are the relevant special investigations.',
    histopath:
      'Not applicable — a functional sensory diagnosis rather than a tissue-based one.',
    management:
      "Identify and address contributing factors: manage any underlying salivary flow reduction, review medications with the patient's physician for substitution of taste-altering drugs where practical, and reinforce oral hygiene since patients may compensate for altered taste with excess sugar intake. Zinc supplementation (dietary allowance 12–15mg daily for adults) is reserved for patients with a confirmed true deficiency state rather than used empirically.",
    citation:
      "AAOM Clinician's Guide to Treatment of Common Oral Conditions, 7th ed. (2009)",
  },
  {
    code: 'OM-26',
    cat: 'OM',
    name: 'Xerostomia (Reduced Salivary Flow and Dry Mouth)',
    who: 'Subjective or objective reduction in salivary output',
    overview:
      'Acute or chronic reduction in salivary flow with a broad range of causes — drug therapy (the most common cause), mechanical ductal blockage, dehydration, emotional stress, salivary gland infection, prior local surgery, avitaminosis, diabetes, anemia, connective tissue disease, Sjögren syndrome, radiation therapy, and viral infection — producing both subjective dryness and objective complications.',
    clinical: [
      'Ropey saliva with a film forming over the teeth; dry, pale, or red and atrophic tissue',
      'The tongue may be depapillated, atrophic, fissured, and inflamed',
      "Multiple carious lesions, especially at the gingival margin and on exposed root surfaces, reflect the loss of saliva's protective and remineralizing function",
      'Predisposes to oral candidiasis and makes plaque control more difficult',
    ],
    radiology:
      'Not applicable to the diagnosis directly; salivary flow rate measurement and, where an underlying autoimmune cause is suspected (e.g., Sjögren syndrome), labial gland biopsy and serology are the relevant special investigations.',
    histopath:
      'Not applicable to xerostomia itself; histopathology is directed at identifying an underlying cause (e.g., focal lymphocytic sialadenitis on labial gland biopsy in suspected Sjögren syndrome) rather than at the dry mouth symptom.',
    management:
      "Salivary stimulation (sugar-free gum, or a cholinergic sialogogue such as pilocarpine or cevimeline, prescribed in consultation with the patient's physician given systemic side effects) or salivary replacement (commercial saliva substitutes, oral moisturizing gels, or plain water) forms the core of management, alongside prevention of caries (custom-tray or brush-on topical fluoride) and candidal infection. Conservative measures include frequent water sipping, restricting caffeine/cola intake, avoiding alcohol-containing rinses and tobacco, and humidifying the sleeping area. Denture wearers benefit from an oral lubricant gel applied to the tissue-contact surface of the appliance to reduce frictional trauma.",
    citation:
      "AAOM Clinician's Guide to Treatment of Common Oral Conditions, 7th ed. (2009)",
  },
  {
    code: 'OP-01',
    cat: 'OP',
    name: 'Migraine',
    who: 'Primary headache disorder of the central nervous system',
    overview:
      'A familial neurobiologic disorder of the CNS characterized by increased brain sensitivity and recurrent, mostly episodic attacks, considered dependent on activation of the trigeminovascular system; it is the third most prevalent and among the most disabling illnesses worldwide, affecting roughly 18% of women and 6% of men in the United States.',
    clinical: [
      'Recurrent, mostly unilateral, throbbing attacks of moderate-to-severe pain lasting 4–72 hours untreated, aggravated by routine physical activity',
      'Associated with nausea and/or vomiting, photophobia, and phonophobia',
      'About one-third of migraineurs experience aura — fully reversible visual, sensory, speech, or motor symptoms developing over 5–20 minutes — before or during the headache',
      'Chronic migraine is defined as headache on ≥15 days/month for ≥3 months with migrainous features on ≥8 of those days',
    ],
    radiology:
      'Not routinely required for typical migraine; neuroimaging (MRI) is reserved for atypical presentations, red-flag features, or a new/changed headache pattern to exclude an intracranial cause.',
    histopath:
      'Not applicable — a clinical neurobiologic diagnosis based on the ICHD criteria rather than a tissue-based one.',
    management:
      'Acute (abortive) therapy: triptans (selective 5-HT1B/D agonists), dihydroergotamine, NSAIDs, or combination acetaminophen/aspirin/caffeine, chosen by attack frequency and impairment; opioids are avoided given medication-overuse and hyperalgesia risk. Prophylactic therapy is indicated for frequent or disabling attacks (generally ≥4 migraine days/month with impairment): anticonvulsants (divalproex, topiramate) and beta-blockers (propranolol, timolol, metoprolol) have the strongest evidence; onabotulinumtoxinA is FDA-approved specifically for chronic migraine. Nonpharmacologic measures — trigger identification/avoidance, biofeedback, relaxation training — are useful adjuncts.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-02',
    cat: 'OP',
    name: 'Tension-Type Headache',
    who: 'The most common primary headache disorder',
    overview:
      'A dull, nonpulsating, bandlike headache of mild-to-moderate intensity, historically attributed to muscle tension though electromyographic evidence has not consistently supported this mechanism; emotional stress, anxiety, and depression appear to play a more significant pathogenic role than muscle contraction alone.',
    clinical: [
      'Bilateral, bandlike pressure or tightness, not aggravated by routine physical activity and without nausea/vomiting (mild photophobia or phonophobia may occur)',
      'Temporalis and masseter muscle involvement may be present, occasionally affecting mastication',
      'Classified as infrequent episodic (<1 day/month), frequent episodic (1–14 days/month for ≥3 months), or chronic (≥15 days/month for ≥3 months)',
      'Considerable clinical overlap with chronic migraine can make the two difficult to distinguish, and both may coexist',
    ],
    radiology:
      'Not routinely indicated; reserved for atypical features or a new daily persistent headache pattern to exclude a secondary cause.',
    histopath: 'Not applicable — a clinical diagnosis based on ICHD criteria.',
    management:
      'Most patients self-treat with OTC analgesics (acetaminophen, aspirin, NSAIDs); no drug is FDA-approved specifically for TTH prevention, but amitriptyline is the first-choice prophylactic agent, with mirtazapine/venlafaxine or clomipramine/maprotiline/mianserin as second- and third-line options. Nonpharmacologic management — particularly the combination of biofeedback with cognitive behavioral counseling — has the strongest evidence among behavioral approaches, alongside relaxation training and physical therapy.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-03',
    cat: 'OP',
    name: 'Cluster Headache',
    who: 'Trigeminal autonomic cephalalgia — one of the most severe pain conditions',
    overview:
      'A primary headache disorder classified among the trigeminal autonomic cephalalgias (TACs), producing severe, strictly unilateral periorbital/temporal attacks accompanied by cranial autonomic features; it is frequently misdiagnosed as dental or sinus pain, with up to 45% of patients first evaluated by a dentist.',
    clinical: [
      'Severe, unilateral periorbital, supraorbital, or temporal pain lasting 15–180 minutes, occurring up to 8 times daily, often waking the patient from sleep',
      'Accompanied by ipsilateral autonomic features: conjunctival injection, lacrimation, nasal congestion/rhinorrhea, facial sweating/flushing, miosis, ptosis, or eyelid edema, plus restlessness or agitation (in contrast to migraine, where patients prefer stillness)',
      "Occurs in 'cluster periods' of daily/near-daily attacks lasting weeks to months, often with annual/seasonal recurrence, separated by remission (episodic form) or without remission (chronic form)",
      'Diagnostic delay averages 3–5 years, and unnecessary dental extractions, endodontic treatment, or occlusal equilibration are commonly reported before correct diagnosis',
    ],
    radiology:
      'MRI is used to exclude secondary causes, particularly pituitary or posterior fossa pathology, in atypical presentations or at first diagnosis.',
    histopath:
      "Not applicable — a clinical diagnosis based on ICHD criteria; the hypothalamus is implicated in pathogenesis given the disorder's circadian/circannual periodicity.",
    management:
      'Abortive therapy: subcutaneous or intranasal sumatriptan and high-flow 100% oxygen have the best evidence for aborting individual attacks. Preventive (transitional and maintenance) therapy is used during a cluster period — verapamil is first-line prophylaxis, with corticosteroids often used as a bridge given their rapid onset. Recognition that the pain is not of dental origin is the critical first step in avoiding unnecessary irreversible dental treatment.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-04',
    cat: 'OP',
    name: 'Glossopharyngeal Neuralgia',
    who: 'Paroxysmal neuralgia of the glossopharyngeal (and vagal) nerve distribution',
    overview:
      'A paroxysmal neuralgia similar in character to trigeminal neuralgia but affecting the distribution of the glossopharyngeal nerve, and sometimes the auricular/pharyngeal branches of the vagus nerve; it co-occurs with trigeminal neuralgia in 10–12% of cases and shares a presumed similar pathophysiology.',
    clinical: [
      'Severe, transient, stabbing or burning pain in the ear, base of tongue, tonsillar fossa, or beneath the angle of the jaw',
      'Paroxysms last seconds to 2 minutes and are triggered by swallowing, chewing, talking, or yawning',
      'Unilateral in the great majority of cases (1–2% experience asynchronous bilateral pain); may relapse and remit like trigeminal neuralgia',
      'Concomitant vagal symptoms may occur given the shared neuroanatomy',
    ],
    radiology:
      "MRI with contrast is required to exclude a secondary cause — posterior fossa tumor, dolichoectatic vertebral/basilar artery pathology, vascular anomaly, infection along the nerve's course, or nasopharyngeal tumor.",
    histopath:
      'Not applicable — the neurologic examination is normal in idiopathic disease; imaging (not biopsy) excludes secondary causes.',
    management:
      'First-line: the same anticonvulsant medications used for trigeminal neuralgia — carbamazepine, oxcarbazepine, baclofen, phenytoin, lamotrigine — alone or in combination. Surgical options for refractory disease include intracranial sectioning of the glossopharyngeal nerve and upper vagal rootlets, microvascular decompression, or gamma knife surgery.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-05',
    cat: 'OP',
    name: 'Persistent Idiopathic Facial Pain',
    who: 'Diagnosis of exclusion for chronic facial pain without an identifiable mechanism',
    overview:
      'Historically termed atypical facial pain, this category applies when no absolute mechanism or characteristic feature allows the presenting pain to be assigned to another diagnostic category; estimated incidence is 4.4 per 100,000 person-years, with a predilection for middle-aged to older women, and significant psychosocial disability is common.',
    clinical: [
      'Daily pain present for more than 3 months, with episodes lasting more than 2 hours, poorly localized and not following a recognized dermatomal or nerve distribution',
      'Dull, aching, nagging quality with acute exacerbations, stress being a recognized aggravator',
      'Often accompanied by psychiatric comorbidity and significant psychosocial disability',
      'Diagnosis requires exclusion of all local, systemic, and intracranial causes, which may require otorhinolaryngology and/or neurology assessment',
    ],
    radiology:
      'MRI of the head and/or face is used to exclude intracranial and extracranial causes before the diagnosis is made; quantitative sensory testing (QST) may help identify a neuropathic component contributing to the pain picture.',
    histopath:
      'Not applicable — a diagnosis of exclusion made after ruling out identifiable local, systemic, and intracranial causes.',
    management:
      'No large randomized trials exist specific to this condition; treatment is extrapolated from other persistent orofacial pain disorders and typically combines cognitive behavioral therapy with tricyclic antidepressants, SSNRIs, gabapentin, or pregabalin.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-06',
    cat: 'OP',
    name: 'Persistent Dentoalveolar Pain Disorder',
    who: "Neuropathic tooth/dentoalveolar pain without ongoing dental pathology (formerly 'atypical odontalgia')",
    overview:
      "A condition previously known as atypical odontalgia, now understood to be likely neuropathic in origin and reclassified under persistent dentoalveolar pain disorder (PDAP) or painful posttraumatic trigeminal neuropathy (PPTTN); it produces persistent 'phantom tooth pain' following a deafferentation injury such as extraction, extirpation, or root canal treatment, despite no demonstrable ongoing dental cause.",
    clinical: [
      'Pain localized to the dentoalveolus for more than 4 months, oscillating in intensity, described as dull aching or burning',
      'Worsens with barometric pressure changes; may feel deep within the bone with prickly or itching qualities that patients often struggle to describe',
      'Usually follows a deafferentation injury (extraction or extirpation) with an equivocal response to local anesthesia',
      'More frequent in females (proposed 3:1) and in anterior maxillary teeth',
    ],
    radiology:
      'Radiographs and clinical examination show no demonstrable failure of endodontic treatment or pathology explaining the pain; quantitative or qualitative sensory testing (QST/QualST) comparing the affected side to the contralateral side can identify sensory loss or gain supporting a neuropathic diagnosis.',
    histopath:
      'Not applicable — no dental pathology is demonstrable; the diagnosis rests on history, sensory testing, and exclusion of an ongoing dental cause.',
    management:
      'Management follows the same principles as other neuropathic pain: topical or systemic neuromodulation (tricyclic antidepressants, anticonvulsants) rather than further irreversible dental treatment, since repeat endodontic retreatment or extraction of the implicated tooth does not resolve pain of neuropathic origin and risks worsening it.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-07',
    cat: 'OP',
    name: 'Postherpetic Neuralgia',
    who: 'Chronic neuropathic pain following herpes zoster reactivation',
    overview:
      'Persisting chronic neuropathic pain in the distribution of a prior herpes zoster (shingles) outbreak, common after reactivation of varicella zoster virus, particularly in patients over 60 years of age or those who were immunosuppressed at the time of the acute infection.',
    clinical: [
      'Chronic burning, aching, or lancinating pain persisting in the affected dermatome after the acute vesicular eruption has resolved',
      'Risk increases with older age, greater acute pain severity, and more extensive acute rash',
      'May be accompanied by allodynia (pain from normally non-painful stimuli) in the affected area',
      'Zoster vaccination reduces both the incidence of herpes zoster (51% effective) and the incidence of postherpetic neuralgia specifically (66% effective), and reduces PHN by 39% even among patients who go on to develop zoster',
    ],
    radiology:
      'Not applicable — a clinical diagnosis based on the history of a prior dermatomal zoster eruption in the affected distribution.',
    histopath:
      'Not applicable — no tissue diagnosis is required once the preceding zoster eruption is documented.',
    management:
      'Prevention is central: prompt antiviral therapy (acyclovir, valacyclovir, or famciclovir) at the time of acute zoster, with consideration of systemic corticosteroids during the acute phase to reduce the risk of progression to PHN, and zoster vaccination in eligible patients (CDC recommends vaccination for patients 60 years and older regardless of prior VZV exposure; approved from age 50). Established PHN is managed with standard neuropathic pain agents (tricyclic antidepressants, gabapentinoids) and topical agents (lidocaine, capsaicin).',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-08',
    cat: 'OP',
    name: 'Giant Cell Arteritis (Temporal Arteritis)',
    who: 'Granulomatous vasculitis of the temporal artery — an urgent diagnosis given blindness risk',
    overview:
      'A granulomatous inflammatory vasculitis of the temporal artery or other branches of the aortic arch, occurring predominantly in patients over 50 (typically 7th–8th decade), often associated with polymyalgia rheumatica; it is a true orofacial pain emergency because untreated disease can cause sudden, irreversible blindness from anterior ischemic optic neuropathy.',
    clinical: [
      'Swollen, tender, cord-like superficial temporal artery with headache, and hip/shoulder girdle pain (associated polymyalgia rheumatica)',
      'Jaw claudication — an aching cramp in the masseter or temporalis on chewing that eases with rest — is a prominent and highly suggestive feature, and this presentation is easily confused with a TMD',
      'Constitutional symptoms (fatigue, low-grade fever, weight loss) are common',
      'Sudden visual loss can occur without warning and constitutes an ophthalmologic/medical emergency',
    ],
    radiology:
      'Not applicable directly; the definitive diagnostic test is a long-segment temporal artery biopsy, which remains superior to laboratory markers for establishing the diagnosis.',
    histopath:
      'Long-segment temporal artery biopsy shows granulomatous inflammation of the vessel wall; an elevated erythrocyte sedimentation rate (≥40mm/h) and C-reactive protein support the diagnosis, with CRP being the more sensitive of the two, though neither alone matches biopsy specificity.',
    management:
      'This is a medical emergency requiring immediate referral: high-dose prednisolone (60–80mg daily for 4–6 weeks, then gradually tapered over 12–24 months) is started promptly — often before biopsy confirmation — given the risk of irreversible blindness with any treatment delay.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-09',
    cat: 'OP',
    name: 'Masticatory Myofascial Pain',
    who: 'Muscle-origin TMD with referred pain (DC/TMD myalgia subtypes)',
    overview:
      'A muscle-origin pain disorder of the masticatory system classified under the DC/TMD framework, distinguished from purely local myalgia by pain that refers beyond the boundary of the palpated muscle (e.g., to the ear, tooth, or eye); it is one of the most common presentations among TMD patients and overlaps substantially with fibromyalgia.',
    clinical: [
      'Pain in the jaw, temple, ear, or in front of the ear present within the last 30 days, modified by jaw function or parafunction',
      'Examination confirms familiar muscle pain with palpation of the temporalis or masseter, with pain spreading beyond the boundary of the palpated muscle (referred pain) or beyond the site of palpation but within the muscle (myofascial pain with spreading)',
      'Diagnostic sensitivity/specificity for myofascial pain with referral is 0.86/0.98 per the DC/TMD criteria',
      'Distinguished from local myalgia (pain confined to the palpation site) and from tendonitis/myositis, which show additional inflammatory or structural findings',
    ],
    radiology:
      'Not applicable — a clinical diagnosis based on the DC/TMD examination protocol (history plus palpation findings) rather than imaging.',
    histopath:
      'Not applicable — no tissue diagnosis; overuse of a normally perfused muscle, ischemia, and central/peripheral sensitization are the proposed pathophysiologic mechanisms.',
    management:
      'Conservative, reversible therapy is first-line: patient education, self-management, physical therapy/jaw exercises, and an occlusal stabilization splint. Pharmacologic options include NSAIDs for acute flares and, for chronic/refractory cases, muscle relaxants or low-dose tricyclic antidepressants. Trigger point injections may be used for localized, refractory myofascial pain; evidence for botulinum toxin remains insufficient to support routine use per current guidelines.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-10',
    cat: 'OP',
    name: 'Fibromyalgia (Orofacial Manifestations)',
    who: 'Chronic widespread pain syndrome with high TMD comorbidity',
    overview:
      'A likely neurogenic chronic widespread pain disorder presenting with allodynia and/or hyperalgesia above and below the waist and on both sides of the body, with abnormal central processing of peripheral stimuli implicated in its pathophysiology; up to 75% of fibromyalgia patients show signs/symptoms consistent with a TMD, and clinicians managing orofacial pain should screen for widespread pain to avoid misattributing fibromyalgia-related face pain to a purely local cause.',
    clinical: [
      'Pain for at least 3 months involving the right and left sides of the body, above and below the waist, and the axial skeleton',
      "Associated fatigue, sleep disturbance, tenderness, stiffness, and cognitive obscurity ('fibro fog')",
      'Common comorbidities include mood/anxiety disorders, irritable bowel syndrome, tension-type headache, migraine, and TMDs',
      'Current American College of Rheumatology diagnostic criteria no longer require counting tender points',
    ],
    radiology:
      'Not applicable — a clinical diagnosis based on widespread pain criteria and symptom questionnaires rather than imaging or laboratory testing.',
    histopath:
      'Not applicable — no consistent tissue-level abnormality; oxidative stress, mitochondrial dysfunction, and central sensitization are proposed contributors.',
    management:
      'Overlaps substantially with masticatory myofascial pain management given shared pathophysiology; a multidisciplinary approach combining patient education, graded exercise, cognitive behavioral therapy, and pharmacologic agents used for central sensitization pain (e.g., tricyclics, SNRIs, gabapentinoids) is typical, coordinated with rheumatology given the systemic nature of the disorder.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-11',
    cat: 'OP',
    name: 'Cervicogenic Headache',
    who: 'Headache referred from a cervical spine disorder',
    overview:
      'A headache caused by a disorder of the cervical spine and its bony, disc, or soft tissue elements, usually but not invariably accompanied by neck pain; it is frequently confused with migraine or tension-type headache, and its recognition matters given the very high prevalence of self-reported neck pain and headache comorbidity in TMD patient populations.',
    clinical: [
      'Headache in temporal relation to onset of a cervical disorder, improving or resolving in parallel with resolution of that disorder',
      'Reduced cervical range of motion, with headache significantly worsened by provocative neck maneuvers',
      'Side-locked (strictly one-sided) pain is a feature that, while not unique to cervicogenic headache, helps distinguish it from migraine and TTH',
      'Diagnostic confirmation requires headache abolition following diagnostic blockade of a cervical structure or its nerve supply',
    ],
    radiology:
      'Cervical spine imaging is used to identify a structural disorder or lesion with a known capacity to cause headache, correlating findings with the clinical presentation rather than relying on imaging alone.',
    histopath:
      'Not applicable — a clinical/diagnostic-blockade-based diagnosis rather than a tissue-based one.',
    management:
      'Management targets the underlying cervical disorder: physical therapy directed at the cervical spine, postural correction, and manual therapy; diagnostic/therapeutic blockade of the implicated cervical structure or nerve can be both confirmatory and therapeutic. Given frequent overlap with TMDs, combined cervical and masticatory management is often required.',
    citation:
      'AAOP, Orofacial Pain: Guidelines for Assessment, Diagnosis, and Management, 6th ed.',
  },
  {
    code: 'OP-12',
    cat: 'OP',
    name: 'Post-Traumatic Trigeminal Neuropathy (PTTN)',
    who: 'Continuous neuropathic facial/oral pain following identifiable trigeminal nerve trauma',
    overview:
      'A distinct neuropathic entity (ICOP 4.1.2.3) distinguished from persistent idiopathic dentoalveolar pain/PIFP by having a clear preceding causative event — most commonly an endodontic (root canal) procedure or dental extraction that severs or injures a trigeminal nerve branch. In a survey of neuropathic orofacial pain presentations, PTTN accounted for 27% of cases, tied with persistent idiopathic facial pain as the most common presentation ahead of trigeminal neuralgia (26%).',
    clinical: [
      'Continuous unilateral facial or oral pain with positive or negative signs of nerve dysfunction (numbness, hyperalgesia, allodynia)',
      'Persisting or recurring for more than 3 months following the inciting trauma',
      'Usually well localized to the site of injury, in contrast to the poorly localized pain of persistent idiopathic facial pain',
      '44% of non-odontogenic oral pain presentations in one series had a preceding endodontic or extraction procedure; pain classically worsens with, rather than resolves after, each subsequent dental intervention at the site',
    ],
    radiology:
      'Radiographs and CBCT are used to confirm the absence of ongoing dental/periapical pathology at the site of prior treatment and to document the nerve-related trauma (e.g., proximity of an extraction site or endodontic material to the inferior alveolar or other nerve).',
    histopath:
      'Not applicable — a clinical diagnosis based on history of trauma/dental treatment plus neuropathic pain characteristics; a diagnostic nerve block may temporarily alleviate the pain and supports (without confirming) the diagnosis.',
    management:
      "Recognizing PTTN early is critical to avoid repeat 'well-intentioned but misguided' irreversible dental procedures (retreatment, apicoectomy, extraction) at the site, which typically worsen rather than resolve neuropathic pain of this type. Management follows standard neuropathic pain pharmacotherapy: anticonvulsants (carbamazepine, oxcarbazepine, gabapentin, pregabalin), tricyclic antidepressants or SNRIs for continuous pain, and topical agents (capsaicin, compounded topicals) for localized cases; referral to an orofacial pain specialist is appropriate once the diagnosis is suspected.",
    citation:
      'Bender SD, Neuropathic Orofacial Pains: From Triage to Treatment, 36th Annual Orofacial Pain Symposium, University of Kentucky College of Dentistry (2025)',
  },
  {
    code: 'GL-03',
    cat: 'GL',
    name: 'Triage & Red-Flag Assessment of Orofacial Pain',
    who: 'Systematic framework for differentiating odontogenic, musculoskeletal, neuropathic, and headache-related orofacial pain',
    overview:
      'A structured triage approach for the very common clinical problem of non-odontogenic orofacial pain masquerading as dental pain — recognizing that up to a quarter of trigeminal neuralgia patients and a large share of post-traumatic/persistent neuropathic pain patients first present to a dentist, and that 33–65% of trigeminal neuralgia patients undergo unneeded dental treatment before correct diagnosis.',
    clinical: [
      'Odontogenic pain: dull/throbbing/sharp, well localized, triggered by thermal or mechanical stimuli, correlates with or is relieved by pulp testing/local anesthesia/dental intervention, with clinical findings (caries, fracture, swelling, periapical radiolucency) to match',
      'Musculoskeletal (TMD) pain: dull, aching, diffuse, often bilateral or regional (masseter, temporalis, preauricular), aggravated by jaw function/clenching/stress/posture, with muscle tender points, TMJ tenderness, and reduced/deviated opening on exam',
      'Neuropathic pain: burning, shooting, electric shock-like, stabbing, or tingling; may follow a nerve distribution (V1/V2/V3); onset often follows trauma/surgery/infection but may be spontaneous; associated allodynia, hyperalgesia, paresthesia, or dysesthesia; response to local anesthesia is often equivocal; and typically no clinical pathology is apparent on exam',
      'Red flags warranting urgent further workup: sudden sensory loss or facial weakness, persistent/worsening pain despite standard management, bilateral or multifocal neuropathic symptoms, suspicion of malignancy or systemic neurologic disease, or an abnormal cranial nerve/neurologic screening finding',
    ],
    radiology:
      'Radiographs/CBCT for suspected dental or bone pathology; MRI reserved for suspected TMJ soft tissue disease or a neural/intracranial lesion, particularly when red-flag features are present.',
    histopath:
      'Not applicable — this is a clinical diagnostic-reasoning framework rather than a tissue-based diagnosis.',
    management:
      'A comprehensive history (onset, duration, character, intensity, prior dental procedures/trauma, associated sensory changes, aggravating/alleviating factors, response to prior treatment) is combined with a full clinical examination (extraoral/intraoral inspection, masticatory muscle and TMJ palpation, dental vitality/percussion/mobility testing, and neurologic screening of cranial nerves, light touch, pinprick, and temperature discrimination). Diagnostic nerve blocks or a pharmacotherapeutic trial (e.g., NSAIDs, gabapentin, carbamazepine) can provide further diagnostic insight when the differential remains unclear, before committing to irreversible dental treatment.',
    citation:
      'Bender SD, Neuropathic Orofacial Pains: From Triage to Treatment, 36th Annual Orofacial Pain Symposium, University of Kentucky College of Dentistry (2025)',
  },
  {
    code: 'RX-12',
    cat: 'RX',
    name: 'Pharmacotherapy for Neuropathic Orofacial Pain',
    who: 'Drug selection and dosing reference for trigeminal/orofacial neuropathic pain',
    overview:
      'No single drug class or agent is universally effective for neuropathic orofacial pain given its heterogeneous etiologies; management is built around anticonvulsants for paroxysmal/episodic pain, antidepressants for continuous pain, and adjunctive topical, interventional, or procedural options, guided by evidence-based frameworks such as the European Academy of Neurology (EAN) 2019 recommendations.',
    clinical: [
      'Carbamazepine: first-line for episodic (paroxysmal) neuropathic pain such as trigeminal neuralgia; started at 100mg BID, titrated to an effective range of 600–1200mg/day (up to 200–1200mg/day); metabolized via CYP450 and self-inducing, so an initially effective dose can lose efficacy over time; pretreatment and periodic monitoring of liver function, plasma drug levels, and electrolytes is recommended, with HLA-B*1502 testing considered in patients of Asian descent given increased Stevens-Johnson syndrome/toxic epidermal necrolysis risk (FDA warning, 2007)',
      'Oxcarbazepine: structurally similar to carbamazepine with potentially fewer adverse effects and more stable dosing (weaker CYP inducer); dosed at 300mg BID, titrated by 300mg/day every 3 days to a maximum of 1800–2400mg/day; notably associated with hyponatremia (via enhanced antidiuretic hormone activity from its MHD metabolite), with risk increased at doses >900mg/day, in elderly patients, and with concomitant diuretics or SSRIs — clinical manifestations range from nausea/headache/fatigue (mild, Na 130–134mmol/L) to confusion/lethargy (moderate, 125–129mmol/L) to seizures/coma (severe, <125mmol/L)',
      'Gabapentin and pregabalin: used as monotherapy or combined with carbamazepine/oxcarbazepine; gabapentin has non-linear (dose-dependent) absorption dosed TID/QID up to a maximum 3600mg/day, is renally excreted, and is generally well tolerated; pregabalin has a linear dose-response, greater potency at lower doses (start 50mg TID, max 600mg/day), is DEA Schedule 5, and per 2025 data carries a 48% increased risk of heart failure compared with gabapentin — a particular concern in patients with prior heart failure/cardiovascular disease, older age, obesity, diabetes, or hypertension',
      'Tricyclic antidepressants (amitriptyline, nortriptyline) and SNRIs (duloxetine): used primarily for continuous (rather than paroxysmal) neuropathic pain, with analgesic effects independent of antidepressant activity; TCAs are avoided in significant cardiac disease, thyroid disease, or elevated intraocular pressure and carry anticholinergic dementia-risk concerns, while SNRIs avoid cholinergic/histamine/alpha-1 blockade and are generally better tolerated',
      'Adjuncts: tramadol (weak opioid agonist plus norepinephrine reuptake inhibition/serotonin release, 50–100mg q4–6h, Schedule 4, NNT improves substantially when combined with acetaminophen); topical agents including compounded creams/gels/patches and capsaicin 0.025–0.1% (depletes substance P via TRPV1 binding, avoided on broken/atrophic/sensitive skin); and botulinum toxin type A as an add-on option per EAN guidance',
    ],
    radiology:
      'Not applicable — this entry is a pharmacologic reference; imaging is used for the underlying diagnosis rather than to guide drug selection.',
    histopath:
      'Not applicable — a prescribing reference rather than a tissue-based diagnosis.',
    management:
      "Episodic/paroxysmal neuropathic pain (e.g., trigeminal or glossopharyngeal neuralgia): carbamazepine or oxcarbazepine first-line, with gabapentin, pregabalin, lamotrigine, baclofen, or phenytoin used as monotherapy or in combination per EAN 2019 guidance. Continuous neuropathic pain (e.g., PTTN, PIFP, PDAP): tricyclic antidepressants or SNRIs, often combined with a gabapentinoid. Surgical/interventional options (microvascular decompression, stereotactic radiosurgery, percutaneous ablative techniques of the Gasserian ganglion) are reserved for medication-refractory classical trigeminal neuralgia. All anticonvulsant therapy warrants baseline and periodic laboratory monitoring given the electrolyte, hematologic, and hepatic risks summarized above, and close coordination with the patient's physician given the systemic nature of these agents.",
    citation:
      'Bender SD, Neuropathic Orofacial Pains: From Triage to Treatment, 36th Annual Orofacial Pain Symposium, University of Kentucky College of Dentistry (2025); Bendtsen L, et al., European Academy of Neurology Guideline on Trigeminal Neuralgia (2019)',
  },
];

/* ---------------------------------------------------------------
   VISUAL GLYPHS — original programmatic diagrams, not clinical photos.
   Each condition maps to {region, pattern}. region = anatomic backdrop,
   pattern = the diagnostic motif drawn over it.
--------------------------------------------------------------- */
const VISUALS = {
  'OC-01': { region: 'tooth', pattern: 'unilocular' },
  'OC-02': { region: 'tooth', pattern: 'unilocular' },
  'OC-03': { region: 'jaw', pattern: 'multilocular' },
  'OC-04': { region: 'palate', pattern: 'unilocular' },
  'OC-05': { region: 'jaw', pattern: 'mixedopaque' },
  'OT-01': { region: 'jaw', pattern: 'multilocular' },
  'OT-02': { region: 'jaw', pattern: 'radiopaqueMass' },
  'OT-03': { region: 'jaw', pattern: 'unilocular' },
  'OT-04': { region: 'jaw', pattern: 'multilocular' },
  'OT-05': { region: 'tooth', pattern: 'unilocular' },
  'OT-06': { region: 'jaw', pattern: 'mixedopaque' },
  'BP-01': { region: 'jaw', pattern: 'groundglass' },
  'BP-02': { region: 'jaw', pattern: 'cottonwool' },
  'BP-03': { region: 'jaw', pattern: 'multilocular' },
  'BP-04': { region: 'jaw', pattern: 'mixedopaque' },
  'BP-05': { region: 'jaw', pattern: 'radiopaqueMass' },
  'SG-01': { region: 'gland', pattern: 'nodule' },
  'SG-02': { region: 'gland', pattern: 'nodule' },
  'SG-03': { region: 'mucosa', pattern: 'vesicle' },
  'SG-04': { region: 'gland', pattern: 'nodule' },
  'SG-05': { region: 'gland', pattern: 'sunburst' },
  'SG-06': { region: 'palate', pattern: 'ulcer' },
  'SG-07': { region: 'gland', pattern: 'swelling' },
  'SG-08': { region: 'gland', pattern: 'swelling' },
  'SG-09': { region: 'gland', pattern: 'stone' },
  'OM-01': { region: 'mucosa', pattern: 'plaque' },
  'OM-02': { region: 'mucosa', pattern: 'plaque' },
  'OM-03': { region: 'mucosa', pattern: 'nodule' },
  'OM-04': { region: 'mucosa', pattern: 'ulcer' },
  'OM-05': { region: 'mucosa', pattern: 'ulcer' },
  'OM-06': { region: 'mucosa', pattern: 'ulcer' },
  'TM-01': { region: 'face', pattern: 'jointshift' },
  'TM-02': { region: 'face', pattern: 'jointshift' },
  'TM-03': { region: 'face', pattern: 'jointerosion' },
  'TM-04': { region: 'face', pattern: 'jointerosion' },
  'TM-05': { region: 'face', pattern: 'jointshift' },
  'MI-01': { region: 'face', pattern: 'swelling' },
  'MI-02': { region: 'jaw', pattern: 'necrotic' },
  'MI-03': { region: 'jaw', pattern: 'necrotic' },
  'INF-01': { region: 'mucosa', pattern: 'plaque' },
  'INF-02': { region: 'mucosa', pattern: 'vesicle' },
  'INF-03': { region: 'face', pattern: 'vesicle' },
  'INF-04': { region: 'mucosa', pattern: 'vesicle' },
  'INF-05': { region: 'tongue', pattern: 'ulcer' },
  'INF-06': { region: 'mucosa', pattern: 'ulcer' },
  'INF-07': { region: 'mucosa', pattern: 'ulcer' },
  'INF-08': { region: 'palate', pattern: 'necrotic' },
  'PW-01': { region: 'mucosa', pattern: 'macule' },
  'PW-02': { region: 'tongue', pattern: 'plaque' },
  'PW-03': { region: 'mucosa', pattern: 'pigmented' },
  'PW-04': { region: 'mucosa', pattern: 'pigmented' },
  'PW-05': { region: 'palate', pattern: 'vascular' },
  'PW-06': { region: 'mucosa', pattern: 'plaque' },
  'PW-07': { region: 'tongue', pattern: 'plaque' },
  'PW-08': { region: 'palate', pattern: 'plaque' },
  'PW-09': { region: 'mucosa', pattern: 'plaque' },
  'PW-10': { region: 'face', pattern: 'pigmented' },
  'PW-11': { region: 'face', pattern: 'pigmented' },
  'PW-12': { region: 'mucosa', pattern: 'vascular' },
  'PW-13': { region: 'mucosa', pattern: 'vascular' },
  'SP-01': { region: 'face', pattern: 'nervepain' },
  'SP-02': { region: 'tongue', pattern: 'burning' },
  'SP-03': { region: 'gland', pattern: 'swelling' },
  'SP-04': { region: 'mucosa', pattern: 'ulcer' },
  'SP-05': { region: 'mucosa', pattern: 'ulcer' },
  'SP-06': { region: 'tongue', pattern: 'malignant' },
  'SP-07': { region: 'mucosa', pattern: 'macule' },
  'SP-08': { region: 'mucosa', pattern: 'fibrousband' },
  'SP-09': { region: 'mucosa', pattern: 'vesicle' },
  'SP-10': { region: 'face', pattern: 'vesicle' },
  'SP-11': { region: 'face', pattern: 'vesicle' },
  'SP-12': { region: 'mucosa', pattern: 'plaque' },
  'SY-01': { region: 'tongue', pattern: 'atrophic' },
  'SY-02': { region: 'face', pattern: 'swelling' },
  'SY-03': { region: 'mucosa', pattern: 'plaque' },
  'SY-04': { region: 'tongue', pattern: 'atrophic' },
  'SY-05': { region: 'mucosa', pattern: 'plethora' },
  'SY-06': { region: 'mucosa', pattern: 'strawberry' },
  'SY-07': { region: 'gland', pattern: 'granuloma' },
  'PD-01': { region: 'tooth', pattern: 'attachmentloss' },
  'PD-02': { region: 'gingiva', pattern: 'erythema' },
  'INF-09': { region: 'gingiva', pattern: 'vesicle' },
  'PD-03': { region: 'gingiva', pattern: 'swelling' },
  'IM-01': { region: 'jaw', pattern: 'implant' },
  'IM-02': { region: 'jaw', pattern: 'implant' },
  'IM-03': { region: 'jaw', pattern: 'cottonwool' },
  'IM-04': { region: 'tooth', pattern: 'implant' },
  'IM-05': { region: 'jaw', pattern: 'implant' },
  'IM-06': { region: 'jaw', pattern: 'attachmentloss' },
  'RX-01': { region: 'rx', pattern: 'burning' },
  'RX-02': { region: 'rx', pattern: 'granuloma' },
  'RX-03': { region: 'rx', pattern: 'macule' },
  'RX-04': { region: 'rx', pattern: 'necrotic' },
  'RX-05': { region: 'rx', pattern: 'stone' },
  'RX-06': { region: 'rx', pattern: 'vascular' },
  'RX-07': { region: 'rx', pattern: 'plethora' },
  'RX-08': { region: 'rx', pattern: 'vascular' },
  'RX-09': { region: 'rx', pattern: 'groundglass' },
  'RX-10': { region: 'rx', pattern: 'vascular' },
  'RX-11': { region: 'gland', pattern: 'swelling' },
  'GL-01': { region: 'tooth', pattern: 'attachmentloss' },
  'IP-01': { region: 'jaw', pattern: 'implant' },
  'OC-06': { region: 'jaw', pattern: 'multilocular' },
  'OT-07': { region: 'tooth', pattern: 'unilocular' },
  'BP-06': { region: 'jaw', pattern: 'multilocular' },
  'TM-06': { region: 'face', pattern: 'jointerosion' },
  'MI-04': { region: 'jaw', pattern: 'necrotic' },
  'MI-05': { region: 'face', pattern: 'swelling' },
  'OM-07': { region: 'tongue', pattern: 'plaque' },
  'PD-04': { region: 'gingiva', pattern: 'necrotic' },
  'PD-05': { region: 'jaw', pattern: 'implant' },
  'GL-02': { region: 'rx', pattern: 'granuloma' },
  'IP-02': { region: 'jaw', pattern: 'groundglass' },
  'IP-03': { region: 'jaw', pattern: 'implant' },
  'OM-08': { region: 'tongue', pattern: 'ulcer' },
  'OM-09': { region: 'mucosa', pattern: 'ulcer' },
  'OM-10': { region: 'mucosa', pattern: 'ulcer' },
  'OM-11': { region: 'mucosa', pattern: 'necrotic' },
  'OM-12': { region: 'face', pattern: 'erythema' },
  'OM-13': { region: 'tongue', pattern: 'erythema' },
  'OM-14': { region: 'mucosa', pattern: 'plaque' },
  'OM-15': { region: 'mucosa', pattern: 'macule' },
  'OM-16': { region: 'mucosa', pattern: 'plaque' },
  'OM-17': { region: 'palate', pattern: 'plethora' },
  'OM-18': { region: 'mucosa', pattern: 'erythema' },
  'OM-19': { region: 'mucosa', pattern: 'ulcer' },
  'OM-20': { region: 'mucosa', pattern: 'ulcer' },
  'OM-21': { region: 'face', pattern: 'plaque' },
  'OM-22': { region: 'face', pattern: 'macule' },
  'OM-23': { region: 'palate', pattern: 'erythema' },
  'OM-24': { region: 'mucosa', pattern: 'ulcer' },
  'OM-25': { region: 'tongue', pattern: 'atrophic' },
  'OM-26': { region: 'gland', pattern: 'atrophic' },
  'OP-01': { region: 'face', pattern: 'vascular' },
  'OP-02': { region: 'face', pattern: 'nervepain' },
  'OP-03': { region: 'face', pattern: 'vascular' },
  'OP-04': { region: 'face', pattern: 'nervepain' },
  'OP-05': { region: 'face', pattern: 'nervepain' },
  'OP-06': { region: 'tooth', pattern: 'nervepain' },
  'OP-07': { region: 'face', pattern: 'nervepain' },
  'OP-08': { region: 'face', pattern: 'vascular' },
  'OP-09': { region: 'face', pattern: 'burning' },
  'OP-10': { region: 'face', pattern: 'burning' },
  'OP-11': { region: 'face', pattern: 'nervepain' },
  'OP-12': { region: 'tooth', pattern: 'nervepain' },
  'GL-03': { region: 'face', pattern: 'nervepain' },
  'RX-12': { region: 'rx', pattern: 'nervepain' },
};
const getVisual = (code) =>
  VISUALS[code] || { region: 'mucosa', pattern: 'macule' };

/* ---------------------------------------------------------------
   RISK TIERS — color-coded by malignant / neoplastic potential.
   benign · locally-aggressive (benign but infiltrative/high-recurrence)
   premalignant (potentially-malignant disorder) · malignant
--------------------------------------------------------------- */
const RISK_META = {
  benign: {
    label: 'Benign / non-neoplastic',
    color: '#3E8E7E',
    soft: '#DCEEEC',
  },
  'locally-aggressive': {
    label: 'Benign, locally aggressive',
    color: '#B8935A',
    soft: '#F1E4CC',
  },
  premalignant: {
    label: 'Potentially malignant',
    color: '#C97A3D',
    soft: '#F3DFCB',
  },
  malignant: { label: 'Malignant', color: '#A3392A', soft: '#F0D6D0' },
};
const RISK = {
  'OC-03': 'locally-aggressive',
  'OT-01': 'locally-aggressive',
  'OT-03': 'locally-aggressive',
  'OT-04': 'locally-aggressive',
  'OT-06': 'locally-aggressive',
  'BP-03': 'locally-aggressive',
  'SG-02': 'malignant',
  'SG-05': 'malignant',
  'OM-01': 'premalignant',
  'OM-02': 'premalignant',
  'PW-05': 'malignant',
  'PW-09': 'premalignant',
  'SP-06': 'malignant',
  'SP-07': 'premalignant',
  'SP-08': 'premalignant',
  'SP-12': 'premalignant',
  'OC-06': 'locally-aggressive',
  'OM-16': 'premalignant',
  'OM-22': 'premalignant',
};
const getRisk = (code) => RISK[code] || 'benign';

/* ---------------------------------------------------------------
   REGION SILHOUETTES — anatomic backdrop, drawn in ink/navy line art
--------------------------------------------------------------- */
function RegionShape({ region }) {
  const stroke = C.navySoft;
  switch (region) {
    case 'tooth':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.5">
          <path d="M35 20 h30 a6 6 0 0 1 6 6 v8 a6 6 0 0 1 -6 6 h-30 a6 6 0 0 1 -6 -6 v-8 a6 6 0 0 1 6 -6 z" />
          <path d="M42 40 L38 78 M58 40 L62 78" strokeLinecap="round" />
        </g>
      );
    case 'jaw':
      return (
        <path
          d="M15 30 Q15 75 50 80 Q85 75 85 30"
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
    case 'tongue':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.5">
          <path d="M20 35 Q20 85 50 88 Q80 85 80 35 Q65 20 50 20 Q35 20 20 35 Z" />
          <path d="M50 30 L50 78" strokeDasharray="2 4" />
        </g>
      );
    case 'palate':
      return (
        <path
          d="M10 65 Q50 10 90 65"
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
    case 'face':
      return (
        <path
          d="M35 15 Q15 20 15 45 Q15 70 40 85 L45 85 Q35 65 38 45 Q40 25 60 20 Q75 20 78 35 Q80 25 70 17 Q55 8 35 15 Z"
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      );
    case 'gland':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.5">
          <path d="M50 20 Q75 25 75 50 Q75 75 50 80 Q25 75 25 50 Q25 25 50 20 Z" />
          <path d="M50 80 L50 92" strokeLinecap="round" />
        </g>
      );
    case 'gingiva':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.5" strokeLinejoin="round">
          <path d="M18 42 L18 28 L30 28 L30 42 M35 42 L35 26 L47 26 L47 42 M53 42 L53 26 L65 26 L65 42 M70 42 L70 28 L82 28 L82 42" />
          <path d="M14 42 Q50 52 86 42" strokeLinecap="round" />
        </g>
      );
    case 'rx':
      return (
        <g strokeLinejoin="round">
          <rect
            x="16"
            y="42"
            width="68"
            height="22"
            rx="11"
            fill="none"
            stroke={stroke}
            strokeWidth="2.5"
          />
          <path d="M27 42 L27 64" stroke={stroke} strokeWidth="2.5" />
          <rect
            x="16.5"
            y="42.5"
            width="10.3"
            height="21"
            rx="5"
            fill={C.goldSoft}
            stroke="none"
          />
        </g>
      );
    case 'mucosa':
    default:
      return (
        <path
          d="M12 30 Q50 12 88 30 L88 70 Q50 88 12 70 Z"
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      );
  }
}

/* ---------------------------------------------------------------
   PATTERN OVERLAYS — the diagnostic motif for each condition
--------------------------------------------------------------- */
function PatternOverlay({ pattern }) {
  const gold = C.gold;
  const teal = C.teal;
  const rust = C.rust;
  const brown = C.brown;
  switch (pattern) {
    case 'unilocular':
      return (
        <circle
          cx="50"
          cy="50"
          r="20"
          fill={C.tealSoft}
          stroke={teal}
          strokeWidth="2.5"
        />
      );
    case 'multilocular':
      return (
        <g fill={C.tealSoft} stroke={teal} strokeWidth="2">
          <circle cx="40" cy="45" r="15" />
          <circle cx="60" cy="42" r="13" />
          <circle cx="52" cy="62" r="14" />
        </g>
      );
    case 'groundglass':
      return (
        <g fill={gold} opacity="0.55">
          {Array.from({ length: 40 }).map((_, i) => {
            const x = 25 + ((i * 37) % 50);
            const y = 25 + ((i * 53) % 50);
            return <circle key={i} cx={x} cy={y} r="1.4" />;
          })}
        </g>
      );
    case 'cottonwool':
      return (
        <g fill={C.goldSoft} stroke={gold} strokeWidth="1.5">
          <circle cx="38" cy="40" r="10" />
          <circle cx="52" cy="35" r="9" />
          <circle cx="63" cy="45" r="10" />
          <circle cx="45" cy="55" r="9" />
          <circle cx="60" cy="60" r="8" />
        </g>
      );
    case 'mixedopaque':
      return (
        <g>
          <circle
            cx="50"
            cy="50"
            r="19"
            fill={C.tealSoft}
            stroke={teal}
            strokeWidth="2"
          />
          <circle cx="50" cy="50" r="8" fill={gold} />
        </g>
      );
    case 'radiopaqueMass':
      return (
        <ellipse
          cx="50"
          cy="50"
          rx="18"
          ry="14"
          fill={gold}
          stroke={C.brown}
          strokeWidth="1.5"
        />
      );
    case 'sunburst':
      return (
        <g stroke={rust} strokeWidth="2" strokeLinecap="round">
          <circle cx="50" cy="50" r="9" fill={C.rustSoft} stroke={rust} />
          {Array.from({ length: 10 }).map((_, i) => {
            const a = (i / 10) * Math.PI * 2;
            const x1 = 50 + Math.cos(a) * 12,
              y1 = 50 + Math.sin(a) * 12;
            const x2 = 50 + Math.cos(a) * 24,
              y2 = 50 + Math.sin(a) * 24;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </g>
      );
    case 'necrotic':
      return (
        <path
          d="M38 38 L52 32 L64 42 L60 55 L66 64 L50 68 L36 60 L40 48 Z"
          fill={C.brown}
          opacity="0.75"
          stroke={rust}
          strokeWidth="1.5"
        />
      );
    case 'macule':
      return (
        <ellipse
          cx="50"
          cy="50"
          rx="17"
          ry="12"
          fill={C.goldSoft}
          stroke={gold}
          strokeWidth="1.5"
        />
      );
    case 'plaque':
      return (
        <g>
          <rect
            x="30"
            y="38"
            width="40"
            height="24"
            rx="4"
            fill="#F3F0E4"
            stroke={C.line}
            strokeWidth="1.5"
          />
          <line
            x1="35"
            y1="46"
            x2="65"
            y2="46"
            stroke={C.line}
            strokeWidth="1"
          />
          <line
            x1="35"
            y1="53"
            x2="65"
            y2="53"
            stroke={C.line}
            strokeWidth="1"
          />
        </g>
      );
    case 'ulcer':
      return (
        <g>
          <circle
            cx="50"
            cy="50"
            r="16"
            fill="none"
            stroke={rust}
            strokeWidth="3"
          />
          <circle cx="50" cy="50" r="9" fill={C.brown} opacity="0.8" />
        </g>
      );
    case 'vesicle':
      return (
        <g fill={C.tealSoft} stroke={teal} strokeWidth="1.5">
          <circle cx="42" cy="45" r="6" />
          <circle cx="56" cy="42" r="7" />
          <circle cx="50" cy="58" r="6" />
          <circle cx="63" cy="55" r="5" />
        </g>
      );
    case 'nodule':
      return (
        <g>
          <ellipse cx="50" cy="60" rx="16" ry="4" fill={C.ink} opacity="0.1" />
          <circle
            cx="50"
            cy="48"
            r="14"
            fill={C.goldSoft}
            stroke={gold}
            strokeWidth="2"
          />
        </g>
      );
    case 'fibrousband':
      return (
        <g stroke={brown} strokeWidth="3" strokeLinecap="round">
          <line x1="28" y1="35" x2="72" y2="50" />
          <line x1="28" y1="50" x2="72" y2="65" />
          <line x1="28" y1="65" x2="65" y2="78" />
        </g>
      );
    case 'vascular':
      return (
        <g stroke={rust} strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M50 30 L50 45" />
          <path d="M50 45 L38 58" />
          <path d="M50 45 L62 58" />
          <path d="M38 58 L30 70" />
          <path d="M38 58 L44 72" />
          <path d="M62 58 L56 72" />
          <path d="M62 58 L70 70" />
        </g>
      );
    case 'granuloma':
      return (
        <g fill={gold}>
          {Array.from({ length: 14 }).map((_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const r = 14 + (i % 3) * 3;
            return (
              <circle
                key={i}
                cx={50 + Math.cos(a) * r}
                cy={50 + Math.sin(a) * r}
                r="2.5"
              />
            );
          })}
        </g>
      );
    case 'pigmented':
      return (
        <path
          d="M40 42 Q45 36 54 38 Q64 40 62 50 Q66 58 56 62 Q46 66 40 58 Q34 50 40 42 Z"
          fill={brown}
          opacity="0.85"
        />
      );
    case 'swelling':
      return (
        <ellipse
          cx="50"
          cy="50"
          rx="24"
          ry="18"
          fill={C.tealSoft}
          stroke={teal}
          strokeWidth="2"
          opacity="0.8"
        />
      );
    case 'stone':
      return (
        <ellipse
          cx="50"
          cy="52"
          rx="8"
          ry="6"
          fill="#EDEAE0"
          stroke={C.brown}
          strokeWidth="2"
        />
      );
    case 'jointshift':
      return (
        <g stroke={rust} strokeWidth="2" fill="none">
          <circle cx="45" cy="52" r="12" stroke={C.navySoft} />
          <ellipse
            cx="52"
            cy="38"
            rx="14"
            ry="6"
            fill={C.rustSoft}
            stroke={rust}
          />
          <path
            d="M60 40 L68 34"
            markerEnd="url(#arrow)"
            strokeLinecap="round"
          />
          <polygon points="68,34 63,34 67,29" fill={rust} />
        </g>
      );
    case 'jointerosion':
      return (
        <path
          d="M38 40 l4 4 -3 4 5 3 -4 5 6 2 -3 5 5 3 -5 4"
          fill="none"
          stroke={rust}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'nervepain':
      return (
        <path
          d="M42 25 L52 45 L44 48 L58 78"
          fill="none"
          stroke={rust}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'burning':
      return (
        <g stroke={rust} strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M38 65 Q34 55 40 48 Q46 41 40 32" />
          <path d="M50 68 Q46 56 52 48 Q58 40 52 28" />
          <path d="M62 65 Q58 55 64 48 Q70 41 64 32" />
        </g>
      );
    case 'malignant':
      return (
        <path
          d="M50 28 L57 42 L72 40 L60 52 L68 66 L52 58 L38 68 L44 52 L30 42 L46 44 Z"
          fill={C.rustSoft}
          stroke={rust}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case 'atrophic':
      return (
        <ellipse
          cx="50"
          cy="50"
          rx="20"
          ry="13"
          fill="none"
          stroke={C.inkSoft}
          strokeWidth="1.5"
          strokeDasharray="3 3"
          opacity="0.7"
        />
      );
    case 'plethora':
      return <circle cx="50" cy="50" r="22" fill={rust} opacity="0.35" />;
    case 'strawberry':
      return (
        <g fill={rust}>
          {Array.from({ length: 18 }).map((_, i) => {
            const x = 32 + ((i * 13) % 36);
            const y = 34 + ((i * 19) % 32);
            return <circle key={i} cx={x} cy={y} r="2" />;
          })}
        </g>
      );
    case 'attachmentloss':
      return (
        <g>
          <path
            d="M40 26 L60 26 L56 76 L44 76 Z"
            fill={C.ivoryDeep}
            stroke={C.navySoft}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line
            x1="28"
            y1="46"
            x2="72"
            y2="46"
            stroke={rust}
            strokeWidth="2.5"
            strokeDasharray="4 3"
          />
          <path
            d="M33 46 L33 68"
            stroke={rust}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M33 68 L29 62 M33 68 L37 62"
            stroke={rust}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );
    case 'implant':
      return (
        <g>
          <rect
            x="44"
            y="16"
            width="12"
            height="14"
            rx="2"
            fill={C.goldSoft}
            stroke={gold}
            strokeWidth="1.5"
          />
          <path
            d="M41 30 L59 30 L55 74 Q50 80 45 74 Z"
            fill={C.tealSoft}
            stroke={teal}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {Array.from({ length: 7 }).map((_, i) => (
            <line
              key={i}
              x1="42.5"
              x2="57.5"
              y1={36 + i * 5.5}
              y2={36 + i * 5.5}
              stroke={teal}
              strokeWidth="1.2"
            />
          ))}
        </g>
      );
    case 'erythema':
      return (
        <g>
          <path
            d="M20 48 Q50 58 80 48"
            stroke={rust}
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
            opacity="0.55"
          />
          <circle cx="32" cy="56" r="2.3" fill={rust} />
          <circle cx="48" cy="60" r="2.3" fill={rust} />
          <circle cx="64" cy="56" r="2.3" fill={rust} />
        </g>
      );
    default:
      return (
        <circle
          cx="50"
          cy="50"
          r="14"
          fill={C.goldSoft}
          stroke={gold}
          strokeWidth="2"
        />
      );
  }
}

function LesionGlyph({
  code,
  size = 44,
  showFrame = true,
  showRiskDot = true,
}) {
  const { region, pattern } = getVisual(code);
  const risk = getRisk(code);
  const riskColor = RISK_META[risk].color;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ flexShrink: 0 }}
    >
      {showFrame && (
        <rect
          x="1.5"
          y="1.5"
          width="97"
          height="97"
          rx="10"
          fill={C.ivory}
          stroke={riskColor}
          strokeWidth="2.5"
        />
      )}
      <RegionShape region={region} />
      <PatternOverlay pattern={pattern} />
      {showRiskDot && (
        <circle
          cx="90"
          cy="10"
          r="6"
          fill={riskColor}
          stroke={C.ivory}
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

const catMeta = (id) => CATEGORIES.find((c) => c.id === id);
const countFor = (id) => CONDITIONS.filter((c) => c.cat === id).length;

/* ---------------------------------------------------------------
   SMALL COMPONENTS
--------------------------------------------------------------- */
function Spine() {
  return (
    <div
      className="fixed left-0 top-0 bottom-0 w-2 z-40 hidden md:block no-print"
      style={{ background: `linear-gradient(180deg, ${C.gold}, ${C.teal})` }}
    />
  );
}

function CredentialFooter() {
  return (
    <footer
      className="border-t px-6 md:px-14 py-8"
      style={{ borderColor: C.line, background: C.ivoryDeep }}
    >
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <p
            className="text-sm font-semibold"
            style={{ ...serif, color: C.navyDeep }}
          >
            Dr. Sarwer Jamal Biplob
          </p>
          <p className="text-xs mt-0.5" style={{ ...sans, color: C.inkSoft }}>
            BDS, MCPS, MS (Oral &amp; Maxillofacial Surgery), FTMJF — Oral &amp;
            Maxillofacial Surgeon
          </p>
        </div>
        <p className="text-xs" style={{ ...sans, color: C.inkSoft }}>
          For clinical education purposes. Not a substitute for definitive
          diagnosis or treatment planning.
        </p>
      </div>
    </footer>
  );
}

function CodeBadge({ code, small }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border ${small ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'} font-semibold tracking-wide`}
      style={{
        ...mono,
        borderColor: C.gold,
        color: C.navyDeep,
        background: C.goldSoft,
      }}
    >
      {code}
    </span>
  );
}

/* ---------------------------------------------------------------
   VIEWS
--------------------------------------------------------------- */
function Home({ onSelectCategory, onSelectCondition, query, setQuery }) {
  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return CONDITIONS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        catMeta(c.cat).name.toLowerCase().includes(q),
    ).slice(0, 8);
  }, [query]);

  return (
    <div>
      {/* HERO */}
      <section
        className="px-6 md:px-14 pt-16 pb-14"
        style={{ background: C.navyDeep }}
      >
        <div className="max-w-5xl mx-auto">
          <p
            className="text-xs tracking-[0.25em] uppercase mb-4"
            style={{ ...sans, color: C.gold }}
          >
            Clinical Reference · Dr. S. J. Biplob
          </p>
          <h1
            className="text-4xl md:text-6xl leading-[1.08] font-normal max-w-3xl"
            style={{ ...serif, color: C.ivory }}
          >
            A field guide to the maxillofacial pathologies you'll actually see.
          </h1>
          <p
            className="mt-6 max-w-xl text-base md:text-lg"
            style={{ ...sans, color: '#C7D2DE' }}
          >
            Each entry indexed like a pathology report — clinical presentation,
            radiology, histopathology and management, in one page.
          </p>

          <div className="mt-9 relative max-w-xl">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2"
              style={{ color: C.inkSoft }}
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a condition — e.g. ameloblastoma, TMJ, cyst…"
              className="w-full pl-11 pr-4 py-3.5 rounded-lg outline-none border-2 focus:border-opacity-100"
              style={{
                ...sans,
                background: C.ivory,
                borderColor: 'transparent',
                color: C.ink,
              }}
            />
            {results.length > 0 && (
              <div
                className="absolute z-30 mt-2 w-full rounded-lg overflow-hidden border shadow-xl"
                style={{ background: C.ivory, borderColor: C.line }}
              >
                {results.map((r) => (
                  <button
                    key={r.code}
                    onClick={() => {
                      onSelectCondition(r);
                      setQuery('');
                    }}
                    className="w-full text-left px-4 py-3 flex items-center gap-3 hover:brightness-95 transition"
                    style={{ borderBottom: `1px solid ${C.line}` }}
                  >
                    <LesionGlyph code={r.code} size={32} />
                    <CodeBadge code={r.code} small />
                    <span style={{ ...sans, color: C.ink }} className="text-sm">
                      {r.name}
                    </span>
                    <span
                      className="ml-auto text-xs"
                      style={{ ...sans, color: C.inkSoft }}
                    >
                      {catMeta(r.cat).name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className="mt-8 flex gap-8 text-sm"
            style={{ ...sans, color: '#8FA3B8' }}
          >
            <span>
              <strong style={{ color: C.ivory }}>{CONDITIONS.length}</strong>{' '}
              conditions indexed
            </span>
            <span>
              <strong style={{ color: C.ivory }}>{CATEGORIES.length}</strong>{' '}
              categories
            </span>
          </div>
        </div>
      </section>

      {/* CATEGORY GRID */}
      <section className="px-6 md:px-14 py-14" style={{ background: C.ivory }}>
        <div className="max-w-5xl mx-auto">
          <div className="flex items-baseline justify-between mb-7">
            <h2 className="text-2xl" style={{ ...serif, color: C.navyDeep }}>
              Browse by category
            </h2>
            <span className="h-px flex-1 mx-6" style={{ background: C.line }} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className="text-left p-5 rounded-lg border transition hover:-translate-y-0.5 hover:shadow-md"
                style={{ borderColor: C.line, background: '#FFFFFF' }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="text-xs font-semibold tracking-wider px-2 py-1 rounded"
                    style={{ ...mono, color: C.teal, background: C.tealSoft }}
                  >
                    {cat.id}
                  </span>
                  <span
                    className="text-xs"
                    style={{ ...sans, color: C.inkSoft }}
                  >
                    {countFor(cat.id)} entries
                  </span>
                </div>
                <h3
                  className="text-lg mb-1"
                  style={{ ...serif, color: C.navyDeep }}
                >
                  {cat.name}
                </h3>
                <p className="text-sm" style={{ ...sans, color: C.inkSoft }}>
                  {cat.blurb}
                </p>
                <div
                  className="flex items-center gap-1 mt-3 text-sm"
                  style={{ color: C.teal }}
                >
                  <span style={sans}>Open atlas</span>
                  <ArrowUpRight size={14} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function CategoryPrintSheet({ cat, items }) {
  const TABS = getTabs(cat.id);
  const printedOn = new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  return (
    <div className="print-only">
      {items.map((c, idx) => (
        <div
          key={c.code}
          style={{
            border: `1px solid ${C.line}`,
            borderRadius: 8,
            breakInside: 'avoid',
            pageBreakAfter: idx === items.length - 1 ? 'auto' : 'always',
          }}
          className="p-5"
        >
          <div
            className="flex items-center justify-between mb-3"
            style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 8 }}
          >
            <span
              className="text-[10px] uppercase tracking-[0.15em]"
              style={{ ...sans, color: C.gold }}
            >
              Oral Minutes &middot; {cat.name}
            </span>
            <span className="text-[10px]" style={{ ...sans, color: C.inkSoft }}>
              Printed {printedOn}
            </span>
          </div>
          <div
            className="text-[10px]"
            style={{
              ...mono,
              color: C.gold,
              letterSpacing: 1,
              marginBottom: 2,
            }}
          >
            {c.code}
          </div>
          <h2
            className="text-lg mb-0.5"
            style={{ ...serif, color: C.navyDeep }}
          >
            {c.name}
          </h2>
          <p
            className="text-[11px] italic mb-3"
            style={{ ...sans, color: C.teal }}
          >
            {c.who}
          </p>
          {[
            [TABS[0].label, c.overview],
            [TABS[1].label, c.clinical],
            [TABS[2].label, c.radiology],
            [TABS[3].label, c.histopath],
            [TABS[4].label, c.management],
          ].map(([label, content]) => (
            <div key={label} className="mb-2.5">
              <h3
                className="text-[10px] uppercase tracking-wide font-semibold mb-0.5"
                style={{ ...sans, color: C.teal }}
              >
                {label}
              </h3>
              {Array.isArray(content) ? (
                <ul className="pl-4" style={{ margin: 0 }}>
                  {content.map((point, i) => (
                    <li
                      key={i}
                      className="text-[10.5px] leading-snug"
                      style={{ ...sans, color: C.ink }}
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              ) : (
                <p
                  className="text-[10.5px] leading-snug"
                  style={{ ...sans, color: C.ink }}
                >
                  {content}
                </p>
              )}
            </div>
          ))}
          <div
            className="mt-2 pt-2 text-[9.5px] italic"
            style={{
              borderTop: `1px solid ${C.line}`,
              ...sans,
              color: C.inkSoft,
            }}
          >
            Reference: {c.citation}
          </div>
        </div>
      ))}
    </div>
  );
}

function CategoryView({ catId, onBack, onSelectCondition }) {
  const cat = catMeta(catId);
  const items = CONDITIONS.filter((c) => c.cat === catId);
  return (
    <div
      className="px-6 md:px-14 py-12"
      style={{ background: C.ivory, minHeight: '70vh' }}
    >
      <div className="max-w-5xl mx-auto">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-sm mb-8 no-print"
          style={{ ...sans, color: C.teal }}
        >
          <ChevronLeft size={16} /> All categories
        </button>
        <div className="flex items-start justify-between gap-4 mb-2 no-print">
          <p
            className="text-xs tracking-[0.2em] uppercase"
            style={{ ...sans, color: C.teal }}
          >
            Category {cat.id}
          </p>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border flex-shrink-0"
            style={{
              ...sans,
              borderColor: C.gold,
              color: C.navyDeep,
              background: C.goldSoft,
            }}
          >
            Print all in category
          </button>
        </div>
        <h1
          className="text-3xl md:text-4xl mb-2 no-print"
          style={{ ...serif, color: C.navyDeep }}
        >
          {cat.name}
        </h1>
        <p className="mb-10 no-print" style={{ ...sans, color: C.inkSoft }}>
          {cat.blurb}
        </p>

        <div className="grid md:grid-cols-2 gap-4 no-print">
          {items.map((c) => (
            <button
              key={c.code}
              onClick={() => onSelectCondition(c)}
              className="text-left p-4 rounded-lg border bg-white hover:shadow-md hover:-translate-y-0.5 transition flex gap-3"
              style={{ borderColor: C.line }}
            >
              <LesionGlyph code={c.code} size={56} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <CodeBadge code={c.code} small />
                  <ArrowUpRight size={14} style={{ color: C.inkSoft }} />
                </div>
                <h3
                  className="text-lg mb-1"
                  style={{ ...serif, color: C.navyDeep }}
                >
                  {c.name}
                </h3>
                <p className="text-sm" style={{ ...sans, color: C.inkSoft }}>
                  {c.who}
                </p>
              </div>
            </button>
          ))}
        </div>

        <CategoryPrintSheet cat={cat} items={items} />
      </div>
    </div>
  );
}

const TAB_LABEL_OVERRIDES = {
  IM: {
    radiology: 'Imaging / Digital Workflow',
    histopath: 'Biological Basis',
    management: 'Protocol',
  },
  RX: {
    radiology: 'Dosing Reference',
    histopath: 'Pharmacological Basis',
    management: 'Recommendations',
  },
  GL: {
    radiology: 'Imaging & Assessment',
    histopath: 'Evidence Base',
    management: 'Clinical Recommendations',
  },
  IP: {
    radiology: 'Digital Planning Protocol',
    histopath: 'Rationale & Evidence Level',
    management: 'Clinical Application',
  },
};
function getTabs(catId) {
  const o = TAB_LABEL_OVERRIDES[catId] || {};
  return [
    { id: 'overview', label: 'Overview' },
    { id: 'clinical', label: 'Clinical Features' },
    { id: 'radiology', label: o.radiology || 'Radiology' },
    { id: 'histopath', label: o.histopath || 'Histopathology' },
    { id: 'management', label: o.management || 'Management' },
  ];
}

function ConditionDetail({ condition, onBack, onSelectCategory }) {
  const [tab, setTab] = useState('overview');
  const TABS = getTabs(condition.cat);
  const cat = catMeta(condition.cat);

  return (
    <div style={{ background: C.ivory, minHeight: '70vh' }}>
      <div
        className="px-6 md:px-14 py-4 border-b no-print"
        style={{ borderColor: C.line, background: C.ivoryDeep }}
      >
        <div
          className="max-w-4xl mx-auto flex items-center gap-2 text-xs"
          style={sans}
        >
          <button
            onClick={onBack}
            style={{ color: C.teal }}
            className="hover:underline"
          >
            Home
          </button>
          <ChevronRight size={12} style={{ color: C.inkSoft }} />
          <button
            onClick={() => onSelectCategory(cat.id)}
            style={{ color: C.teal }}
            className="hover:underline"
          >
            {cat.name}
          </button>
          <ChevronRight size={12} style={{ color: C.inkSoft }} />
          <span style={{ color: C.inkSoft }}>{condition.name}</span>
        </div>
      </div>

      <div className="px-6 md:px-14 py-10">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row gap-6 mb-8">
            <div className="flex-shrink-0 self-start">
              <LesionGlyph code={condition.code} size={140} />
              <p
                className="text-[10px] text-center mt-1.5 uppercase tracking-wide"
                style={{ ...sans, color: C.inkSoft }}
              >
                Schematic diagram
              </p>
              <div
                className="mt-1.5 text-[10px] text-center px-2 py-1 rounded-full font-semibold"
                style={{
                  ...sans,
                  background: RISK_META[getRisk(condition.code)].soft,
                  color: RISK_META[getRisk(condition.code)].color,
                }}
              >
                {RISK_META[getRisk(condition.code)].label}
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <CodeBadge code={condition.code} />
                  <span
                    className="text-xs"
                    style={{ ...sans, color: C.inkSoft }}
                  >
                    {cat.name}
                  </span>
                </div>
                <button
                  onClick={() => window.print()}
                  className="no-print flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border flex-shrink-0"
                  style={{
                    ...sans,
                    borderColor: C.gold,
                    color: C.navyDeep,
                    background: C.goldSoft,
                  }}
                >
                  Print one-page summary
                </button>
              </div>
              <h1
                className="text-3xl md:text-5xl mb-3"
                style={{ ...serif, color: C.navyDeep }}
              >
                {condition.name}
              </h1>
              <p
                className="text-base italic"
                style={{ ...sans, color: C.teal }}
              >
                {condition.who}
              </p>
            </div>
          </div>

          {/* TABS */}
          <div
            className="flex gap-1 overflow-x-auto border-b mb-7 no-print"
            style={{ borderColor: C.line }}
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="px-4 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px transition"
                style={{
                  ...sans,
                  borderColor: tab === t.id ? C.gold : 'transparent',
                  color: tab === t.id ? C.navyDeep : C.inkSoft,
                  fontWeight: tab === t.id ? 600 : 400,
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* PANEL */}
          <div
            className="bg-white rounded-lg border p-6 md:p-8 no-print"
            style={{ borderColor: C.line }}
          >
            {tab === 'overview' && (
              <p
                className="text-base leading-relaxed"
                style={{ ...sans, color: C.ink }}
              >
                {condition.overview}
              </p>
            )}
            {tab === 'clinical' && (
              <ul className="space-y-3">
                {condition.clinical.map((point, i) => (
                  <li
                    key={i}
                    className="flex gap-3 text-base leading-relaxed"
                    style={{ ...sans, color: C.ink }}
                  >
                    <span
                      className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ background: C.teal }}
                    />
                    {point}
                  </li>
                ))}
              </ul>
            )}
            {tab === 'radiology' && (
              <p
                className="text-base leading-relaxed"
                style={{ ...sans, color: C.ink }}
              >
                {condition.radiology}
              </p>
            )}
            {tab === 'histopath' && (
              <p
                className="text-base leading-relaxed"
                style={{ ...sans, color: C.ink }}
              >
                {condition.histopath}
              </p>
            )}
            {tab === 'management' && (
              <p
                className="text-base leading-relaxed"
                style={{ ...sans, color: C.ink }}
              >
                {condition.management}
              </p>
            )}
          </div>

          {/* PRINT-ONLY ONE-PAGE SUMMARY — every field, stacked, sized to fit a single printed page */}
          <div className="print-only">
            <div
              style={{ border: `1px solid ${C.line}`, borderRadius: 8 }}
              className="p-5"
            >
              {[
                [TABS[0].label, condition.overview],
                [TABS[1].label, condition.clinical],
                [TABS[2].label, condition.radiology],
                [TABS[3].label, condition.histopath],
                [TABS[4].label, condition.management],
              ].map(([label, content]) => (
                <div key={label} className="mb-3">
                  <h3
                    className="text-[11px] uppercase tracking-wide font-semibold mb-1"
                    style={{ ...sans, color: C.teal }}
                  >
                    {label}
                  </h3>
                  {Array.isArray(content) ? (
                    <ul className="pl-4" style={{ margin: 0 }}>
                      {content.map((point, i) => (
                        <li
                          key={i}
                          className="text-[11px] leading-snug"
                          style={{ ...sans, color: C.ink }}
                        >
                          {point}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p
                      className="text-[11px] leading-snug"
                      style={{ ...sans, color: C.ink }}
                    >
                      {content}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div
            className="mt-5 flex items-center gap-2 text-xs"
            style={{ ...sans, color: C.inkSoft }}
          >
            <span className="w-6 h-px" style={{ background: C.gold }} />
            Reference: {condition.citation}
          </div>
        </div>
      </div>
    </div>
  );
}

function GlyphPreview({ region, pattern, size = 56 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ flexShrink: 0 }}
    >
      <rect
        x="1.5"
        y="1.5"
        width="97"
        height="97"
        rx="10"
        fill={C.ivory}
        stroke={C.line}
        strokeWidth="1.5"
      />
      <RegionShape region={region} />
      {pattern && <PatternOverlay pattern={pattern} />}
    </svg>
  );
}

const REGION_LABELS = {
  tooth: 'Periapical / pericoronal (tooth-associated)',
  jaw: 'Intraosseous (mandible / maxilla)',
  tongue: 'Tongue',
  palate: 'Palate',
  mucosa: 'Buccal / labial / gingival mucosa',
  face: 'Face, joint or extraoral skin',
  gland: 'Salivary gland',
  gingiva: 'Gingival margin / dentition row',
  rx: 'Pharmacologic / prescribing reference',
};

const PATTERN_LABELS = {
  unilocular: 'Unilocular radiolucency',
  multilocular: 'Multilocular / soap-bubble radiolucency',
  groundglass: 'Ground-glass change',
  cottonwool: 'Cotton-wool opacities',
  mixedopaque: 'Mixed radiolucent-radiopaque',
  radiopaqueMass: 'Dense radiopaque mass',
  sunburst: 'Infiltrative / perineural spread',
  necrotic: 'Necrotic / sequestered bone',
  macule: 'Flat macule / patch',
  plaque: 'Keratotic white plaque',
  ulcer: 'Ulceration',
  vesicle: 'Vesicles / bullae',
  nodule: 'Nodule / mass',
  fibrousband: 'Fibrous banding',
  vascular: 'Vascular lesion',
  granuloma: 'Granulomatous inflammation',
  pigmented: 'Pigmented lesion',
  swelling: 'Diffuse glandular swelling',
  stone: 'Calcified stone (sialolith)',
  jointshift: 'Disc / joint displacement',
  jointerosion: 'Joint surface erosion',
  nervepain: 'Neuropathic pain distribution',
  burning: 'Burning / dysesthesia',
  malignant: 'Invasive malignant growth',
  atrophic: 'Mucosal atrophy',
  plethora: 'Mucosal plethora (engorgement)',
  strawberry: 'Granular hemorrhagic gingiva',
  attachmentloss: 'Periodontal attachment / bone loss',
  erythema: 'Gingival erythema / bleeding on probing',
  implant: 'Osseointegrated implant fixture',
};

function LegendView({ onBack }) {
  return (
    <div
      className="px-6 md:px-14 py-12"
      style={{ background: C.ivory, minHeight: '70vh' }}
    >
      <div className="max-w-4xl mx-auto">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-sm mb-8"
          style={{ ...sans, color: C.teal }}
        >
          <ChevronLeft size={16} /> Back
        </button>
        <p
          className="text-xs tracking-[0.2em] uppercase mb-2"
          style={{ ...sans, color: C.teal }}
        >
          Reading the diagrams
        </p>
        <h1
          className="text-3xl md:text-4xl mb-3"
          style={{ ...serif, color: C.navyDeep }}
        >
          Legend
        </h1>
        <p className="mb-10 max-w-2xl" style={{ ...sans, color: C.inkSoft }}>
          Every condition carries an original schematic — an anatomic backdrop
          with a motif drawn over it to represent the diagnostic finding —
          rather than a reproduced clinical photograph. The frame color signals
          malignant potential at a glance.
        </p>

        {/* RISK TIERS */}
        <h2 className="text-xl mb-4" style={{ ...serif, color: C.navyDeep }}>
          Risk color coding
        </h2>
        <div className="grid sm:grid-cols-2 gap-3 mb-12">
          {Object.entries(RISK_META).map(([key, meta]) => (
            <div
              key={key}
              className="flex items-center gap-3 p-3 rounded-lg bg-white border"
              style={{ borderColor: C.line }}
            >
              <span
                className="w-5 h-5 rounded-full flex-shrink-0"
                style={{ background: meta.color }}
              />
              <span className="text-sm" style={{ ...sans, color: C.ink }}>
                {meta.label}
              </span>
            </div>
          ))}
        </div>

        {/* REGIONS */}
        <h2 className="text-xl mb-4" style={{ ...serif, color: C.navyDeep }}>
          Anatomic backdrop
        </h2>
        <div className="grid sm:grid-cols-2 gap-3 mb-12">
          {Object.entries(REGION_LABELS).map(([key, label]) => (
            <div
              key={key}
              className="flex items-center gap-3 p-3 rounded-lg bg-white border"
              style={{ borderColor: C.line }}
            >
              <GlyphPreview region={key} size={48} />
              <span className="text-sm" style={{ ...sans, color: C.ink }}>
                {label}
              </span>
            </div>
          ))}
        </div>

        {/* PATTERNS */}
        <h2 className="text-xl mb-4" style={{ ...serif, color: C.navyDeep }}>
          Diagnostic motifs
        </h2>
        <div className="grid sm:grid-cols-2 gap-3 mb-8">
          {Object.entries(PATTERN_LABELS).map(([key, label]) => (
            <div
              key={key}
              className="flex items-center gap-3 p-3 rounded-lg bg-white border"
              style={{ borderColor: C.line }}
            >
              <GlyphPreview region="mucosa" pattern={key} size={48} />
              <span className="text-sm" style={{ ...sans, color: C.ink }}>
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   ROOT APP
--------------------------------------------------------------- */
export default function OralMinutes() {
  const [view, setView] = useState('home');
  const [activeCat, setActiveCat] = useState(null);
  const [activeCondition, setActiveCondition] = useState(null);
  const [query, setQuery] = useState('');

  const goHome = () => {
    setView('home');
    setActiveCondition(null);
    setActiveCat(null);
  };
  const goCategory = (id) => {
    setActiveCat(id);
    setView('category');
    setActiveCondition(null);
  };
  const goCondition = (c) => {
    setActiveCondition(c);
    setView('detail');
  };

  return (
    <div style={sans} className="min-h-screen">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          body, .min-h-screen { background: #FFFFFF !important; }
          @page { margin: 14mm; }
        }
        .print-only { display: none; }
      `}</style>
      <Spine />
      {/* TOP NAV */}
      <div
        className="sticky top-0 z-30 px-6 md:px-14 py-4 flex items-center justify-between border-b no-print"
        style={{ background: C.navyDeep, borderColor: C.navySoft }}
      >
        <button onClick={goHome} className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{
              background: `linear-gradient(135deg, ${C.gold}, ${C.teal})`,
            }}
          />
          <span className="text-lg" style={{ ...serif, color: C.ivory }}>
            Oral Minutes
          </span>
        </button>
        {view !== 'home' && view !== 'legend' && (
          <button
            onClick={goHome}
            className="text-xs flex items-center gap-1"
            style={{ ...sans, color: C.gold }}
          >
            <X size={14} /> Close
          </button>
        )}
        {view === 'home' && (
          <button
            onClick={() => setView('legend')}
            className="text-xs flex items-center gap-1"
            style={{ ...sans, color: C.gold }}
          >
            Legend
          </button>
        )}
        {view === 'legend' && (
          <button
            onClick={goHome}
            className="text-xs flex items-center gap-1"
            style={{ ...sans, color: C.gold }}
          >
            <X size={14} /> Close
          </button>
        )}
      </div>

      {view === 'home' && (
        <Home
          onSelectCategory={goCategory}
          onSelectCondition={goCondition}
          query={query}
          setQuery={setQuery}
        />
      )}
      {view === 'category' && (
        <CategoryView
          catId={activeCat}
          onBack={goHome}
          onSelectCondition={goCondition}
        />
      )}
      {view === 'detail' && (
        <ConditionDetail
          condition={activeCondition}
          onBack={goHome}
          onSelectCategory={goCategory}
        />
      )}
      {view === 'legend' && <LegendView onBack={goHome} />}

      <CredentialFooter />
    </div>
  );
}
