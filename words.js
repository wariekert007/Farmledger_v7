/* FarmLedger — words for the screens in more.js. key: [English, Afrikaans]. Added to FL_I18N from i18n.js. */
(function () {
  'use strict';
  var W = {
    /* General */
    k_animal: ['Animal', 'Dier'], k_breed: ['Mating', 'Dekking'], k_weight: ['Weight', 'Gewig'], k_milk: ['Milk', 'Melk'], k_plan: ['Yearly treatment', 'Jaarlikse behandeling'],
    k_item: ['Stock item', 'Voorraaditem'], k_imove: ['Stock entry', 'Voorraadinskrywing'], k_test: ['Analysis', 'Ontleding'], k_bill: ['Account', 'Rekening'], k_invoice: ['Invoice', 'Faktuur'],
    k_leave: ['Leave', 'Verlof'], k_payslip: ['Payslip', 'Betaalstrokie'], k_task: ['Task', 'Taak'],
    more_tools: ['More for your farm', 'Meer vir jou plaas'], err_field: ['Please fill in: {f}', 'Vul asseblief in: {f}'], err_numf: ['Not a valid number: {f}', 'Nie ’n geldige getal nie: {f}'],
    err_linked: ['Other records still use this. Delete those first.', 'Ander rekords gebruik dit nog. Vee hulle eers uit.'],
    save_as_pdf: ['Save as PDF', 'Stoor as PDF'], nothing_yet: ['Nothing recorded yet.', 'Nog niks aangeteken nie.'], done: ['Done', 'Klaar'],

    /* Screens */
    v_animals: ['Animals', 'Diere'], v_breeding: ['Breeding', 'Teling'], v_milk: ['Milk', 'Melk'], v_plans: ['Vaccination programme', 'Entprogram'], v_grazing: ['Grazing', 'Weiding'],
    v_items: ['Stores', 'Voorraad'], v_tests: ['Soil & leaf tests', 'Ontledings'], v_map: ['Farm map', 'Plaaskaart'], v_tasks: ['Tasks', 'Take'],
    v_debts: ['Who owes whom', 'Wie skuld wie'], v_budget: ['Budget', 'Begroting'], v_profit: ['Profit per land', 'Wins per land'], v_help: ['Help', 'Hulp'], v_staff: ['Leave & payslips', 'Verlof & betaalstrokies'],

    /* Animals */
    tag_no: ['Ear tag number', 'Oormerknommer'], an_name: ['Name', 'Naam'], breed_l: ['Breed', 'Ras'], sex: ['Sex', 'Geslag'], sex_f: ['Female', 'Vroulik'], sex_m: ['Male', 'Manlik'], born_on: ['Date of birth', 'Geboortedatum'],
    mother: ['Mother', 'Ma'], father: ['Father', 'Pa'], status: ['Status', 'Status'], st_active: ['On the farm', 'Op die plaas'], st_sold: ['Sold', 'Verkoop'], st_dead: ['Died', 'Gevrek'], left_on: ['Date it left', 'Datum weg'],
    err_tag_dup: ['This ear tag number is already used.', 'Hierdie oormerknommer word al gebruik.'], err_self: ['An animal cannot be its own mother.', '’n Dier kan nie sy eie ma wees nie.'],
    animals_hint: ['Optional. The herd count under Farm stays separate and does not change when you add an animal here.', 'Opsioneel. Die kuddetelling onder Plaas bly apart en verander nie as jy hier ’n dier byvoeg nie.'],
    animals_empty: ['No animals yet. Add the ones you want to follow individually.', 'Nog geen diere nie. Voeg dié by wat jy een vir een wil volg.'],
    search_animal: ['Search by tag, name or breed', 'Soek op oormerk, naam of ras'], gone: ['Sold or died', 'Verkoop of gevrek'],
    age_m: ['{n} months', '{n} maande'], age_y: ['{n} years', '{n} jaar'], offspring: ['Offspring', 'Nageslag'], which_animal: ['Which animal', 'Watter dier'], one_animal: ['Specific animal (optional)', 'Spesifieke dier (opsioneel)'],

    /* Breeding */
    mated_on: ['Date mated', 'Datum gedek'], method: ['How', 'Hoe'], me_bull: ['Natural', 'Natuurlik'], me_ai: ['AI', 'KI'], sire: ['Sire', 'Vaar'], due_on: ['Expected birth', 'Verwagte geboorte'],
    due_hint: ['Leave empty and the app works it out from the usual gestation period.', 'Los dit oop en die app werk dit uit volgens die gewone dratyd.'],
    preg: ['Pregnant?', 'Dragtig?'], pr_unk: ['Not tested', 'Nie getoets'], pr_yes: ['Yes', 'Ja'], pr_no: ['No', 'Nee'], birth_on: ['Date born', 'Datum gebore'], birth_n: ['How many born alive', 'Hoeveel lewend gebore'], weaned_on: ['Date weaned', 'Datum gespeen'],
    err_birth: ['The date cannot be before the mating date.', 'Die datum kan nie voor die dekdatum wees nie.'], need_female: ['Add a female animal first, under Animals.', 'Voeg eers ’n vroulike dier by, onder Diere.'], need_animal: ['Add an animal first, under Animals.', 'Voeg eers ’n dier by, onder Diere.'],
    expecting: ['Expecting', 'Verwag'], breed_history: ['History', 'Geskiedenis'], born_alive: ['{n} born alive', '{n} lewend gebore'], not_preg: ['Not pregnant', 'Nie dragtig nie'],
    al_birth: ['Birth expected: {a}', 'Geboorte verwag: {a}'],

    /* Weights, milk */
    weight_kg: ['Weight (kg)', 'Gewig (kg)'], last_weight: ['Last weight', 'Laaste gewig'], gain: ['Gain per day', 'Toename per dag'], gain_total: ['Average since first', 'Gemiddeld sedert eerste'],
    milk_l: ['Litres of milk', 'Liter melk'], cows_milked: ['Cows milked', 'Koeie gemelk'], per_cow: ['Per cow per day', 'Per koei per dag'], per_day_avg: ['Average per day', 'Gemiddeld per dag'],

    /* Vaccination programme */
    plan_hint: ['Set it up once. The app reminds you every year in that month.', 'Stel dit een keer op. Die app herinner jou elke jaar in daardie maand.'], plan_month: ['Month', 'Maand'], plan_next: ['Next: {m}', 'Volgende: {m}'],
    al_plan: ['Vaccination programme: {p}', 'Entprogram: {p}'],

    /* Grazing */
    from_camp: ['From which camp', 'Uit watter kamp'], from_camp_hint: ['Fill this in so the app knows which camp is now resting.', 'Vul dit in sodat die app weet watter kamp nou rus.'],
    err_move: ['Choose the camp they went into, or the camp they came out of.', 'Kies die kamp waarheen hulle is, of die kamp waaruit hulle kom.'], err_move_same: ['The two camps are the same.', 'Die twee kampe is dieselfde.'],
    gr_never: ['No animals recorded here yet', 'Nog geen diere hier aangeteken nie'], gr_days_in: ['{n} animals, {d} days in', '{n} diere, {d} dae in'], gr_days_rest: ['{d} days rest', '{d} dae rus'],
    gr_hint: ['Based on the animal moves you record. Always fill in the camp they came out of.', 'Volgens die skuiwe wat jy aanteken. Vul altyd die kamp in waaruit hulle kom.'], move_animals: ['Move animals', 'Skuif diere'],

    /* Stores */
    item_name: ['What is it', 'Wat is dit'], item_cat: ['Kind', 'Soort'], ic_chem: ['Spray', 'Gif'], ic_fert: ['Fertiliser', 'Kunsmis'], ic_seed: ['Seed', 'Saad'], ic_med: ['Medicine', 'Medisyne'], ic_feed: ['Feed', 'Voer'], ic_other: ['Other', 'Ander'],
    item_unit: ['Counted in', 'Getel in'], iu_L: ['L', 'L'], iu_kg: ['kg', 'kg'], iu_ml: ['ml', 'ml'], iu_g: ['g', 'g'], iu_dose: ['doses', 'dosisse'], iu_bag: ['bags', 'sakke'], iu_unit: ['units', 'eenhede'],
    item_min: ['Warn me below', 'Waarsku my onder'], err_item_dup: ['This item is already in your stores.', 'Hierdie item is al in jou voorraad.'], im_in: ['Bought / received', 'Gekoop / ontvang'], im_out: ['Used / thrown away', 'Gebruik / weggegooi'], im_count: ['Counted', 'Getel'],
    im_count_hint: ['What is really there now. The app carries on from this number.', 'Wat nou werklik daar is. Die app gaan van hierdie getal af voort.'], im_hint: ['Spraying, fertilising, planting and treatments come off by themselves when you choose the item there.', 'Bespuiting, bemesting, aanplanting en behandelings trek self af as jy die item daar kies.'],
    qty: ['Quantity', 'Hoeveelheid'], expiry: ['Expiry date', 'Vervaldatum'], in_store: ['In store', 'In voorraad'], items_empty: ['No items yet. Add what you keep in the store.', 'Nog geen items nie. Voeg by wat jy in die stoor hou.'], 
    from_store: ['From your stores', 'Uit jou voorraad'], used_from_store: ['Taken out of the store', 'Uit die voorraad gehaal'], store_have: ['In store: {n}', 'In voorraad: {n}'], store_over: ['That is more than the {n} in store. You can still save. Check the quantity, or record the missing purchase.', 'Dit is meer as die {n} in voorraad. Jy kan nog stoor. Kontroleer die hoeveelheid, of teken die ontbrekende aankoop aan.'],
    al_low: ['Running low: {i}', 'Min voorraad: {i}'], al_expiry: ['Expires soon: {i}', 'Verval binnekort: {i}'], al_expired: ['Expired: {i}', 'Reeds verval: {i}'], store_log: ['In and out', 'In en uit'], planted_l: ['Planting', 'Aanplanting'],
    cost_hint: ['Only for your information. Record the expense under Financial.', 'Net vir jou inligting. Teken die uitgawe onder Finansies aan.'],

    /* Field work extras */
    target: ['Pest, disease or weed', 'Plaag, siekte of onkruid'], operator: ['Who sprayed', 'Wie het gespuit'], wind: ['Wind (km/h)', 'Wind (km/h)'], temp: ['Temperature (°C)', 'Temperatuur (°C)'], sky: ['Weather', 'Weer'], sky_ph: ['e.g. clear, overcast', 'bv. helder, bewolk'],
    grade: ['Grade', 'Graad'], grade_ph: ['e.g. export, class 1, juice', 'bv. uitvoer, klas 1, sap'], packhouse: ['Packhouse / buyer', 'Pakhuis / koper'], harvest_years: ['Harvest per year', 'Oes per jaar'],
    spray_pdf: ['Spray record (PDF)', 'Spuitverslag (PDF)'], spray_title: ['Spray record', 'Spuitverslag'], spray_sign: ['Signature: ______________________     Date: ________________', 'Handtekening: ______________________     Datum: ________________'],

    /* Tests */
    test_kind: ['Kind of test', 'Soort ontleding'], tk_soil: ['Soil', 'Grond'], tk_leaf: ['Leaf', 'Blaar'], tk_water: ['Water', 'Water'], lab: ['Laboratory', 'Laboratorium'], t_ph: ['pH', 'pH'], t_n: ['Nitrogen (N)', 'Stikstof (N)'], t_p: ['Phosphorus (P)', 'Fosfor (P)'], t_k: ['Potassium (K)', 'Kalium (K)'],
    test_notes_ph: ['Other values and the advice you got', 'Ander waardes en die raad wat jy gekry het'], report_photo: ['Photo of the report', 'Foto van die verslag'], need_land: ['Add a land or camp first, under Farm.', 'Voeg eers ’n land of kamp by, onder Plaas.'],

    /* Map */
    corners: ['Corners for the map (optional)', 'Hoekpunte vir die kaart (opsioneel)'],
    corners_hint: ['One corner per line: latitude, longitude. Walk or drive to each corner in order and tap the button, or copy the numbers from Google Maps.', 'Een hoek per reël: breedtegraad, lengtegraad. Stap of ry in volgorde na elke hoek en tik die knoppie, of kopieer die getalle uit Google Maps.'],
    add_corner: ['Add where I am now', 'Voeg by waar ek nou is'], corners_area: ['{n} corners, about {ha} ha', '{n} hoeke, ongeveer {ha} ha'], err_corners: ['Use at least 3 corners, each on its own line, like: -33.92110, 18.42410', 'Gebruik minstens 3 hoeke, elk op sy eie reël, soos: -33.92110, 18.42410'],
    err_gps: ['Could not get your position. Check that location is allowed.', 'Kon nie jou posisie kry nie. Kyk of ligging toegelaat word.'], gps_ok: ['Corner added (accurate to about {m} m).', 'Hoek bygevoeg (akkuraat tot omtrent {m} m).'], gps_wait: ['Getting your position…', 'Kry jou posisie…'],
    map_empty: ['No land has corners yet. Open a land, tap Edit and add its corners.', 'Nog geen land het hoekpunte nie. Maak ’n land oop, tik Wysig en voeg die hoeke by.'], map_hint: ['Tap a land to open it. The sizes are estimates.', 'Tik op ’n land om dit oop te maak. Die groottes is skattings.'], map_missing: ['Without corners', 'Sonder hoekpunte'],

    /* Debts, invoices */
    owed_me: ['Owed to me', 'Skuld my'], i_owe: ['I owe', 'Ek skuld'], new_owed_me: ['Someone owes me', 'Iemand skuld my'], new_i_owe: ['I owe someone', 'Ek skuld iemand'], new_invoice: ['Make an invoice', 'Maak ’n faktuur'], bill_dir: ['Who owes', 'Wie skuld'],
    bill_party: ['Name', 'Naam'], due_by: ['Pay by', 'Betaal voor'], paid_so_far: ['{r} paid', '{r} betaal'], rec_payment: ['Payment', 'Betaling'], settled: ['Settled', 'Afgehandel'], overdue_on: ['Overdue since {d}', 'Agterstallig sedert {d}'], due_l: ['Pay by {d}', 'Betaal voor {d}'],
    debts_hint: ['An account only counts as income or an expense once you record the payment.', '’n Rekening tel eers as inkomste of uitgawe wanneer jy die betaling aanteken.'], debts_empty: ['Nothing outstanding.', 'Niks uitstaande nie.'],
    err_paid_more: ['{r} has already been paid. The amount cannot be less than that.', '{r} is reeds betaal. Die bedrag kan nie minder wees nie.'], pay_for: ['Payment for an account: {p}', 'Betaling vir ’n rekening: {p}'],
    al_bill: ['Accounts due: {n}', 'Rekeninge betaalbaar: {n}'], al_bill_sub: ['See Financial → Who owes whom', 'Sien Finansies → Wie skuld wie'],
    inv_no: ['Invoice number', 'Faktuurnommer'], err_inv_dup: ['This invoice number is already used.', 'Hierdie faktuurnommer word al gebruik.'], customer: ['Customer', 'Kliënt'], address: ['Address', 'Adres'], cust_vat: ['Customer’s VAT number', 'Kliënt se BTW-nommer'],
    lines: ['What you are charging for', 'Waarvoor jy vra'], line_desc: ['Description', 'Beskrywing'], line_qty: ['Qty', 'Aantal'], line_price: ['Price each', 'Prys elk'], line_price_ex: ['Price each, excl. VAT', 'Prys elk, uitgesl. BTW'], add_line: ['Add a line', 'Voeg ’n reël by'], err_lines: ['Every line needs a description, a quantity and a price.', 'Elke reël het ’n beskrywing, aantal en prys nodig.'],
    subtotal: ['Subtotal', 'Subtotaal'], vat_at: ['VAT at {r}%', 'BTW teen {r}%'], tax_invoice: ['Tax invoice', 'Belastingfaktuur'], invoice_to: ['To', 'Aan'], pay_to: ['Pay to', 'Betaal aan'],

    /* Budget, profit */
    budget_hint: ['Type what you expect for the whole financial year. The app compares it with what you record.', 'Tik wat jy vir die hele finansiële jaar verwag. Die app vergelyk dit met wat jy aanteken.'], budgeted: ['Budget', 'Begroot'], actual: ['Actual', 'Werklik'], budget_fuel: ['Fuel', 'Brandstof'], prev_year: ['Previous year', 'Vorige jaar'], next_year: ['Next year', 'Volgende jaar'],
    profit_hint: ['Income and expenses you linked to each land. Diesel is worked out from the fuel log and your average price per litre.', 'Inkomste en uitgawes wat jy aan elke land gekoppel het. Diesel word uit die brandstoflog en jou gemiddelde prys per liter bereken.'],
    profit: ['Profit', 'Wins'], profit_ha: ['Profit per ha', 'Wins per ha'], diesel_est: ['Diesel (estimate)', 'Diesel (skatting)'], yield_ha: ['Yield per ha', 'Opbrengs per ha'], not_linked: ['Not linked to a land', 'Nie aan ’n land gekoppel nie'],

    /* Staff */
    leave_kind: ['Kind of leave', 'Soort verlof'], lv_annual: ['Annual', 'Jaarliks'], lv_sick: ['Sick', 'Siek'], lv_family: ['Family', 'Familie'], lv_unpaid: ['Unpaid', 'Onbetaald'], leave_from: ['First day', 'Eerste dag'], leave_to: ['Last day', 'Laaste dag'], leave_days: ['Working days', 'Werksdae'],
    leave_year: ['Annual leave days per year', 'Jaarlikse verlofdae per jaar'], leave_left: ['{n} of {m} annual days left this year', '{n} van {m} jaarlikse dae oor vanjaar'], leave_taken: ['{n} annual days taken this year', '{n} jaarlikse dae geneem vanjaar'], err_leave: ['The last day cannot be before the first day.', 'Die laaste dag kan nie voor die eerste dag wees nie.'],
    worker: ['Worker', 'Werker'], pay_from: ['Period from', 'Tydperk van'], pay_till: ['Period to', 'Tydperk tot'], days_worked: ['Days worked', 'Dae gewerk'], gross: ['Wages', 'Loon'], extra: ['Extra (bonus, overtime)', 'Ekstra (bonus, oortyd)'], uif: ['UIF deducted', 'WVF afgetrek'], ded: ['Other deductions', 'Ander aftrekkings'], ded_what: ['What the other deductions are for', 'Waarvoor die ander aftrekkings is'],
    fill_days: ['Fill in from recorded work days', 'Vul in uit aangetekende werkdae'], net_pay: ['Net pay', 'Netto betaal'], payslip_hint: ['A payslip does not record an expense. Pay the worker under Day workers or Financial.', '’n Betaalstrokie teken nie ’n uitgawe aan nie. Betaal die werker onder Dagwerkers of Finansies.'], err_net: ['The deductions are more than the pay.', 'Die aftrekkings is meer as die betaling.'],
    signed: ['Received by: ______________________     Date: ________________', 'Ontvang deur: ______________________     Datum: ________________'], need_worker: ['Add a worker first.', 'Voeg eers ’n werker by.'],

    /* Tasks */
    task_what: ['What must be done', 'Wat moet gedoen word'], task_who: ['Who', 'Wie'], task_due: ['By when', 'Teen wanneer'], task_rep: ['Repeat', 'Herhaal'], tr_none: ['No', 'Nee'], tr_week: ['Weekly', 'Weekliks'], tr_month: ['Monthly', 'Maandeliks'], tr_year: ['Yearly', 'Jaarliks'], tasks_open: ['To do', 'Moet gedoen word'], tasks_empty: ['Nothing to do. Well done!', 'Niks om te doen nie. Mooi so!'], task_tick: ['Mark as done', 'Merk as klaar'],
    al_tasks: ['Tasks due: {n}', 'Take wat wag: {n}'],

    /* Machines */
    meter_unit: ['Meter counts', 'Meter tel'], mu_h: ['Hours', 'Ure'], mu_km: ['Kilometres', 'Kilometers'], next_meter: ['Next service at (hours or km)', 'Volgende diens by (ure of km)'], meter_now: ['Meter now', 'Meter nou'], al_meter: ['Service due: {m}', 'Diens nodig: {m}'], al_meter_sub: ['Meter {n}, service at {x}', 'Meter {n}, diens by {x}'],
    fuel_total: ['Total fuel poured in', 'Totale brandstof ingegooi'], cons_show: ['Show fuel use per hour, km and hectare', 'Wys brandstofverbruik per uur, km en hektaar'], cons_hint: ['Fill in the meter reading (and hectares) every time you pour in fuel.', 'Vul die meterlesing (en hektaar) in elke keer as jy brandstof ingooi.'], cons_h: ['Litres per hour', 'Liter per uur'], cons_km: ['Litres per 100 km', 'Liter per 100 km'], cons_ha: ['Litres per hectare', 'Liter per hektaar'], fuse_ha: ['Hectares done with this fuel', 'Hektaar gedoen met hierdie brandstof'],

    /* PIN */
    pin: ['PIN lock', 'PIN-slot'], pin_off: ['No PIN is set.', 'Geen PIN is gestel nie.'], pin_on: ['A PIN is set.', '’n PIN is gestel.'], pin_scope: ['What to lock', 'Wat om te sluit'], ps_money: ['Only money', 'Net geld'], ps_all: ['Whole app', 'Hele app'], pin_new: ['New PIN (4 to 8 digits)', 'Nuwe PIN (4 tot 8 syfers)'], pin_set: ['Set PIN', 'Stel PIN'], pin_remove: ['Remove PIN', 'Verwyder PIN'], pin_enter: ['Enter your PIN', 'Tik jou PIN'], pin_open: ['Open', 'Maak oop'],
    pin_wrong: ['Wrong PIN.', 'Verkeerde PIN.'], pin_wait: ['Too many tries. Wait {n} seconds.', 'Te veel pogings. Wag {n} sekondes.'], err_pin: ['Use 4 to 8 digits.', 'Gebruik 4 tot 8 syfers.'], pin_hint: ['This keeps other people who use your phone out of the app. It does not encrypt the data, and a backup file is not locked. If you forget the PIN, you must erase the app and restore a backup.', 'Dit hou ander mense wat jou foon gebruik uit die app. Dit enkripteer nie die data nie, en ’n rugsteunlêer is nie gesluit nie. As jy die PIN vergeet, moet jy die app skoonmaak en ’n rugsteun herstel.'],
    pin_forgot: ['Forgot the PIN?', 'PIN vergeet?'], pin_forgot_sub: ['Nobody can look it up. You can erase everything in the app, all farms included, and restore a backup.', 'Niemand kan dit opsoek nie. Jy kan alles in die app uitvee, ook al die plase, en ’n rugsteun herstel.'], pin_erase: ['Erase everything and start over', 'Vee alles uit en begin oor'], pin_erase2: ['Tap again: EVERYTHING will be erased', 'Tik weer: ALLES word uitgevee'], pin_first: ['Open Financial with your PIN first.', 'Maak eers Finansies met jou PIN oop.'], pin_saved: ['PIN set.', 'PIN gestel.'], pin_gone: ['PIN removed.', 'PIN verwyder.'], lock_now: ['Lock now', 'Sluit nou'],

    /* Farms, sample */
    farms: ['Farms', 'Plase'], farms_hint: ['Each farm has its own records, reports and backup.', 'Elke plaas het sy eie rekords, verslae en rugsteun.'], farm_add: ['Add another farm', 'Voeg nog ’n plaas by'], farm_open: ['Open', 'Maak oop'], farm_cur: ['Open now', 'Nou oop'], farm_noname: ['Unnamed farm', 'Plaas sonder naam'], demo_try: ['Look at a sample farm first', 'Kyk eers na ’n voorbeeldplaas'], demo_note: ['This is a sample farm. Nothing here is real. Try anything.', 'Dit is ’n voorbeeldplaas. Niks hier is eg nie. Probeer enigiets.'], demo_end: ['Remove sample farm', 'Verwyder voorbeeldplaas'],
    farm_wipe_sub: ['Erases only this farm’s records. Your other farms stay.', 'Vee net hierdie plaas se rekords uit. Jou ander plase bly.'],

    /* Data safety */
    undo_restore: ['Undo the last restore', 'Ontdoen die laaste herstel'], undo_sub: ['The records from before the restore of {d} are kept here. Undoing replaces what is in the app now.', 'Die rekords van voor die herstel van {d} word hier gehou. Ontdoen vervang wat nou in die app is.'], undo_again: ['Tap again to undo', 'Tik weer om te ontdoen'], undone: ['Restore undone.', 'Herstel ontdoen.'], undo_fail: ['Could not keep a safety copy, so nothing was replaced.', 'Kon nie ’n veiligheidskopie hou nie, so niks is vervang nie.'],
    restore_newer: ['This backup was made by a newer version of the app. Update the app first.', 'Hierdie rugsteun is met ’n nuwer weergawe van die app gemaak. Werk eers die app by.'], restore_badn: ['{n} damaged records in the file will be left out.', '{n} beskadigde rekords in die lêer word uitgelaat.'],
    store_ok: ['This device has agreed to keep the app’s data.', 'Hierdie toestel het ingestem om die app se data te hou.'], store_risk: ['This browser may clear the app’s data when space is short or the app is not used for a while. Install the app on your home screen and save backups.', 'Hierdie blaaier kan die app se data uitvee as daar min plek is of die app lank nie gebruik word nie. Installeer die app op jou tuisskerm en stoor rugsteune.'],
    store_ls: ['The normal storage is not available here. Photos do not work and space is limited. Save backups often.', 'Die gewone berging is nie hier beskikbaar nie. Foto’s werk nie en plek is beperk. Stoor gereeld rugsteune.'],
    crash_t: ['Something went wrong', 'Iets het verkeerd geloop'], crash_sub: ['Your records have not been erased. Save a copy first, then open the app again.', 'Jou rekords is nie uitgevee nie. Stoor eers ’n kopie en maak dan die app weer oop.'], crash_load: ['The app could not open its records. They may still be on this device. Close other FarmLedger windows and try again.', 'Die app kon nie sy rekords oopmaak nie. Hulle is dalk nog op hierdie toestel. Maak ander FarmLedger-vensters toe en probeer weer.'], crash_copy: ['Save a copy', 'Stoor ’n kopie'], crash_again: ['Try again', 'Probeer weer'],
    err_wd_money: ['This wage belongs to a work day. Change it under Day workers.', 'Hierdie loon hoort by ’n werkdag. Verander dit onder Dagwerkers.'], err_wd_bulk: ['Some of these days were paid together in one payment. Delete that payment under Financial first.', 'Van hierdie dae is saam in een betaling betaal. Vee eers daardie betaling onder Finansies uit.'],

    /* Accountant, invoice settings */
    acc_pack: ['Package for the accountant', 'Pakket vir die boekhouer'], acc_sub: ['One zip file with the Excel file, the PDF report, your invoices and all the slip photos of this period.', 'Een zip-lêer met die Excel-lêer, die PDF-verslag, jou fakture en al die strokiefoto’s van hierdie tydperk.'], acc_busy: ['Building the package…', 'Bou die pakket…'], acc_slips: ['Slips', 'Strokies'], acc_invoices: ['Invoices', 'Fakture'],
    inv_settings: ['Invoice details', 'Faktuurbesonderhede'], inv_settings_sub: ['Printed on your invoices and payslips.', 'Word op jou fakture en betaalstrokies gedruk.'], my_address: ['Farm address and phone', 'Plaas se adres en telefoon'], my_bank: ['Bank details for payment', 'Bankbesonderhede vir betaling'],

    /* Help */
    h1: ['Where do I start?', 'Waar begin ek?'], h1t: ['1. Under Farm, add your camps and lands.\n2. Under Farm, record how many animals you have.\n3. Record every slip under Financial, and fuel under Fuel.\n4. Save a backup once a month under Settings.', '1. Voeg jou kampe en lande onder Plaas by.\n2. Teken onder Plaas aan hoeveel diere jy het.\n3. Teken elke strokie onder Finansies aan, en brandstof onder Brandstof.\n4. Stoor een keer per maand ’n rugsteun onder Instellings.'],
    h2: ['Where is my data?', 'Waar is my data?'], h2t: ['Only on this phone or computer. It is gone if the device is lost. A backup file that you keep somewhere else is the only way to get it back.', 'Net op hierdie foon of rekenaar. Dit is weg as die toestel wegraak. ’n Rugsteunlêer wat jy elders bêre, is die enigste manier om dit terug te kry.'],
    h3: ['How do the stores work?', 'Hoe werk die voorraad?'], h3t: ['Add an item and record what you buy. When you spray, fertilise, plant or treat animals, choose the item there. The app takes it off and warns you when it runs low or expires.', 'Voeg ’n item by en teken aan wat jy koop. As jy spuit, bemes, plant of diere behandel, kies jy die item daar. Die app trek dit af en waarsku jou as dit min raak of verval.'],
    h4: ['How do I see the profit of a land?', 'Hoe sien ek ’n land se wins?'], h4t: ['Choose the land every time you record income or an expense. Then open Financial → Profit per land.', 'Kies die land elke keer as jy inkomste of ’n uitgawe aanteken. Maak dan Finansies → Wins per land oop.'],
    h5: ['An account or a payment?', '’n Rekening of ’n betaling?'], h5t: ['Use “Who owes whom” for money that still has to be paid. When it is paid, tap Payment there. Only then does it count in your reports.', 'Gebruik “Wie skuld wie” vir geld wat nog betaal moet word. As dit betaal is, tik jy daar op Betaling. Eers dan tel dit in jou verslae.'],
    h6: ['What do I give my accountant?', 'Wat gee ek vir my boekhouer?'], h6t: ['Open Reports, choose the tax year and tap “Package for the accountant”.', 'Maak Verslae oop, kies die belastingjaar en tik “Pakket vir die boekhouer”.']
  };
  Object.keys(W).forEach(function (k) { window.FL_I18N.en[k] = W[k][0]; window.FL_I18N.af[k] = W[k][1]; });
})();
