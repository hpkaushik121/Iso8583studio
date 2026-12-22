var d=`<p>An <strong>ISO 4217 currency code</strong> identifies a currency two ways: a three-letter alphabetic code (<code>USD</code>, <code>EUR</code>, <code>INR</code>) and a three-digit numeric code (<code>840</code>, <code>978</code>, <code>356</code>), plus a <strong>minor unit</strong> exponent that says how many decimal places the currency has. ISO 8583 carries the numeric form: data element 49 is the transaction currency, DE 50 the settlement currency, DE 51 the cardholder billing currency, and the amounts in DE 4, 5 and 6 are written in minor units with no decimal point, so the exponent is what turns <code>000000012345</code> into 123.45 or 12345. This list has the 154 active national currencies plus the special codes, sorted by alphabetic code and checked against the ISO 4217 amendment list published 2026-09-17 (the Caribbean guilder XCG has replaced ANG, and Bulgaria's lev is gone since the euro).</p>
<p>Minor units are the detail that bites: 16 currencies have none (<code>JPY</code>, <code>KRW</code>, <code>CLP</code>, <code>VND</code>, <code>XOF</code>, <code>XAF</code> and others), so an amount of <code>000000012345</code> is 12,345 yen, not 123.45; 7 have three (<code>BHD</code>, <code>IQD</code>, <code>JOD</code>, <code>KWD</code>, <code>LYD</code>, <code>OMR</code>, <code>TND</code>), so the same digits are 12.345 dinar. A host that assumes two decimals everywhere silently charges a hundred times too much or too little the first time a Japanese or Kuwaiti card appears.</p>
<h2 id="complete-list-of-iso-4217-currency-codes">Complete list of ISO 4217 currency codes</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Alpha</th>
<th>Numeric</th>
<th>Minor units</th>
<th>Currency</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>AED</code></td>
<td><code>784</code></td>
<td>2</td>
<td>United Arab Emirates dirham</td>
</tr>
<tr>
<td><code>AFN</code></td>
<td><code>971</code></td>
<td>2</td>
<td>Afghan afghani</td>
</tr>
<tr>
<td><code>ALL</code></td>
<td><code>008</code></td>
<td>2</td>
<td>Albanian lek</td>
</tr>
<tr>
<td><code>AMD</code></td>
<td><code>051</code></td>
<td>2</td>
<td>Armenian dram</td>
</tr>
<tr>
<td><code>XCG</code></td>
<td><code>532</code></td>
<td>2</td>
<td>Caribbean guilder (replaced the Netherlands Antillean guilder, ANG)</td>
</tr>
<tr>
<td><code>AOA</code></td>
<td><code>973</code></td>
<td>2</td>
<td>Angolan kwanza</td>
</tr>
<tr>
<td><code>ARS</code></td>
<td><code>032</code></td>
<td>2</td>
<td>Argentine peso</td>
</tr>
<tr>
<td><code>AUD</code></td>
<td><code>036</code></td>
<td>2</td>
<td>Australian dollar</td>
</tr>
<tr>
<td><code>AWG</code></td>
<td><code>533</code></td>
<td>2</td>
<td>Aruban florin</td>
</tr>
<tr>
<td><code>AZN</code></td>
<td><code>944</code></td>
<td>2</td>
<td>Azerbaijani manat</td>
</tr>
<tr>
<td><code>BAM</code></td>
<td><code>977</code></td>
<td>2</td>
<td>Bosnia and Herzegovina convertible mark</td>
</tr>
<tr>
<td><code>BBD</code></td>
<td><code>052</code></td>
<td>2</td>
<td>Barbados dollar</td>
</tr>
<tr>
<td><code>BDT</code></td>
<td><code>050</code></td>
<td>2</td>
<td>Bangladeshi taka</td>
</tr>
<tr>
<td><code>BHD</code></td>
<td><code>048</code></td>
<td>3</td>
<td>Bahraini dinar</td>
</tr>
<tr>
<td><code>BIF</code></td>
<td><code>108</code></td>
<td>0</td>
<td>Burundian franc</td>
</tr>
<tr>
<td><code>BMD</code></td>
<td><code>060</code></td>
<td>2</td>
<td>Bermudian dollar</td>
</tr>
<tr>
<td><code>BND</code></td>
<td><code>096</code></td>
<td>2</td>
<td>Brunei dollar</td>
</tr>
<tr>
<td><code>BOB</code></td>
<td><code>068</code></td>
<td>2</td>
<td>Boliviano</td>
</tr>
<tr>
<td><code>BRL</code></td>
<td><code>986</code></td>
<td>2</td>
<td>Brazilian real</td>
</tr>
<tr>
<td><code>BSD</code></td>
<td><code>044</code></td>
<td>2</td>
<td>Bahamian dollar</td>
</tr>
<tr>
<td><code>BTN</code></td>
<td><code>064</code></td>
<td>2</td>
<td>Bhutanese ngultrum</td>
</tr>
<tr>
<td><code>BWP</code></td>
<td><code>072</code></td>
<td>2</td>
<td>Botswana pula</td>
</tr>
<tr>
<td><code>BYN</code></td>
<td><code>933</code></td>
<td>2</td>
<td>Belarusian ruble</td>
</tr>
<tr>
<td><code>BZD</code></td>
<td><code>084</code></td>
<td>2</td>
<td>Belize dollar</td>
</tr>
<tr>
<td><code>CAD</code></td>
<td><code>124</code></td>
<td>2</td>
<td>Canadian dollar</td>
</tr>
<tr>
<td><code>CDF</code></td>
<td><code>976</code></td>
<td>2</td>
<td>Congolese franc</td>
</tr>
<tr>
<td><code>CHF</code></td>
<td><code>756</code></td>
<td>2</td>
<td>Swiss franc</td>
</tr>
<tr>
<td><code>CLP</code></td>
<td><code>152</code></td>
<td>0</td>
<td>Chilean peso</td>
</tr>
<tr>
<td><code>CNY</code></td>
<td><code>156</code></td>
<td>2</td>
<td>Chinese yuan (renminbi)</td>
</tr>
<tr>
<td><code>COP</code></td>
<td><code>170</code></td>
<td>2</td>
<td>Colombian peso</td>
</tr>
<tr>
<td><code>CRC</code></td>
<td><code>188</code></td>
<td>2</td>
<td>Costa Rican col\xF3n</td>
</tr>
<tr>
<td><code>CUP</code></td>
<td><code>192</code></td>
<td>2</td>
<td>Cuban peso</td>
</tr>
<tr>
<td><code>CVE</code></td>
<td><code>132</code></td>
<td>2</td>
<td>Cape Verdean escudo</td>
</tr>
<tr>
<td><code>CZK</code></td>
<td><code>203</code></td>
<td>2</td>
<td>Czech koruna</td>
</tr>
<tr>
<td><code>DJF</code></td>
<td><code>262</code></td>
<td>0</td>
<td>Djiboutian franc</td>
</tr>
<tr>
<td><code>DKK</code></td>
<td><code>208</code></td>
<td>2</td>
<td>Danish krone</td>
</tr>
<tr>
<td><code>DOP</code></td>
<td><code>214</code></td>
<td>2</td>
<td>Dominican peso</td>
</tr>
<tr>
<td><code>DZD</code></td>
<td><code>012</code></td>
<td>2</td>
<td>Algerian dinar</td>
</tr>
<tr>
<td><code>EGP</code></td>
<td><code>818</code></td>
<td>2</td>
<td>Egyptian pound</td>
</tr>
<tr>
<td><code>ERN</code></td>
<td><code>232</code></td>
<td>2</td>
<td>Eritrean nakfa</td>
</tr>
<tr>
<td><code>ETB</code></td>
<td><code>230</code></td>
<td>2</td>
<td>Ethiopian birr</td>
</tr>
<tr>
<td><code>EUR</code></td>
<td><code>978</code></td>
<td>2</td>
<td>Euro</td>
</tr>
<tr>
<td><code>FJD</code></td>
<td><code>242</code></td>
<td>2</td>
<td>Fijian dollar</td>
</tr>
<tr>
<td><code>FKP</code></td>
<td><code>238</code></td>
<td>2</td>
<td>Falkland Islands pound</td>
</tr>
<tr>
<td><code>GBP</code></td>
<td><code>826</code></td>
<td>2</td>
<td>Pound sterling</td>
</tr>
<tr>
<td><code>GEL</code></td>
<td><code>981</code></td>
<td>2</td>
<td>Georgian lari</td>
</tr>
<tr>
<td><code>GHS</code></td>
<td><code>936</code></td>
<td>2</td>
<td>Ghanaian cedi</td>
</tr>
<tr>
<td><code>GIP</code></td>
<td><code>292</code></td>
<td>2</td>
<td>Gibraltar pound</td>
</tr>
<tr>
<td><code>GMD</code></td>
<td><code>270</code></td>
<td>2</td>
<td>Gambian dalasi</td>
</tr>
<tr>
<td><code>GNF</code></td>
<td><code>324</code></td>
<td>0</td>
<td>Guinean franc</td>
</tr>
<tr>
<td><code>GTQ</code></td>
<td><code>320</code></td>
<td>2</td>
<td>Guatemalan quetzal</td>
</tr>
<tr>
<td><code>GYD</code></td>
<td><code>328</code></td>
<td>2</td>
<td>Guyanese dollar</td>
</tr>
<tr>
<td><code>HKD</code></td>
<td><code>344</code></td>
<td>2</td>
<td>Hong Kong dollar</td>
</tr>
<tr>
<td><code>HNL</code></td>
<td><code>340</code></td>
<td>2</td>
<td>Honduran lempira</td>
</tr>
<tr>
<td><code>HTG</code></td>
<td><code>332</code></td>
<td>2</td>
<td>Haitian gourde</td>
</tr>
<tr>
<td><code>HUF</code></td>
<td><code>348</code></td>
<td>2</td>
<td>Hungarian forint</td>
</tr>
<tr>
<td><code>IDR</code></td>
<td><code>360</code></td>
<td>2</td>
<td>Indonesian rupiah</td>
</tr>
<tr>
<td><code>ILS</code></td>
<td><code>376</code></td>
<td>2</td>
<td>Israeli new shekel</td>
</tr>
<tr>
<td><code>INR</code></td>
<td><code>356</code></td>
<td>2</td>
<td>Indian rupee</td>
</tr>
<tr>
<td><code>IQD</code></td>
<td><code>368</code></td>
<td>3</td>
<td>Iraqi dinar</td>
</tr>
<tr>
<td><code>IRR</code></td>
<td><code>364</code></td>
<td>2</td>
<td>Iranian rial</td>
</tr>
<tr>
<td><code>ISK</code></td>
<td><code>352</code></td>
<td>0</td>
<td>Icelandic kr\xF3na</td>
</tr>
<tr>
<td><code>JMD</code></td>
<td><code>388</code></td>
<td>2</td>
<td>Jamaican dollar</td>
</tr>
<tr>
<td><code>JOD</code></td>
<td><code>400</code></td>
<td>3</td>
<td>Jordanian dinar</td>
</tr>
<tr>
<td><code>JPY</code></td>
<td><code>392</code></td>
<td>0</td>
<td>Japanese yen</td>
</tr>
<tr>
<td><code>KES</code></td>
<td><code>404</code></td>
<td>2</td>
<td>Kenyan shilling</td>
</tr>
<tr>
<td><code>KGS</code></td>
<td><code>417</code></td>
<td>2</td>
<td>Kyrgyzstani som</td>
</tr>
<tr>
<td><code>KHR</code></td>
<td><code>116</code></td>
<td>2</td>
<td>Cambodian riel</td>
</tr>
<tr>
<td><code>KMF</code></td>
<td><code>174</code></td>
<td>0</td>
<td>Comorian franc</td>
</tr>
<tr>
<td><code>KPW</code></td>
<td><code>408</code></td>
<td>2</td>
<td>North Korean won</td>
</tr>
<tr>
<td><code>KRW</code></td>
<td><code>410</code></td>
<td>0</td>
<td>South Korean won</td>
</tr>
<tr>
<td><code>KWD</code></td>
<td><code>414</code></td>
<td>3</td>
<td>Kuwaiti dinar</td>
</tr>
<tr>
<td><code>KYD</code></td>
<td><code>136</code></td>
<td>2</td>
<td>Cayman Islands dollar</td>
</tr>
<tr>
<td><code>KZT</code></td>
<td><code>398</code></td>
<td>2</td>
<td>Kazakhstani tenge</td>
</tr>
<tr>
<td><code>LAK</code></td>
<td><code>418</code></td>
<td>2</td>
<td>Lao kip</td>
</tr>
<tr>
<td><code>LBP</code></td>
<td><code>422</code></td>
<td>2</td>
<td>Lebanese pound</td>
</tr>
<tr>
<td><code>LKR</code></td>
<td><code>144</code></td>
<td>2</td>
<td>Sri Lankan rupee</td>
</tr>
<tr>
<td><code>LRD</code></td>
<td><code>430</code></td>
<td>2</td>
<td>Liberian dollar</td>
</tr>
<tr>
<td><code>LSL</code></td>
<td><code>426</code></td>
<td>2</td>
<td>Lesotho loti</td>
</tr>
<tr>
<td><code>LYD</code></td>
<td><code>434</code></td>
<td>3</td>
<td>Libyan dinar</td>
</tr>
<tr>
<td><code>MAD</code></td>
<td><code>504</code></td>
<td>2</td>
<td>Moroccan dirham</td>
</tr>
<tr>
<td><code>MDL</code></td>
<td><code>498</code></td>
<td>2</td>
<td>Moldovan leu</td>
</tr>
<tr>
<td><code>MGA</code></td>
<td><code>969</code></td>
<td>2</td>
<td>Malagasy ariary</td>
</tr>
<tr>
<td><code>MKD</code></td>
<td><code>807</code></td>
<td>2</td>
<td>Macedonian denar</td>
</tr>
<tr>
<td><code>MMK</code></td>
<td><code>104</code></td>
<td>2</td>
<td>Myanmar kyat</td>
</tr>
<tr>
<td><code>MNT</code></td>
<td><code>496</code></td>
<td>2</td>
<td>Mongolian t\xF6gr\xF6g</td>
</tr>
<tr>
<td><code>MOP</code></td>
<td><code>446</code></td>
<td>2</td>
<td>Macanese pataca</td>
</tr>
<tr>
<td><code>MRU</code></td>
<td><code>929</code></td>
<td>2</td>
<td>Mauritanian ouguiya</td>
</tr>
<tr>
<td><code>MUR</code></td>
<td><code>480</code></td>
<td>2</td>
<td>Mauritian rupee</td>
</tr>
<tr>
<td><code>MVR</code></td>
<td><code>462</code></td>
<td>2</td>
<td>Maldivian rufiyaa</td>
</tr>
<tr>
<td><code>MWK</code></td>
<td><code>454</code></td>
<td>2</td>
<td>Malawian kwacha</td>
</tr>
<tr>
<td><code>MXN</code></td>
<td><code>484</code></td>
<td>2</td>
<td>Mexican peso</td>
</tr>
<tr>
<td><code>MYR</code></td>
<td><code>458</code></td>
<td>2</td>
<td>Malaysian ringgit</td>
</tr>
<tr>
<td><code>MZN</code></td>
<td><code>943</code></td>
<td>2</td>
<td>Mozambican metical</td>
</tr>
<tr>
<td><code>NAD</code></td>
<td><code>516</code></td>
<td>2</td>
<td>Namibian dollar</td>
</tr>
<tr>
<td><code>NGN</code></td>
<td><code>566</code></td>
<td>2</td>
<td>Nigerian naira</td>
</tr>
<tr>
<td><code>NIO</code></td>
<td><code>558</code></td>
<td>2</td>
<td>Nicaraguan c\xF3rdoba</td>
</tr>
<tr>
<td><code>NOK</code></td>
<td><code>578</code></td>
<td>2</td>
<td>Norwegian krone</td>
</tr>
<tr>
<td><code>NPR</code></td>
<td><code>524</code></td>
<td>2</td>
<td>Nepalese rupee</td>
</tr>
<tr>
<td><code>NZD</code></td>
<td><code>554</code></td>
<td>2</td>
<td>New Zealand dollar</td>
</tr>
<tr>
<td><code>OMR</code></td>
<td><code>512</code></td>
<td>3</td>
<td>Omani rial</td>
</tr>
<tr>
<td><code>PAB</code></td>
<td><code>590</code></td>
<td>2</td>
<td>Panamanian balboa</td>
</tr>
<tr>
<td><code>PEN</code></td>
<td><code>604</code></td>
<td>2</td>
<td>Peruvian sol</td>
</tr>
<tr>
<td><code>PGK</code></td>
<td><code>598</code></td>
<td>2</td>
<td>Papua New Guinean kina</td>
</tr>
<tr>
<td><code>PHP</code></td>
<td><code>608</code></td>
<td>2</td>
<td>Philippine peso</td>
</tr>
<tr>
<td><code>PKR</code></td>
<td><code>586</code></td>
<td>2</td>
<td>Pakistani rupee</td>
</tr>
<tr>
<td><code>PLN</code></td>
<td><code>985</code></td>
<td>2</td>
<td>Polish z\u0142oty</td>
</tr>
<tr>
<td><code>PYG</code></td>
<td><code>600</code></td>
<td>0</td>
<td>Paraguayan guaran\xED</td>
</tr>
<tr>
<td><code>QAR</code></td>
<td><code>634</code></td>
<td>2</td>
<td>Qatari riyal</td>
</tr>
<tr>
<td><code>RON</code></td>
<td><code>946</code></td>
<td>2</td>
<td>Romanian leu</td>
</tr>
<tr>
<td><code>RSD</code></td>
<td><code>941</code></td>
<td>2</td>
<td>Serbian dinar</td>
</tr>
<tr>
<td><code>RUB</code></td>
<td><code>643</code></td>
<td>2</td>
<td>Russian ruble</td>
</tr>
<tr>
<td><code>RWF</code></td>
<td><code>646</code></td>
<td>0</td>
<td>Rwandan franc</td>
</tr>
<tr>
<td><code>SAR</code></td>
<td><code>682</code></td>
<td>2</td>
<td>Saudi riyal</td>
</tr>
<tr>
<td><code>SBD</code></td>
<td><code>090</code></td>
<td>2</td>
<td>Solomon Islands dollar</td>
</tr>
<tr>
<td><code>SCR</code></td>
<td><code>690</code></td>
<td>2</td>
<td>Seychellois rupee</td>
</tr>
<tr>
<td><code>SDG</code></td>
<td><code>938</code></td>
<td>2</td>
<td>Sudanese pound</td>
</tr>
<tr>
<td><code>SEK</code></td>
<td><code>752</code></td>
<td>2</td>
<td>Swedish krona</td>
</tr>
<tr>
<td><code>SGD</code></td>
<td><code>702</code></td>
<td>2</td>
<td>Singapore dollar</td>
</tr>
<tr>
<td><code>SHP</code></td>
<td><code>654</code></td>
<td>2</td>
<td>Saint Helena pound</td>
</tr>
<tr>
<td><code>SLE</code></td>
<td><code>925</code></td>
<td>2</td>
<td>Sierra Leonean leone</td>
</tr>
<tr>
<td><code>SOS</code></td>
<td><code>706</code></td>
<td>2</td>
<td>Somali shilling</td>
</tr>
<tr>
<td><code>SRD</code></td>
<td><code>968</code></td>
<td>2</td>
<td>Surinamese dollar</td>
</tr>
<tr>
<td><code>SSP</code></td>
<td><code>728</code></td>
<td>2</td>
<td>South Sudanese pound</td>
</tr>
<tr>
<td><code>STN</code></td>
<td><code>930</code></td>
<td>2</td>
<td>S\xE3o Tom\xE9 and Pr\xEDncipe dobra</td>
</tr>
<tr>
<td><code>SVC</code></td>
<td><code>222</code></td>
<td>2</td>
<td>Salvadoran col\xF3n</td>
</tr>
<tr>
<td><code>SYP</code></td>
<td><code>760</code></td>
<td>2</td>
<td>Syrian pound</td>
</tr>
<tr>
<td><code>SZL</code></td>
<td><code>748</code></td>
<td>2</td>
<td>Swazi lilangeni</td>
</tr>
<tr>
<td><code>THB</code></td>
<td><code>764</code></td>
<td>2</td>
<td>Thai baht</td>
</tr>
<tr>
<td><code>TJS</code></td>
<td><code>972</code></td>
<td>2</td>
<td>Tajikistani somoni</td>
</tr>
<tr>
<td><code>TMT</code></td>
<td><code>934</code></td>
<td>2</td>
<td>Turkmenistani manat</td>
</tr>
<tr>
<td><code>TND</code></td>
<td><code>788</code></td>
<td>3</td>
<td>Tunisian dinar</td>
</tr>
<tr>
<td><code>TOP</code></td>
<td><code>776</code></td>
<td>2</td>
<td>Tongan pa\u02BBanga</td>
</tr>
<tr>
<td><code>TRY</code></td>
<td><code>949</code></td>
<td>2</td>
<td>Turkish lira</td>
</tr>
<tr>
<td><code>TTD</code></td>
<td><code>780</code></td>
<td>2</td>
<td>Trinidad and Tobago dollar</td>
</tr>
<tr>
<td><code>TWD</code></td>
<td><code>901</code></td>
<td>2</td>
<td>New Taiwan dollar</td>
</tr>
<tr>
<td><code>TZS</code></td>
<td><code>834</code></td>
<td>2</td>
<td>Tanzanian shilling</td>
</tr>
<tr>
<td><code>UAH</code></td>
<td><code>980</code></td>
<td>2</td>
<td>Ukrainian hryvnia</td>
</tr>
<tr>
<td><code>UGX</code></td>
<td><code>800</code></td>
<td>0</td>
<td>Ugandan shilling</td>
</tr>
<tr>
<td><code>USD</code></td>
<td><code>840</code></td>
<td>2</td>
<td>United States dollar</td>
</tr>
<tr>
<td><code>UYU</code></td>
<td><code>858</code></td>
<td>2</td>
<td>Uruguayan peso</td>
</tr>
<tr>
<td><code>UZS</code></td>
<td><code>860</code></td>
<td>2</td>
<td>Uzbekistani som</td>
</tr>
<tr>
<td><code>VES</code></td>
<td><code>928</code></td>
<td>2</td>
<td>Venezuelan bol\xEDvar soberano</td>
</tr>
<tr>
<td><code>VND</code></td>
<td><code>704</code></td>
<td>0</td>
<td>Vietnamese \u0111\u1ED3ng</td>
</tr>
<tr>
<td><code>VUV</code></td>
<td><code>548</code></td>
<td>0</td>
<td>Vanuatu vatu</td>
</tr>
<tr>
<td><code>WST</code></td>
<td><code>882</code></td>
<td>2</td>
<td>Samoan t\u0101l\u0101</td>
</tr>
<tr>
<td><code>XAF</code></td>
<td><code>950</code></td>
<td>0</td>
<td>Central African CFA franc</td>
</tr>
<tr>
<td><code>XCD</code></td>
<td><code>951</code></td>
<td>2</td>
<td>East Caribbean dollar</td>
</tr>
<tr>
<td><code>XOF</code></td>
<td><code>952</code></td>
<td>0</td>
<td>West African CFA franc</td>
</tr>
<tr>
<td><code>XPF</code></td>
<td><code>953</code></td>
<td>0</td>
<td>CFP franc</td>
</tr>
<tr>
<td><code>YER</code></td>
<td><code>886</code></td>
<td>2</td>
<td>Yemeni rial</td>
</tr>
<tr>
<td><code>ZAR</code></td>
<td><code>710</code></td>
<td>2</td>
<td>South African rand</td>
</tr>
<tr>
<td><code>ZMW</code></td>
<td><code>967</code></td>
<td>2</td>
<td>Zambian kwacha</td>
</tr>
<tr>
<td><code>ZWG</code></td>
<td><code>924</code></td>
<td>2</td>
<td>Zimbabwe gold</td>
</tr>
</tbody>
</table></div>`;var t=`<h2 id="special-and-non-national-codes">Special and non-national codes</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Alpha</th>
<th>Numeric</th>
<th>Minor units</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>XAU</code></td>
<td><code>959</code></td>
<td>\u2013</td>
<td>Gold (one troy ounce)</td>
</tr>
<tr>
<td><code>XAG</code></td>
<td><code>961</code></td>
<td>\u2013</td>
<td>Silver (one troy ounce)</td>
</tr>
<tr>
<td><code>XPT</code></td>
<td><code>962</code></td>
<td>\u2013</td>
<td>Platinum (one troy ounce)</td>
</tr>
<tr>
<td><code>XPD</code></td>
<td><code>964</code></td>
<td>\u2013</td>
<td>Palladium (one troy ounce)</td>
</tr>
<tr>
<td><code>XDR</code></td>
<td><code>960</code></td>
<td>\u2013</td>
<td>IMF special drawing rights</td>
</tr>
<tr>
<td><code>XTS</code></td>
<td><code>963</code></td>
<td>\u2013</td>
<td>Code reserved for testing</td>
</tr>
<tr>
<td><code>XXX</code></td>
<td><code>999</code></td>
<td>\u2013</td>
<td>No currency</td>
</tr>
<tr>
<td><code>BOV</code></td>
<td><code>984</code></td>
<td>2</td>
<td>Bolivian Mvdol (funds code)</td>
</tr>
<tr>
<td><code>CLF</code></td>
<td><code>990</code></td>
<td>4</td>
<td>Chilean Unidad de Fomento (funds code)</td>
</tr>
<tr>
<td><code>COU</code></td>
<td><code>970</code></td>
<td>2</td>
<td>Colombian Unidad de Valor Real (funds code)</td>
</tr>
<tr>
<td><code>MXV</code></td>
<td><code>979</code></td>
<td>2</td>
<td>Mexican Unidad de Inversi\xF3n, UDI (funds code)</td>
</tr>
<tr>
<td><code>CHE</code></td>
<td><code>947</code></td>
<td>2</td>
<td>WIR euro (complementary currency)</td>
</tr>
<tr>
<td><code>CHW</code></td>
<td><code>948</code></td>
<td>2</td>
<td>WIR franc (complementary currency)</td>
</tr>
<tr>
<td><code>USN</code></td>
<td><code>997</code></td>
<td>2</td>
<td>US dollar, next day (funds code)</td>
</tr>
<tr>
<td><code>UYI</code></td>
<td><code>940</code></td>
<td>0</td>
<td>Uruguay peso en unidades indexadas (funds code)</td>
</tr>
<tr>
<td><code>UYW</code></td>
<td><code>927</code></td>
<td>4</td>
<td>Unidad previsional (funds code)</td>
</tr>
<tr>
<td><code>VED</code></td>
<td><code>926</code></td>
<td>2</td>
<td>Venezuelan bol\xEDvar digital</td>
</tr>
</tbody>
</table></div><h2 id="currency-fields-in-an-iso-8583-message">Currency fields in an ISO 8583 message</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Data element</th>
<th>Content</th>
<th>Pairs with</th>
</tr>
</thead>
<tbody>
<tr>
<td>DE 49</td>
<td>Currency code, transaction</td>
<td>DE 4, amount, transaction</td>
</tr>
<tr>
<td>DE 50</td>
<td>Currency code, settlement</td>
<td>DE 5, amount, settlement; DE 9, conversion rate</td>
</tr>
<tr>
<td>DE 51</td>
<td>Currency code, cardholder billing</td>
<td>DE 6, amount, cardholder billing; DE 10, conversion rate</td>
</tr>
<tr>
<td>Tag 5F2A</td>
<td>Transaction currency code (EMV)</td>
<td>Tag 9F02, amount; signed into the ARQC</td>
</tr>
<tr>
<td>Tag 5F36</td>
<td>Transaction currency exponent (EMV)</td>
<td></td>
</tr>
<tr>
<td>Tag 9F42</td>
<td>Application currency code (card's own)</td>
<td>Tag 9F44, application currency exponent</td>
</tr>
</tbody>
</table></div><p>The ISO 8583:1987 standard allows the field to be alphabetic or numeric (<code>a or n 3</code>); every live network uses the numeric form. In EMV data the code is two bytes of packed BCD, so <code>0840</code> is USD and <code>0356</code> INR, and the terminal's <code>5F2A</code> must equal the DE 49 the host receives or the cryptogram will not verify.</p>
<h2 id="how-to-use-this-with-the-tools">How to use this with the tools</h2>
<ul>
<li><strong>Set the currency in a test message:</strong> DE 49 in the <a href="/simulator/host">host simulator</a> template, next to DE 4; the simulator's transaction rules can match on the currency to decline a foreign one with response code <code>12</code> or <code>57</code>.</li>
<li><strong>Check an EMV cryptogram:</strong> <code>5F2A</code> and <code>9F02</code> are CDOL1 fields; the <a href="/tools/app/emv-4-1-crypto">EMV 4.1</a> and <a href="/tools/app/vsdc-crypto">VSDC</a> calculators take them with the rest of the transaction data, and the <a href="/blogs/emv-tags-complete-list">EMV tag list</a> explains each.</li>
<li><strong>Convert amounts:</strong> the <a href="/tools/app/bcd-converter">BCD converter</a> packs a twelve-digit minor-unit amount the way DE 4 travels in binary dialects.</li>
</ul>
<h2 id="frequently-asked-questions">Frequently asked questions</h2>
<h3 id="which-iso-8583-field-holds-the-currency-code">Which ISO 8583 field holds the currency code?</h3>
<p>Data element 49 for the transaction currency. DE 50 and DE 51 carry the settlement and cardholder billing currencies when they differ, each paired with its own amount field (DE 5, DE 6) and conversion rate (DE 9, DE 10).</p>
<h3 id="what-is-the-numeric-code-for-usd-eur-gbp-and-inr">What is the numeric code for USD, EUR, GBP and INR?</h3>
<p><code>840</code>, <code>978</code>, <code>826</code> and <code>356</code>. In an EMV tag they appear as <code>0840</code>, <code>0978</code>, <code>0826</code>, <code>0356</code>.</p>
<h3 id="why-does-iso-8583-use-the-numeric-code-instead-of-the-letters">Why does ISO 8583 use the numeric code instead of the letters?</h3>
<p>Numeric fields pack into BCD, which halves the bytes on binary links, and the standard was written for mainframe hosts that preferred fixed numeric formats. The letters are for people; the digits are for the wire.</p>
<h3 id="how-do-i-know-how-many-decimals-an-amount-has">How do I know how many decimals an amount has?</h3>
<p>From the currency's minor-unit exponent in this table, never from the amount itself: DE 4 is always twelve digits with no decimal point. <code>JPY</code> has 0, most currencies 2, Gulf dinars 3. EMV cards carry the exponent in tag <code>5F36</code> for the same reason.</p>
<h3 id="what-are-the-codes-999-and-963">What are the codes 999 and 963?</h3>
<p><code>XXX</code> (999) means no currency, used for transactions that carry no monetary amount; <code>XTS</code> (963) is reserved for testing. Test hosts sometimes accept <code>963</code> to mark synthetic traffic.</p>
<p>Related: <a href="/blogs/iso8583-data-elements-complete-list">ISO 8583 data elements, complete list</a>, <a href="/blogs/merchant-category-codes-mcc-list">merchant category codes</a>, <a href="/blogs/understanding-iso8583-message-format">understanding the ISO 8583 message format</a>.</p>
`;var n=[{id:`complete-list-of-iso-4217-currency-codes`,text:`Complete list of ISO 4217 currency codes`},{id:`special-and-non-national-codes`,text:`Special and non-national codes`},{id:`currency-fields-in-an-iso-8583-message`,text:`Currency fields in an ISO 8583 message`},{id:`how-to-use-this-with-the-tools`,text:`How to use this with the tools`},{id:`frequently-asked-questions`,text:`Frequently asked questions`}];var e=[{id:`emv-tag-dictionary`,label:`EMV Tag Dictionary`,blurb:`Look up any EMV tag by number or name, with its format, length, source and meaning.`,href:`/tools/app/emv-tag-dictionary`}];export{d as html,t as tail,n as toc,e as tools};