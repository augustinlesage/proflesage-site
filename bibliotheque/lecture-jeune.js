/* Critiques de la revue Lecture Jeune (Augustin, 23/12/2026) : cliquer sur le cartouche « Sélection de Lecture Jeune » ouvre la critique.
   Sert à Lire au collège (lire/index.html) et aux Lectures de vacances (bibliotheque/vacances.js).
   Fichier écrit par site-classe/lecture-jeune/critiques.py (projet) : ne pas modifier les données ici.
   Revue sous droits : ici, un résumé écrit pour les élèves et une courte citation, jamais l'article.
   L'article complet n'est donné qu'aux élèves connectés et au professeur, par le serveur du Laboratoire
   (labo/api/critiques.php, une critique à la fois ; Augustin, 23/12/2026).
   Champs : n numéro, d date, s signature, o ouvrage lu par la revue s'il est différent, q citation, r résumé, m = conseillé sans article. */
(function(){
"use strict";
if(window.LECTURE_JEUNE) return;
const C = {
"9782747080569":{"n":"115","d":"septembre 2005","q":"A recommander à ceux qui aiment avoir peur","r":"Le livre joue avec les fantômes et les sorcières des histoires traditionnelles, parfois avec humour. Tom est un héros naïf et attachant. Si tu as aimé « Chair de poule », tu peux te lancer sans crainte.","s":"Sandrine Brugot Maillard"},
"9782075120807":{"n":"119","d":"septembre 2006","q":"toujours aussi vif, intéressant, remarquablement écrit","r":"Les inventions et l’imagination de l’auteur emportent les fées comme les humains. Artemis devient plus humain. Chaque tome peut se lire seul, mais on a vite envie de lire les autres.","o":"le tome 4, Opération Opale","s":"Majo Loth"},
"9782290383520":{"n":"107","d":"septembre 2003","q":"un excellent exemple récent","r":"Dans son dossier sur la fantasy, la revue cite ce cycle comme un modèle du genre : un jeune héros, un château, un seigneur et ses fils, dans un monde qui ressemble au Moyen Âge.","m":1},
"9782812623974":{"n":"150","d":"juin 2014","q":"Alliage parfait d’humour et d’aventure","r":"Auguste parle comme un adolescent d’aujourd’hui, et l’action ne s’arrête jamais. Le journal de sa petite sœur Césarine est un vrai plaisir de lecture.","s":"Marieke Mille"},
"9782211233729":{"n":"113","d":"mars 2005","q":"Un merveilleux méconnu et enchanteur, à découvrir","r":"Bjorn raconte lui-même comment il apprend à dominer ses peurs, et on s’attache vite à lui. Trolls, dragons et Vikings : le roman est facile à lire.","s":"Sandrine Brugot Maillard"},
"9782021020052":{"n":"134","d":"juin 2010","q":"profondément attachants, tentant de survivre quoi qu’il arrive","r":"Deux récits courts, l’un en Inde, l’autre au Japon, après de vraies catastrophes écologiques. L’écriture reste sobre : l’auteur donne les faits et laisse le lecteur juger.","s":"Anne Clerc"},
"9782075088107":{"n":"107","d":"septembre 2003","q":"il y a un souffle épique","r":"Un Japon ancien plein de brouillard, de vengeance, d’honneur et d’amour. Les noms sont nombreux et l’histoire est complexe : la revue le conseille à de bons lecteurs, à partir de 15 ans.","s":"Odile Mestrallet"},
"9782812610486":{"n":"158","d":"juin 2016","q":"Au début était une île paradisiaque","r":"Le neveu de la reine raconte l’arrivée de Christophe Colomb et le massacre de son peuple. Le récit prend le ton d’une légende pour faire connaitre une histoire vraie, souvent oubliée.","s":"Colette Broutin"},
"9782092524817":{"n":"109","d":"mars 2004","q":"L’auteur jubile à enchaîner les situations abracadabrantes et calamiteuses","r":"Les catastrophes s’enchainent et l’auteur s’en amuse avec le lecteur. Attention : la revue trouve que l’humour et le vocabulaire demandent déjà d’être bon lecteur.","o":"le tome 6, Ascenseur pour la peur","s":"Christine Nouai"},
"9791036313691":{"n":"119","d":"septembre 2006","q":"un héros à forte personnalité","r":"L’auteur avait quinze ans quand il a commencé ! Il suit les règles de la fantasy à la Tolkien, sans tout réinventer, mais les rebondissements sont constants et l’amitié entre Eragon et sa dragonne est très réussie.","o":"les tomes 1 et 2","s":"Marie-Françoise Brihaye"},
"9782211312813":{"n":"170","d":"juin 2019","q":"Ce texte exigeant, brillamment écrit et passionnant","r":"Le Moyen Âge y est cru, sale et violent, dans une langue à moitié inventée. Les mots sont difficiles et certains passages sont durs : la revue conseille de commencer avec un adulte, par exemple en lisant le premier chapitre à voix haute.","s":"Stéphanie Richard"},
"9782361934361":{"n":"141","d":"mars 2012","q":"il ne laisse pas indifférent","r":"Le livre te parle directement : et si c’était toi qui devais fuir ton pays ? Les phrases sont courtes et sèches. L’objet lui-même ressemble à un passeport.","s":"Anne Clerc"},
"9782266260770":{"n":"132","d":"décembre 2009","q":"Katniss est un très beau personnage féminin, téméraire et intègre","r":"Même ceux qui n’aiment pas lire devraient se laisser prendre. Derrière les jeux, le roman montre un pays sans liberté où la télévision sert à faire peur. La violence est très présente.","s":"Anne Clerc"},
"9782700277067":{"n":"162","d":"juin 2017","q":"Le roman, doux-amer et marquant, se dévore","r":"Peu de mots, des chapitres courts, des vers très faciles à lire et beaucoup d’émotion. La fin contient quelques clichés, mais prévois quand même des mouchoirs.","s":"Clara Delmas"},
"9782075155441":{"n":"166","d":"juin 2018","q":"Le récit progresse vite et maintient un suspense","r":"Une vraie enquête, drôle et rapide, qui parle aussi de la souffrance des animaux que l’on mange. Le modeste Jefferson devient un héros très sympathique.","s":"Colette Broutin"},
"9782075085755":{"n":"107","d":"septembre 2003","q":"où l’amitié joue tout son rôle","r":"De la magie celtique, un monde réel et un monde imaginaire, un style vif : pour la revue, on ne lâche pas ce livre avant la fin. À partir de 12 ans.","o":"le tome 3, Le Visage de l’Ombre","s":"Sylvie Perrier"},
"9782075121453":{"n":"172","d":"décembre 2019","q":"ce monde coloré, plein d’inventivité et d’originalité","r":"Une école de la magie sans copier Harry Potter : ici, la magie est limitée et il faut passer un examen pour la garder. La fin donne envie d’ouvrir tout de suite le tome 2.","s":"Maïté Patrone"},
"9782211222839":{"n":"110-111","d":"septembre 2004","q":"Ce roman ouvert et optimiste se lit d’un trait","r":"Au salon de coiffure, Louis découvre la vraie vie et ce qu’il a envie de faire. L’auteure défend un métier souvent mal vu. Un second avis, dans le même numéro, trouve l’histoire un peu trop belle.","s":"Majo Loth"},
"9782075088404":{"n":"117","d":"mars 2006","q":"ici captivant et résolument moderne","r":"De l’humour, du suspense, de l’amitié et des disputes, avec la magie et la lutte du bien contre le mal. Une œuvre qui ne se démode pas : dans les pays anglais, on l’étudie en classe.","o":"les sept tomes","s":"Maryon Wable-Ramos"},
"9782017038450":{"n":"109","d":"mars 2004","q":"Un très bon livre à lire dès 13 ans","r":"Parvana doit devenir adulte d’un coup, mais elle garde espoir. Son histoire émeut parce qu’elle parait vraie, et elle fait découvrir la vie en Afghanistan pendant la guerre.","o":"la suite, Le Voyage de Parvana","s":"Agnès Donon"},
"9782290212233":{"n":"155","d":"septembre 2015","q":"Dans ce roman drôle et cruel à la fois","r":"Mireille se moque d’elle-même, et c’est sa meilleure arme. En riant, le roman parle du harcèlement sur les réseaux, de la réputation et du handicap, sans jamais faire la leçon.","s":"Marilyne Duval"},
"9782266238205":{"n":"133","d":"mars 2010","q":"L’univers qu’est parvenu à créer Yves Grevet nous emporte","r":"On découvre chaque secret en même temps que Méto, comme dans une enquête. Les relations sont violentes, et le roman fait réfléchir à une société autoritaire et injuste.","o":"le tome 3, Le Monde","s":"Hélène Sagnet"},
"9782211111591":{"n":"107","d":"septembre 2003","q":"C’est d’une lecture facile et plaisante","r":"Ce premier tome, très court, sert surtout à présenter la maison et les sœurs : on reste un peu sur sa faim. Mais l’écriture est aisée et pleine de détails drôles.","o":"le tome 1, Enid","s":"Caroline Rives"},
"9782075142991":{"n":"143","d":"septembre 2012","q":"le récit est riche en émotions traduites avec justesse","r":"Les quatre amies ont presque trente ans : ce tome est plus grave que les premiers. La revue le trouve inégal, mais pense que ceux qui aiment la série seront conquis.","o":"le dernier tome, Quatre filles et un jean pour toujours","s":"Léa Lefèvre"},
"9782700238938":{"n":"107","d":"septembre 2003","q":"A lire et faire lire absolument","r":"Une jeune fille cherche ses origines dans un monde de royaumes en guerre. Le critique attend le tome 3 avec impatience et conseille la série à partir de 14 ans.","o":"les tomes 1 et 2","s":"Arnaud Altier"},
"9782075143295":{"n":"162","d":"juin 2017","q":"un texte émouvant, juste et impétueux","r":"Un livre très court et profond, qui se lit d’une traite. Rage et le chien blessé se ressemblent et s’aident l’un l’autre. Le roman parle de l’exil et de la violence.","s":"Tom Lévêque"},
"9782377420520":{"n":"169","d":"mars 2019","q":"On ne peut s’empêcher de sourire, voire de rire","r":"Six princesses rusées et fortes qui refusent d’obéir. Toutes les histoires n’ont pas la même force, mais le texte de Clémentine Beauvais vaut à lui seul la lecture.","s":"Claude Demoucron"},
"9782812614330":{"n":"163","d":"septembre 2017","q":"un roman saisissant qui bouleverse le rapport au monde du lecteur","r":"Un monde dur et cruel, mais rempli d’espoir, où les humains ne valent pas plus que les animaux et les arbres. L’écriture est superbe. La revue le conseille plutôt aux grands lecteurs.","s":"Tom Lévêque"},
"9782700256444":{"n":"166","d":"juin 2018","q":"ce texte intimiste saura bouleverser ses lecteurs","r":"Des vers simples et des personnages profonds. Kasienka est harcelée et ne parle pas bien la langue, mais dans l’eau elle trouve sa force.","s":"Tom Lévêque"},
"9782266323178":{"n":"166","d":"juin 2018","q":"l’héroïne s’interroge sur son identité de jeune femme noire","r":"Le roman explique d’où viennent les violences policières et le racisme aux États-Unis. Tout n’est pas parfaitement écrit, mais on sent l’urgence de raconter. La revue le conseille aux plus grands.","s":"Yaël Wilson"},
"9782070629459":{"n":"119","d":"septembre 2006","q":"Ce roman riche et subtil brille par sa fantaisie","r":"Tout un peuple minuscule, avec ses quartiers et ses lois, vit dans un arbre. Tobie est vif et courageux. Le roman défend aussi la nature et dénonce la dictature.","s":"Maryon Wable-Ramos"},
"9782211228084":{"n":"135","d":"septembre 2010","q":"Ce roman policier est très bien orchestré","r":"Les indices sont semés partout, mais on ne comprend qu’à la fin. Le livre fait aussi réfléchir aux réseaux sociaux. À la suite du roman, l’auteure raconte comment elle l’a écrit.","s":"Déborah Mirabel"},
"9782070630431":{"n":"142","d":"juin 2012","q":"une saga incontournable pour les adolescents forts lecteurs","r":"Une course-poursuite de New York à l’Écosse, des retours en arrière et plusieurs histoires croisées : le suspense ne retombe pas. À conseiller à ceux qui lisent déjà beaucoup.","o":"le tome 2, Un prince sans royaume","s":"Caroline Rouxel"},
"9782017027997":{"n":"114","d":"juin 2005","q":"l’action débute sur les chapeaux de roue","r":"Du suspense et de l’action, avec un espion surdoué qui reste humain et attachant. Seul défaut : les tomes grossissent et rappellent un peu trop souvent les précédents.","o":"le tome 5, Scorpia","s":"Armelle Hervé"},
"9782253079910":{"n":"106","d":"juin 2003","q":"une pure merveille d’émotion, une leçon de vie","r":"La maladie et la mort d’un enfant sont racontées avec drôlerie, tendresse et des mots d’enfant. Un coup de cœur, pour tous à partir de 13 ou 14 ans.","s":"Geneviève Mazel"},
"9782075128780":{"n":"110-111","d":"septembre 2004","q":"Ce premier roman d’une série est prometteur","r":"Trois jeunes stagiaires dans un vaisseau spatial en guerre, avec un traitre à bord. Les chapitres sont courts, les dialogues bons et l’histoire facile à suivre.","o":"le tome 1, Chien-de-la-lune","s":"Odile Mestrallet"},
"9782081494169":{"n":"116","d":"décembre 2005","q":"L’atmosphère médiévale domine l’enquête","r":"Cris dans les souterrains, meurtres, seigneur caché : l’intrigue est simple et convient bien aux plus jeunes. On apprend au passage beaucoup de choses sur la chevalerie.","s":"Cécile Robin-Lapeyre"},
"9783423715188":{"n":"134","d":"juin 2010","q":"L’histoire mêle aventure et pudeur des sentiments","r":"Les cales du navire géant font penser à Jules Verne. En aidant les plus pauvres à se révolter, Col apprend à penser par lui-même, contre sa famille.","s":"Nicole Wells"},
"9782070653768":{"n":"163","d":"septembre 2017","q":"un volume savoureux pour les mordus de lecture","r":"L’écriture envoute et l’imagination de l’auteure déborde. L’histoire devient compliquée à suivre, préviennent les critiques, mais son univers est étrangement captivant.","o":"le tome 3"},
"9782266293730":{"n":"161","d":"mars 2017","q":"Une suite aussi dense et palpitante que le T.1","r":"Il y a quelques longueurs, mais l’équilibre reste bon entre l’histoire d’amour, la science et la politique.","o":"les tomes 2 et 3"},
"9782266270663":{"n":"165","d":"mars 2018","q":"un tome riche en émotions, en révélations et en péripéties","r":"Le ton devient plus sombre et on a toujours envie de savoir la suite. Les fans retrouveront tout ce qu’ils aiment ; les autres trouveront sans doute les aventures exagérées.","o":"le tome 6"},
"9782019110154":{"n":"171","d":"septembre 2019","q":"un registre fantastique et une esthétique travaillée","r":"Le scénario reste prenant et le monde des enfants particuliers continue de s’agrandir.","o":"le tome 4"},
"9782211236331":{"n":"159","d":"septembre 2016","q":"le récit reste facile à lire","r":"Sauveur est psychologue : il soigne les autres, mais cache ses propres soucis à son fils. L’humour est là, même pour les sujets graves, et les dialogues font avancer l’histoire.","o":"la saison 1","s":"Cécile Robin"},
"9782266324540":{"n":"172","d":"décembre 2019","q":"ce récit se démarque dans le paysage de la littérature jeunesse","r":"Un western où le hors-la-loi est une femme. L’ambiance est rude et parfois violente, mais le roman parle surtout d’amitié et de loyauté. La revue le conseille aux plus grands.","s":"Pauline Wabant"},
"9782017202363":{"n":"124","d":"décembre 2007","q":"ce premier roman est brillant et émouvant","r":"On devine assez tôt la fin, mais Anna et son journal touchent beaucoup. Le livre pose une vraie question : une société peut-elle vivre sans enfants ?","s":"Sandrine Brugot Maillard"},
"9782700280838":{"n":"169","d":"mars 2019","q":"le style riche, l’ensemble ponctué d’humour","r":"Deux élèves qui se détestent doivent s’enfuir ensemble. L’idée est connue, mais l’auteur la rend originale et y ajoute de la politique. Autre avantage : l’histoire tient en un seul volume.","s":"Oihana Olazcuaga-Garibal"},
"9782266148719":{"n":"110-111","d":"septembre 2004","q":"l’histoire est bien menée, servie par un style original","r":"On apprend beaucoup sur l’autisme en suivant l’enquête de Christopher. La critique trouve que l’auteur intervient trop ; un second avis, dans le même numéro, parle d’un livre magnifique.","s":"Sophie Renaud"},
"9782266211819":{"n":"107","d":"septembre 2003","q":"un pastiche désopilant de notre société version Fantasy","r":"Dans sa liste de romans de fantasy, la revue présente cette série comme inclassable : mages, sorcières et soldats vivent sur un disque porté par quatre éléphants et une tortue. À partir de 15 ans.","m":1},
"9782226436863":{"n":"121","d":"mars 2007","q":"l’excellent Coraline, de Neil Gaiman","r":"La revue le conseille à ceux qui ont aimé d’autres histoires à faire peur. Elle lui a consacré un article dans le n° 108.","m":1},
"9782075120401":{"n":"122","d":"juin 2007","q":"on pourra recommander Sa Majesté des mouches","r":"La revue le conseille après un autre roman sur une bande de jeunes et son chef cruel. Elle lui a consacré un article dans le n° 95.","m":1},
"9782017155102":{"n":"163","d":"septembre 2017","q":"son magnifique récit animalier","r":"La revue en fait l’éloge en présentant un autre roman de Katherine Applegate.","m":1},
"9782290233276":{"n":"120","d":"décembre 2006","q":"On pourra lire les récits d’expédition de Frison-Roche","r":"La revue le conseille à ceux qui veulent prolonger la lecture d’un manga sur des alpinistes.","m":1},
"9782070630004":{"n":"143","d":"septembre 2012","q":"on pourra conseiller L’Enfant d’Hiroshima","r":"La revue le conseille pour découvrir ce qu’ont vécu les habitants d’Hiroshima, avec le manga Gen d’Hiroshima.","m":1},
"9782075131407":{"n":"163","d":"septembre 2017","q":"Cette véritable épopée romanesque se lit d’une traite","r":"Le rythme est vif et le mystère bien tenu. La revue regrette que les scènes entre la mère et la fille, au bord du lac, soient moins réussies que l’histoire racontée.","s":"Tom Lévêque"},
"9782822221603":{"n":"169","d":"mars 2019","q":"Le style graphique est léché, les personnages stylisés","r":"Un nouveau cauchemar par tome, donc un nouveau monde à explorer. Le suspense est bien construit et la fin du tome 2 surprend. Pour tous les lecteurs, à l’aise ou non.","o":"les tomes 1 et 2","s":"Adèle Calzada"},
"9782915492323":{"n":"124","d":"décembre 2007","q":"un héros éminemment sympathique","r":"Des petites histoires de monstres japonais, par l’un des créateurs du manga d’horreur. On frissonne un peu et on sourit beaucoup.","o":"les tomes 1 à 3","s":"Éric Peltier"},
"9782822225687":{"n":"171","d":"septembre 2019","q":"Le dessin est délicat et doux","r":"L’idée des monstres aspirés dans un carnet est pleine de poésie. Les couleurs sont vives et on referme ce premier tome avec l’envie d’en savoir plus.","s":"Clara Delmas"},
"9782373491999":{"n":"168","d":"décembre 2018","q":"Ce manga très original est une ode au camping","r":"Il se passe peu de choses, mais les personnages sont attachants. On apprend plein d’astuces et on a envie de partir dormir sous la tente.","s":"Clara Delmas"},
"9782756066455":{"n":"158","d":"juin 2016","q":"L’univers créé est bien construit et original","r":"La lecture est facile et agréable, avec des dessins clairs et de belles couleurs. Une fable qui rappelle qu’il faut respecter la nature.","s":"Adeline Quéru"},
"9782369813774":{"n":"167","d":"septembre 2018","q":"cette rebelle ingénue et candide suit ses propres goûts","r":"Le trait est rond, les couleurs sépia font sentir la chaleur de l’été texan. Calpurnia aime la science à une époque où l’on n’attend pas cela d’une fille.","s":"Clara Delmas"},
"9782344016459":{"n":"168","d":"décembre 2018","q":"L’humour et l’émotion sont omniprésents","r":"Une réussite, pour le dessin comme pour l’histoire. Les images fourmillent de petits détails et rappellent le dessin animé Rebelle.","o":"les tomes 1 et 2","s":"Gwladys Choisnet"},
"9782344019122":{"n":"166","d":"juin 2018","q":"Le dessin simple et clair","r":"La bande dessinée parle avec délicatesse du moment où l’on quitte l’enfance. Le livre est épais, mais les images sont grandes et le texte est court : il convient à ceux qui lisent peu.","s":"Claude Demoucron"},
"9782203186088":{"n":"171","d":"septembre 2019","q":"donner envie aux jeunes de lire le célèbre roman","r":"L’essentiel du gros roman de Stevenson est là. Le dessin charbonneux rend les pirates inquiétants, et on se sent enfermé avec eux sur l’ile et sur le bateau.","s":"Colette Broutin"},
"9782822225922":{"n":"168","d":"décembre 2018","q":"La narration avance vite","r":"Le fantôme se ridiculise en essayant de faire peur, et c’est très drôle. Les personnages sont expressifs et les bruits du château font partie des gags.","s":"Colette Broutin"},
"9782800147215":{"n":"136","d":"décembre 2010","q":"Les personnages sont drôles et attachants","r":"Beaucoup d’humour noir et de clins d’œil aux films de monstres. Mention spéciale à la momie déprimée !","s":"Thomas Bailly"},
"9782505061021":{"n":"151","d":"septembre 2014","q":"un livre original, intéressant et extrêmement divertissant","r":"Un manga français qui se moque gentiment des dieux grecs. On peut le lire sans rien connaitre à la mythologie : les pages de fin expliquent qui est qui.","s":"Marylène Guarino"},
"9782811641344":{"n":"168","d":"décembre 2018","q":"Le lecteur se régale une fois de plus","r":"Le ton se durcit un peu et on découvre les secrets de la magie. Les dessins, très détaillés, sont splendides.","o":"le tome 3"},
"9782302063938":{"n":"165","d":"mars 2018","q":"des scènes d’une grande beauté","r":"Deux histoires se croisent et le rêve se mêle au réel, comme dans les vrais contes des Mille et Une Nuits. Les couleurs sont douces, presque fumées.","s":"Adeline Quéru"},
"9782756015996":{"n":"139","d":"septembre 2011","q":"ce premier tome aux allures de fantasy classique ne cesse de surprendre","r":"Les deux frères sont aussi bêtes l’un que l’autre : le guerrier a peur du sang et le mage ne sait rien faire. Le dessin rappelle parfois Astérix.","s":"Thomas Bailly"},
"9782369810476":{"n":"137","d":"mars 2011","q":"un univers empreint d’onirisme, de tendresse et de chaleur","r":"La bande dessinée reste fidèle au roman, avec ses disputes et ses fous rires entre sœurs, mais elle a son charme à elle, grâce à un dessin rond et coloré.","s":"Anne Clerc"},
"9782723491648":{"n":"149","d":"mars 2014","q":"les dessins somptueux","r":"Une adaptation riche et claire : on comprend tout, même sans avoir lu le roman. Elle peut donner envie de lire ensuite les livres de Pierre Bottero.","s":"Cyrielle Bonnot"},
"9782820332233":{"n":"166","d":"juin 2018","q":"accrochera tous les lecteurs","r":"Un peu comme un conte qui tourne à l’horreur. La situation est terrible, mais il y a moins de violence que dans d’autres séries à succès. Facile à lire, même si tu débutes en manga."},
"9782355743061":{"n":"168","d":"décembre 2018","q":"les lecteurs ne verront pas le temps passer","r":"L’histoire est longue mais très vivante, et le texte se lit facilement. C’est un conte qui parle d’aujourd’hui : trouver qui l’on est, créer, s’accepter.","s":"Pauline Wabant"},
"9782756091723":{"n":"170","d":"juin 2019","q":"cet album envoûtant","r":"Le conte est respecté, mais ses personnages sont plus surprenants que d’habitude. On passe du passé au futur, ce qui peut dérouter. Les images peintes sont magnifiques.","s":"Oihana Olazcuaga-Garibal"},
"9782809482317":{"n":"171","d":"septembre 2019","q":"Cette vivacité accroche l’attention","r":"Un héros qui veut venger sa famille, c’est classique ; mais sa sœur à moitié démon et son odorat très fin changent tout. L’époque choisie, le Japon de 1912 à 1926, est originale.","o":"les tomes 1 et 2","s":"Maïté Patrone"},
"9782754803649":{"n":"163","d":"septembre 2017","q":"tout dire avec peu de mots","r":"Comment faire croire à ce que les autres n’ont jamais vu ? Le dessin est sobre et froid comme l’Arctique. Une belle adaptation d’une nouvelle de Jack London.","s":"Cécile Robin"},
"9782756080642":{"n":"163","d":"septembre 2017","q":"Cette épopée contée en très peu de mots","r":"Les aquarelles plongent le lecteur dans le grand Nord. Grimr subit l’injustice sans jamais renoncer. Chacun y trouvera quelque chose de différent selon son âge.","s":"Aude Biren"},
"9782811612610":{"n":"149","d":"mars 2014","q":"C’est un manga à suivre","r":"Un scénario intéressant et de l’humour bien dosé. Mutta, le grand frère maladroit, amuse et touche : qui n’a pas dû renoncer à un rêve d’enfant ?","s":"Marylène Guarino"},
"9782505000327":{"n":"122","d":"juin 2007","q":"L’intrigue est très bien menée, les rebondissements se multiplient","r":"Tout l’intérêt vient du duel entre Light, le lycéen assassin, et L, le détective. On découvre les règles du carnet en même temps que le héros.","o":"les tomes 1 à 3","s":"Sébastien Féranec"},
"9782205059700":{"n":"123","d":"septembre 2007","q":"L’histoire est simple, universelle","r":"Un album sans un mot, entre rêve et réalité, qui raconte le départ vers un pays inconnu. L’auteur s’est inspiré en partie de la vie de son père.","s":"Sonia Seddiki"},
"9782811675615":{"n":"139","d":"septembre 2011","q":"Une réussite absolue que ce récit intimiste et bien construit","r":"La couverture est gaie, mais l’histoire est un drame dès la première page. La fidélité du chien bouleverse, face à des humains qui abandonnent un homme malade. Un coup de cœur.","s":"Cécile Robin-Lapeyre"},
"9782351423554":{"n":"129","d":"mars 2009","q":"un graphisme de qualité et un sujet passionnant","r":"Un manga historique, ce qui est rare, et très bien documenté sur les Vikings. Pour la revue, la série a tout pour devenir un classique.","s":"Sébastien Féranec"},
"9782203183865":{"n":"171","d":"septembre 2019","q":"Un magnifique support de réflexion","r":"Ni le berger ni le loup n’est le méchant. Le dessin fait sentir le froid, la neige et le danger de la haute montagne. La revue le conseille plutôt aux plus grands.","s":"Colette Broutin"},
"9782081506268":{"n":"142","d":"juin 2012","q":"une œuvre devenue classique","r":"Maus a été la première bande dessinée à recevoir le prix Pulitzer, aux États-Unis. La revue admire sa façon de montrer comment la douleur se transmet des parents aux enfants.","o":"MetaMaus, le livre où l’auteur explique son travail","s":"Cécile Robin-Lapeyre"},
"9782373492590":{"n":"170","d":"juin 2019","q":"ce premier tome une réussite","r":"Du suspense sans trop d’angoisse, des planètes étonnantes et des scènes drôles. Autre atout : la série est courte, en cinq volumes.","s":"Camille Boby de la Chapelle"},
"9782369810889":{"n":"151","d":"septembre 2014","q":"Portrait sobre et profond","r":"Rose grandit plus vite que son amie, et c’est un peu triste. La bande dessinée évite les clichés sur l’adolescence. Le rythme est lent, les dessins sont beaux et froids.","s":"Lisa Labbe"},
"9782844142405":{"n":"106","d":"juin 2003","q":"l’histoire autobiographique de l’auteur","r":"L’enfance en Iran pendant la révolution et la guerre, puis l’exil et une adolescence difficile. La revue le conseille à tous."}
};
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const CSS = `
.lj-d{box-sizing:border-box;width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:hidden;margin:auto;padding:22px 0;border:1px solid var(--line,var(--clay,#b27560));border-radius:18px;background:var(--card,#fff);color:var(--ink,var(--ink-navy,#373e56));font-size:1rem;line-height:1.55;text-align:left}
.lj-d::backdrop{background:rgba(30,36,54,.45)}
.lj-d[open]{display:flex;flex-direction:column}
.lj-d *{margin:0}
.lj-d .lj-h{flex:none;padding:0 24px 10px;border-bottom:1px solid var(--line,#eadfd1)}
.lj-d .lj-b{flex:0 1 auto;min-height:0;overflow:auto;padding:0 24px}
.lj-d .lj-b>:first-child{margin-top:14px}
.lj-d h2{font-family:var(--f-titre,var(--font-display,inherit));font-size:1.3rem;line-height:1.3;padding-right:44px;overflow-wrap:break-word}
.lj-d .lj-n,.lj-d .lj-p{color:var(--muted,var(--sage,#5f706e));font-size:.9rem;line-height:1.5}
.lj-d .lj-n{margin-top:6px}
.lj-d blockquote{margin-top:16px;padding:12px 16px;border-radius:12px;background:color-mix(in srgb,currentColor 7%,transparent);font-size:1.05rem}
.lj-d .lj-r{margin-top:16px}
.lj-d .lj-p{margin-top:16px}
.lj-d.lj-g{width:min(680px,calc(100vw - 32px))}
.lj-d h3{margin-top:20px;font-family:var(--f-titre,var(--font-display,inherit));font-size:1.05rem;line-height:1.3}
.lj-d .lj-t{margin-top:8px;overflow-wrap:break-word}
.lj-d .lj-s{margin-top:8px;text-align:right;color:var(--muted,var(--sage,#5f706e));font-size:.9rem;line-height:1.5}
.lj-d .lj-c{padding:0;border:0;background:none;color:inherit;font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.lj-d .lj-c:focus-visible{outline:2px solid currentColor;outline-offset:3px}
.lj-d .lj-x{position:absolute;top:14px;right:14px;width:40px;height:40px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:var(--card,#fff);color:inherit;cursor:pointer}
.lj-d .lj-x:hover{background:color-mix(in srgb,currentColor 10%,var(--card,#fff))}
.lj-d .lj-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.lj-d .lj-x:focus-visible{outline:2px solid currentColor;outline-offset:-2px}`;
let d = null, ouvert = "";
/* ---------- critique complète : élève connecté (labo.compte) ou professeur (mot de passe gardé pour cet onglet) */
const API = /^https?:$/.test(location.protocol) ? "/labo/api" : null;
const compte = () => { try{ const c = JSON.parse(localStorage.getItem("labo.compte")); return c && c.jeton ? c : null; }catch(e){ return null; } };
const mdpProf = () => { try{ return sessionStorage.getItem("labo.prof") || ""; }catch(e){ return ""; } };
const gardees = {};
async function complete(isbn){
  if(gardees[isbn]) return gardees[isbn];
  const m = mdpProf(), c = compte();
  const r = await fetch(API + (m ? "/prof/critique-lj" : "/critique-lj"), {method:"POST",
    headers: m ? {"content-type":"application/json", "x-prof":m} : {"content-type":"application/json"},
    body: JSON.stringify(m ? {isbn} : {isbn, jeton:c.jeton})});
  if(r.status === 401 || r.status === 403) throw new Error("connexion");
  const x = await r.json();
  if(!r.ok || !Array.isArray(x.avis) || !x.avis.length) throw new Error("absente");
  return gardees[isbn] = x.avis;
}
const texte = t => esc(t).replace(/&lt;(\/?)i&gt;/g, "<$1em>");
const signature = s => esc(s).replace(/ &amp; lu et conseillé par /, "<br>Lu et conseillé aussi par ");
function seConnecter(){
  d.close();
  const aller = () => window.CONNEXION ? window.CONNEXION.ouvrir() : (location.href = "/labo/?retour=" + encodeURIComponent(location.pathname));
  if(window.CONNEXION) return aller();
  const s = document.createElement("script"); s.src = "/connexion.js"; s.onload = s.onerror = aller; document.head.appendChild(s);
}
function ouvrir(isbn, titre){
  const c = C[isbn];
  if(!c) return;
  if(!d){
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    d = document.createElement("dialog"); d.className = "lj-d"; d.setAttribute("aria-labelledby", "lj-t");
    d.addEventListener("click", e => {
      const r = d.getBoundingClientRect(), dehors = e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
      if(e.target.closest(".lj-c")) seConnecter();
      else if(dehors || e.target.closest(".lj-x")) d.close();
    });
    document.body.appendChild(d);
  }
  const tete = '<div class="lj-h"><button type="button" class="lj-x" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'
    + '<h2 id="lj-t"><em>' + esc(titre) + '</em></h2>'
    + '<p class="lj-n">' + (c.m ? "Conseillé par" : "Critique de") + ' la revue <em>Lecture Jeune</em>, n°\u00a0' + esc(c.n) + ', ' + esc(c.d) + (c.s ? '<br>Article de ' + esc(c.s) : "") + (c.o ? '<br>À propos de ce livre\u202f: ' + esc(c.o) : "") + '</p></div>';
  const corps = h => { d.innerHTML = tete + '<div class="lj-b" tabindex="0">' + h + '</div>'; };
  const court = '<blockquote>«\u202f' + esc(c.q) + '\u202f»</blockquote>'
    + '<p class="lj-r">' + esc(c.r) + '</p>'
    + '<p class="lj-p">' + (c.m ? "La phrase entre guillemets vient de la revue." : "La phrase entre guillemets vient de la revue. Le reste est un résumé de la critique.") + '</p>';
  const lien = (avant, mot, apres) => '<p class="lj-p" role="status">' + avant + '<button type="button" class="lj-c">' + mot + '</button>' + apres + '</p>';
  const connecte = API && (mdpProf() || compte());
  ouvert = isbn; d.classList.remove("lj-g");
  corps(court + (c.m || !API ? "" : connecte ? '<p class="lj-p" role="status">Chargement de la critique complète…</p>' : lien("", "Connecte-toi", " pour lire la critique complète.")));
  d.showModal();
  if(c.m || !connecte) return;
  complete(isbn).then(avis => {
    if(ouvert !== isbn) return;
    d.classList.add("lj-g");
    corps('<h3>En bref</h3><p class="lj-t">' + esc(c.r) + '</p>'
      + avis.map((a, i) => '<h3>' + (i ? "Autre avis" : "La critique complète") + '</h3>' + (i ? "" : '<p class="lj-n">Elle peut raconter une partie de l’histoire.</p>') + '<p class="lj-t">' + texte(a.t) + '</p>' + (a.s ? '<p class="lj-s">' + signature(a.s) + '</p>' : "")).join("")
      + '<p class="lj-p">Texte de la revue <em>Lecture Jeune</em>, réservé aux élèves connectés.</p>');
    d.querySelector(".lj-x").focus();
  }).catch(e => {
    if(ouvert !== isbn) return;
    d.querySelector('[role="status"]').outerHTML = e.message === "connexion" ? lien("Ta connexion a expiré\u202f: ", "reconnecte-toi", " pour lire la critique complète.")
      : '<p class="lj-p" role="status">La critique complète ne s’affiche pas pour le moment.</p>';
  });
}
window.LECTURE_JEUNE = {a: isbn => Object.hasOwn(C, isbn), ouvrir};
})();
