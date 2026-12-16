/* Banque de questions d'examen : chaque entrée est un gabarit paramétrable.
   build(r) reçoit un générateur déterministe (seed) et renvoie une question via mk().
   choices: [libellé, correct?, groupe?, fixe?] — un groupe sert aux questions « un représentant par classe ». */
(function(){
  const f=n=>String(Number(n.toFixed(2))).replace('.',',');
  function mk(r,s){
    const ch=s.choices.map((c,i)=>({id:'c'+(i+1),label:c[0],ok:!!c[1],group:c[2]||null,fixed:!!c[3]}));
    const mixed=r.shuffle(ch.filter(c=>!c.fixed));let k=0;
    return {prompt:s.prompt,code:s.code||'',kind:s.kind||'single',points:s.points||2,variant:s.variant||'',explain:s.explain||'',choices:ch.map(c=>c.fixed?c:mixed[k++])};
  }
  const T=(id,section,build)=>({id,section,build});
  const sh=(name,t)=>`def ${name}(total):\n    if total > ${t}:\n        return 0\n    return 5.90`;

  window.EXAM_BANK=[
    /* ---------- Spécification / boîte noire ---------- */
    T('spec-boundary','specification',r=>{
      const v=r.pick([
        {t:r.pick([50,100,200]),d:0.01,u:'€',txt:t=>`Une remise s’applique à partir de ${t} €.`},
        {t:r.pick([12,18,26]),d:1,u:'ans',txt:t=>`Un tarif réduit est accordé à partir de ${t} ans.`},
        {t:r.pick([5,10,20]),d:1,u:'articles',txt:t=>`La livraison est offerte à partir de ${t} articles.`}]);
      const t=v.t,u=v.u,x=n=>`${f(n)} ${u}`;
      return mk(r,{kind:'multi',variant:`t=${t}${u}`,prompt:`${v.txt(t)} Quelles valeurs permettent de vérifier correctement la frontière ?`,
        choices:[[x(t-v.d),1],[x(t),1],[x(t+v.d),1],[x(0)],[x(t*2)],[x(Math.round(t/2*100)/100)]],
        explain:'On teste juste avant, sur, et juste après la frontière.'});
    }),
    T('spec-range-upper','specification',r=>{
      const [a,b]=r.pick([[18,65],[16,70],[1,10],[0,100]]);
      return mk(r,{variant:`${a}-${b}`,prompt:`La règle autorise une valeur de ${a} à ${b} inclus. Quelle paire de valeurs encadre la borne haute ?`,
        choices:[[`${b} et ${b+1}`,1],[`${b-2} et ${b-1}`],[`${a} et ${b}`],[`${Math.round((a+b)/2)} et ${b-1}`]],
        explain:'La borne haute est testée avec la dernière valeur valide et la première invalide.'});
    }),
    T('spec-equivalence','specification',r=>{
      const [lo,hi]=r.pick([[1,10],[18,65],[0,5],[10,20]]);const mid=Math.floor((lo+hi)/2);
      return mk(r,{kind:'groups',variant:`${lo}-${hi}`,prompt:`Quantité autorisée : de ${lo} à ${hi} inclus. Choisissez un représentant de chacune des trois classes d’équivalence (un seul par classe).`,
        choices:[[String(lo-1),1,'bas'],[String(lo-3),1,'bas'],[String(lo),1,'valide'],[String(mid),1,'valide'],[String(hi),1,'valide'],[String(hi+1),1,'haut'],[String(hi+7),1,'haut']],
        explain:'Trois classes : trop petit, valide, trop grand. Un représentant par classe suffit.'});
    }),
    T('spec-nominal-error','specification',r=>mk(r,{prompt:'Règle : « une adresse contient un identifiant non vide, un @, un domaine non vide et aucun espace ». Quel jeu de 3 tests est le plus pertinent ?',
      choices:[['lea@example.fr · lea.example.fr · chaîne vide',1],['lea@example.fr · a@b.fr · mia@site.org'],['lea.example.fr · lea.example.com · mia.site.fr'],['chaîne vide · chaîne vide · espace seul']],
      explain:'Un cas nominal et des cas d’erreur de familles différentes.'})),
    T('spec-email-valid','specification',r=>mk(r,{kind:'multi',prompt:'Selon la règle « identifiant non vide + @ + domaine non vide + aucun espace », quelles adresses sont valides ?',
      choices:[['lea@example.fr',1],['a@b.fr',1],['lea.martin@univ.fr',1],['@example.fr'],['lea@'],['lea @example.fr']],explain:'Plusieurs cas nominaux sont valides.'})),
    T('spec-redundant','specification',r=>mk(r,{prompt:'Deux tests vérifient la même classe d’équivalence avec le même résultat attendu. Que peut-on dire ?',
      choices:[['Ils sont plutôt redondants : un seul suffit pour commencer',1],['Ils sont indispensables tous les deux'],['Ils sont forcément faux'],['Ce sont des tests d’intégration']]})),
    T('spec-reference','specification',r=>mk(r,{prompt:'Le ticket métier dit « livraison gratuite à partir de 50 € », le code IA teste total > 50 et tous les tests générés sont verts. Que conclure ?',
      choices:[['Le besoin n’est pas vérifié : les tests générés ne contrôlent pas la frontière',1],['Le code est correct car les tests sont verts'],['Le ticket est faux car le code est la référence'],['Il faut supprimer les tests']]})),

    /* ---------- Tests logiciels : pytest, coverage, mocks, niveaux ---------- */
    T('sw-gt-vs-gte','softwareTests',r=>{
      const t=r.pick([50,100,200]);
      return mk(r,{variant:`t=${t}`,prompt:`Règle : « livraison gratuite à partir de ${t} € ». Quel test détecte le bug du code ci-dessous ?`,code:sh('shipping',t),
        choices:[[`assert shipping(${t}) == 0`,1],[`assert shipping(${t-1}) == 5.90`],[`assert shipping(${t+1}) == 0`],[`assert shipping(${t*2}) == 0`]],
        explain:`Seule la valeur ${t} distingue > de >=.`});
    }),
    T('sw-untested-branch','softwareTests',r=>{
      const [a,b]=r.pick([[12,65],[10,60],[18,70]]);
      return mk(r,{variant:`${a}-${b}`,prompt:'Les tests ci-dessous passent. Quelle branche n’est jamais exécutée ?',
        code:`def fee(age):\n    if age < ${a}:\n        return 0\n    elif age < ${b}:\n        return 10\n    else:\n        return 5\n\ndef test_fee():\n    assert fee(${a-5}) == 0\n    assert fee(${Math.floor((a+b)/2)}) == 10`,
        choices:[[`La branche else (age >= ${b})`,1],[`La branche age < ${a}`],[`La branche age < ${b}`],['Toutes les branches sont couvertes']]});
    }),
    T('sw-useful-test','softwareTests',r=>{
      const t=r.pick([50,100,200]);
      return mk(r,{variant:`t=${t}`,prompt:'Ce test est-il utile pour détecter le bug de la fonction ?',code:`${sh('shipping',t)}\n\ndef test_free():\n    assert shipping(${t+100}) == 0`,
        choices:[['Non : la valeur est loin de la frontière, le test passe aussi avec le bug',1],['Oui : il vérifie la livraison gratuite'],['Oui : il augmente le coverage donc il détecte le bug'],['Non : il n’y a pas d’assertion']]});
    }),
    T('sw-missing-assert','softwareTests',r=>{
      const base=r.pick([100,200,50]),pct=r.pick([10,20]),res=base*(1-pct/100);
      return mk(r,{variant:`${base}-${pct}`,prompt:'Ce test passe même si la fonction renvoie n’importe quelle valeur non nulle. Quelle assertion manque ?',
        code:`def test_discount():\n    price = apply_discount(${base}, ${pct/100})\n    assert price`,
        choices:[[`assert price == ${f(res)}`,1],['assert price is not None'],['assert isinstance(price, float)'],[`assert price > 0`]]});
    }),
    T('sw-coverage','softwareTests',r=>{
      const n=r.pick([8,12,20]);
      return mk(r,{variant:`n=${n}`,prompt:'Un rapport CI affiche ceci. Quelle conclusion est correcte ?',code:`Tests : ${n}/${n}\nCoverage : 100 %`,
        choices:[['Les lignes sont exécutées, mais rien ne prouve que les assertions vérifient le besoin métier',1],['Le code est correct au sens métier'],['Il n’y a plus aucun bug possible'],['Le coverage garantit la qualité des assertions']]});
    }),
    T('sw-mock-what','softwareTests',r=>mk(r,{kind:'multi',prompt:'Test unitaire de compute_order() qui appelle Stripe, envoie un e-mail via SMTP et utilise compute_total(). Que faut-il mocker ?',
      choices:[['L’appel à l’API Stripe',1],['L’envoi de l’e-mail SMTP',1],['compute_total(), le code que l’on veut tester'],['Les additions et variables internes']]})),
    T('sw-mock-useless','softwareTests',r=>{
      const a=r.pick([10,20]),b=r.pick([32,5]);
      return mk(r,{variant:`${a}-${b}`,prompt:'Pourquoi ce test est-il inutile ?',code:`def test_total(mocker):\n    mocker.patch("shop.compute_total", return_value=${a+b})\n    assert shop.compute_total([${a}, ${b}]) == ${a+b}`,
        choices:[['Il mocke la fonction testée : l’assertion vérifie le mock, pas le code',1],['Il manque un import'],['Les mocks sont interdits en pytest'],['La liste est trop courte']]});
    }),
    T('sw-levels','softwareTests',r=>{
      const sc=r.pick([['Une fonction isolée dont les dépendances sont mockées','Unitaire'],['Un service avec une vraie base de données de test','Intégration'],['Un parcours complet navigateur → API → base','Système / E2E'],['Le client valide la fonctionnalité selon ses critères','Acceptation']]);
      return mk(r,{variant:sc[1],prompt:`Quel niveau de test décrit cette situation : « ${sc[0]} » ?`,
        choices:['Unitaire','Intégration','Système / E2E','Acceptation'].map(l=>[l,l===sc[1]])});
    }),
    T('sw-parametrize','softwareTests',r=>mk(r,{prompt:'Comment éviter de dupliquer un test pytest pour plusieurs valeurs d’entrée ?',
      choices:[['@pytest.mark.parametrize',1],['Copier la fonction autant de fois que nécessaire'],['@pytest.skip'],['assert True']]})),
    T('sw-e2e-cost','softwareTests',r=>mk(r,{prompt:'Pourquoi limite-t-on le nombre de tests E2E dans la pyramide de tests ?',
      choices:[['Ils sont lents, coûteux et fragiles',1],['Ils ne testent rien d’utile'],['Ils ne peuvent pas échouer'],['Ils remplacent les tests unitaires']]})),

    /* ---------- Tests data / décisionnels ---------- */
    T('data-duplicates','dataTests',r=>{
      const [t,c]=r.pick([['products','product_id'],['customers','customer_id'],['orders','order_id']]);
      return mk(r,{variant:t,prompt:`Quelle requête détecte les doublons de ${c} dans ${t} ?`,
        choices:[[`SELECT ${c}, COUNT(*) FROM ${t} GROUP BY ${c} HAVING COUNT(*) > 1`,1],[`SELECT COUNT(*) FROM ${t}`],[`SELECT DISTINCT ${c} FROM ${t}`],[`SELECT ${c} FROM ${t} ORDER BY ${c} LIMIT 1`]]});
    }),
    T('data-null-count','dataTests',r=>{
      const n=r.pick([10,20,50]),k=r.pick([2,3,5]);
      return mk(r,{variant:`${n}-${k}`,prompt:`La table products contient ${n} lignes dont ${k} ont price NULL. Que renvoie SELECT COUNT(price) FROM products ?`,
        choices:[[String(n-k),1],[String(n)],[String(k)],['0']]});
    }),
    T('data-orphan-fk','dataTests',r=>{
      const [c,p,k]=r.pick([['orders','customers','customer_id'],['products','categories','category_id']]);
      return mk(r,{variant:c,prompt:`Quelle requête trouve les lignes de ${c} dont ${k} n’existe pas dans ${p} ?`,
        choices:[[`SELECT o.* FROM ${c} o LEFT JOIN ${p} p ON o.${k} = p.${k} WHERE p.${k} IS NULL`,1],[`SELECT o.* FROM ${c} o INNER JOIN ${p} p ON o.${k} = p.${k}`],[`SELECT COUNT(*) FROM ${c}`],[`SELECT DISTINCT ${k} FROM ${c}`]]});
    }),
    T('data-cardinality','dataTests',r=>{
      const n=r.pick([1000,5000]);
      return mk(r,{variant:`n=${n}`,prompt:`Une jointure entre ${n} clients et une table de référence produit ${n*3} lignes alors que chaque client doit apparaître une seule fois. Que suspecter ?`,
        choices:[['Des clés dupliquées dans la table de référence (mauvaise cardinalité)',1],['Des valeurs NULL dans le prix'],['Des données périmées'],['Un coverage insuffisant']]});
    }),
    T('data-stale','dataTests',r=>{
      const d=r.pick([2,3,5]);
      return mk(r,{variant:`d=${d}`,prompt:`Le chargement est quotidien mais le dashboard affiche des données vieilles de ${d} jours. Quel contrôle aurait détecté le problème ?`,
        choices:[['Un contrôle de fraîcheur (date du dernier chargement)',1],['Un rapport de coverage'],['Un SELECT DISTINCT'],['Un test unitaire sur le formatage']]});
    }),
    T('data-decisional','dataTests',r=>mk(r,{prompt:'Le dashboard est à jour mais son chiffre d’affaires total diffère de la somme des commandes du warehouse. Quel contrôle décisionnel est adapté ?',
      choices:[['Une réconciliation entre le dashboard et le warehouse',1],['Un contrôle de fraîcheur seul'],['Un profilage des valeurs NULL'],['Un test de coverage Python']]})),
    T('data-soda','dataTests',r=>{
      const pool=[['missing_count(price) = 0','Prix manquant'],['duplicate_count(product_id) = 0','Identifiant dupliqué'],['freshness(loaded_at) < 1d','Données périmées'],['invalid_count(age) = 0','Âge hors domaine']];
      const chosen=r.shuffle(pool).slice(0,3);
      const extra=['Commande orpheline (FK)','Écriture BDD incompatible'];
      return mk(r,{kind:'multi',variant:chosen.map(x=>x[1]).join('|'),prompt:'Ce fichier Soda est exécuté après chaque chargement. Quels défauts détecte-t-il ?',
        code:`checks for products:\n${chosen.map(x=>`  - ${x[0]}`).join('\n')}`,
        choices:[...chosen.map(x=>[x[1],1]),...extra.map(x=>[x])]});
    })
  ];
})();
