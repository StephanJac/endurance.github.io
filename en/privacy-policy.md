---
layout: legal
lang: en
title: "Privacy policy"
description: "Information about personal data processing on Endurance Lab 360."
permalink: /en/privacy-policy/
alt_de: /datenschutz/
alt_en: /en/privacy-policy/
---

{% assign legal = site.data.legal %}

Last updated: {{ legal.updated | escape }}

## 1. Controller

The controller responsible for processing personal data on this website is:

{% include legal-contact.html %}

## 2. Website delivery and hosting

Endurance Lab 360 is hosted as a static website on GitHub Pages. When the website is accessed, technical connection data needed to deliver it is processed, including the visitor's IP address. GitHub states that visitors' IP addresses are logged and retained for security purposes even if the visitor is not signed in to GitHub. Depending on the actual configuration, additional technical request data may be processed.

The purpose is to deliver the website and maintain its security and availability. Article 6(1)(f) GDPR may provide the legal basis, reflecting the legitimate interest in reliable and secure operation.

Recipient: {{ legal.hosting_recipient | escape }}. The domain is managed through {{ legal.dns_provider | escape }}; technical connection data may be processed by the DNS services involved in resolving the domain.

Retention period or criteria: {{ legal.hosting_retention_en | escape }}.

Transfers outside the EEA and safeguards: {{ legal.hosting_transfers_en | escape }}.

Further details: [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) and [GitHub Pages information](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

## 3. Contact by email

If you contact us, we process your email address and message, together with any additional information you voluntarily provide, to handle and respond to your enquiry. The legal basis is Article 6(1)(f) GDPR (legitimate interest in communication), or Article 6(1)(b) GDPR for contractual enquiries.

Email service provider: {{ legal.mail_provider | escape }}.

Retention period or deletion criteria: {{ legal.mail_retention_en | escape }}. Transfers outside the EEA: {{ legal.mail_transfers_en | escape }}.

Providing this data is voluntary; without a valid reply address we may not be able to respond.

## 4. Training calculators and AI examples

The FTP/watts-per-kilogram and pace calculators process inputs locally in your browser. The calculators do not send your inputs to Endurance Lab 360 or store them persistently. AI examples are text templates and do not automatically send your training data to an AI service. If you choose to use those templates with an external AI service, that service's privacy policy applies.

## 5. Cookies, analytics and affiliate marketing

The currently intended static implementation of Endurance Lab 360 does not set its own analytics or marketing cookies or embed external tracking scripts. If Google Search Console is enabled, it is used to assess visibility in Google Search; domain verification alone does not set analytics cookies on this website.

{% if legal.affiliate_active %}
Endurance Lab 360 uses labelled affiliate links, including links through Awin. When such a link is followed, information may be transmitted to the affiliate network and merchant, including an IP address, click reference, publisher identifier and possibly transaction details. The purpose is to attribute qualifying referrals and settle commissions.

{{ legal.affiliate_details_en | escape }}

The [Awin Privacy Policy](https://www.awin.com/gb/privacy) describes Awin's processing. See also our [affiliate disclosure]({{ '/en/affiliate-disclosure/' | relative_url }}).
{% else %}
Affiliate partnerships are planned. Active affiliate links or affiliate tracking are not integrated in this version. We will update this policy to reflect the actual processing before activating them.
{% endif %}

If non-essential information is stored on or accessed from a user's device in the future, the necessary consent under § 25 TDDDG will be obtained; subsequent personal data processing will be assessed separately under the GDPR.

## 6. External links

This website may contain links to external services. Opening an external link establishes a connection to the relevant service. Its operator's privacy notice applies to the processing carried out by that operator.

## 7. Your rights

Subject to the applicable requirements of the GDPR, you have rights of access (Article 15), rectification (Article 16), erasure (Article 17), restriction of processing (Article 18), data portability (Article 20) and objection (Article 21). Consent may be withdrawn at any time with effect for the future (Article 7(3)).

**Right to object:** You may object to processing based on legitimate interests for reasons relating to your particular situation. You may object at any time to processing for direct marketing.

You may also lodge a complaint with a data protection supervisory authority (Article 77 GDPR), particularly where you live or work. The [Data Protection Commissioner for North Rhine-Westphalia](https://www.ldi.nrw.de/) may be relevant for private-sector organisations in that state.

## 8. Automated decisions and the provision of data

This website does not make automated decisions with legal or similarly significant effects within the meaning of Article 22 GDPR. There is no contractual or statutory obligation to enter training data. Technical connection data is necessary to deliver the website.

## 9. Changes

This policy will be updated when the services used or the processing activities change.
