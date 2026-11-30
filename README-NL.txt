WETERINGSCHANS OFFICES — STATISCHE WEBSITE PREVIEW

Deze map bevat een zelfstandige Vanilla HTML/CSS/JavaScript-website gebaseerd op de WordPress/Elementor-versie v1.20.0. WordPress en Elementor zijn niet nodig voor de frontend.

INSTALLATIE NAAST DE LIVE WEBSITE
1. Maak een volledige back-up van de hosting en WordPress-database.
2. Upload de volledige inhoud van deze map naar een aparte submap op de hosting, bijvoorbeeld /static-preview/.
3. Open https://weteringschansoffices.nl/static-preview/ om de preview te bekijken.
4. Laat de huidige WordPress-site en de DNS-instellingen ongemoeid.
5. De preview bevat noindex en een disallow in robots.txt zodat deze kopie niet als duplicate in zoekmachines wordt opgenomen.

BELANGRIJK VOOR LIVEGANG
- De contact-handler gebruikt PHP mail(). De daadwerkelijke aflevering moet op de hosting worden getest; configureer SMTP als mail() niet betrouwbaar wordt afgeleverd.
- Google Maps is een externe embed en vereist internettoegang.
- De huidige URL's, canonicals, hreflang en redirects moeten vóór livegang definitief worden afgestemd op de bestaande WordPress-URL's.
- De preview heeft noindex en mag niet als definitieve productieversie worden gebruikt. Bij livegang moeten robots.txt, noindex, canonical en sitemap worden aangepast en 301-redirects worden ingesteld.
- De dagprijzen zijn indicatief afgeleid van de maandprijzen, met een gemiddelde van ongeveer €100 per kantoor per dag. Controleer de prijspositionering en welke kamers aan de voorzijde liggen voordat dit commercieel wordt gepubliceerd.
- Kantoor 1.4 is intern in gebruik; 2.4 is beschikbaar. De foto's per kamernummer zijn gespiegeld naar de overeenkomstige tweede verdieping.

BESTANDSSTRUCTUUR
- index.html en paginamappen bevatten zelfstandige HTML-pagina's.
- assets/css/site.css en assets/js/site.js bevatten styling en interacties.
- assets/images bevat de media.
- data/blogs.json bevat de 16 blogitems voor toekomstig contentbeheer.
- contact-handler.php verwerkt aanvragen via de hosting.

TOEKOMSTIGE BLOGS
Voeg blogcontent toe aan data/blogs.json en maak voor elk artikel een eigen HTML-pagina plus een kaart in het juiste blogoverzicht. Voor SEO moet elk artikel een eigen server-rendered HTML-bestand behouden.
