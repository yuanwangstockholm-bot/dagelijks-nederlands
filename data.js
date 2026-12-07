// Dagelijks Nederlands — 课程内容
// 每个词一行："荷兰语|中文|例句|例句中文"。每周 60 个词 = 周一到周六每天 10 个（按顺序）。
// 新增一周：复制 week 对象，改 n（周数），填 words / dialogues / questions / boss 即可。

const WEEK_TITLES = [
  "自我介绍与工作 Kennismaken", "超市与市场 Boodschappen", "咖啡馆与餐厅 Uit eten",
  "时间与约会 Afspraken", "交通与出行 Reizen", "周末与爱好 Vrije tijd",
  "看病与身体 Bij de huisarts", "住房与办事 Wonen & gemeente", "职场闲聊 Op het werk",
  "天气、节日与文化 Nederland", "新闻与观点 Nieuws", "综合复习与检测 Examen"
];

const WEEKS = [
  {
    n: 1,
    grammar: "现在时变位：ik werk / jij werkt / hij werkt；疑问句动词提前：Werk jij hier?",
    words: `
hallo|你好|Hallo, ik ben nieuw hier.|你好，我是新来的。
ik heet|我叫|Ik heet Jane.|我叫 Jane。
de naam|名字|Wat is je naam?|你叫什么名字？
wonen|住|Ik woon in Eindhoven.|我住在埃因霍温。
werken|工作|Ik werk bij een groot bedrijf.|我在一家大公司工作。
komen uit|来自|Ik kom uit China.|我来自中国。
de stad|城市|Eindhoven is een leuke stad.|埃因霍温是个不错的城市。
het land|国家|Nederland is een klein land.|荷兰是个小国家。
spreken|说（语言）|Ik spreek Engels en Chinees.|我说英语和中文。
een beetje|一点儿|Ik spreek een beetje Nederlands.|我会说一点荷兰语。
de collega|同事|Mijn collega komt uit Spanje.|我的同事来自西班牙。
het bedrijf|公司|Het bedrijf is in Veldhoven.|公司在费尔德霍芬。
het kantoor|办公室|Ik ben vandaag op kantoor.|我今天在办公室。
de baan|工作（职位）|Ik heb een nieuwe baan.|我有一份新工作。
de vergadering|会议|De vergadering begint om tien uur.|会议十点开始。
het team|团队|Ons team is heel gezellig.|我们团队很融洽。
de manager|经理|Mijn manager is erg aardig.|我的经理人很好。
beginnen|开始|Ik begin om negen uur.|我九点开始（上班）。
leuk|有趣的，好的|Wat leuk!|真好！
druk|忙的|Ik heb het vandaag erg druk.|我今天很忙。
de familie|家人，亲戚|Mijn familie woont in China.|我的家人住在中国。
getrouwd|已婚的|Ben je getrouwd?|你结婚了吗？
de vriend|朋友（男）；男朋友|Dit is mijn vriend Tom.|这是我的朋友 Tom。
de vriendin|朋友（女）；女朋友|Ik ga met een vriendin eten.|我和一个女性朋友去吃饭。
oud|老的；……岁|Hoe oud ben je?|你多大了？
jong|年轻的|Hij is nog jong.|他还年轻。
het jaar|年|Ik woon hier al drie jaar.|我在这里已经住了三年。
de verjaardag|生日|Gefeliciteerd met je verjaardag!|生日快乐！
houden van|喜欢，爱|Ik hou van skiën.|我喜欢滑雪。
de hobby|爱好|Wat is je hobby?|你的爱好是什么？
begrijpen|理解，听懂|Ik begrijp het niet.|我不明白。
herhalen|重复|Kun je dat herhalen?|你能再说一遍吗？
langzaam|慢|Kunt u langzaam praten?|您能说慢点吗？
snel|快|Je praat te snel.|你说得太快了。
de vraag|问题|Mag ik een vraag stellen?|我可以问个问题吗？
het antwoord|答案，回答|Dat is een goed antwoord.|这是个好回答。
vragen|问|Ik vraag het aan mijn collega.|我去问我的同事。
zeggen|说|Wat zeg je?|你说什么？
betekenen|意思是|Wat betekent dit woord?|这个词是什么意思？
nog een keer|再一次|Nog een keer, alsjeblieft.|请再来一次。
de ochtend|早上|Ik drink in de ochtend koffie.|我早上喝咖啡。
de middag|下午|Vanmiddag heb ik een vergadering.|今天下午我有个会。
de avond|晚上|Wat doe je vanavond?|你今晚做什么？
vandaag|今天|Vandaag is het mooi weer.|今天天气很好。
morgen|明天|Tot morgen!|明天见！
gisteren|昨天|Gisteren was ik moe.|我昨天很累。
de week|星期，周|Ik werk vijf dagen per week.|我一周工作五天。
het weekend|周末|Fijn weekend!|周末愉快！
altijd|总是|Ik fiets altijd naar mijn werk.|我总是骑车去上班。
soms|有时|Soms werk ik thuis.|我有时在家工作。
blij|高兴的|Ik ben blij dat je er bent.|很高兴你来了。
moe|累的|Ik ben een beetje moe.|我有点累。
ziek|生病的|Mijn collega is vandaag ziek.|我同事今天病了。
goed|好的|Het gaat goed, dank je.|挺好的，谢谢。
slecht|差的，坏的|Het weer is slecht vandaag.|今天天气很差。
prima|很好，没问题|Dat is prima!|那很好！/ 没问题！
lekker|好吃的；舒服的|Dit brood is lekker.|这面包很好吃。
gezellig|温馨愉快的|Het was heel gezellig.|（刚才）非常愉快。
jammer|可惜|Wat jammer!|真可惜！
natuurlijk|当然|Natuurlijk kan dat.|当然可以。
`,
    dialogues: [
      { title: "新同事 Een nieuwe collega",
        lines: [
          ["A", "Hoi, ik ben Pieter. Ben jij nieuw?", "嗨，我是 Pieter。你是新来的吗？"],
          ["B", "Ja, ik heet Jane. Ik werk in het R&A-team.", "是的，我叫 Jane。我在 R&A 团队工作。"],
          ["A", "Leuk! Waar kom je vandaan?", "真好！你是哪里人？"],
          ["B", "Ik kom uit China, maar ik woon nu in Eindhoven.", "我来自中国，不过现在住在埃因霍温。"],
          ["A", "Spreek je al Nederlands?", "你已经会说荷兰语了吗？"],
          ["B", "Een beetje. Ik leer elke dag.", "一点点。我每天都在学。"],
          ["A", "Goed zo! Welkom bij het team.", "很棒！欢迎加入团队。"]
        ],
        q: "Waar woont Jane nu?", options: ["In Veldhoven", "In Eindhoven", "In Amsterdam"], answer: 1 },
      { title: "没听懂 Ik begrijp het niet",
        lines: [
          ["A", "Wil je koffie of thee?", "你要咖啡还是茶？"],
          ["B", "Sorry, ik begrijp het niet. Kun je dat herhalen?", "抱歉，我没听懂。你能再说一遍吗？"],
          ["A", "Natuurlijk. Wil je koffie of thee?", "当然。你要咖啡还是茶？"],
          ["B", "Thee, graag. Dank je wel.", "请给我茶。谢谢。"],
          ["A", "Graag gedaan. Met suiker?", "不客气。加糖吗？"],
          ["B", "Nee, zonder suiker.", "不，不加糖。"]
        ],
        q: "Wat wil Jane drinken?", options: ["Koffie met suiker", "Thee zonder suiker", "Thee met suiker"], answer: 1 },
      { title: "周末怎么样 Hoe was je weekend?",
        lines: [
          ["A", "Hoe was je weekend?", "你周末过得怎么样？"],
          ["B", "Gezellig! Ik was bij vrienden in Utrecht.", "很愉快！我去乌得勒支找朋友了。"],
          ["A", "Leuk. Wat is je hobby eigenlijk?", "不错。你的爱好是什么？"],
          ["B", "Ik hou van skiën en ik maak graag dingen met een 3D-printer.", "我喜欢滑雪，也喜欢用 3D 打印机做东西。"],
          ["A", "Wauw, dat is bijzonder!", "哇，挺特别的！"],
          ["B", "En jij? Wat doe je graag?", "你呢？你喜欢做什么？"],
          ["A", "Ik fiets graag in het weekend.", "我周末喜欢骑车。"]
        ],
        q: "Waar was Jane in het weekend?", options: ["In Utrecht", "In Rotterdam", "Thuis"], answer: 0 }
    ],
    questions: [
      ["Hoe heet je?", "你叫什么名字？"],
      ["Waar kom je vandaan?", "你是哪里人？"],
      ["Waar woon je?", "你住在哪里？"],
      ["Wat voor werk doe je?", "你做什么工作？"],
      ["Wat is je hobby?", "你的爱好是什么？"],
      ["Hoe gaat het vandaag?", "你今天怎么样？"]
    ],
    boss: { topic: "Stel jezelf voor.", zh: "介绍你自己", prompts: ["naam", "land", "woonplaats", "werk", "hobby", "hoe je je vandaag voelt"] }
  },
  {
    n: 2,
    grammar: "de / het：大部分名词用 de，小词缀 -je 一律用 het（het mandje）；复数一律用 de。复数加 -en 或 -s：appel → appels, ei → eieren。",
    words: `
de supermarkt|超市|Ik ga naar de supermarkt.|我去超市。
de boodschappen|（购买的）日用品；买菜|Ik doe boodschappen op zaterdag.|我周六去买东西。
het brood|面包|Een bruin brood, alstublieft.|请给我一个全麦面包。
de melk|牛奶|De melk is op.|牛奶喝完了。
de kaas|奶酪|Nederlandse kaas is beroemd.|荷兰奶酪很有名。
het ei|鸡蛋|Ik eet elke ochtend een ei.|我每天早上吃一个鸡蛋。
de groente|蔬菜|Ik koop veel groente.|我买很多蔬菜。
het fruit|水果|Fruit is gezond.|水果很健康。
de appel|苹果|Deze appels zijn zoet.|这些苹果很甜。
de aardappel|土豆|We eten vanavond aardappels.|我们今晚吃土豆。
kopen|买|Wat wil je kopen?|你想买什么？
betalen|付钱|Ik betaal met mijn telefoon.|我用手机付款。
kosten|花费，值|Wat kost dit?|这个多少钱？
de prijs|价格|De prijs is hoog.|价格很高。
duur|贵的|Dat is te duur.|那太贵了。
goedkoop|便宜的|Op de markt is het goedkoop.|市场上很便宜。
de aanbieding|特价，促销|Kaas is in de aanbieding.|奶酪在打折。
de kassa|收银台|Ik sta bij de kassa.|我在收银台。
pinnen|刷卡（借记卡）|Kan ik hier pinnen?|这里可以刷卡吗？
de bon|小票，收据|Wilt u de bon?|您要小票吗？
de tas|包，袋子|Heb je een tas bij je?|你带袋子了吗？
het mandje|购物篮|Ik pak een mandje.|我拿一个购物篮。
de kilo|公斤|Een kilo tomaten, graag.|请给我一公斤西红柿。
het pak|一盒，一包|Een pak melk kost een euro.|一盒牛奶一欧元。
de fles|瓶子|Een fles water, alstublieft.|请给我一瓶水。
het stuk|一块，一个|Een stuk kaas, graag.|请给我一块奶酪。
de zak|袋，包|Een zak chips is niet gezond.|一包薯片不健康。
vers|新鲜的|Het brood is vers.|面包是新鲜的。
biologisch|有机的|Ik koop biologische eieren.|我买有机鸡蛋。
de doos|盒子，箱子|Een doos koekjes voor kantoor.|给办公室买一盒饼干。
waar|哪里|Waar is de melk?|牛奶在哪里？
zoeken|找|Ik zoek de rijst.|我在找米。
vinden|找到；觉得|Ik kan het niet vinden.|我找不到它。
links|左边|De kassa is links.|收银台在左边。
rechts|右边|Het brood ligt rechts.|面包在右边。
naast|在……旁边|De kaas ligt naast de melk.|奶酪在牛奶旁边。
achter|在……后面|Die ligt achter in de winkel.|那个在店里后面。
boven|在上面|Op de bovenste plank, boven de koffie.|在最上层，咖啡上面。
onder|在下面|De tassen liggen onder de kassa.|袋子在收银台下面。
de medewerker|员工|Ik vraag het aan een medewerker.|我去问店员。
de markt|市场|Op zaterdag is er markt.|周六有集市。
de bakker|面包店；面包师|Ik koop brood bij de bakker.|我在面包店买面包。
het vlees|肉|Ik eet niet veel vlees.|我不怎么吃肉。
de vis|鱼|Vrijdag eten we vis.|周五我们吃鱼。
de kip|鸡；鸡肉|Kip met rijst is lekker.|鸡肉配米饭很好吃。
de rijst|米，米饭|Waar ligt de rijst?|米放在哪里？
de saus|酱汁|Deze saus is pittig.|这个酱很辣。
de koffie|咖啡|Zullen we koffie drinken?|我们去喝咖啡吧？
de thee|茶|Ik drink graag groene thee.|我喜欢喝绿茶。
het water|水|Mag ik een glas water?|可以给我一杯水吗？
hoeveel|多少|Hoeveel kost het?|多少钱？
genoeg|足够的|Is dit genoeg?|这些够吗？
meer|更多|Iets meer, graag.|请多一点。
minder|更少|Een beetje minder, alstublieft.|请少一点。
alles|一切，全部|Dat is alles, dank u.|就这些，谢谢。
niets|什么都没有|Ik heb niets nodig.|我什么都不需要。
nodig hebben|需要|Ik heb melk nodig.|我需要牛奶。
willen|想要|Ik wil graag een kilo appels.|我想要一公斤苹果。
graag|乐意；请（礼貌）|Thee, graag.|请给我茶。
alstublieft|请（对您）；给您|Alstublieft, uw bon.|给您，您的小票。
`,
    dialogues: [
      { title: "在收银台 Bij de kassa",
        lines: [
          ["A", "Goedemiddag! Heeft u een bonuskaart?", "下午好！您有会员卡吗？"],
          ["B", "Nee, die heb ik niet.", "没有，我没有。"],
          ["A", "Geen probleem. Dat is dan twaalf euro vijftig.", "没关系。一共十二欧元五十。"],
          ["B", "Kan ik pinnen?", "可以刷卡吗？"],
          ["A", "Ja hoor. Wilt u de bon?", "当然可以。您要小票吗？"],
          ["B", "Nee, dank u. Fijne dag!", "不用了，谢谢。祝您愉快！"]
        ],
        q: "Hoeveel moet Jane betalen?", options: ["€ 2,50", "€ 12,50", "€ 20,15"], answer: 1 },
      { title: "米在哪里 Waar is de rijst?",
        lines: [
          ["B", "Pardon, waar kan ik de rijst vinden?", "打扰一下，米在哪里？"],
          ["A", "De rijst ligt in gang vier, naast de pasta.", "米在四号通道，意面旁边。"],
          ["B", "En de eieren?", "那鸡蛋呢？"],
          ["A", "Die liggen achter in de winkel, bij de melk.", "在店里后面，牛奶那边。"],
          ["B", "Dank u wel!", "非常感谢！"],
          ["A", "Graag gedaan.", "不客气。"]
        ],
        q: "Waar ligt de rijst?", options: ["Naast de pasta", "Bij de melk", "Bij de kassa"], answer: 0 },
      { title: "在集市 Op de markt",
        lines: [
          ["A", "Goedemorgen, zegt u het maar.", "早上好，您要点什么？"],
          ["B", "Ik wil graag een kilo appels.", "我想要一公斤苹果。"],
          ["A", "Anders nog iets?", "还要别的吗？"],
          ["B", "Ja, een stuk oude kaas, alstublieft.", "要，请给我一块陈年奶酪。"],
          ["A", "Is dit genoeg?", "这么多够吗？"],
          ["B", "Een beetje minder, graag.", "请少一点。"],
          ["A", "Alstublieft. Dat is acht euro twintig.", "给您。一共八欧元二十。"]
        ],
        q: "Wat koopt Jane?", options: ["Brood en melk", "Appels en kaas", "Vis en rijst"], answer: 1 }
    ],
    questions: [
      ["Wat koop je vaak in de supermarkt?", "你在超市常买什么？"],
      ["Waar doe je meestal boodschappen?", "你通常在哪里买东西？"],
      ["Wat eet je graag als ontbijt?", "你早餐喜欢吃什么？"],
      ["Betaal je met pin of contant?", "你刷卡还是付现金？"],
      ["Wat vind je duur in Nederland?", "你觉得荷兰什么东西贵？"]
    ],
    boss: { topic: "Vertel over je boodschappen.", zh: "讲讲你怎么买东西", prompts: ["waar", "wanneer", "wat je koopt", "hoeveel het kost", "wat je lekker vindt"] }
  }
];

const ZINNEN = [
  ["Ik wil graag Nederlands oefenen.", "我想练习荷兰语。"],
  ["Kunt u dat herhalen, alstublieft?", "您能再说一遍吗？"],
  ["Kunt u wat langzamer praten?", "您能说慢一点吗？"],
  ["Hoe zeg je dat in het Nederlands?", "这个用荷兰语怎么说？"],
  ["Wat betekent dat?", "那是什么意思？"],
  ["Ik heb geen idee.", "我不知道。"],
  ["Dat klinkt goed!", "听起来不错！"],
  ["Geen probleem.", "没问题。"],
  ["Even kijken.", "让我看看。"],
  ["Ik ben het met je eens.", "我同意你。"],
  ["Het maakt niet uit.", "无所谓 / 都行。"],
  ["Tot straks!", "待会儿见！"],
  ["Lekker weertje, hè?", "天气不错啊？"],
  ["Zullen we koffie drinken?", "我们去喝咖啡吧？"],
  ["Ik ben zo terug.", "我马上回来。"],
  ["Dat weet ik niet zeker.", "这个我不确定。"]
];

const KLANKEN = [
  { k: "g / ch", tip: "喉咙后部摩擦出“喝”的声音，不要发成英语的 g。", w: ["goed", "acht", "gezellig"] },
  { k: "ui", tip: "嘴型像发“哎”，舌头放平再收圆唇，像“奥伊”之间的音。", w: ["huis", "uit", "buiten"] },
  { k: "eu", tip: "先摆 e 的舌位，再把嘴唇撅圆。", w: ["leuk", "neus", "deur"] },
  { k: "ij / ei", tip: "两个拼写同一个音，接近“哎”但嘴型更扁。", w: ["mijn", "klein", "wijn"] },
  { k: "ou / au", tip: "接近“奥乌”，嘴巴先开后收。", w: ["oud", "blauw", "koud"] },
  { k: "oe", tip: "就是中文的“乌”，嘴唇圆而紧。", w: ["goed", "boek", "zoeken"] },
  { k: "uu / u", tip: "像中文的“鱼”(ü)。", w: ["duur", "minuut", "nu"] },
  { k: "sch", tip: "s + 喉音 ch，不是英语的 sk 或 sh。", w: ["school", "schrijven", "Scheveningen"] },
  { k: "w", tip: "上齿轻碰下唇，比英语 v 更轻，比 w 更紧。", w: ["water", "wonen", "werken"] },
  { k: "ie", tip: "长“衣”，嘴角往两边拉。", w: ["niet", "vier", "fiets"] }
];

const LIFE_TASKS = [
  "在咖啡馆全程用荷兰语点单（对方切英语时说 “Ik wil graag Nederlands oefenen”）",
  "在超市问店员一件商品在哪里",
  "用荷兰语给同事发一条消息，或在茶水间聊 1 分钟",
  "把手机系统语言改成荷兰语一整天",
  "听一期 NOS Jeugdjournaal，用 3 句话录音复述",
  "读一封荷兰语信件（gemeente、保险公司），把生词加入词卡",
  "用荷兰语打一个电话（预约、问营业时间都行）",
  "在集市用荷兰语买菜并讲价或问推荐",
  "看一集带荷兰语字幕的节目，记下 5 个新表达",
  "用荷兰语写 5 句日记"
];
