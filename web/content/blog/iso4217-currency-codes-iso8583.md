---
title: "ISO 4217 Currency Codes: Complete List for ISO 8583"
description: "All 154 ISO 4217 currencies with numeric code and minor-unit exponent, checked against the ISO list of September 2026, plus the special codes, and how ISO 8583 DE 49, 50 and 51 and EMV tag 5F2A use them."
date: "2026-12-14"
tags: [ISO 4217, currency code, field 49, DE 49, minor units, reference]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "7 min read"
tools: [emv-tag-dictionary]
---

An **ISO 4217 currency code** identifies a currency two ways: a three-letter alphabetic code (`USD`, `EUR`, `INR`) and a three-digit numeric code (`840`, `978`, `356`), plus a **minor unit** exponent that says how many decimal places the currency has. ISO 8583 carries the numeric form: data element 49 is the transaction currency, DE 50 the settlement currency, DE 51 the cardholder billing currency, and the amounts in DE 4, 5 and 6 are written in minor units with no decimal point, so the exponent is what turns `000000012345` into 123.45 or 12345. This list has the 154 active national currencies plus the special codes, sorted by alphabetic code and checked against the ISO 4217 amendment list published 2026-09-17 (the Caribbean guilder XCG has replaced ANG, and Bulgaria's lev is gone since the euro).

Minor units are the detail that bites: 16 currencies have none (`JPY`, `KRW`, `CLP`, `VND`, `XOF`, `XAF` and others), so an amount of `000000012345` is 12,345 yen, not 123.45; 7 have three (`BHD`, `IQD`, `JOD`, `KWD`, `LYD`, `OMR`, `TND`), so the same digits are 12.345 dinar. A host that assumes two decimals everywhere silently charges a hundred times too much or too little the first time a Japanese or Kuwaiti card appears.

## Complete list of ISO 4217 currency codes

| Alpha | Numeric | Minor units | Currency |
|---|---|---|---|
| `AED` | `784` | 2 | United Arab Emirates dirham |
| `AFN` | `971` | 2 | Afghan afghani |
| `ALL` | `008` | 2 | Albanian lek |
| `AMD` | `051` | 2 | Armenian dram |
| `XCG` | `532` | 2 | Caribbean guilder (replaced the Netherlands Antillean guilder, ANG) |
| `AOA` | `973` | 2 | Angolan kwanza |
| `ARS` | `032` | 2 | Argentine peso |
| `AUD` | `036` | 2 | Australian dollar |
| `AWG` | `533` | 2 | Aruban florin |
| `AZN` | `944` | 2 | Azerbaijani manat |
| `BAM` | `977` | 2 | Bosnia and Herzegovina convertible mark |
| `BBD` | `052` | 2 | Barbados dollar |
| `BDT` | `050` | 2 | Bangladeshi taka |
| `BHD` | `048` | 3 | Bahraini dinar |
| `BIF` | `108` | 0 | Burundian franc |
| `BMD` | `060` | 2 | Bermudian dollar |
| `BND` | `096` | 2 | Brunei dollar |
| `BOB` | `068` | 2 | Boliviano |
| `BRL` | `986` | 2 | Brazilian real |
| `BSD` | `044` | 2 | Bahamian dollar |
| `BTN` | `064` | 2 | Bhutanese ngultrum |
| `BWP` | `072` | 2 | Botswana pula |
| `BYN` | `933` | 2 | Belarusian ruble |
| `BZD` | `084` | 2 | Belize dollar |
| `CAD` | `124` | 2 | Canadian dollar |
| `CDF` | `976` | 2 | Congolese franc |
| `CHF` | `756` | 2 | Swiss franc |
| `CLP` | `152` | 0 | Chilean peso |
| `CNY` | `156` | 2 | Chinese yuan (renminbi) |
| `COP` | `170` | 2 | Colombian peso |
| `CRC` | `188` | 2 | Costa Rican colón |
| `CUP` | `192` | 2 | Cuban peso |
| `CVE` | `132` | 2 | Cape Verdean escudo |
| `CZK` | `203` | 2 | Czech koruna |
| `DJF` | `262` | 0 | Djiboutian franc |
| `DKK` | `208` | 2 | Danish krone |
| `DOP` | `214` | 2 | Dominican peso |
| `DZD` | `012` | 2 | Algerian dinar |
| `EGP` | `818` | 2 | Egyptian pound |
| `ERN` | `232` | 2 | Eritrean nakfa |
| `ETB` | `230` | 2 | Ethiopian birr |
| `EUR` | `978` | 2 | Euro |
| `FJD` | `242` | 2 | Fijian dollar |
| `FKP` | `238` | 2 | Falkland Islands pound |
| `GBP` | `826` | 2 | Pound sterling |
| `GEL` | `981` | 2 | Georgian lari |
| `GHS` | `936` | 2 | Ghanaian cedi |
| `GIP` | `292` | 2 | Gibraltar pound |
| `GMD` | `270` | 2 | Gambian dalasi |
| `GNF` | `324` | 0 | Guinean franc |
| `GTQ` | `320` | 2 | Guatemalan quetzal |
| `GYD` | `328` | 2 | Guyanese dollar |
| `HKD` | `344` | 2 | Hong Kong dollar |
| `HNL` | `340` | 2 | Honduran lempira |
| `HTG` | `332` | 2 | Haitian gourde |
| `HUF` | `348` | 2 | Hungarian forint |
| `IDR` | `360` | 2 | Indonesian rupiah |
| `ILS` | `376` | 2 | Israeli new shekel |
| `INR` | `356` | 2 | Indian rupee |
| `IQD` | `368` | 3 | Iraqi dinar |
| `IRR` | `364` | 2 | Iranian rial |
| `ISK` | `352` | 0 | Icelandic króna |
| `JMD` | `388` | 2 | Jamaican dollar |
| `JOD` | `400` | 3 | Jordanian dinar |
| `JPY` | `392` | 0 | Japanese yen |
| `KES` | `404` | 2 | Kenyan shilling |
| `KGS` | `417` | 2 | Kyrgyzstani som |
| `KHR` | `116` | 2 | Cambodian riel |
| `KMF` | `174` | 0 | Comorian franc |
| `KPW` | `408` | 2 | North Korean won |
| `KRW` | `410` | 0 | South Korean won |
| `KWD` | `414` | 3 | Kuwaiti dinar |
| `KYD` | `136` | 2 | Cayman Islands dollar |
| `KZT` | `398` | 2 | Kazakhstani tenge |
| `LAK` | `418` | 2 | Lao kip |
| `LBP` | `422` | 2 | Lebanese pound |
| `LKR` | `144` | 2 | Sri Lankan rupee |
| `LRD` | `430` | 2 | Liberian dollar |
| `LSL` | `426` | 2 | Lesotho loti |
| `LYD` | `434` | 3 | Libyan dinar |
| `MAD` | `504` | 2 | Moroccan dirham |
| `MDL` | `498` | 2 | Moldovan leu |
| `MGA` | `969` | 2 | Malagasy ariary |
| `MKD` | `807` | 2 | Macedonian denar |
| `MMK` | `104` | 2 | Myanmar kyat |
| `MNT` | `496` | 2 | Mongolian tögrög |
| `MOP` | `446` | 2 | Macanese pataca |
| `MRU` | `929` | 2 | Mauritanian ouguiya |
| `MUR` | `480` | 2 | Mauritian rupee |
| `MVR` | `462` | 2 | Maldivian rufiyaa |
| `MWK` | `454` | 2 | Malawian kwacha |
| `MXN` | `484` | 2 | Mexican peso |
| `MYR` | `458` | 2 | Malaysian ringgit |
| `MZN` | `943` | 2 | Mozambican metical |
| `NAD` | `516` | 2 | Namibian dollar |
| `NGN` | `566` | 2 | Nigerian naira |
| `NIO` | `558` | 2 | Nicaraguan córdoba |
| `NOK` | `578` | 2 | Norwegian krone |
| `NPR` | `524` | 2 | Nepalese rupee |
| `NZD` | `554` | 2 | New Zealand dollar |
| `OMR` | `512` | 3 | Omani rial |
| `PAB` | `590` | 2 | Panamanian balboa |
| `PEN` | `604` | 2 | Peruvian sol |
| `PGK` | `598` | 2 | Papua New Guinean kina |
| `PHP` | `608` | 2 | Philippine peso |
| `PKR` | `586` | 2 | Pakistani rupee |
| `PLN` | `985` | 2 | Polish złoty |
| `PYG` | `600` | 0 | Paraguayan guaraní |
| `QAR` | `634` | 2 | Qatari riyal |
| `RON` | `946` | 2 | Romanian leu |
| `RSD` | `941` | 2 | Serbian dinar |
| `RUB` | `643` | 2 | Russian ruble |
| `RWF` | `646` | 0 | Rwandan franc |
| `SAR` | `682` | 2 | Saudi riyal |
| `SBD` | `090` | 2 | Solomon Islands dollar |
| `SCR` | `690` | 2 | Seychellois rupee |
| `SDG` | `938` | 2 | Sudanese pound |
| `SEK` | `752` | 2 | Swedish krona |
| `SGD` | `702` | 2 | Singapore dollar |
| `SHP` | `654` | 2 | Saint Helena pound |
| `SLE` | `925` | 2 | Sierra Leonean leone |
| `SOS` | `706` | 2 | Somali shilling |
| `SRD` | `968` | 2 | Surinamese dollar |
| `SSP` | `728` | 2 | South Sudanese pound |
| `STN` | `930` | 2 | São Tomé and Príncipe dobra |
| `SVC` | `222` | 2 | Salvadoran colón |
| `SYP` | `760` | 2 | Syrian pound |
| `SZL` | `748` | 2 | Swazi lilangeni |
| `THB` | `764` | 2 | Thai baht |
| `TJS` | `972` | 2 | Tajikistani somoni |
| `TMT` | `934` | 2 | Turkmenistani manat |
| `TND` | `788` | 3 | Tunisian dinar |
| `TOP` | `776` | 2 | Tongan paʻanga |
| `TRY` | `949` | 2 | Turkish lira |
| `TTD` | `780` | 2 | Trinidad and Tobago dollar |
| `TWD` | `901` | 2 | New Taiwan dollar |
| `TZS` | `834` | 2 | Tanzanian shilling |
| `UAH` | `980` | 2 | Ukrainian hryvnia |
| `UGX` | `800` | 0 | Ugandan shilling |
| `USD` | `840` | 2 | United States dollar |
| `UYU` | `858` | 2 | Uruguayan peso |
| `UZS` | `860` | 2 | Uzbekistani som |
| `VES` | `928` | 2 | Venezuelan bolívar soberano |
| `VND` | `704` | 0 | Vietnamese đồng |
| `VUV` | `548` | 0 | Vanuatu vatu |
| `WST` | `882` | 2 | Samoan tālā |
| `XAF` | `950` | 0 | Central African CFA franc |
| `XCD` | `951` | 2 | East Caribbean dollar |
| `XOF` | `952` | 0 | West African CFA franc |
| `XPF` | `953` | 0 | CFP franc |
| `YER` | `886` | 2 | Yemeni rial |
| `ZAR` | `710` | 2 | South African rand |
| `ZMW` | `967` | 2 | Zambian kwacha |
| `ZWG` | `924` | 2 | Zimbabwe gold |

## Special and non-national codes

| Alpha | Numeric | Minor units | Meaning |
|---|---|---|---|
| `XAU` | `959` | – | Gold (one troy ounce) |
| `XAG` | `961` | – | Silver (one troy ounce) |
| `XPT` | `962` | – | Platinum (one troy ounce) |
| `XPD` | `964` | – | Palladium (one troy ounce) |
| `XDR` | `960` | – | IMF special drawing rights |
| `XTS` | `963` | – | Code reserved for testing |
| `XXX` | `999` | – | No currency |
| `BOV` | `984` | 2 | Bolivian Mvdol (funds code) |
| `CLF` | `990` | 4 | Chilean Unidad de Fomento (funds code) |
| `COU` | `970` | 2 | Colombian Unidad de Valor Real (funds code) |
| `MXV` | `979` | 2 | Mexican Unidad de Inversión, UDI (funds code) |
| `CHE` | `947` | 2 | WIR euro (complementary currency) |
| `CHW` | `948` | 2 | WIR franc (complementary currency) |
| `USN` | `997` | 2 | US dollar, next day (funds code) |
| `UYI` | `940` | 0 | Uruguay peso en unidades indexadas (funds code) |
| `UYW` | `927` | 4 | Unidad previsional (funds code) |
| `VED` | `926` | 2 | Venezuelan bolívar digital |

## Currency fields in an ISO 8583 message

| Data element | Content | Pairs with |
|---|---|---|
| DE 49 | Currency code, transaction | DE 4, amount, transaction |
| DE 50 | Currency code, settlement | DE 5, amount, settlement; DE 9, conversion rate |
| DE 51 | Currency code, cardholder billing | DE 6, amount, cardholder billing; DE 10, conversion rate |
| Tag 5F2A | Transaction currency code (EMV) | Tag 9F02, amount; signed into the ARQC |
| Tag 5F36 | Transaction currency exponent (EMV) | |
| Tag 9F42 | Application currency code (card's own) | Tag 9F44, application currency exponent |

The ISO 8583:1987 standard allows the field to be alphabetic or numeric (`a or n 3`); every live network uses the numeric form. In EMV data the code is two bytes of packed BCD, so `0840` is USD and `0356` INR, and the terminal's `5F2A` must equal the DE 49 the host receives or the cryptogram will not verify.

## How to use this with the tools

- **Set the currency in a test message:** DE 49 in the [host simulator](/simulator/host) template, next to DE 4; the simulator's transaction rules can match on the currency to decline a foreign one with response code `12` or `57`.
- **Check an EMV cryptogram:** `5F2A` and `9F02` are CDOL1 fields; the [EMV 4.1](/tools/app/emv-4-1-crypto) and [VSDC](/tools/app/vsdc-crypto) calculators take them with the rest of the transaction data, and the [EMV tag list](/blogs/emv-tags-complete-list) explains each.
- **Convert amounts:** the [BCD converter](/tools/app/bcd-converter) packs a twelve-digit minor-unit amount the way DE 4 travels in binary dialects.

## Frequently asked questions

### Which ISO 8583 field holds the currency code?

Data element 49 for the transaction currency. DE 50 and DE 51 carry the settlement and cardholder billing currencies when they differ, each paired with its own amount field (DE 5, DE 6) and conversion rate (DE 9, DE 10).

### What is the numeric code for USD, EUR, GBP and INR?

`840`, `978`, `826` and `356`. In an EMV tag they appear as `0840`, `0978`, `0826`, `0356`.

### Why does ISO 8583 use the numeric code instead of the letters?

Numeric fields pack into BCD, which halves the bytes on binary links, and the standard was written for mainframe hosts that preferred fixed numeric formats. The letters are for people; the digits are for the wire.

### How do I know how many decimals an amount has?

From the currency's minor-unit exponent in this table, never from the amount itself: DE 4 is always twelve digits with no decimal point. `JPY` has 0, most currencies 2, Gulf dinars 3. EMV cards carry the exponent in tag `5F36` for the same reason.

### What are the codes 999 and 963?

`XXX` (999) means no currency, used for transactions that carry no monetary amount; `XTS` (963) is reserved for testing. Test hosts sometimes accept `963` to mark synthetic traffic.

Related: [ISO 8583 data elements, complete list](/blogs/iso8583-data-elements-complete-list), [merchant category codes](/blogs/merchant-category-codes-mcc-list), [understanding the ISO 8583 message format](/blogs/understanding-iso8583-message-format).
