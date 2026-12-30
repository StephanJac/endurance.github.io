---
layout: legal
lang: de
title: "Impressum"
description: "Anbieterkennzeichnung und Kontaktangaben von Endurance Lab 360."
permalink: /impressum/
alt_de: /impressum/
alt_en: /en/legal-notice/
---

## Angaben nach § 5 DDG und § 18 MStV

{% include legal-contact.html %}

Endurance Lab 360 ist ein Informationsangebot zu Ausdauersport, Trainingsdaten, Technologie und Sportausrüstung.

{% assign legal = site.data.legal %}
{% if legal.register_de != "" and legal.register_de %}
## Registerangaben

{{ legal.register_de | escape }}
{% endif %}

{% if legal.vat_id != "" or legal.business_id != "" %}
## Identifikationsnummern
{% if legal.vat_id != "" %}

Umsatzsteuer-Identifikationsnummer: {{ legal.vat_id | escape }}
{% endif %}
{% if legal.business_id != "" %}

Wirtschafts-Identifikationsnummer: {{ legal.business_id | escape }}
{% endif %}
{% endif %}

{% if legal.editorial_responsibility %}
## Verantwortlich für journalistisch-redaktionelle Inhalte (§ 18 Abs. 2 MStV)

{{ legal.editorial_name | escape }}  
{{ legal.editorial_address | escape }}
{% endif %}

## Weitere Informationen

- [Datenschutzerklärung]({{ '/datenschutz/' | relative_url }})
- [Affiliate-Hinweis]({{ '/affiliate-hinweis/' | relative_url }})
