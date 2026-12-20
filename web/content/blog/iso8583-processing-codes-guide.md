---
title: "ISO 8583 Processing Codes List (Field 3): 00, 01, 20, 31 Explained"
description: "ISO 8583 Field 3 processing codes: 00 purchase, 01 cash withdrawal, 20 refund, 31 balance inquiry, the account types, and an ATM withdrawal decoded."
date: "2025-03-10"
updated: "2026-12-17"
tags: [Field 3, processing code, ISO 8583, transaction type, account type]
tools: [bitmap-calculator, pos-data-decoder]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "5 min read"
---

**Field 3**, the **processing code**, tells the receiving system what kind of transaction an **ISO 8583** message is: a purchase, a cash withdrawal, a refund, a balance inquiry, a transfer. It also says which of the cardholder's accounts the money comes from and goes to. A switch routes on it, an issuer picks its authorization rules by it, and a reconciliation system counts by it.

This guide gives the ISO 8583:1987 tables for all six digits, then decodes an ATM withdrawal and a balance inquiry field by field so you can see where DE 3 sits and which other fields it has to agree with. For how Field 3 fits into the rest of the message, see [the ISO 8583 message format guide](/blogs/understanding-iso8583-message-format).

## The structure: three pairs of digits

DE 3 is six numeric digits, fixed length, in three groups of two:

```text
TT FF AA
│  │  └─ account type the transaction pays TO
│  └──── account type the transaction draws FROM
└─────── transaction type
```

`011000` therefore reads as transaction type `01` (cash withdrawal), from account `10` (savings), to account `00` (not applicable). The digits are sent as six ASCII characters, or as three BCD bytes `01 10 00` on links that pack numeric fields.

## The ISO 8583:1987 processing code tables

Field 3 is six numeric digits: a transaction type (digits 1 to 2), the account type the transaction draws **from** (digits 3 to 4) and the account type it pays **to** (digits 5 to 6). `000000` is a purchase from the default account; `011000` a cash withdrawal from savings; `400020` a transfer into a cheque account; `310000` a balance inquiry.

### Transaction types

| Digits 1 to 2 | Transaction type |
|---|---|
| `00` | Goods and services (purchase) |
| `01` | Cash withdrawal / cash advance |
| `02` | Adjustment, debit |
| `03` | Cheque guarantee |
| `04` | Cheque verification |
| `09` | Goods and services with cash disbursement (purchase with cashback) |
| `10` | Non-cash financial instrument |
| `11` | Quasi-cash and scrip |
| `20` | Returns (refund, credit) |
| `21` | Deposit |
| `22` | Adjustment, credit |
| `30` | Available funds inquiry |
| `31` | Balance inquiry |
| `40` | Cardholder accounts transfer |
| `50` | Payment |
| `70` | PIN change (private-use range, but near-universal) |
| `72` | PIN unblock (private-use range, common) |
| `90` | Reserved for private use (90 to 99); mini-statement and loyalty transactions often live here |

Types `05` to `08`, `12` to `19`, `23` to `29`, `32` to `39`, `41` to `49` and `51` to `69` are unassigned in the base standard; the schemes and domestic switches assign them, so the same two digits can mean different things on two hosts. Every value from `70` upward is formally private use.

### Account types

| Digits 3 to 4 and 5 to 6 | Account type |
|---|---|
| `00` | Default, unspecified |
| `10` | Savings account |
| `20` | Cheque (current) account |
| `30` | Credit card account |
| `40` | Universal account |
| `50` | Investment account |
| `60` | Reserved for private use (60 to 99) |

The same account table serves both positions. A purchase (`00`) normally carries `0000` for both accounts; an ATM withdrawal says which account was chosen on the keypad; a transfer (`40`) needs both. Where ISO 8583 carries no account selection (most card-present purchases), issuers ignore digits 3 to 6 entirely.

See the [complete list of ISO 8583 data elements](/blogs/iso8583-data-elements-complete-list) for DE 3 next to the amount and currency fields it must agree with.

## Worked codes

| DE 3 | Reads as |
|---|---|
| `000000` | Purchase, default account |
| `090000` | Purchase with cashback, default account |
| `011000` | Cash withdrawal from savings |
| `012000` | Cash withdrawal from the cheque account |
| `200000` | Refund to the default account |
| `311000` | Balance inquiry on savings |
| `401020` | Transfer from savings to the cheque account |

## An ATM withdrawal, field by field

A withdrawal of 200.00 USD from the savings account, on a test PAN. The message is shown as text, with MTI and fields in ASCII and the bitmap as hex characters. A live ATM request also carries the encrypted PIN block in DE 52, which is eight binary bytes and is left out here so the dump stays readable.

```text
02007238440000808000164111111111111111011000000000020000121710150000045610150012176011051ATM00001840
```

| Field | Characters | Meaning |
|---|---|---|
| MTI | `0200` | Financial transaction request |
| Bitmap | `7238440000808000` | Fields 2, 3, 4, 7, 11, 12, 13, 18, 22, 41, 49 |
| DE 2 | `16` `4111111111111111` | PAN, with its two-digit length |
| **DE 3** | `011000` | **Withdrawal (`01`), from savings (`10`), to not applicable (`00`)** |
| DE 4 | `000000020000` | Amount 200.00 |
| DE 7 | `1217101500` | Transmission date and time |
| DE 11 | `000456` | STAN |
| DE 12 | `101500` | Local time |
| DE 13 | `1217` | Local date |
| DE 18 | `6011` | Merchant category code: automated cash disbursement |
| DE 22 | `051` | POS entry mode: chip read, PIN entry capable |
| DE 41 | `ATM00001` | Terminal ID |
| DE 49 | `840` | Currency, USD |

DE 3 always follows DE 2 directly, so in a message with a 16-digit PAN it occupies characters 39 to 44. Three other fields in this message have to tell the same story as DE 3:

- **DE 18** is `6011`. A withdrawal (`01`) with a retail MCC, or a purchase (`00`) with `6011`, is a contradiction that issuers commonly decline.
- **DE 4** is non-zero. A withdrawal for `000000000000` is normally rejected with response code `13`, invalid amount.
- **Digits 3 and 4** say savings because the cardholder pressed "savings" on the keypad. If the issuer finds no savings account on the card it answers with response code `53`, no savings account, and the transaction type was never the problem.

## A balance inquiry and its reply

The same ATM, a minute later, asking for the savings balance. Only DE 3, the amount and the trace fields change:

```text
02007238440000808000164111111111111111311000000000000000121710163000045710163012176011051ATM00001840
```

DE 3 is `311000`: balance inquiry (`31`) on savings (`10`). DE 4 is all zeros because no money moves. The issuer's reply:

```text
021072380000028084001641111111111111113110000000000000001217101630000457101630121700ATM000018400401001840C0000001500001002840C000000145000
```

| Field | Characters | Meaning |
|---|---|---|
| MTI | `0210` | Financial transaction response |
| Bitmap | `7238000002808400` | Fields 2, 3, 4, 7, 11, 12, 13, 39, 41, 49, 54 |
| DE 3 | `311000` | Echoed unchanged from the request |
| DE 39 | `00` | Approved |
| DE 54 | `040` `1001840C000000150000` `1002840C000000145000` | Additional amounts: length 40, then two 20-character balances |

DE 54 is where the account-type digits of DE 3 come back. Each 20-character entry is built the same way:

| Positions | First entry | Second entry | Meaning |
|---|---|---|---|
| 1 to 2 | `10` | `10` | Account type, from the same table as DE 3: savings |
| 3 to 4 | `01` | `02` | Amount type: `01` ledger balance, `02` available balance |
| 5 to 7 | `840` | `840` | Currency |
| 8 | `C` | `C` | Credit (`D` would be a debit balance) |
| 9 to 20 | `000000150000` | `000000145000` | 1,500.00 and 1,450.00 |

A terminal that prints the wrong balance usually has the right amounts and has picked the entry by position instead of by account type and amount type.

## Reversals and refunds keep the family

A reversal (`0400`) carries the **same** DE 3 as the message it reverses: reversing a `011000` withdrawal sends `011000` again, and the MTI is what says "undo". A refund is different. It is a new transaction with its own type, `20`, normally sent as a `0200` with DE 3 = `200000`. Sending a refund as a purchase with a negative-looking amount, or reversing with a changed processing code, are both common ways to end up with unmatched items at settlement.

## Common pitfalls

- **Reusing one acquirer's codes on another host.** The standard types (`00`, `01`, `20`, `31`, `40`) are safe. Anything in the unassigned or private ranges means whatever that host says it means.
- **Hard-coding `000000`.** It works for card-present purchases and nothing else. ATM, cashback, refund and inquiry flows each need their own type.
- **Treating DE 3 as one number.** Compare the three pairs separately. `011000` and `012000` are the same transaction on two different accounts, and a rule that matches the full six digits will miss one of them.
- **Leaving the account digits at `00` on an ATM.** The issuer then picks its default account, which may not be the one the cardholder chose.

## Conclusion

DE 3 is three two-digit codes: what the transaction is, the account it draws from and the account it pays to. Read it as three values, check it against the MCC, the amount and the MTI, and expect its account digits to reappear in DE 54 on a balance reply. To confirm DE 3 is flagged in a message at all, decode the bitmap with the [bitmap calculator](/tools/app/bitmap-calculator); to decode the POS entry mode beside it, use the [POS data decoder](/tools/app/pos-data-decoder).
