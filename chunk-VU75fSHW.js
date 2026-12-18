var t=`<p>An <strong>ISO 8583 data element</strong> (DE, &quot;field&quot; or &quot;bit&quot;) is one of the 128 positions a bitmap can announce in an ISO 8583 message, each with a fixed meaning, a format class (numeric, alphanumeric, binary, track) and a length rule (fixed, LLVAR or LLLVAR). The table below lists all 128 as ISO 8583:1987 defines them, next to the format the ISO8583Studio host simulator uses for the same field in its default template, so you can see at a glance where a real-world dialect packs a field differently from the standard.</p>
<p>Formats read the way the standard writes them: <code>n</code> numeric, <code>a</code> alphabetic, <code>an</code> alphanumeric, <code>ans</code> alphanumeric plus special characters, <code>b</code> binary (bits), <code>z</code> track-2 code set, <code>x+n</code> an amount with a leading C or D sign. <code>..19</code> means a variable field up to 19 characters with a two-digit length prefix (LLVAR); <code>...999</code> is three-digit (LLLVAR). A number alone is a fixed length.</p>
<h2 id="complete-list-of-iso-8583-data-elements-1-to-128">Complete list of ISO 8583 data elements (1 to 128)</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>DE</th>
<th>Name</th>
<th>ISO 8583:1987 format</th>
<th>Studio default template</th>
<th>Notes</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>Bitmap, secondary</td>
<td><code>b 64</code></td>
<td>fixed BINARY 8</td>
<td></td>
</tr>
<tr>
<td>2</td>
<td>Primary account number (PAN)</td>
<td><code>n ..19 (LLVAR)</code></td>
<td>LLVAR BCD 20</td>
<td>Masked in logs; the Luhn check digit is part of it.</td>
</tr>
<tr>
<td>3</td>
<td>Processing code</td>
<td><code>n 6</code></td>
<td>fixed BCD 6</td>
<td>Transaction type (2) + account from (2) + account to (2). See the <a href="/blogs/iso8583-processing-codes-guide">processing codes guide</a>.</td>
</tr>
<tr>
<td>4</td>
<td>Amount, transaction</td>
<td><code>n 12</code></td>
<td>fixed BCD 12</td>
<td>Minor units, no decimal point; the currency in DE 49 says how many.</td>
</tr>
<tr>
<td>5</td>
<td>Amount, settlement</td>
<td><code>n 12</code></td>
<td>fixed BCD 13</td>
<td></td>
</tr>
<tr>
<td>6</td>
<td>Amount, cardholder billing</td>
<td><code>n 12</code></td>
<td>fixed BCD 12</td>
<td></td>
</tr>
<tr>
<td>7</td>
<td>Transmission date and time</td>
<td><code>n 10 (MMDDhhmmss)</code></td>
<td>fixed BCD 10</td>
<td>GMT/UTC by convention; DE 12/13 carry local time.</td>
</tr>
<tr>
<td>8</td>
<td>Amount, cardholder billing fee</td>
<td><code>n 8</code></td>
<td>fixed BCD 8</td>
<td></td>
</tr>
<tr>
<td>9</td>
<td>Conversion rate, settlement</td>
<td><code>n 8</code></td>
<td>fixed BCD 8</td>
<td></td>
</tr>
<tr>
<td>10</td>
<td>Conversion rate, cardholder billing</td>
<td><code>n 8</code></td>
<td>fixed BCD 8</td>
<td></td>
</tr>
<tr>
<td>11</td>
<td>System trace audit number (STAN)</td>
<td><code>n 6</code></td>
<td>fixed BCD 6</td>
<td>Pairs request and response with DE 7, 32, 41.</td>
</tr>
<tr>
<td>12</td>
<td>Time, local transaction</td>
<td><code>n 6 (hhmmss)</code></td>
<td>fixed BCD 12</td>
<td></td>
</tr>
<tr>
<td>13</td>
<td>Date, local transaction</td>
<td><code>n 4 (MMDD)</code></td>
<td>fixed BCD 4</td>
<td></td>
</tr>
<tr>
<td>14</td>
<td>Date, expiration</td>
<td><code>n 4 (YYMM)</code></td>
<td>fixed BCD 4</td>
<td>Also inside Track 2 (DE 35) and EMV tag 5F24.</td>
</tr>
<tr>
<td>15</td>
<td>Date, settlement</td>
<td><code>n 4 (MMDD)</code></td>
<td>fixed BCD 6</td>
<td></td>
</tr>
<tr>
<td>16</td>
<td>Date, conversion</td>
<td><code>n 4 (MMDD)</code></td>
<td>fixed BCD 4</td>
<td></td>
</tr>
<tr>
<td>17</td>
<td>Date, capture</td>
<td><code>n 4 (MMDD)</code></td>
<td>fixed BCD 4</td>
<td></td>
</tr>
<tr>
<td>18</td>
<td>Merchant type (merchant category code)</td>
<td><code>n 4</code></td>
<td>fixed BCD 4</td>
<td>The MCC. See the <a href="/blogs/merchant-category-codes-mcc-list">merchant category code list</a>.</td>
</tr>
<tr>
<td>19</td>
<td>Acquiring institution country code</td>
<td><code>n 3</code></td>
<td>fixed BCD 3</td>
<td></td>
</tr>
<tr>
<td>20</td>
<td>PAN extended, country code</td>
<td><code>n 3</code></td>
<td>fixed BCD 3</td>
<td></td>
</tr>
<tr>
<td>21</td>
<td>Forwarding institution country code</td>
<td><code>n 3</code></td>
<td>fixed BCD 3</td>
<td></td>
</tr>
<tr>
<td>22</td>
<td>Point of service entry mode</td>
<td><code>n 3</code></td>
<td>fixed BCD 3</td>
<td>First two digits: how the PAN was read (02 stripe, 05 chip, 07 contactless); third: PIN entry capability.</td>
</tr>
<tr>
<td>23</td>
<td>Application PAN sequence number</td>
<td><code>n 3</code></td>
<td>fixed BCD 3</td>
<td>Mirrors EMV tag 5F34.</td>
</tr>
<tr>
<td>24</td>
<td>Network international identifier (NII) / function code</td>
<td><code>n 3</code></td>
<td>fixed BCD 3</td>
<td></td>
</tr>
<tr>
<td>25</td>
<td>Point of service condition code</td>
<td><code>n 2</code></td>
<td>fixed BCD 2</td>
<td>00 normal presentment; 51 e-commerce in many dialects.</td>
</tr>
<tr>
<td>26</td>
<td>Point of service capture code</td>
<td><code>n 2</code></td>
<td>fixed BCD 2</td>
<td></td>
</tr>
<tr>
<td>27</td>
<td>Authorizing identification response length</td>
<td><code>n 1</code></td>
<td>fixed BCD 1</td>
<td></td>
</tr>
<tr>
<td>28</td>
<td>Amount, transaction fee</td>
<td><code>x+n 8</code></td>
<td>fixed BCD 8</td>
<td></td>
</tr>
<tr>
<td>29</td>
<td>Amount, settlement fee</td>
<td><code>x+n 8</code></td>
<td>fixed BCD 8</td>
<td></td>
</tr>
<tr>
<td>30</td>
<td>Amount, transaction processing fee</td>
<td><code>x+n 8</code></td>
<td>fixed BCD 8</td>
<td></td>
</tr>
<tr>
<td>31</td>
<td>Amount, settlement processing fee</td>
<td><code>x+n 8</code></td>
<td>fixed BINARY 13</td>
<td></td>
</tr>
<tr>
<td>32</td>
<td>Acquiring institution identification code</td>
<td><code>n ..11 (LLVAR)</code></td>
<td>LLVAR BCD 11</td>
<td></td>
</tr>
<tr>
<td>33</td>
<td>Forwarding institution identification code</td>
<td><code>n ..11 (LLVAR)</code></td>
<td>LLVAR BCD 11</td>
<td></td>
</tr>
<tr>
<td>34</td>
<td>Primary account number, extended</td>
<td><code>ns ..28 (LLVAR)</code></td>
<td>LLVAR BCD 28</td>
<td></td>
</tr>
<tr>
<td>35</td>
<td>Track 2 data</td>
<td><code>z ..37 (LLVAR)</code></td>
<td>LLVAR BCD 37</td>
<td>Decode it with the <a href="/tools/app/track2-codec">Track 2 codec</a>; the EMV copy is tag 57.</td>
</tr>
<tr>
<td>36</td>
<td>Track 3 data</td>
<td><code>n ...104 (LLLVAR)</code></td>
<td>LLLVAR BCD 104</td>
<td></td>
</tr>
<tr>
<td>37</td>
<td>Retrieval reference number (RRN)</td>
<td><code>an 12</code></td>
<td>fixed BCD 12</td>
<td>Twelve characters an acquirer invents; your audit trail across reversals.</td>
</tr>
<tr>
<td>38</td>
<td>Authorization identification response (approval code)</td>
<td><code>an 6</code></td>
<td>fixed AN 6</td>
<td>Six characters from the issuer on approval.</td>
</tr>
<tr>
<td>39</td>
<td>Response code</td>
<td><code>an 2</code></td>
<td>fixed AN 2</td>
<td>See the <a href="/blogs/iso8583-response-codes-reference">response code reference</a>.</td>
</tr>
<tr>
<td>40</td>
<td>Service restriction code</td>
<td><code>an 3</code></td>
<td>LLLVAR BINARY None</td>
<td></td>
</tr>
<tr>
<td>41</td>
<td>Card acceptor terminal identification (TID)</td>
<td><code>ans 8</code></td>
<td>fixed AN 8</td>
<td>Terminal ID, left-justified and space-padded.</td>
</tr>
<tr>
<td>42</td>
<td>Card acceptor identification code (MID)</td>
<td><code>ans 15</code></td>
<td>fixed AN 15</td>
<td>Merchant ID.</td>
</tr>
<tr>
<td>43</td>
<td>Card acceptor name/location</td>
<td><code>ans 40</code></td>
<td>fixed AN 40</td>
<td></td>
</tr>
<tr>
<td>44</td>
<td>Additional response data</td>
<td><code>an ..25 (LLVAR)</code></td>
<td>LLVAR BCD 99</td>
<td></td>
</tr>
<tr>
<td>45</td>
<td>Track 1 data</td>
<td><code>an ..76 (LLVAR)</code></td>
<td>LLVAR BCD 99</td>
<td></td>
</tr>
<tr>
<td>46</td>
<td>Additional data, ISO</td>
<td><code>an ...999 (LLLVAR)</code></td>
<td>LLLVAR AN 255</td>
<td></td>
</tr>
<tr>
<td>47</td>
<td>Additional data, national</td>
<td><code>an ...999 (LLLVAR)</code></td>
<td>LLLVAR AN None</td>
<td></td>
</tr>
<tr>
<td>48</td>
<td>Additional data, private</td>
<td><code>an ...999 (LLLVAR)</code></td>
<td>LLLVAR BINARY 999</td>
<td></td>
</tr>
<tr>
<td>49</td>
<td>Currency code, transaction</td>
<td><code>a or n 3</code></td>
<td>fixed BCD 3</td>
<td>ISO 4217 numeric. See the <a href="/blogs/iso4217-currency-codes-iso8583">currency code list</a>.</td>
</tr>
<tr>
<td>50</td>
<td>Currency code, settlement</td>
<td><code>a or n 3</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>51</td>
<td>Currency code, cardholder billing</td>
<td><code>a or n 3</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>52</td>
<td>Personal identification number (PIN) data</td>
<td><code>b 64</code></td>
<td>fixed BINARY 8</td>
<td>Encrypted PIN block; build one with the <a href="/tools/app/pin-block-calculator">PIN block calculator</a>.</td>
</tr>
<tr>
<td>53</td>
<td>Security related control information</td>
<td><code>n 16</code></td>
<td>LLVAR BINARY 16</td>
<td>Key management: in many dialects the KSN for DUKPT or the key index.</td>
</tr>
<tr>
<td>54</td>
<td>Additional amounts</td>
<td><code>an ...120 (LLLVAR)</code></td>
<td>LLLVAR AN None</td>
<td></td>
</tr>
<tr>
<td>55</td>
<td>ICC data (EMV, BER-TLV)</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>LLLVAR BINARY 999</td>
<td>Field 55: parse it with the <a href="/tools/app/emv-data-parser">EMV data parser</a>.</td>
</tr>
<tr>
<td>56</td>
<td>Reserved, ISO</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>LLLVAR AN 255</td>
<td></td>
</tr>
<tr>
<td>57</td>
<td>Reserved, national</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>LLLVAR BCD None</td>
<td></td>
</tr>
<tr>
<td>58</td>
<td>Reserved, national</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>59</td>
<td>Reserved, national</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>60</td>
<td>Reserved, national</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>LLLVAR BCD None</td>
<td></td>
</tr>
<tr>
<td>61</td>
<td>Reserved, private</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>LLLVAR BCD None</td>
<td></td>
</tr>
<tr>
<td>62</td>
<td>Reserved, private</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>LLLVAR BCD None</td>
<td></td>
</tr>
<tr>
<td>63</td>
<td>Reserved, private</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>LLLVAR BCD None</td>
<td></td>
</tr>
<tr>
<td>64</td>
<td>Message authentication code (MAC)</td>
<td><code>b 64</code></td>
<td>fixed BINARY 8</td>
<td>MAC over DE 1-63; compute it with the <a href="/tools/app/ansi-x9-9-x9-19-mac">ANSI X9.19 MAC calculator</a>.</td>
</tr>
<tr>
<td>65</td>
<td>Bitmap, extended (tertiary) indicator</td>
<td><code>b 1</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>66</td>
<td>Settlement code</td>
<td><code>n 1</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>67</td>
<td>Extended payment code</td>
<td><code>n 2</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>68</td>
<td>Receiving institution country code</td>
<td><code>n 3</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>69</td>
<td>Settlement institution country code</td>
<td><code>n 3</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>70</td>
<td>Network management information code</td>
<td><code>n 3</code></td>
<td>fixed BCD 3</td>
<td>001 sign-on, 002 sign-off, 101 key change, 301 echo test (common values).</td>
</tr>
<tr>
<td>71</td>
<td>Message number</td>
<td><code>n 4</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>72</td>
<td>Message number, last</td>
<td><code>n 4</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>73</td>
<td>Date, action</td>
<td><code>n 6 (YYMMDD)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>74</td>
<td>Credits, number</td>
<td><code>n 10</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>75</td>
<td>Credits, reversal number</td>
<td><code>n 10</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>76</td>
<td>Debits, number</td>
<td><code>n 10</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>77</td>
<td>Debits, reversal number</td>
<td><code>n 10</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>78</td>
<td>Transfer, number</td>
<td><code>n 10</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>79</td>
<td>Transfer, reversal number</td>
<td><code>n 10</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>80</td>
<td>Inquiries, number</td>
<td><code>n 10</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>81</td>
<td>Authorizations, number</td>
<td><code>n 10</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>82</td>
<td>Credits, processing fee amount</td>
<td><code>n 12</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>83</td>
<td>Credits, transaction fee amount</td>
<td><code>n 12</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>84</td>
<td>Debits, processing fee amount</td>
<td><code>n 12</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>85</td>
<td>Debits, transaction fee amount</td>
<td><code>n 12</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>86</td>
<td>Credits, amount</td>
<td><code>n 16</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>87</td>
<td>Credits, reversal amount</td>
<td><code>n 16</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>88</td>
<td>Debits, amount</td>
<td><code>n 16</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>89</td>
<td>Debits, reversal amount</td>
<td><code>n 16</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>90</td>
<td>Original data elements</td>
<td><code>n 42</code></td>
<td>fixed BCD 42</td>
<td>MTI + STAN + date/time + acquirer + forwarder of the original, for reversals.</td>
</tr>
<tr>
<td>91</td>
<td>File update code</td>
<td><code>an 1</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>92</td>
<td>File security code</td>
<td><code>an 2</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>93</td>
<td>Response indicator</td>
<td><code>an 5</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>94</td>
<td>Service indicator</td>
<td><code>an 7</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>95</td>
<td>Replacement amounts</td>
<td><code>an 42</code></td>
<td>\u2014</td>
<td>Actual amounts for partial reversals.</td>
</tr>
<tr>
<td>96</td>
<td>Message security code</td>
<td><code>b 64</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>97</td>
<td>Amount, net settlement</td>
<td><code>x+n 16</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>98</td>
<td>Payee</td>
<td><code>ans 25</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>99</td>
<td>Settlement institution identification code</td>
<td><code>n ..11 (LLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>100</td>
<td>Receiving institution identification code</td>
<td><code>n ..11 (LLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>101</td>
<td>File name</td>
<td><code>ans ..17 (LLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>102</td>
<td>Account identification 1</td>
<td><code>ans ..28 (LLVAR)</code></td>
<td>LLVAR BCD 28</td>
<td></td>
</tr>
<tr>
<td>103</td>
<td>Account identification 2</td>
<td><code>ans ..28 (LLVAR)</code></td>
<td>LLVAR BCD 28</td>
<td></td>
</tr>
<tr>
<td>104</td>
<td>Transaction description</td>
<td><code>ans ...100 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>105</td>
<td>Reserved for ISO use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>LLLVAR BCD 999</td>
<td></td>
</tr>
<tr>
<td>106</td>
<td>Reserved for ISO use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>107</td>
<td>Reserved for ISO use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>108</td>
<td>Reserved for ISO use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>109</td>
<td>Reserved for ISO use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>110</td>
<td>Reserved for ISO use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>111</td>
<td>Reserved for ISO use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>112</td>
<td>Reserved for national use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>113</td>
<td>Reserved for national use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>114</td>
<td>Reserved for national use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>115</td>
<td>Reserved for national use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>116</td>
<td>Reserved for national use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>117</td>
<td>Reserved for national use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>118</td>
<td>Reserved for national use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>119</td>
<td>Reserved for national use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>120</td>
<td>Reserved for private use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>LLLVAR BCD 999</td>
<td></td>
</tr>
<tr>
<td>121</td>
<td>Reserved for private use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>122</td>
<td>Reserved for private use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>123</td>
<td>Reserved for private use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>124</td>
<td>Reserved for private use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>125</td>
<td>Reserved for private use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>126</td>
<td>Reserved for private use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>127</td>
<td>Reserved for private use</td>
<td><code>ans ...999 (LLLVAR)</code></td>
<td>\u2014</td>
<td></td>
</tr>
<tr>
<td>128</td>
<td>Message authentication code (MAC)</td>
<td><code>b 64</code></td>
<td>\u2014</td>
<td>MAC over DE 1-127 when a secondary bitmap is present.</td>
</tr>
</tbody>
</table></div>`;var d=`<h2 id="reading-the-table-against-a-real-host">Reading the table against a real host</h2>
<p>Three things change between the standard and any live interface:</p>
<ul>
<li><strong>Encoding.</strong> The standard says what a field contains, not how the bytes are packed. The Studio template column shows one common packing: BCD for numerics (two digits per byte), ASCII for text, BINARY for bitmaps and MACs. Your host specification decides; the <a href="/tools/app/bcd-converter">BCD converter</a> and <a href="/tools/app/character-encoder">character encoder</a> move between them.</li>
<li><strong>Length.</strong> Many hosts shorten or lengthen a field (DE 2 at 20 rather than 19 here, so odd PANs pack cleanly). Treat the standard length as a ceiling, not a promise.</li>
<li><strong>Reserved ranges.</strong> DE 56 to 63 and 105 to 127 are where every scheme and processor puts its own data. Mastercard, Visa and the national switches each publish their own layout for them; nothing here is portable.</li>
</ul>
<h2 id="how-to-use-this-with-the-tools">How to use this with the tools</h2>
<ul>
<li><strong>Which fields are in a message?</strong> Paste the bitmap into the <a href="/tools/app/bitmap-calculator">ISO 8583 bitmap calculator</a>: it lists the DEs present, and bit 1 tells you whether fields 65 to 128 follow.</li>
<li><strong>Decode a captured message.</strong> The <a href="/simulator/host">host simulator</a> parses a message against its template and shows every field named, so a wrong length or packing stands out as a shifted field.</li>
<li><strong>Build a test message.</strong> Define the template once (field, format, length), then script the 0200 and the 0210 the host should answer with; the simulator takes care of bitmap, lengths and the MAC in DE 64 or 128.</li>
</ul>
<h2 id="frequently-asked-questions">Frequently asked questions</h2>
<h3 id="how-many-fields-does-an-iso-8583-message-have">How many fields does an ISO 8583 message have?</h3>
<p>Up to 128 in the 1987 and 1993 editions (192 in 2003 with a tertiary bitmap, which almost no network uses). A message carries only the fields its bitmap marks present; a typical authorization request has 15 to 25.</p>
<h3 id="what-is-the-difference-between-llvar-and-lllvar">What is the difference between LLVAR and LLLVAR?</h3>
<p>The length prefix. LLVAR fields start with two digits giving the length that follows (up to 99); LLLVAR fields start with three (up to 999). Fixed fields have no prefix. Whether the prefix is ASCII digits or packed BCD is a dialect choice.</p>
<h3 id="which-field-holds-the-emv-chip-data">Which field holds the EMV chip data?</h3>
<p>DE 55, as BER-TLV. Tags such as 9F26 (cryptogram), 9F27 (CID), 9F10 (issuer application data) and 95 (TVR) sit inside it; the <a href="/blogs/emv-tags-complete-list">complete list of EMV tags</a> names them all.</p>
<h3 id="where-is-the-merchant-category-code">Where is the merchant category code?</h3>
<p>DE 18, four digits, from the <a href="/blogs/merchant-category-codes-mcc-list">MCC list</a>. DE 43 carries the merchant name and location as text.</p>
<h3 id="why-does-my-parser-shift-every-field-after-a-certain-point">Why does my parser shift every field after a certain point?</h3>
<p>One field's length or packing disagrees with the host. The first field that reads as garbage is usually one after the real culprit: the previous field consumed too many or too few bytes. Check that field's LLVAR prefix format and BCD padding first.</p>
<p>Related: <a href="/blogs/understanding-iso8583-message-format">understanding the ISO 8583 message format</a>, <a href="/blogs/iso8583-field-types-and-formats">field types and formats</a>, <a href="/blogs/iso8583-bitmap-explained">bitmaps explained</a>, <a href="/blogs/iso8583-message-type-indicators">message type indicators</a>.</p>
`;var n=[{id:`complete-list-of-iso-8583-data-elements-1-to-128`,text:`Complete list of ISO 8583 data elements (1 to 128)`},{id:`reading-the-table-against-a-real-host`,text:`Reading the table against a real host`},{id:`how-to-use-this-with-the-tools`,text:`How to use this with the tools`},{id:`frequently-asked-questions`,text:`Frequently asked questions`}];var e=[{id:`bitmap-calculator`,label:`Bitmap Calculator`,blurb:`Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.`,href:`/tools/app/bitmap-calculator`}];export{t as html,d as tail,n as toc,e as tools};