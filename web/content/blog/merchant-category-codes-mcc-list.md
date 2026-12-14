---
title: "Merchant Category Codes (MCC): Ranges and Full Code List"
description: "MCC list for payment testing: the ISO 18245 ranges and 348 merchant category codes with descriptions, from 5411 grocery and 5812 restaurants to 6011 ATM and 7995 gambling, as carried in ISO 8583 field 18."
date: "2026-12-14"
tags: [MCC, merchant category code, ISO 18245, field 18, reference]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "13 min read"
---

A **merchant category code (MCC)** is the four-digit number, defined in ISO 18245 and assigned by the card schemes, that classifies what a merchant sells: `5411` is a grocery store, `5812` a restaurant, `6011` an ATM cash withdrawal, `4814` a telecom bill. In ISO 8583 it travels in data element 18 (merchant type), and issuers use it for everything from interchange rates and rewards to blocking categories such as gambling (`7995`) on a given card. This page lists the ranges and the 348 codes you meet in payment testing, grouped as the schemes group them.

The ranges are fixed: `0001` to `1499` agriculture, `1500` to `2999` contracted services, `3000` to `3299` airlines (one code per carrier), `3300` to `3499` car rental (one per company), `3500` to `3999` lodging (one per chain), `4000` to `4799` transport, `4800` to `4999` utilities, `5000` to `5599` retail, `5600` to `5699` clothing, `5700` to `7299` miscellaneous stores and personal services, `7300` to `7999` business, repair, entertainment and recreation, `8000` to `8999` professional services and membership organisations, `9000` to `9999` government. Visa, Mastercard, Amex and Discover each publish the full assignment list (about a thousand codes) in their merchant data standards; the codes below are the subset that appears in authorization traffic every day, with the scheme-level wording.

## Merchant category codes by range

### Agricultural services (0001 to 1499)

| MCC | Description |
|---|---|
| `0742` | Veterinary services |
| `0763` | Agricultural cooperatives |
| `0780` | Landscaping and horticultural services |

### Contracted services (1500 to 2999)

| MCC | Description |
|---|---|
| `1520` | General contractors, residential and commercial |
| `1711` | Heating, plumbing and air-conditioning contractors |
| `1731` | Electrical contractors |
| `1740` | Masonry, stonework, tile setting, plastering and insulation |
| `1750` | Carpentry contractors |
| `1761` | Roofing, siding and sheet metal work |
| `1771` | Concrete work contractors |
| `1799` | Special trade contractors, not elsewhere classified |
| `2741` | Miscellaneous publishing and printing |
| `2791` | Typesetting, plate making and related services |
| `2842` | Specialty cleaning, polishing and sanitation preparations |

### Airlines (3000 to 3299)

| MCC | Description |
|---|---|
| `3000` | United Airlines |
| `3001` | American Airlines |
| `3005` | British Airways |
| `3006` | Japan Airlines |
| `3007` | Air France |
| `3008` | Lufthansa |
| `3009` | Air Canada |
| `3010` | KLM |
| `3012` | Qantas |
| `3026` | Emirates |
| `3047` | Turkish Airlines |
| `3048` | Royal Air Maroc |
| `3050` | Thai Airways |
| `3051` | Singapore Airlines |
| `3058` | Delta Air Lines |
| `3061` | Air India |
| `3075` | Singapore Airlines |
| `3077` | Thai Airways |
| `3100` | Malaysia Airlines |
| `3136` | Qatar Airways |
| `3174` | JetBlue |
| `3180` | Westjet |
| `3246` | Ryanair |
| `3256` | Alaska Airlines |
| `3298` | Air Asia |
| `3299` | Other airlines (codes 3000 to 3299 are assigned per carrier) |

### Car rental (3300 to 3499)

| MCC | Description |
|---|---|
| `3351` | Affiliated Auto Rental |
| `3357` | Hertz |
| `3366` | Budget Rent-A-Car |
| `3381` | Europcar |
| `3387` | Alamo Rent-A-Car |
| `3389` | Avis |
| `3390` | Dollar Rent-A-Car |
| `3393` | National Car Rental |
| `3395` | Thrifty Car Rental |
| `3405` | Enterprise Rent-A-Car |
| `3420` | Sixt |
| `3499` | Other car rental agencies (codes 3300 to 3499 are assigned per company) |

### Lodging (3500 to 3999)

| MCC | Description |
|---|---|
| `3501` | Holiday Inn |
| `3502` | Best Western |
| `3503` | Sheraton |
| `3504` | Hilton |
| `3509` | Marriott |
| `3513` | Inter-Continental |
| `3520` | Four Seasons |
| `3535` | Hilton International |
| `3543` | Hyatt Regency |
| `3612` | Novotel |
| `3637` | Ibis |
| `3640` | Hyatt |
| `3690` | Courtyard by Marriott |
| `3700` | Residence Inn |
| `3750` | Crowne Plaza |
| `3999` | Other lodging (codes 3500 to 3999 are assigned per chain) |

### Transportation (4000 to 4799)

| MCC | Description |
|---|---|
| `4011` | Railroads, freight |
| `4111` | Local and suburban commuter passenger transportation, including ferries |
| `4112` | Passenger railways |
| `4119` | Ambulance services |
| `4121` | Taxicabs and limousines |
| `4131` | Bus lines |
| `4214` | Motor freight carriers, trucking, moving and storage |
| `4215` | Courier services, air and ground, freight forwarders |
| `4225` | Public warehousing and storage |
| `4411` | Steamship and cruise lines |
| `4457` | Boat rentals and leasing |
| `4468` | Marinas, marine service and supplies |
| `4511` | Airlines and air carriers, not elsewhere classified |
| `4582` | Airports, flying fields and terminals |
| `4722` | Travel agencies and tour operators |
| `4784` | Tolls and bridge fees |
| `4789` | Transportation services, not elsewhere classified |

### Utilities (4800 to 4999)

| MCC | Description |
|---|---|
| `4812` | Telecommunication equipment and telephone sales |
| `4814` | Telecommunication services, including local and long-distance calls, fax, and prepaid phone cards |
| `4816` | Computer network and information services |
| `4821` | Telegraph services |
| `4829` | Money transfer (wire transfer, money orders) |
| `4899` | Cable, satellite and other pay television and radio services |
| `4900` | Utilities: electric, gas, water and sanitary |

### Retail outlets (5000 to 5599)

| MCC | Description |
|---|---|
| `5013` | Motor vehicle supplies and new parts |
| `5021` | Office and commercial furniture |
| `5039` | Construction materials, not elsewhere classified |
| `5044` | Photographic, photocopy, microfilm equipment and supplies |
| `5045` | Computers, computer peripheral equipment and software |
| `5046` | Commercial equipment, not elsewhere classified |
| `5047` | Medical, dental, ophthalmic and hospital equipment and supplies |
| `5051` | Metal service centres and offices |
| `5065` | Electrical parts and equipment |
| `5072` | Hardware equipment and supplies |
| `5074` | Plumbing and heating equipment and supplies |
| `5085` | Industrial supplies, not elsewhere classified |
| `5094` | Precious stones and metals, watches and jewellery |
| `5099` | Durable goods, not elsewhere classified |
| `5111` | Stationery, office supplies, printing and writing paper |
| `5122` | Drugs, drug proprietaries and druggist sundries |
| `5131` | Piece goods, notions and other dry goods |
| `5137` | Men's, women's and children's uniforms and commercial clothing |
| `5139` | Commercial footwear |
| `5169` | Chemicals and allied products, not elsewhere classified |
| `5172` | Petroleum and petroleum products |
| `5192` | Books, periodicals and newspapers |
| `5193` | Florists' supplies, nursery stock and flowers |
| `5198` | Paints, varnishes and supplies |
| `5199` | Non-durable goods, not elsewhere classified |
| `5200` | Home supply warehouse stores |
| `5211` | Lumber and building materials stores |
| `5231` | Glass, paint and wallpaper stores |
| `5251` | Hardware stores |
| `5261` | Nurseries, lawn and garden supply stores |
| `5271` | Mobile home dealers |
| `5300` | Wholesale clubs |
| `5309` | Duty-free stores |
| `5310` | Discount stores |
| `5311` | Department stores |
| `5331` | Variety stores |
| `5399` | Miscellaneous general merchandise |
| `5411` | Grocery stores and supermarkets |
| `5422` | Freezer and locker meat provisioners |
| `5441` | Candy, nut and confectionery stores |
| `5451` | Dairy products stores |
| `5462` | Bakeries |
| `5499` | Miscellaneous food stores: convenience stores, markets, specialty stores |
| `5511` | Car and truck dealers (new and used): sales, service, repairs, parts and leasing |
| `5521` | Car and truck dealers (used only) |
| `5531` | Auto and home supply stores |
| `5532` | Automotive tyre stores |
| `5533` | Automotive parts and accessories stores |
| `5541` | Service stations (with or without ancillary services) |
| `5542` | Automated fuel dispensers |
| `5551` | Boat dealers |
| `5561` | Camper, recreational and utility trailer dealers |
| `5571` | Motorcycle shops and dealers |
| `5592` | Motor home dealers |
| `5598` | Snowmobile dealers |
| `5599` | Miscellaneous automotive, aircraft and farm equipment dealers |

### Clothing stores (5600 to 5699)

| MCC | Description |
|---|---|
| `5611` | Men's and boys' clothing and accessories stores |
| `5621` | Women's ready-to-wear stores |
| `5631` | Women's accessory and specialty shops |
| `5641` | Children's and infants' wear stores |
| `5651` | Family clothing stores |
| `5655` | Sports and riding apparel stores |
| `5661` | Shoe stores |
| `5681` | Furriers and fur shops |
| `5691` | Men's and women's clothing stores |
| `5697` | Tailors, seamstresses, mending and alterations |
| `5698` | Wig and toupee stores |
| `5699` | Miscellaneous apparel and accessory shops |

### Miscellaneous stores (5700 to 7299)

| MCC | Description |
|---|---|
| `5712` | Furniture, home furnishings and equipment stores, except appliances |
| `5713` | Floor covering stores |
| `5714` | Drapery, window covering and upholstery stores |
| `5718` | Fireplace, fireplace screens and accessories stores |
| `5719` | Miscellaneous home furnishing specialty stores |
| `5722` | Household appliance stores |
| `5732` | Electronics stores |
| `5733` | Music stores: musical instruments, pianos and sheet music |
| `5734` | Computer software stores |
| `5735` | Record stores |
| `5811` | Caterers |
| `5812` | Eating places and restaurants |
| `5813` | Drinking places (alcoholic beverages): bars, taverns, nightclubs, lounges and discotheques |
| `5814` | Fast food restaurants |
| `5815` | Digital goods: media, books, movies, music |
| `5816` | Digital goods: games |
| `5817` | Digital goods: applications (excludes games) |
| `5818` | Digital goods: large digital goods merchant |
| `5912` | Drug stores and pharmacies |
| `5921` | Package stores: beer, wine and liquor |
| `5931` | Used merchandise and second-hand stores |
| `5932` | Antique shops: sales, repairs and restoration services |
| `5933` | Pawn shops |
| `5935` | Wrecking and salvage yards |
| `5937` | Antique reproductions |
| `5940` | Bicycle shops: sales and service |
| `5941` | Sporting goods stores |
| `5942` | Book stores |
| `5943` | Stationery stores, office and school supply stores |
| `5944` | Jewellery stores, watches, clocks and silverware stores |
| `5945` | Hobby, toy and game shops |
| `5946` | Camera and photographic supply stores |
| `5947` | Gift, card, novelty and souvenir shops |
| `5948` | Luggage and leather goods stores |
| `5949` | Sewing, needlework, fabric and piece goods stores |
| `5950` | Glassware and crystal stores |
| `5960` | Direct marketing: insurance services |
| `5962` | Direct marketing: travel-related arrangement services |
| `5963` | Door-to-door sales |
| `5964` | Direct marketing: catalogue merchant |
| `5965` | Direct marketing: combination catalogue and retail merchant |
| `5966` | Direct marketing: outbound telemarketing merchant |
| `5967` | Direct marketing: inbound telemarketing merchant |
| `5968` | Direct marketing: continuity/subscription merchant |
| `5969` | Direct marketing: other direct marketers, not elsewhere classified |
| `5970` | Artist's supply and craft shops |
| `5971` | Art dealers and galleries |
| `5972` | Stamp and coin stores |
| `5973` | Religious goods stores |
| `5975` | Hearing aids: sales, service and supply |
| `5976` | Orthopaedic goods and prosthetic devices |
| `5977` | Cosmetic stores |
| `5978` | Typewriter stores: sales, service and rentals |
| `5983` | Fuel dealers: fuel oil, wood, coal and liquefied petroleum |
| `5992` | Florists |
| `5993` | Cigar stores and stands |
| `5994` | News dealers and newsstands |
| `5995` | Pet shops, pet food and supplies |
| `5996` | Swimming pools: sales and service |
| `5997` | Electric razor stores |
| `5998` | Tent and awning shops |
| `5999` | Miscellaneous and specialty retail stores |
| `6010` | Financial institutions: manual cash disbursements |
| `6011` | Financial institutions: automated cash disbursements (ATM) |
| `6012` | Financial institutions: merchandise and services |
| `6051` | Non-financial institutions: foreign currency, money orders (not wire transfer), scrip and travellers' cheques |
| `6211` | Security brokers and dealers |
| `6300` | Insurance sales, underwriting and premiums |
| `6513` | Real estate agents and managers: rentals |
| `6529` | Remote stored value load: member financial institution |
| `6530` | Remote stored value load: merchant |
| `6532` | Payment transaction: member financial institution |
| `6533` | Payment transaction: merchant |
| `6536` | MoneySend intracountry |
| `6537` | MoneySend intercountry |
| `6538` | MoneySend funding |
| `6540` | Non-financial institutions: stored value card purchase or load |
| `7011` | Lodging: hotels, motels and resorts (not elsewhere classified) |
| `7012` | Timeshares |
| `7032` | Sporting and recreational camps |
| `7033` | Trailer parks and campgrounds |
| `7210` | Laundry, cleaning and garment services |
| `7211` | Laundries: family and commercial |
| `7216` | Dry cleaners |
| `7217` | Carpet and upholstery cleaning |
| `7221` | Photographic studios |
| `7230` | Beauty and barber shops |
| `7251` | Shoe repair shops, shoe shine parlours and hat cleaning shops |
| `7261` | Funeral services and crematories |
| `7273` | Dating and escort services |
| `7276` | Tax preparation services |
| `7277` | Counselling services: debt, marriage and personal |
| `7278` | Buying and shopping services and clubs |
| `7296` | Clothing rental: costumes, uniforms and formal wear |
| `7297` | Massage parlours |
| `7298` | Health and beauty spas |
| `7299` | Miscellaneous personal services, not elsewhere classified |

### Business services (7300 to 7999)

| MCC | Description |
|---|---|
| `7311` | Advertising services |
| `7321` | Consumer credit reporting agencies |
| `7333` | Commercial photography, art and graphics |
| `7338` | Quick copy, reproduction and blueprinting services |
| `7339` | Stenographic and secretarial support services |
| `7342` | Exterminating and disinfecting services |
| `7349` | Cleaning, maintenance and janitorial services |
| `7361` | Employment agencies and temporary help services |
| `7372` | Computer programming, data processing and integrated systems design services |
| `7375` | Information retrieval services |
| `7379` | Computer maintenance, repair and services, not elsewhere classified |
| `7392` | Management, consulting and public relations services |
| `7393` | Detective agencies, protective services and security services, including armoured cars and guard dogs |
| `7394` | Equipment, tool, furniture and appliance rental and leasing |
| `7395` | Photofinishing laboratories and photo developing |
| `7399` | Business services, not elsewhere classified |
| `7511` | Truck stops |
| `7512` | Automobile rental agency |
| `7513` | Truck and utility trailer rentals |
| `7519` | Motor home and recreational vehicle rentals |
| `7523` | Parking lots and garages |
| `7531` | Automotive body repair shops |
| `7534` | Tyre retreading and repair shops |
| `7535` | Automotive paint shops |
| `7538` | Automotive service shops (non-dealer) |
| `7542` | Car washes |
| `7549` | Towing services |
| `7622` | Electronics repair shops |
| `7623` | Air conditioning, refrigeration repair shops |
| `7629` | Electrical and small appliance repair shops |
| `7631` | Watch, clock and jewellery repair |
| `7641` | Furniture: reupholstery, repair and refinishing |
| `7692` | Welding services |
| `7699` | Miscellaneous repair shops and related services |
| `7800` | Government-owned lotteries (US region only) |
| `7801` | Government-licensed online casinos (online gambling, US region only) |
| `7802` | Government-licensed horse and dog racing (US region only) |
| `7829` | Motion picture and video tape production and distribution |
| `7832` | Motion picture theatres |
| `7841` | Video tape rental stores |
| `7911` | Dance halls, studios and schools |
| `7922` | Theatrical producers (except motion pictures) and ticket agencies |
| `7929` | Bands, orchestras and miscellaneous entertainers, not elsewhere classified |
| `7932` | Billiard and pool establishments |
| `7933` | Bowling alleys |
| `7941` | Commercial sports, professional sports clubs, athletic fields and sports promoters |
| `7991` | Tourist attractions and exhibits |
| `7992` | Public golf courses |
| `7993` | Video amusement game supplies |
| `7994` | Video game arcades and establishments |
| `7995` | Betting, including lottery tickets, casino gaming chips, off-track betting and wagers at race tracks |
| `7996` | Amusement parks, circuses, carnivals and fortune tellers |
| `7997` | Membership clubs (sports, recreation, athletic), country clubs and private golf courses |
| `7998` | Aquariums, seaquariums and dolphinariums |
| `7999` | Recreation services, not elsewhere classified |

### Professional services and membership organisations (8000 to 8999)

| MCC | Description |
|---|---|
| `8011` | Doctors and physicians, not elsewhere classified |
| `8021` | Dentists and orthodontists |
| `8031` | Osteopaths |
| `8041` | Chiropractors |
| `8042` | Optometrists and ophthalmologists |
| `8043` | Opticians, optical goods and eyeglasses |
| `8049` | Podiatrists and chiropodists |
| `8050` | Nursing and personal care facilities |
| `8062` | Hospitals |
| `8071` | Medical and dental laboratories |
| `8099` | Medical services and health practitioners, not elsewhere classified |
| `8111` | Legal services and attorneys |
| `8211` | Elementary and secondary schools |
| `8220` | Colleges, universities, professional schools and junior colleges |
| `8241` | Correspondence schools |
| `8244` | Business and secretarial schools |
| `8249` | Vocational and trade schools |
| `8299` | Schools and educational services, not elsewhere classified |
| `8351` | Child care services |
| `8398` | Charitable and social service organisations |
| `8641` | Civic, social and fraternal associations |
| `8651` | Political organisations |
| `8661` | Religious organisations |
| `8675` | Automobile associations |
| `8699` | Membership organisations, not elsewhere classified |
| `8734` | Testing laboratories (non-medical) |
| `8911` | Architectural, engineering and surveying services |
| `8931` | Accounting, auditing and bookkeeping services |
| `8999` | Professional services, not elsewhere classified |

### Government services (9000 to 9999)

| MCC | Description |
|---|---|
| `9211` | Court costs, including alimony and child support |
| `9222` | Fines |
| `9223` | Bail and bond payments |
| `9311` | Tax payments |
| `9399` | Government services, not elsewhere classified |
| `9402` | Postal services, government only |
| `9405` | Intra-government purchases, government only |


## Why the MCC matters in a transaction

- **Issuer rules.** Issuers decline or step up by MCC: `7995` betting, `6051` quasi-cash, `5967` inbound telemarketing and `7273` dating services are the usual restricted set. Testing an issuer host means sending the same purchase under several MCCs.
- **Interchange and fees.** The scheme fee for a `5411` supermarket, a `5542` fuel pump and a `4814` telecom payment are all different; a wrong MCC on a merchant costs real money.
- **Cash versus purchase.** `6010`, `6011` and `6051` are cash or quasi-cash; an issuer treats them as cash advances with their own limits, which is why ATM traffic carries `6011` even when the processing code already says withdrawal.
- **Automated fuel.** `5542` transactions are pre-authorised for an estimated amount and completed later; the host logic for them is the common source of partial-reversal bugs.
- **Digital goods.** `5815` to `5818` exist so card-not-present digital sales can be risk-scored separately from physical goods.

## How to use this with the tools

- **Put the MCC in a test message:** data element 18 in the [host simulator](/simulator/host) template; the [ISO 8583 data element list](/blogs/iso8583-data-elements-complete-list) shows the field beside DE 42 (merchant ID) and DE 43 (merchant name and location).
- **Write a rule on it:** the host simulator's transaction rules can match on DE 18, so one host profile can approve `5411` and decline `7995` with response code `57` (transaction not permitted to cardholder), the way an issuer with category blocking does.
- **Terminal side:** the [POS simulator](/simulator/pos) sends the MCC configured on the terminal profile with every transaction.

## Frequently asked questions

### Where is the MCC in an ISO 8583 message?

Data element 18, "merchant type", four numeric digits. Visa calls it the merchant category code, Mastercard the card acceptor business code (CAB). In clearing messages it appears again in the merchant data elements.

### Who assigns a merchant's MCC?

The acquirer, when it boards the merchant, from the scheme's list; the schemes audit it because interchange depends on it. A merchant with several lines of business gets the code for its primary business, or separate merchant IDs with separate codes.

### What MCC is an ATM withdrawal?

`6011`, automated cash disbursement. Over-the-counter cash at a bank is `6010`; buying foreign currency, money orders or casino chips is `6051` (quasi-cash), which many issuers treat like a cash advance.

### Why are airlines, car rental firms and hotels listed one per company?

Historically each large travel merchant received its own code in the `3000` to `3999` block so issuers could identify the brand before merchant names were reliable. New airlines still receive a code in `3000` to `3299`; smaller ones use the generic `4511`, `7512` and `7011`.

### Can a card be restricted by MCC?

Yes. Corporate and fleet cards are commonly limited to fuel (`5541`, `5542`), travel and lodging ranges; prepaid and youth cards block `7995` gambling and `5921` liquor. The decline comes back as response code `57` or `62` depending on the issuer.

Related: [ISO 8583 data elements, complete list](/blogs/iso8583-data-elements-complete-list), [response codes](/blogs/iso8583-response-codes-reference), [processing codes](/blogs/iso8583-processing-codes-guide), [currency codes](/blogs/iso4217-currency-codes-iso8583).
