var t=`<p>An <strong>EMV tag</strong> is the identifier of one data object in the BER-TLV data a chip card and a terminal exchange: one or two bytes that say what the value is (tag <code>9F02</code> is the amount authorised, <code>5A</code> the PAN, <code>95</code> the terminal verification results), followed by a length and the value itself. EMV Book 3 Annex A defines the common set; Visa, Mastercard and the other kernels add proprietary tags on top. This list has 254 tags, the same dictionary the ISO8583Studio EMV Tag Dictionary and EMV Data Parser use, sorted by tag.</p>
<p>The <strong>Source</strong> column says who creates the object (ICC for the card, Terminal, Issuer); <strong>Template</strong> is the constructed tag the object normally sits inside (<code>70</code> and <code>77</code> are record and response templates, <code>6F</code> and <code>A5</code> the FCI, <code>BF0C</code> the FCI issuer discretionary data, <code>-</code> for objects that travel on their own). Formats follow EMV: <code>n</code> numeric, <code>cn</code> compressed numeric, <code>an</code>/<code>ans</code> text, <code>b</code> binary, <code>var</code> variable.</p>
<h2 id="complete-list-of-emv-tags">Complete list of EMV tags</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Tag</th>
<th>Name</th>
<th>Source</th>
<th>Format</th>
<th>Length</th>
<th>Template</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>42</code></td>
<td>Issuer Identification Number (IIN)</td>
<td>ICC</td>
<td><code>n 6</code></td>
<td>3</td>
<td>BF0C or 73</td>
<td>The number that identifies the major industry and the card issuer and that forms the first part of the PAN.</td>
</tr>
<tr>
<td><code>4F</code></td>
<td>Application Dedicated File (ADF) Name</td>
<td>ICC</td>
<td><code>b</code></td>
<td>5-16</td>
<td>61</td>
<td>Identifies the application as described in ISO/IEC 7816-5 (RID + PIX).</td>
</tr>
<tr>
<td><code>50</code></td>
<td>Application Label</td>
<td>ICC</td>
<td><code>ans 1-16</code></td>
<td>1-16</td>
<td>61 or A5</td>
<td>Mnemonic associated with the AID according to ISO/IEC 7816-5.</td>
</tr>
<tr>
<td><code>56</code></td>
<td>Track 1 Data</td>
<td>ICC</td>
<td><code>ans</code></td>
<td>var</td>
<td>70 or 77</td>
<td>Track 1 data per ISO/IEC 7813 Structure B, without sentinels and LRC.</td>
</tr>
<tr>
<td><code>57</code></td>
<td>Track 2 Equivalent Data</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 19</td>
<td>70 or 77</td>
<td>Contains the data elements of track 2 according to ISO/IEC 7813, excluding start sentinel, end sentinel and LRC.</td>
</tr>
<tr>
<td><code>5A</code></td>
<td>Application Primary Account Number (PAN)</td>
<td>ICC</td>
<td><code>cn var. up to 19</code></td>
<td>up to 10</td>
<td>70 or 77</td>
<td>Valid cardholder account number.</td>
</tr>
<tr>
<td><code>61</code></td>
<td>Application Template</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 252</td>
<td>70</td>
<td>Contains one or more data objects relevant to an application directory entry according to ISO/IEC 7816-5.</td>
</tr>
<tr>
<td><code>6F</code></td>
<td>File Control Information (FCI) Template</td>
<td>ICC</td>
<td><code>var</code></td>
<td>up to 252</td>
<td>-</td>
<td>Identifies the FCI template according to ISO/IEC 7816-4.</td>
</tr>
<tr>
<td><code>70</code></td>
<td>READ RECORD Response Message Template</td>
<td>ICC</td>
<td><code>var</code></td>
<td>up to 252</td>
<td>-</td>
<td>Contains the contents of the record read.</td>
</tr>
<tr>
<td><code>71</code></td>
<td>Issuer Script Template 1</td>
<td>Issuer</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Contains proprietary issuer data for transmission to the ICC before the second GENERATE AC command.</td>
</tr>
<tr>
<td><code>72</code></td>
<td>Issuer Script Template 2</td>
<td>Issuer</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Contains proprietary issuer data for transmission to the ICC after the second GENERATE AC command.</td>
</tr>
<tr>
<td><code>73</code></td>
<td>Directory Discretionary Template</td>
<td>ICC</td>
<td><code>var</code></td>
<td>up to 252</td>
<td>61</td>
<td>Issuer discretionary part of the directory according to ISO/IEC 7816-5.</td>
</tr>
<tr>
<td><code>77</code></td>
<td>Response Message Template Format 2</td>
<td>ICC</td>
<td><code>var</code></td>
<td>up to 252</td>
<td>-</td>
<td>Contains the data objects (with tags and lengths) returned by the ICC in response to a command.</td>
</tr>
<tr>
<td><code>80</code></td>
<td>Response Message Template Format 1</td>
<td>ICC</td>
<td><code>var</code></td>
<td>up to 252</td>
<td>-</td>
<td>Contains the data objects (without tags and lengths) returned by the ICC in response to a command.</td>
</tr>
<tr>
<td><code>81</code></td>
<td>Amount, Authorised (Binary)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Authorised amount of the transaction (excluding adjustments).</td>
</tr>
<tr>
<td><code>82</code></td>
<td>Application Interchange Profile</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>77 or 80</td>
<td>Indicates the capabilities of the card to support specific functions in the application.</td>
</tr>
<tr>
<td><code>83</code></td>
<td>Command Template</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Identifies the data field of a command message.</td>
</tr>
<tr>
<td><code>84</code></td>
<td>Dedicated File (DF) Name</td>
<td>ICC</td>
<td><code>b</code></td>
<td>5-16</td>
<td>6F</td>
<td>Identifies the name of the DF as described in ISO/IEC 7816-4.</td>
</tr>
<tr>
<td><code>86</code></td>
<td>Issuer Script Command</td>
<td>Issuer</td>
<td><code>b</code></td>
<td>up to 261</td>
<td>71 or 72</td>
<td>Contains a command for transmission to the ICC.</td>
</tr>
<tr>
<td><code>87</code></td>
<td>Application Priority Indicator</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>61 or A5</td>
<td>Indicates the priority of a given application or group of applications in a directory.</td>
</tr>
<tr>
<td><code>88</code></td>
<td>Short File Identifier (SFI)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>A5</td>
<td>Identifies the AEF referenced in commands related to a given ADF or DDF.</td>
</tr>
<tr>
<td><code>89</code></td>
<td>Authorisation Code</td>
<td>Issuer</td>
<td><code>var</code></td>
<td>6</td>
<td>-</td>
<td>Value generated by the authorisation authority for an approved transaction.</td>
</tr>
<tr>
<td><code>8A</code></td>
<td>Authorisation Response Code</td>
<td>Issuer/Terminal</td>
<td><code>an 2</code></td>
<td>2</td>
<td>-</td>
<td>Code that defines the disposition of a message.</td>
</tr>
<tr>
<td><code>8C</code></td>
<td>Card Risk Management Data Object List 1 (CDOL1)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 252</td>
<td>70 or 77</td>
<td>List of data objects (tag and length) to be passed to the ICC in the first GENERATE AC command.</td>
</tr>
<tr>
<td><code>8D</code></td>
<td>Card Risk Management Data Object List 2 (CDOL2)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 252</td>
<td>70 or 77</td>
<td>List of data objects (tag and length) to be passed to the ICC in the second GENERATE AC command.</td>
</tr>
<tr>
<td><code>8E</code></td>
<td>Cardholder Verification Method (CVM) List</td>
<td>ICC</td>
<td><code>b</code></td>
<td>10-252</td>
<td>70 or 77</td>
<td>Identifies a method of verification of the cardholder supported by the application.</td>
</tr>
<tr>
<td><code>8F</code></td>
<td>Certification Authority Public Key Index</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Identifies the certification authority's public key in conjunction with the RID.</td>
</tr>
<tr>
<td><code>90</code></td>
<td>Issuer Public Key Certificate</td>
<td>ICC</td>
<td><code>b</code></td>
<td>NCA</td>
<td>70 or 77</td>
<td>Issuer public key certified by a certification authority.</td>
</tr>
<tr>
<td><code>91</code></td>
<td>Issuer Authentication Data</td>
<td>Issuer</td>
<td><code>b</code></td>
<td>8-16</td>
<td>-</td>
<td>Data sent to the ICC for online issuer authentication.</td>
</tr>
<tr>
<td><code>92</code></td>
<td>Issuer Public Key Remainder</td>
<td>ICC</td>
<td><code>b</code></td>
<td>NI - NCA + 36</td>
<td>70 or 77</td>
<td>Remaining digits of the Issuer Public Key Modulus.</td>
</tr>
<tr>
<td><code>93</code></td>
<td>Signed Static Application Data</td>
<td>ICC</td>
<td><code>b</code></td>
<td>NI</td>
<td>70 or 77</td>
<td>Digital signature on critical application parameters for SDA.</td>
</tr>
<tr>
<td><code>94</code></td>
<td>Application File Locator (AFL)</td>
<td>ICC</td>
<td><code>var</code></td>
<td>up to 252</td>
<td>77 or 80</td>
<td>Indicates the location (SFI, range of records) of the AEFs related to a given application.</td>
</tr>
<tr>
<td><code>95</code></td>
<td>Terminal Verification Results</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>5</td>
<td>-</td>
<td>Status of the different functions as seen from the terminal.</td>
</tr>
<tr>
<td><code>97</code></td>
<td>Transaction Certificate Data Object List (TDOL)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 252</td>
<td>70 or 77</td>
<td>List of data objects (tag and length) to be used by the terminal in generating the TC Hash Value.</td>
</tr>
<tr>
<td><code>98</code></td>
<td>Transaction Certificate (TC) Hash Value</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>20</td>
<td>-</td>
<td>Result of a hash function specified in Book 2, Annex B3.1.</td>
</tr>
<tr>
<td><code>99</code></td>
<td>Transaction Personal Identification Number (PIN) Data</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Data entered by the cardholder for the purpose of the PIN verification.</td>
</tr>
<tr>
<td><code>9A</code></td>
<td>Transaction Date</td>
<td>Terminal</td>
<td><code>n 6 (YYMMDD)</code></td>
<td>3</td>
<td>-</td>
<td>Local date that the transaction was authorised.</td>
</tr>
<tr>
<td><code>9B</code></td>
<td>Transaction Status Information</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Indicates the functions performed in a transaction.</td>
</tr>
<tr>
<td><code>9C</code></td>
<td>Transaction Type</td>
<td>Terminal</td>
<td><code>n 2</code></td>
<td>1</td>
<td>-</td>
<td>Indicates the type of financial transaction, represented by the first two digits of the ISO 8583:1987 Processing Code.</td>
</tr>
<tr>
<td><code>9D</code></td>
<td>Directory Definition File (DDF) Name</td>
<td>ICC</td>
<td><code>b</code></td>
<td>5-16</td>
<td>61</td>
<td>Identifies the name of a DF associated with a directory.</td>
</tr>
<tr>
<td><code>A5</code></td>
<td>File Control Information (FCI) Proprietary Template</td>
<td>ICC</td>
<td><code>var</code></td>
<td>var</td>
<td>6F</td>
<td>Identifies the data object proprietary to this specification in the FCI template according to ISO/IEC 7816-4.</td>
</tr>
<tr>
<td><code>5F20</code></td>
<td>Cardholder Name</td>
<td>ICC</td>
<td><code>ans 2-26</code></td>
<td>2-26</td>
<td>70 or 77</td>
<td>Indicates cardholder name according to ISO 7813.</td>
</tr>
<tr>
<td><code>5F24</code></td>
<td>Application Expiration Date</td>
<td>ICC</td>
<td><code>n 6 (YYMMDD)</code></td>
<td>3</td>
<td>70 or 77</td>
<td>Date after which application expires.</td>
</tr>
<tr>
<td><code>5F25</code></td>
<td>Application Effective Date</td>
<td>ICC</td>
<td><code>n 6 (YYMMDD)</code></td>
<td>3</td>
<td>70 or 77</td>
<td>Date from which the application may be used.</td>
</tr>
<tr>
<td><code>5F28</code></td>
<td>Issuer Country Code</td>
<td>ICC</td>
<td><code>n 3</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Indicates the country of the issuer according to ISO 3166.</td>
</tr>
<tr>
<td><code>5F2A</code></td>
<td>Transaction Currency Code</td>
<td>Terminal</td>
<td><code>n 3</code></td>
<td>2</td>
<td>-</td>
<td>Indicates the currency code of the transaction according to ISO 4217.</td>
</tr>
<tr>
<td><code>5F2D</code></td>
<td>Language Preference</td>
<td>ICC</td>
<td><code>an 2-8</code></td>
<td>2-8</td>
<td>A5</td>
<td>1-4 languages stored in order of preference, each represented by 2 alphabetical characters according to ISO 639.</td>
</tr>
<tr>
<td><code>5F30</code></td>
<td>Service Code</td>
<td>ICC</td>
<td><code>n 3</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Service code as defined in ISO/IEC 7813 for track 1 and track 2.</td>
</tr>
<tr>
<td><code>5F34</code></td>
<td>Application PAN Sequence Number</td>
<td>ICC</td>
<td><code>n 2</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Identifies and differentiates cards with the same PAN.</td>
</tr>
<tr>
<td><code>5F36</code></td>
<td>Transaction Currency Exponent</td>
<td>Terminal</td>
<td><code>n 1</code></td>
<td>1</td>
<td>-</td>
<td>Indicates the implied position of the decimal point from the right of the transaction amount.</td>
</tr>
<tr>
<td><code>5F50</code></td>
<td>Issuer URL</td>
<td>ICC</td>
<td><code>ans</code></td>
<td>var</td>
<td>BF0C or 73</td>
<td>The URL provides the location of the Issuer's Library Server on the Internet.</td>
</tr>
<tr>
<td><code>5F53</code></td>
<td>International Bank Account Number (IBAN)</td>
<td>ICC</td>
<td><code>var</code></td>
<td>up to 34</td>
<td>BF0C or 73</td>
<td>Uniquely identifies the account of a customer at a financial institution as defined in ISO 13616.</td>
</tr>
<tr>
<td><code>5F54</code></td>
<td>Bank Identifier Code (BIC)</td>
<td>ICC</td>
<td><code>var</code></td>
<td>8 or 11</td>
<td>BF0C or 73</td>
<td>Uniquely identifies a bank as defined in ISO 9362.</td>
</tr>
<tr>
<td><code>5F55</code></td>
<td>Issuer Country Code (alpha2 format)</td>
<td>ICC</td>
<td><code>a 2</code></td>
<td>2</td>
<td>BF0C or 73</td>
<td>Indicates the country of the issuer as defined in ISO 3166 (using a 2 character alphabetic code).</td>
</tr>
<tr>
<td><code>5F56</code></td>
<td>Issuer Country Code (alpha3 format)</td>
<td>ICC</td>
<td><code>a 3</code></td>
<td>3</td>
<td>BF0C or 73</td>
<td>Indicates the country of the issuer as defined in ISO 3166 (using a 3 character alphabetic code).</td>
</tr>
<tr>
<td><code>5F57</code></td>
<td>Account Type</td>
<td>Terminal</td>
<td><code>n 2</code></td>
<td>1</td>
<td>-</td>
<td>Indicates the type of account selected on the terminal, coded as specified in Annex G.</td>
</tr>
<tr>
<td><code>9F01</code></td>
<td>Acquirer Identifier</td>
<td>Terminal</td>
<td><code>n 6-11</code></td>
<td>6</td>
<td>-</td>
<td>Uniquely identifies the acquirer within each payment system.</td>
</tr>
<tr>
<td><code>9F02</code></td>
<td>Amount, Authorised (Numeric)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Authorised amount of the transaction (excluding adjustments).</td>
</tr>
<tr>
<td><code>9F03</code></td>
<td>Amount, Other (Numeric)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Secondary amount associated with the transaction representing a cashback amount.</td>
</tr>
<tr>
<td><code>9F04</code></td>
<td>Amount, Other (Binary)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Secondary amount associated with the transaction representing a cashback amount.</td>
</tr>
<tr>
<td><code>9F05</code></td>
<td>Application Discretionary Data</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1-32</td>
<td>70 or 77</td>
<td>Issuer or payment system specified data relating to the application.</td>
</tr>
<tr>
<td><code>9F06</code></td>
<td>Application Identifier (AID) - terminal</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>5-16</td>
<td>-</td>
<td>Identifies the application as described in ISO/IEC 7816-5.</td>
</tr>
<tr>
<td><code>9F07</code></td>
<td>Application Usage Control</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Indicates issuer's specified restrictions on the geographic usage and services allowed for the application.</td>
</tr>
<tr>
<td><code>9F08</code></td>
<td>Application Version Number</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Version number assigned by the payment system for the application.</td>
</tr>
<tr>
<td><code>9F09</code></td>
<td>Application Version Number - terminal</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Version number assigned by the payment system for the application.</td>
</tr>
<tr>
<td><code>9F0B</code></td>
<td>Cardholder Name Extended</td>
<td>ICC</td>
<td><code>ans 27-45</code></td>
<td>27-45</td>
<td>70 or 77</td>
<td>Indicates the whole cardholder name when greater than 26 characters using the same coding convention as in ISO 7813.</td>
</tr>
<tr>
<td><code>9F0D</code></td>
<td>Issuer Action Code - Default</td>
<td>ICC</td>
<td><code>b</code></td>
<td>5</td>
<td>70 or 77</td>
<td>Specifies the issuer's conditions that cause a transaction to be rejected if it might have been approved online, but the terminal is unable to process the transaction online.</td>
</tr>
<tr>
<td><code>9F0E</code></td>
<td>Issuer Action Code - Denial</td>
<td>ICC</td>
<td><code>b</code></td>
<td>5</td>
<td>70 or 77</td>
<td>Specifies the issuer's conditions that cause the denial of a transaction without attempt to go online.</td>
</tr>
<tr>
<td><code>9F0F</code></td>
<td>Issuer Action Code - Online</td>
<td>ICC</td>
<td><code>b</code></td>
<td>5</td>
<td>70 or 77</td>
<td>Specifies the issuer's conditions that cause a transaction to be transmitted online.</td>
</tr>
<tr>
<td><code>9F10</code></td>
<td>Issuer Application Data</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 32</td>
<td>77 or 80</td>
<td>Contains proprietary application data for transmission to the issuer in an online transaction.</td>
</tr>
<tr>
<td><code>9F11</code></td>
<td>Issuer Code Table Index</td>
<td>ICC</td>
<td><code>n 2</code></td>
<td>1</td>
<td>A5</td>
<td>Indicates the code table according to ISO/IEC 8859 for displaying the Application Preferred Name.</td>
</tr>
<tr>
<td><code>9F12</code></td>
<td>Application Preferred Name</td>
<td>ICC</td>
<td><code>ans 1-16</code></td>
<td>1-16</td>
<td>61 or A5</td>
<td>Preferred mnemonic associated with the AID.</td>
</tr>
<tr>
<td><code>9F13</code></td>
<td>Last Online Application Transaction Counter (ATC) Register</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>ATC value of the last transaction that went online.</td>
</tr>
<tr>
<td><code>9F14</code></td>
<td>Lower Consecutive Offline Limit</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Issuer-specified preference for the maximum number of consecutive offline transactions for this ICC application allowed in a terminal with online capability.</td>
</tr>
<tr>
<td><code>9F15</code></td>
<td>Merchant Category Code</td>
<td>Terminal</td>
<td><code>n 4</code></td>
<td>2</td>
<td>-</td>
<td>Classifies the type of business being done by the merchant, represented according to ISO 8583:1993 for Card Acceptor Business Code.</td>
</tr>
<tr>
<td><code>9F16</code></td>
<td>Merchant Identifier</td>
<td>Terminal</td>
<td><code>ans 15</code></td>
<td>15</td>
<td>-</td>
<td>When concatenated with the Acquirer Identifier, uniquely identifies a given merchant.</td>
</tr>
<tr>
<td><code>9F17</code></td>
<td>Personal Identification Number (PIN) Try Counter</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Number of PIN tries remaining.</td>
</tr>
<tr>
<td><code>9F18</code></td>
<td>Issuer Script Identifier</td>
<td>Issuer</td>
<td><code>b</code></td>
<td>4</td>
<td>71 or 72</td>
<td>Identification of the Issuer Script.</td>
</tr>
<tr>
<td><code>9F1A</code></td>
<td>Terminal Country Code</td>
<td>Terminal</td>
<td><code>n 3</code></td>
<td>2</td>
<td>-</td>
<td>Indicates the country of the terminal, represented according to ISO 3166.</td>
</tr>
<tr>
<td><code>9F1B</code></td>
<td>Terminal Floor Limit</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Indicates the floor limit in the terminal in conjunction with the AID.</td>
</tr>
<tr>
<td><code>9F1C</code></td>
<td>Terminal Identification</td>
<td>Terminal</td>
<td><code>an 8</code></td>
<td>8</td>
<td>-</td>
<td>Designates the unique location of a terminal at a merchant.</td>
</tr>
<tr>
<td><code>9F1D</code></td>
<td>Terminal Risk Management Data</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1-8</td>
<td>-</td>
<td>Application-specific value used by the card for risk management purposes.</td>
</tr>
<tr>
<td><code>9F1E</code></td>
<td>Interface Device (IFD) Serial Number</td>
<td>Terminal</td>
<td><code>an 8</code></td>
<td>8</td>
<td>-</td>
<td>Unique and permanent serial number assigned to the IFD by the manufacturer.</td>
</tr>
<tr>
<td><code>9F1F</code></td>
<td>Track 1 Discretionary Data</td>
<td>ICC</td>
<td><code>ans</code></td>
<td>var</td>
<td>70 or 77</td>
<td>Discretionary part of track 1 according to ISO/IEC 7813.</td>
</tr>
<tr>
<td><code>9F20</code></td>
<td>Track 2 Discretionary Data</td>
<td>ICC</td>
<td><code>cn</code></td>
<td>var</td>
<td>70 or 77</td>
<td>Discretionary part of track 2 according to ISO/IEC 7813.</td>
</tr>
<tr>
<td><code>9F21</code></td>
<td>Transaction Time</td>
<td>Terminal</td>
<td><code>n 6 (HHMMSS)</code></td>
<td>3</td>
<td>-</td>
<td>Local time that the transaction was authorised.</td>
</tr>
<tr>
<td><code>9F22</code></td>
<td>Certification Authority Public Key Index - terminal</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Identifies the certification authority's public key in conjunction with the RID.</td>
</tr>
<tr>
<td><code>9F23</code></td>
<td>Upper Consecutive Offline Limit</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Issuer-specified preference for the maximum number of consecutive offline transactions for this ICC application allowed in a terminal without online capability.</td>
</tr>
<tr>
<td><code>9F26</code></td>
<td>Application Cryptogram</td>
<td>ICC</td>
<td><code>b</code></td>
<td>8</td>
<td>77 or 80</td>
<td>Cryptogram returned by the ICC in response of the GENERATE AC command.</td>
</tr>
<tr>
<td><code>9F27</code></td>
<td>Cryptogram Information Data</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>77 or 80</td>
<td>Indicates the type of cryptogram and the actions to be performed by the terminal.</td>
</tr>
<tr>
<td><code>9F2D</code></td>
<td>ICC PIN Encipherment Public Key Certificate</td>
<td>ICC</td>
<td><code>b</code></td>
<td>NI</td>
<td>70 or 77</td>
<td>ICC PIN Encipherment Public Key certified by the issuer.</td>
</tr>
<tr>
<td><code>9F2E</code></td>
<td>ICC PIN Encipherment Public Key Exponent</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1 or 3</td>
<td>70 or 77</td>
<td>ICC PIN Encipherment Public Key Exponent used for PIN encipherment.</td>
</tr>
<tr>
<td><code>9F2F</code></td>
<td>ICC PIN Encipherment Public Key Remainder</td>
<td>ICC</td>
<td><code>b</code></td>
<td>NPE - NI + 42</td>
<td>70 or 77</td>
<td>Remaining digits of the ICC PIN Encipherment Public Key Modulus.</td>
</tr>
<tr>
<td><code>9F32</code></td>
<td>Issuer Public Key Exponent</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1 or 3</td>
<td>70 or 77</td>
<td>Issuer public key exponent used for the verification of the Signed Static Application Data and the ICC Public Key Certificate.</td>
</tr>
<tr>
<td><code>9F33</code></td>
<td>Terminal Capabilities</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>3</td>
<td>-</td>
<td>Indicates the card data input, CVM, and security capabilities of the terminal.</td>
</tr>
<tr>
<td><code>9F34</code></td>
<td>Cardholder Verification Method (CVM) Results</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>3</td>
<td>-</td>
<td>Indicates the results of the last CVM performed.</td>
</tr>
<tr>
<td><code>9F35</code></td>
<td>Terminal Type</td>
<td>Terminal</td>
<td><code>n 2</code></td>
<td>1</td>
<td>-</td>
<td>Indicates the environment of the terminal, its communications capability, and its operational control.</td>
</tr>
<tr>
<td><code>9F36</code></td>
<td>Application Transaction Counter (ATC)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>77 or 80</td>
<td>Counter maintained by the application in the ICC (incrementing the ATC is managed by the ICC).</td>
</tr>
<tr>
<td><code>9F37</code></td>
<td>Unpredictable Number</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Value to provide variability and uniqueness to the generation of a cryptogram.</td>
</tr>
<tr>
<td><code>9F38</code></td>
<td>Processing Options Data Object List (PDOL)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>var</td>
<td>A5</td>
<td>Contains a list of terminal resident data objects (tags and lengths) needed by the ICC in processing the GET PROCESSING OPTIONS command.</td>
</tr>
<tr>
<td><code>9F39</code></td>
<td>Point-of-Service (POS) Entry Mode</td>
<td>Terminal</td>
<td><code>n 2</code></td>
<td>1</td>
<td>-</td>
<td>Indicates the method by which the PAN was entered, according to the first two digits of the ISO 8583:1987 POS Entry Mode.</td>
</tr>
<tr>
<td><code>9F3A</code></td>
<td>Amount, Reference Currency</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Authorised amount expressed in the reference currency.</td>
</tr>
<tr>
<td><code>9F3B</code></td>
<td>Application Reference Currency</td>
<td>ICC</td>
<td><code>n 3</code></td>
<td>2-8</td>
<td>70 or 77</td>
<td>1-4 currency codes used between the terminal and the ICC when the Transaction Currency Code is different from the Application Currency Code.</td>
</tr>
<tr>
<td><code>9F3C</code></td>
<td>Transaction Reference Currency Code</td>
<td>Terminal</td>
<td><code>n 3</code></td>
<td>2</td>
<td>-</td>
<td>Code defining the common currency used by the terminal in case the Transaction Currency Code is different from the Application Currency Code.</td>
</tr>
<tr>
<td><code>9F3D</code></td>
<td>Transaction Reference Currency Exponent</td>
<td>Terminal</td>
<td><code>n 1</code></td>
<td>1</td>
<td>-</td>
<td>Indicates the implied position of the decimal point from the right of the transaction amount, with the Transaction Reference Currency Code represented according to ISO 4217.</td>
</tr>
<tr>
<td><code>9F40</code></td>
<td>Additional Terminal Capabilities</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>5</td>
<td>-</td>
<td>Indicates the data input and output capabilities of the terminal.</td>
</tr>
<tr>
<td><code>9F41</code></td>
<td>Transaction Sequence Counter</td>
<td>Terminal</td>
<td><code>n 4-8</code></td>
<td>2-4</td>
<td>-</td>
<td>Counter maintained by the terminal that is incremented by one for each transaction.</td>
</tr>
<tr>
<td><code>9F42</code></td>
<td>Application Currency Code</td>
<td>ICC</td>
<td><code>n 3</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Indicates the currency in which the account is managed according to ISO 4217.</td>
</tr>
<tr>
<td><code>9F43</code></td>
<td>Application Currency Exponent</td>
<td>ICC</td>
<td><code>n 1</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Indicates the implied position of the decimal point from the right of the amount represented according to ISO 4217.</td>
</tr>
<tr>
<td><code>9F44</code></td>
<td>Application Currency Exponent</td>
<td>ICC</td>
<td><code>n 1</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Indicates the implied position of the decimal point from the right of the amount represented according to ISO 4217.</td>
</tr>
<tr>
<td><code>9F45</code></td>
<td>Data Authentication Code</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>An issuer assigned value that is retained by the terminal during the verification process of the Signed Static Application Data.</td>
</tr>
<tr>
<td><code>9F46</code></td>
<td>ICC Public Key Certificate</td>
<td>ICC</td>
<td><code>b</code></td>
<td>NI</td>
<td>70 or 77</td>
<td>ICC Public Key certified by the issuer.</td>
</tr>
<tr>
<td><code>9F47</code></td>
<td>ICC Public Key Exponent</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1 to 3</td>
<td>70 or 77</td>
<td>ICC Public Key Exponent used for the verification of the Signed Dynamic Application Data.</td>
</tr>
<tr>
<td><code>9F48</code></td>
<td>ICC Public Key Remainder</td>
<td>ICC</td>
<td><code>b</code></td>
<td>NIC - NI + 42</td>
<td>70 or 77</td>
<td>Remaining digits of the ICC Public Key Modulus.</td>
</tr>
<tr>
<td><code>9F49</code></td>
<td>Dynamic Data Authentication Data Object List (DDOL)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 252</td>
<td>70 or 77</td>
<td>List of data objects (tag and length) to be passed to the ICC in the INTERNAL AUTHENTICATE command.</td>
</tr>
<tr>
<td><code>9F4A</code></td>
<td>Static Data Authentication Tag List</td>
<td>ICC</td>
<td><code>-</code></td>
<td>var</td>
<td>70 or 77</td>
<td>List of tags of primitive data objects defined in this specification whose value fields are to be included in the Signed Static or Dynamic Application Data.</td>
</tr>
<tr>
<td><code>9F4B</code></td>
<td>Signed Dynamic Application Data</td>
<td>ICC</td>
<td><code>b</code></td>
<td>NIC</td>
<td>77 or 80</td>
<td>Digital signature on critical application parameters for DDA or CDA.</td>
</tr>
<tr>
<td><code>9F4C</code></td>
<td>ICC Dynamic Number</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2-8</td>
<td>-</td>
<td>Time-variant number generated by the ICC, to be captured by the terminal.</td>
</tr>
<tr>
<td><code>9F4D</code></td>
<td>Log Entry</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>BF0C</td>
<td>Provides the SFI of the Transaction Log file and its number of records.</td>
</tr>
<tr>
<td><code>9F4E</code></td>
<td>Merchant Name and Location</td>
<td>Terminal</td>
<td><code>ans</code></td>
<td>var</td>
<td>-</td>
<td>Indicates the name and location of the merchant.</td>
</tr>
<tr>
<td><code>9F4F</code></td>
<td>Log Format</td>
<td>ICC</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>List (in tag and length format) of data objects representing the logged data elements that are passed to the terminal when a transaction log record is read.</td>
</tr>
<tr>
<td><code>9F50</code></td>
<td>Offline Accumulator Balance (Mastercard)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Kernel 2: the offline accumulator balance (M/Chip Advance).</td>
</tr>
<tr>
<td><code>9F51</code></td>
<td>Application Currency Code / DRDOL (Mastercard)</td>
<td>ICC</td>
<td><code>n 3</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Application currency code for M/Chip (also DRDOL in kernel 2).</td>
</tr>
<tr>
<td><code>9F52</code></td>
<td>Application Default Action (ADA) / Terminal Compatibility Indicator (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Card issuer action codes for M/Chip.</td>
</tr>
<tr>
<td><code>9F53</code></td>
<td>Consecutive Transaction Limit (International) / Transaction Category Code (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Mastercard: consecutive transaction limit (international); kernel 2: Transaction Category Code.</td>
</tr>
<tr>
<td><code>9F54</code></td>
<td>Cumulative Total Transaction Amount Limit (Mastercard)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>70 or 77</td>
<td>Cumulative total transaction amount limit for M/Chip offline risk management.</td>
</tr>
<tr>
<td><code>9F55</code></td>
<td>Geographic Indicator / Issuer Authentication Flags (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>70 or 77</td>
<td>M/Chip geographic indicator; CAP IAF (Issuer Authentication Flags) when used with CAP.</td>
</tr>
<tr>
<td><code>9F56</code></td>
<td>Issuer Authentication Indicator / Issuer Proprietary Bitmap (IPB) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>var</td>
<td>70 or 77</td>
<td>Indicates whether issuer authentication is mandatory; CAP: Issuer Proprietary Bitmap selecting the token bits.</td>
</tr>
<tr>
<td><code>9F57</code></td>
<td>Issuer Country Code (Mastercard)</td>
<td>ICC</td>
<td><code>n 3</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Issuer country code for M/Chip.</td>
</tr>
<tr>
<td><code>9F58</code></td>
<td>Lower Consecutive Offline Limit (Card Check) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Lower consecutive offline limit checked by the card (M/Chip).</td>
</tr>
<tr>
<td><code>9F59</code></td>
<td>Upper Consecutive Offline Limit (Card Check) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Upper consecutive offline limit checked by the card (M/Chip).</td>
</tr>
<tr>
<td><code>9F5A</code></td>
<td>Application Program Identifier (Program ID) (Visa)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1-16</td>
<td>70 or 77</td>
<td>Identifies the program under which the card application was issued (Visa Application Program ID).</td>
</tr>
<tr>
<td><code>9F5B</code></td>
<td>Issuer Script Results (Visa)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Indicates the result of the terminal script processing (also DF Name in some kernels).</td>
</tr>
<tr>
<td><code>9F5C</code></td>
<td>Cumulative Total Transaction Amount Upper Limit / DS Requested Operator ID (Mastercard)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>70 or 77</td>
<td>Upper limit for the cumulative offline amount; Data Storage requested operator ID in kernel 2.</td>
</tr>
<tr>
<td><code>9F5D</code></td>
<td>Available Offline Spending Amount (AOSA) (Mastercard)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>77 or 80</td>
<td>Kernel 2: the amount still available for offline spending; also Application Capabilities Information in some docs.</td>
</tr>
<tr>
<td><code>9F5D</code></td>
<td>D-PAS Kernel Indicator (Discover)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>D-PAS: kernel indicator (Discover meaning of 9F5D).</td>
</tr>
<tr>
<td><code>9F5E</code></td>
<td>Data Storage Identifier (DS ID) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>8-11</td>
<td>-</td>
<td>Constructed as the PAN padded with PSN, used for Mastercard Data Storage key derivation.</td>
</tr>
<tr>
<td><code>9F60</code></td>
<td>CVC3 (Track 1) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>77 or 80</td>
<td>Dynamic Card Validation Code for track 1 (PayPass mag-stripe).</td>
</tr>
<tr>
<td><code>9F61</code></td>
<td>CVC3 (Track 2) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>77 or 80</td>
<td>Dynamic Card Validation Code for track 2 (PayPass mag-stripe).</td>
</tr>
<tr>
<td><code>9F62</code></td>
<td>PCVC3 (Track 1) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>6</td>
<td>70 or 77</td>
<td>Bitmap indicating which positions of track 1 discretionary data carry the CVC3.</td>
</tr>
<tr>
<td><code>9F63</code></td>
<td>PUNATC (Track 1) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>6</td>
<td>70 or 77</td>
<td>Bitmap indicating which positions of track 1 discretionary data carry the unpredictable number and ATC.</td>
</tr>
<tr>
<td><code>9F64</code></td>
<td>NATC (Track 1) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Number of ATC digits in track 1 discretionary data.</td>
</tr>
<tr>
<td><code>9F65</code></td>
<td>PCVC3 (Track 2) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Bitmap indicating which positions of track 2 discretionary data carry the CVC3.</td>
</tr>
<tr>
<td><code>9F66</code></td>
<td>Terminal Transaction Qualifiers (TTQ) (Visa)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Indicates reader capabilities, requirements and preferences to the card (Visa kernel 3 / EMV Book C-3).</td>
</tr>
<tr>
<td><code>9F66</code></td>
<td>PUNATC (Track 2) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>70 or 77</td>
<td>Bitmap indicating which positions of track 2 discretionary data carry the unpredictable number and ATC (Mastercard kernel 2 meaning of 9F66).</td>
</tr>
<tr>
<td><code>9F66</code></td>
<td>Terminal Transaction Qualifiers (Discover) (Discover)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>D-PAS: TTQ with Discover-specific bits.</td>
</tr>
<tr>
<td><code>9F67</code></td>
<td>NATC (Track 2) / MSD Offset (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>70 or 77</td>
<td>Number of ATC digits in track 2 discretionary data.</td>
</tr>
<tr>
<td><code>9F68</code></td>
<td>Card Additional Processes (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>4</td>
<td>70 or 77</td>
<td>Indicates the card's additional processing capabilities (Mastercard); Visa uses 9F68 for Card CVM Limit.</td>
</tr>
<tr>
<td><code>9F69</code></td>
<td>UDOL / Card Authentication Related Data (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>var</td>
<td>70 or 77</td>
<td>Unpredictable Number Data Object List (Mastercard mag-stripe); Visa fDDA Card Authentication Related Data.</td>
</tr>
<tr>
<td><code>9F6A</code></td>
<td>Unpredictable Number (Numeric) (Mastercard)</td>
<td>Terminal</td>
<td><code>n 8</code></td>
<td>4</td>
<td>-</td>
<td>Numeric unpredictable number for PayPass mag-stripe mode.</td>
</tr>
<tr>
<td><code>9F6B</code></td>
<td>Track 2 Data (contactless) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 19</td>
<td>70 or 77</td>
<td>Track 2 Data contains the data objects of the track 2 according to ISO/IEC 7813 (PayPass mag-stripe mode).</td>
</tr>
<tr>
<td><code>9F6C</code></td>
<td>Card Transaction Qualifiers (CTQ) (Visa)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>77 or 80</td>
<td>Used to indicate to the device the card CVM requirements, issuer preferences and card capabilities.</td>
</tr>
<tr>
<td><code>9F6D</code></td>
<td>Mag-stripe Application Version Number (Reader) (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Version number assigned by the payment system for the specific mag-stripe mode functionality of the Kernel.</td>
</tr>
<tr>
<td><code>9F6D</code></td>
<td>Contactless Reader Capabilities (Amex)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Expresspay: contactless reader capabilities (Amex meaning of 9F6D).</td>
</tr>
<tr>
<td><code>9F6E</code></td>
<td>Form Factor Indicator / Third Party Data (Visa)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>4+</td>
<td>77 or 80</td>
<td>Indicates the form factor of the consumer payment device and additional capabilities (Visa); Third Party Data for Mastercard.</td>
</tr>
<tr>
<td><code>9F6E</code></td>
<td>Enhanced Contactless Reader Capabilities (Amex)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Expresspay 3.x: enhanced contactless reader capabilities (Amex meaning of 9F6E).</td>
</tr>
<tr>
<td><code>9F6F</code></td>
<td>DS Slot Management Control (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Contains the data storage slot management control (Mastercard Data Storage, Book C-2).</td>
</tr>
<tr>
<td><code>9F70</code></td>
<td>Protected Data Envelope 1 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 192</td>
<td>-</td>
<td>Protected data envelope for Mastercard Data Storage.</td>
</tr>
<tr>
<td><code>9F71</code></td>
<td>Protected Data Envelope 2 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 192</td>
<td>-</td>
<td>Protected data envelope for Mastercard Data Storage.</td>
</tr>
<tr>
<td><code>9F71</code></td>
<td>Mobile CVM Results (Amex)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>3</td>
<td>-</td>
<td>Expresspay mobile CVM results.</td>
</tr>
<tr>
<td><code>9F72</code></td>
<td>Protected Data Envelope 3 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 192</td>
<td>-</td>
<td>Protected data envelope for Mastercard Data Storage.</td>
</tr>
<tr>
<td><code>9F73</code></td>
<td>Protected Data Envelope 4 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 192</td>
<td>-</td>
<td>Protected data envelope for Mastercard Data Storage.</td>
</tr>
<tr>
<td><code>9F74</code></td>
<td>Protected Data Envelope 5 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 192</td>
<td>-</td>
<td>Protected data envelope for Mastercard Data Storage.</td>
</tr>
<tr>
<td><code>9F74</code></td>
<td>Electronic Cash Issuer Authorization Code (UnionPay)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>6</td>
<td>-</td>
<td>QuickPass: electronic cash issuer authorization code.</td>
</tr>
<tr>
<td><code>9F75</code></td>
<td>Unprotected Data Envelope 1 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 192</td>
<td>-</td>
<td>Unprotected data envelope for Mastercard Data Storage.</td>
</tr>
<tr>
<td><code>9F76</code></td>
<td>Unprotected Data Envelope 2 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 192</td>
<td>-</td>
<td>Unprotected data envelope for Mastercard Data Storage.</td>
</tr>
<tr>
<td><code>9F77</code></td>
<td>VLP Funds Limit (Visa)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>70 or 77</td>
<td>Visa Low-value Payment funds limit on the card.</td>
</tr>
<tr>
<td><code>9F77</code></td>
<td>Electronic Cash Balance Limit (UnionPay)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>QuickPass: electronic cash balance limit.</td>
</tr>
<tr>
<td><code>9F78</code></td>
<td>VLP Single Transaction Limit (Visa)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>70 or 77</td>
<td>Visa Low-value Payment single transaction limit.</td>
</tr>
<tr>
<td><code>9F78</code></td>
<td>Electronic Cash Single Transaction Limit (UnionPay)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>QuickPass: electronic cash single transaction limit.</td>
</tr>
<tr>
<td><code>9F79</code></td>
<td>VLP Available Funds (Visa)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>70 or 77</td>
<td>Visa Low-value Payment available funds.</td>
</tr>
<tr>
<td><code>9F79</code></td>
<td>Electronic Cash Balance (UnionPay)</td>
<td>ICC</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>QuickPass: electronic cash balance.</td>
</tr>
<tr>
<td><code>9F7A</code></td>
<td>VLP Terminal Support Indicator (Visa)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Indicates whether the terminal supports Visa Low-value Payment.</td>
</tr>
<tr>
<td><code>9F7A</code></td>
<td>Electronic Cash Terminal Support Indicator (UnionPay)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>QuickPass: EC terminal support indicator.</td>
</tr>
<tr>
<td><code>9F7B</code></td>
<td>VLP Terminal Transaction Limit (Visa)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Visa Low-value Payment terminal transaction limit.</td>
</tr>
<tr>
<td><code>9F7B</code></td>
<td>Terminal Transaction Limit (Mastercard)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Reader contactless transaction limit (Mastercard kernel 2; Visa uses 9F7B for the VLP limit).</td>
</tr>
<tr>
<td><code>9F7B</code></td>
<td>Terminal Transaction Limit (JCB) (JCB)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>J/Speedy terminal transaction limit.</td>
</tr>
<tr>
<td><code>9F7B</code></td>
<td>Electronic Cash Terminal Transaction Limit (UnionPay)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>QuickPass: EC terminal transaction limit.</td>
</tr>
<tr>
<td><code>9F7C</code></td>
<td>Customer Exclusive Data (CED) (Visa)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>up to 32</td>
<td>77 or 80</td>
<td>Data exclusive to the issuer, returned in the GPO response for contactless transactions (Visa).</td>
</tr>
<tr>
<td><code>9F7C</code></td>
<td>Merchant Custom Data (Discover) (Discover)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>D-PAS: merchant custom data.</td>
</tr>
<tr>
<td><code>9F7D</code></td>
<td>DS Summary 1 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>8 or 16</td>
<td>77 or 80</td>
<td>Contains the hash of the data stored in the data storage (Mastercard).</td>
</tr>
<tr>
<td><code>9F7D</code></td>
<td>Application Specific Transparent Template (Amex)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Expresspay application-specific transparent template.</td>
</tr>
<tr>
<td><code>9F7E</code></td>
<td>Mobile Support Indicator (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Indicates the reader's mobile support (Mastercard kernel 2).</td>
</tr>
<tr>
<td><code>9F7E</code></td>
<td>Issuer Script Command / Application Version (JCB) (JCB)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>J/Speedy proprietary.</td>
</tr>
<tr>
<td><code>9F7F</code></td>
<td>Card Production Life Cycle (CPLC) Data (Generic)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>42</td>
<td>-</td>
<td>Card production life cycle history data as defined by GlobalPlatform.</td>
</tr>
<tr>
<td><code>9F7F</code></td>
<td>Card Production Life Cycle Data (JCB)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>42</td>
<td>-</td>
<td>J/Speedy: CPLC data.</td>
</tr>
<tr>
<td><code>9F7F</code></td>
<td>Card Production Life Cycle (UnionPay) (UnionPay)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>42</td>
<td>-</td>
<td>QuickPass: CPLC data.</td>
</tr>
<tr>
<td><code>BF0C</code></td>
<td>File Control Information (FCI) Issuer Discretionary Data</td>
<td>ICC</td>
<td><code>var</code></td>
<td>up to 222</td>
<td>A5</td>
<td>Issuer discretionary part of the FCI.</td>
</tr>
<tr>
<td><code>DF01</code></td>
<td>Reference PIN</td>
<td>ICC</td>
<td><code>n</code></td>
<td>var</td>
<td>-</td>
<td>Reference PIN used for offline plaintext PIN verification (proprietary; often used in simulators).</td>
</tr>
<tr>
<td><code>DF4A</code></td>
<td>Transaction Attributes (UnionPay)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>QuickPass transaction attributes.</td>
</tr>
<tr>
<td><code>DF4B</code></td>
<td>POS Cardholder Interaction Information (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>3</td>
<td>-</td>
<td>Kernel 2: indicates the result of cardholder interaction on the device.</td>
</tr>
<tr>
<td><code>DF60</code></td>
<td>DS Input (Card) (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>8</td>
<td>-</td>
<td>Data storage input value from the card (Mastercard Data Storage).</td>
</tr>
<tr>
<td><code>DF61</code></td>
<td>DS Digest H (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>8</td>
<td>-</td>
<td>Data storage digest H (Mastercard Data Storage).</td>
</tr>
<tr>
<td><code>DF62</code></td>
<td>DS ODS Info (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Data storage operator data set info.</td>
</tr>
<tr>
<td><code>DF63</code></td>
<td>DS ODS Term (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>up to 160</td>
<td>-</td>
<td>Data storage operator data set from the terminal.</td>
</tr>
<tr>
<td><code>9F8101</code></td>
<td>Terminal Country Code (Amex proprietary) (Amex)</td>
<td>Terminal</td>
<td><code>n 3</code></td>
<td>2</td>
<td>-</td>
<td>American Express Expresspay: proprietary terminal country code.</td>
</tr>
<tr>
<td><code>DF8101</code></td>
<td>DS Summary 2 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>8 or 16</td>
<td>-</td>
<td>Data storage summary 2 (kernel 2).</td>
</tr>
<tr>
<td><code>DF8102</code></td>
<td>DS Summary 3 (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>8 or 16</td>
<td>-</td>
<td>Data storage summary 3 (kernel 2).</td>
</tr>
<tr>
<td><code>DF8104</code></td>
<td>Balance Read Before Gen AC (Mastercard)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Offline balance read before GENERATE AC (kernel 2).</td>
</tr>
<tr>
<td><code>DF8105</code></td>
<td>Balance Read After Gen AC (Mastercard)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Offline balance read after GENERATE AC (kernel 2).</td>
</tr>
<tr>
<td><code>DF8106</code></td>
<td>Data Needed (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Kernel 2: list of tags the kernel needs from the reader.</td>
</tr>
<tr>
<td><code>DF8107</code></td>
<td>CDOL1 Related Data (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Kernel 2: the data sent in the GENERATE AC command.</td>
</tr>
<tr>
<td><code>DF8108</code></td>
<td>DS AC Type (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2: the AC type requested when data storage is used.</td>
</tr>
<tr>
<td><code>DF8109</code></td>
<td>DS Input (Term) (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>8</td>
<td>-</td>
<td>Kernel 2: terminal data storage input.</td>
</tr>
<tr>
<td><code>DF810A</code></td>
<td>DS ODS Info For Reader (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2: data storage ODS info for the reader.</td>
</tr>
<tr>
<td><code>DF810B</code></td>
<td>DS Summary Status (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2: result of the data storage summary check.</td>
</tr>
<tr>
<td><code>DF810C</code></td>
<td>DS Unpredictable Number (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Kernel 2: unpredictable number used for data storage.</td>
</tr>
<tr>
<td><code>DF810D</code></td>
<td>DS Operator ID (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>8</td>
<td>-</td>
<td>Kernel 2: the operator identifier for data storage.</td>
</tr>
<tr>
<td><code>DF810E</code></td>
<td>DS Slot Availability (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2: data storage slot availability.</td>
</tr>
<tr>
<td><code>DF8110</code></td>
<td>Proceed To First Write Flag (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2: indicates that the kernel may proceed to the first write.</td>
</tr>
<tr>
<td><code>DF8111</code></td>
<td>PDOL Related Data (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Kernel 2: data sent in GET PROCESSING OPTIONS.</td>
</tr>
<tr>
<td><code>DF8112</code></td>
<td>Tags To Read (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Kernel 2: list of tags to read with GET DATA.</td>
</tr>
<tr>
<td><code>DF8113</code></td>
<td>DRDOL Related Data (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Kernel 2: data for the RECOVER AC command.</td>
</tr>
<tr>
<td><code>DF8114</code></td>
<td>Reference Control Parameter (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2: P1 of GENERATE AC (AC type and CDA request).</td>
</tr>
<tr>
<td><code>DF8115</code></td>
<td>Error Indication (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>6</td>
<td>-</td>
<td>Kernel 2: error indication in the outcome parameter set.</td>
</tr>
<tr>
<td><code>DF8116</code></td>
<td>User Interface Request Data (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>22</td>
<td>-</td>
<td>Kernel 2: data for the user interface request.</td>
</tr>
<tr>
<td><code>DF8117</code></td>
<td>Card Data Input Capability (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 terminal capability (card data input).</td>
</tr>
<tr>
<td><code>DF8118</code></td>
<td>CVM Capability - CVM Required (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 CVM capability when a CVM is required.</td>
</tr>
<tr>
<td><code>DF8119</code></td>
<td>CVM Capability - No CVM Required (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 CVM capability when no CVM is required.</td>
</tr>
<tr>
<td><code>DF811A</code></td>
<td>Default UDOL (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>3</td>
<td>-</td>
<td>Kernel 2 default UDOL (9F6A 04).</td>
</tr>
<tr>
<td><code>DF811B</code></td>
<td>Kernel Configuration (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 configuration bits (mag-stripe / EMV mode support, on-device CVM, relay resistance).</td>
</tr>
<tr>
<td><code>DF811C</code></td>
<td>Max Lifetime of Torn Transaction Log Record (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 torn transaction log record lifetime.</td>
</tr>
<tr>
<td><code>DF811D</code></td>
<td>Max Number of Torn Transaction Log Records (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 torn transaction log size.</td>
</tr>
<tr>
<td><code>DF811E</code></td>
<td>Mag-stripe CVM Capability - CVM Required (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 mag-stripe CVM capability.</td>
</tr>
<tr>
<td><code>DF811F</code></td>
<td>Security Capability (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 security capability (SDA/DDA/CDA support).</td>
</tr>
<tr>
<td><code>DF8120</code></td>
<td>Terminal Action Code - Default (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>5</td>
<td>-</td>
<td>Kernel 2 TAC default.</td>
</tr>
<tr>
<td><code>DF8121</code></td>
<td>Terminal Action Code - Denial (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>5</td>
<td>-</td>
<td>Kernel 2 TAC denial.</td>
</tr>
<tr>
<td><code>DF8122</code></td>
<td>Terminal Action Code - Online (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>5</td>
<td>-</td>
<td>Kernel 2 TAC online.</td>
</tr>
<tr>
<td><code>DF8123</code></td>
<td>Reader Contactless Floor Limit (Mastercard)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Kernel 2 contactless floor limit.</td>
</tr>
<tr>
<td><code>DF8124</code></td>
<td>Reader Contactless Transaction Limit (No On-device CVM) (Mastercard)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Kernel 2 contactless limit without on-device CVM.</td>
</tr>
<tr>
<td><code>DF8125</code></td>
<td>Reader Contactless Transaction Limit (On-device CVM) (Mastercard)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Kernel 2 contactless limit with on-device CVM.</td>
</tr>
<tr>
<td><code>DF8126</code></td>
<td>Reader CVM Required Limit (Mastercard)</td>
<td>Terminal</td>
<td><code>n 12</code></td>
<td>6</td>
<td>-</td>
<td>Kernel 2 CVM required limit.</td>
</tr>
<tr>
<td><code>DF8127</code></td>
<td>Time Out Value (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 timer value in milliseconds.</td>
</tr>
<tr>
<td><code>DF8128</code></td>
<td>IDS Status (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 integrated data storage status.</td>
</tr>
<tr>
<td><code>DF8129</code></td>
<td>Outcome Parameter Set (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>8</td>
<td>-</td>
<td>Kernel 2 outcome parameter set.</td>
</tr>
<tr>
<td><code>DF812A</code></td>
<td>DD Card (Track 1) (Mastercard)</td>
<td>Terminal</td>
<td><code>ans</code></td>
<td>up to 56</td>
<td>-</td>
<td>Kernel 2 track 1 discretionary data from the card.</td>
</tr>
<tr>
<td><code>DF812B</code></td>
<td>DD Card (Track 2) (Mastercard)</td>
<td>Terminal</td>
<td><code>cn</code></td>
<td>up to 11</td>
<td>-</td>
<td>Kernel 2 track 2 discretionary data from the card.</td>
</tr>
<tr>
<td><code>DF812C</code></td>
<td>Mag-stripe CVM Capability - No CVM Required (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 mag-stripe CVM capability when no CVM is required.</td>
</tr>
<tr>
<td><code>DF812D</code></td>
<td>Message Hold Time (Mastercard)</td>
<td>Terminal</td>
<td><code>n 6</code></td>
<td>3</td>
<td>-</td>
<td>Kernel 2 message hold time.</td>
</tr>
<tr>
<td><code>DF8130</code></td>
<td>Hold Time Value (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 hold time value (relay resistance).</td>
</tr>
<tr>
<td><code>DF8131</code></td>
<td>Phone Message Table (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>var</td>
<td>-</td>
<td>Kernel 2 phone message table.</td>
</tr>
<tr>
<td><code>DF8132</code></td>
<td>Minimum Relay Resistance Grace Period (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 RRP grace period minimum.</td>
</tr>
<tr>
<td><code>DF8133</code></td>
<td>Maximum Relay Resistance Grace Period (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 RRP grace period maximum.</td>
</tr>
<tr>
<td><code>DF8134</code></td>
<td>Terminal Expected Transmission Time For Relay Resistance C-APDU (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 RRP expected C-APDU transmission time.</td>
</tr>
<tr>
<td><code>DF8135</code></td>
<td>Terminal Expected Transmission Time For Relay Resistance R-APDU (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 RRP expected R-APDU transmission time.</td>
</tr>
<tr>
<td><code>DF8136</code></td>
<td>Relay Resistance Accuracy Threshold (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 RRP accuracy threshold.</td>
</tr>
<tr>
<td><code>DF8137</code></td>
<td>Relay Resistance Transmission Time Mismatch Threshold (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 RRP mismatch threshold.</td>
</tr>
<tr>
<td><code>DF8301</code></td>
<td>Measured Relay Resistance Processing Time (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 measured RRP time.</td>
</tr>
<tr>
<td><code>DF8302</code></td>
<td>RRP Counter (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>1</td>
<td>-</td>
<td>Kernel 2 relay resistance protocol counter.</td>
</tr>
<tr>
<td><code>DF8303</code></td>
<td>Device Estimated Transmission Time For Relay Resistance R-APDU (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 device estimated RRP R-APDU time.</td>
</tr>
<tr>
<td><code>DF8304</code></td>
<td>Device Relay Resistance Entropy (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Kernel 2 device relay resistance entropy.</td>
</tr>
<tr>
<td><code>DF8305</code></td>
<td>Terminal Relay Resistance Entropy (Mastercard)</td>
<td>Terminal</td>
<td><code>b</code></td>
<td>4</td>
<td>-</td>
<td>Kernel 2 terminal relay resistance entropy.</td>
</tr>
<tr>
<td><code>DF8306</code></td>
<td>Min Time For Processing Relay Resistance APDU (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 device minimum RRP processing time.</td>
</tr>
<tr>
<td><code>DF8307</code></td>
<td>Max Time For Processing Relay Resistance APDU (Mastercard)</td>
<td>ICC</td>
<td><code>b</code></td>
<td>2</td>
<td>-</td>
<td>Kernel 2 device maximum RRP processing time.</td>
</tr>
</tbody>
</table></div>`;var d=`<h2 id="the-tags-you-decode-most">The tags you decode most</h2>
<ul>
<li><strong>Transaction data the terminal sends to the card</strong> (CDOL1 fields): <code>9F02</code> amount, <code>9F03</code> other amount, <code>9F1A</code> terminal country, <code>95</code> TVR, <code>5F2A</code> currency, <code>9A</code> date, <code>9C</code> type, <code>9F37</code> unpredictable number, <code>9F35</code> terminal type, <code>9F45</code> data authentication code, <code>9F34</code> CVM results.</li>
<li><strong>What the card answers</strong> (GENERATE AC response, template <code>77</code>): <code>9F27</code> cryptogram information data, <code>9F36</code> ATC, <code>9F26</code> application cryptogram, <code>9F10</code> issuer application data.</li>
<li><strong>Bit fields worth decoding bit by bit:</strong> <code>95</code> TVR, <code>9B</code> TSI, <code>82</code> AIP, <code>9F33</code> terminal capabilities, <code>8E</code> CVM list, and the CVR inside <code>9F10</code>. The <a href="/tools/app/emv-data-parser">EMV data parser</a> expands every one of them.</li>
<li><strong>In ISO 8583 field 55:</strong> the same tags, BER-TLV encoded, with <code>9F26</code>, <code>9F27</code>, <code>9F10</code>, <code>9F37</code>, <code>9F36</code>, <code>95</code>, <code>9A</code>, <code>9C</code>, <code>9F02</code>, <code>5F2A</code>, <code>82</code>, <code>9F1A</code>, <code>9F34</code>, <code>9F33</code>, <code>9F35</code>, <code>9F1E</code>, <code>84</code>, <code>9F09</code>, <code>9F41</code> being the usual minimum an issuer wants to verify the cryptogram.</li>
</ul>
<h2 id="how-to-use-this-with-the-tools">How to use this with the tools</h2>
<ul>
<li><strong>Look a tag up by number or name:</strong> the <a href="/tools/app/emv-tag-dictionary">EMV Tag Dictionary</a> searches this list and filters by kernel.</li>
<li><strong>Parse a TLV string:</strong> paste a GPO or READ RECORD response, or a field 55 value, into the <a href="/tools/app/emv-data-parser">EMV Data Parser</a> and every tag is named and, where it is a bit field, decoded.</li>
<li><strong>Verify a cryptogram:</strong> take <code>9F26</code>, <code>9F36</code>, <code>9F10</code> and the CDOL data from the parse into the <a href="/tools/app/emv-4-1-crypto">EMV 4.1</a>, <a href="/tools/app/emv-4-2-crypto">EMV 4.2</a>, <a href="/tools/app/vsdc-crypto">Visa VSDC</a> or <a href="/tools/app/mastercard-crypto">Mastercard M/Chip</a> calculator.</li>
</ul>
<h2 id="frequently-asked-questions">Frequently asked questions</h2>
<h3 id="what-is-emv-tag-9f02">What is EMV tag 9F02?</h3>
<p>Amount, Authorised (Numeric): the transaction amount the terminal sends to the card, twelve numeric digits (six bytes BCD), excluding adjustments. It is part of the CDOL1 data the card signs into the ARQC, so it must match what the authorization message carries in ISO 8583 DE 4.</p>
<h3 id="what-is-the-difference-between-a-one-byte-and-a-two-byte-tag">What is the difference between a one-byte and a two-byte tag?</h3>
<p>If the low five bits of the first byte are all ones (<code>1F</code>), the tag continues into a second byte: <code>9F02</code>, <code>5F2A</code>, <code>9F26</code>. Otherwise it is a single byte: <code>5A</code>, <code>82</code>, <code>95</code>. Bit 6 of the first byte marks a constructed tag (a template containing further TLVs): <code>70</code>, <code>77</code>, <code>6F</code>, <code>A5</code>, <code>BF0C</code>.</p>
<h3 id="which-tags-are-in-iso-8583-field-55">Which tags are in ISO 8583 field 55?</h3>
<p>Whatever the acquirer's specification lists, carried as BER-TLV. The core set is the cryptogram and its inputs: <code>9F26</code>, <code>9F27</code>, <code>9F10</code>, <code>9F37</code>, <code>9F36</code>, <code>95</code>, <code>9A</code>, <code>9C</code>, <code>9F02</code>, <code>9F03</code>, <code>5F2A</code>, <code>82</code>, <code>9F1A</code>, <code>9F34</code>, <code>9F33</code>, <code>9F35</code>, <code>84</code>, <code>9F09</code>, <code>9F41</code>. The <a href="/blogs/iso8583-data-elements-complete-list">ISO 8583 data element list</a> shows where field 55 sits in the message.</p>
<h3 id="what-are-the-proprietary-9f5x-9f6x-and-dfxx-tags">What are the proprietary 9F5x, 9F6x and DFxx tags?</h3>
<p>Kernel-specific objects: Visa (qVSDC), Mastercard (M/Chip, PayPass), Amex, Discover and UnionPay each reserve ranges for contactless parameters, form factor indicators, issuer scripts and kernel configuration. The Source column in the table marks the kernel where the dictionary knows it.</p>
<h3 id="where-does-the-card-s-pan-appear">Where does the card's PAN appear?</h3>
<p>Tag <code>5A</code>, compressed numeric, in a READ RECORD response, and again inside tag <code>57</code> (Track 2 Equivalent Data). The <a href="/tools/app/track2-codec">Track 2 codec</a> splits tag 57 into PAN, expiry and service code.</p>
<p>Related: <a href="/blogs/emv-tag-parser-guide">EMV tag parser guide</a>, <a href="/blogs/apdu-status-words-complete-list">APDU status words</a>, <a href="/blogs/emv-cryptogram-validation">EMV cryptogram validation</a>.</p>
`;var n=[{id:`complete-list-of-emv-tags`,text:`Complete list of EMV tags`},{id:`the-tags-you-decode-most`,text:`The tags you decode most`},{id:`how-to-use-this-with-the-tools`,text:`How to use this with the tools`},{id:`frequently-asked-questions`,text:`Frequently asked questions`}];var e=[{id:`emv-tag-dictionary`,label:`EMV Tag Dictionary`,blurb:`Look up any EMV tag by number or name, with its format, length, source and meaning.`,href:`/tools/app/emv-tag-dictionary`},{id:`emv-data-parser`,label:`EMV Data Parser`,blurb:`Parse BER-TLV EMV data into tags, lengths and values with every tag named, from a GPO or READ RECORD response to an ISO 8583 field 55.`,href:`/tools/app/emv-data-parser`}];export{t as html,d as tail,n as toc,e as tools};