---
layout: legal
lang: en
title: "Legal notice"
description: "Publisher information and contact details for Endurance Lab 360."
permalink: /en/legal-notice/
alt_de: /impressum/
alt_en: /en/legal-notice/
---

## Publisher information under German law (§ 5 DDG and § 18 MStV)

{% include legal-contact.html %}

Endurance Lab 360 provides information about endurance sports, training data, technology and sports equipment.

{% assign legal = site.data.legal %}
{% if legal.register_en != "" and legal.register_en %}
## Registration details

{{ legal.register_en | escape }}
{% endif %}

{% if legal.vat_id != "" or legal.business_id != "" %}
## Identification numbers
{% if legal.vat_id != "" %}

VAT identification number: {{ legal.vat_id | escape }}
{% endif %}
{% if legal.business_id != "" %}

German economic identification number (Wirtschafts-Identifikationsnummer): {{ legal.business_id | escape }}
{% endif %}
{% endif %}

{% if legal.editorial_responsibility %}
## Person responsible for journalistic and editorial content (§ 18(2) MStV)

{{ legal.editorial_name | escape }}  
{{ legal.editorial_address | escape }}
{% endif %}

## Further information

- [Privacy policy]({{ '/en/privacy-policy/' | relative_url }})
- [Affiliate disclosure]({{ '/en/affiliate-disclosure/' | relative_url }})
