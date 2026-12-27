/* ==========================================
   LISANGO - Data
   ========================================== */
const LANGUAGES = [
  { id: 'en', name: 'İngilizce', flag: '🇬🇧', speech: 'en-US', hello: 'Hello!' },
  { id: 'de', name: 'Almanca',  flag: '🇩🇪', speech: 'de-DE', hello: 'Hallo!' },
  { id: 'fr', name: 'Fransızca',flag: '🇫🇷', speech: 'fr-FR', hello: 'Bonjour!' },
  { id: 'ru', name: 'Rusça',    flag: '🇷🇺', speech: 'ru-RU', hello: 'Привет!' },
  { id: 'ar', name: 'Arapça',   flag: '🇸🇦', speech: 'ar-SA', hello: 'مرحبا!', rtl: true }
];

const AUDIENCE_LABELS = {
  kid: { name: 'Çocuk', icon: '🧒', desc: 'Oyun gibi, kolay ve eğlenceli' },
  adult: { name: 'Yetişkin', icon: '🧑', desc: 'Günlük hayatta işe yarayan pratik' }
};

// Helper to build lessons compactly
function L(id, title, icon, teach, quiz) { return { id, title, icon, teach, quiz }; }
function T(word, tr, hint, say) { return { word, tr, hint: hint || '', say: say || word }; }
function Q(type, prompt, answer, options, speak, hint) {
  return { type, prompt, answer, options: options || [], speak: speak || '', hint: hint || '' };
}
// type: choice | listen | translate | build

const COURSE = {
  kid: {
    level: 'Çocuk Başlangıç',
    units: [
      {
        id: 'k-u1', title: 'Merhaba Dünya', color: '#58CC02',
        lessons: [
          L('k-u1-l1','Selamlaşma','👋', [
            T('Hello','Merhaba','Birine selam ver!','Hello'),
            T('Good morning','Günaydın','Sabahları söylenir','Good morning'),
            T('Goodbye','Hoşça kal','Ayrılırken söylenir','Goodbye'),
            T('Please','Lütfen','Kibarca istemek için','Please'),
            T('Thank you','Teşekkür ederim','Minnettarlık için','Thank you')
          ], [
            Q('choice','"Merhaba" ne demek?','Hello',['Hello','Goodbye','Please','Thank you']),
            Q('listen','Duyduğun kelime hangisi?','Thank you',['Please','Thank you','Hello','Goodbye'],'Thank you'),
            Q('translate','"Günaydın" nasıl söylenir?','Good morning',['Good morning','Good night','Goodbye','Hello']),
            Q('choice','Ayrılırken ne dersin?','Goodbye',['Hello','Good morning','Goodbye','Please']),
            Q('listen','Sesli soruyu dinle: hangisini duydun?','Please',['Thank you','Please','Hello','Good morning'],'Please')
          ]),
          L('k-u1-l2','Sayılar','🔢', [
            T('One','Bir','1','One'),
            T('Two','İki','2','Two'),
            T('Three','Üç','3','Three'),
            T('Four','Dört','4','Four'),
            T('Five','Beş','5','Five')
          ], [
            Q('choice','"Üç" İngilizce nasıl söylenir?','Three',['One','Two','Three','Five']),
            Q('listen','Duyduğun sayı hangisi?','Four',['Two','Four','Five','One'],'Four'),
            Q('translate','"Beş" nasıl söylenir?','Five',['Four','Three','Five','Two']),
            Q('choice','"One" ne demek?','Bir',['İki','Bir','Dört','Beş']),
            Q('listen','Hangisini duydun?','Two',['One','Two','Three','Four'],'Two')
          ]),
          L('k-u1-l3','Renkler','🎨', [
            T('Red','Kırmızı','Elma rengi','Red'),
            T('Blue','Mavi','Gökyüzü rengi','Blue'),
            T('Green','Yeşil','Çimen rengi','Green'),
            T('Yellow','Sarı','Güneş rengi','Yellow'),
            T('Pink','Pembe','Şeker rengi','Pink')
          ], [
            Q('choice','"Mavi" nasıl söylenir?','Blue',['Red','Blue','Green','Yellow']),
            Q('listen','Hangi rengi duydun?','Red',['Pink','Red','Blue','Green'],'Red'),
            Q('translate','"Yeşil" nedir?','Green',['Yellow','Pink','Green','Blue']),
            Q('choice','"Yellow" ne demek?','Sarı',['Kırmızı','Pembe','Sarı','Mavi']),
            Q('listen','Sesli soruyu dinle','Pink',['Pink','Red','Yellow','Green'],'Pink')
          ])
        ]
      },
      {
        id: 'k-u2', title: 'Hayvanlar & Doğa', color: '#1CB0F6',
        lessons: [
          L('k-u2-l1','Hayvanlar','🐶', [
            T('Cat','Kedi','Miyav der','Cat'),
            T('Dog','Köpek','Hav hav der','Dog'),
            T('Bird','Kuş','Uçar','Bird'),
            T('Fish','Balık','Yüzer','Fish'),
            T('Horse','At','Koşar','Horse')
          ], [
            Q('choice','"Kedi" nasıl söylenir?','Cat',['Dog','Cat','Bird','Fish']),
            Q('listen','Hangi hayvanı duydun?','Dog',['Cat','Horse','Dog','Bird'],'Dog'),
            Q('translate','"Kuş" nedir?','Bird',['Fish','Bird','Horse','Cat']),
            Q('choice','"Fish" ne demek?','Balık',['At','Kuş','Balık','Köpek']),
            Q('listen','Dinle ve seç','Horse',['Fish','Cat','Horse','Bird'],'Horse')
          ]),
          L('k-u2-l2','Aile','👨‍👩‍👧', [
            T('Mother','Anne','Seni sever','Mother'),
            T('Father','Baba','Güçlüdür','Father'),
            T('Sister','Kız kardeş','Aileden biri','Sister'),
            T('Brother','Erkek kardeş','Aileden biri','Brother'),
            T('Family','Aile','Hepimiz birlikte','Family')
          ], [
            Q('choice','"Anne" nasıl söylenir?','Mother',['Father','Sister','Mother','Family']),
            Q('listen','Hangisini duydun?','Father',['Brother','Father','Mother','Sister'],'Father'),
            Q('translate','"Aile" nedir?','Family',['Sister','Family','Brother','Mother']),
            Q('choice','"Brother" ne demek?','Erkek kardeş',['Kız kardeş','Anne','Erkek kardeş','Baba']),
            Q('listen','Sesli soruyu dinle','Sister',['Mother','Sister','Family','Father'],'Sister')
          ]),
          L('k-u2-l3','Okul','🎒', [
            T('Book','Kitap','Okuruz','Book'),
            T('Pencil','Kalem','Yazarız','Pencil'),
            T('Teacher','Öğretmen','Ders anlatır','Teacher'),
            T('School','Okul','Öğreniriz','School'),
            T('Friend','Arkadaş','Birlikte oynarız','Friend')
          ], [
            Q('choice','"Kitap" nasıl söylenir?','Book',['Pencil','School','Book','Friend']),
            Q('listen','Hangisini duydun?','Teacher',['Teacher','Book','Pencil','School'],'Teacher'),
            Q('translate','"Arkadaş" nedir?','Friend',['School','Teacher','Friend','Book']),
            Q('choice','"Pencil" ne demek?','Kalem',['Kitap','Kalem','Okul','Arkadaş']),
            Q('listen','Dinle ve seç','School',['Book','School','Friend','Teacher'],'School')
          ])
        ]
      }
    ]
  },

  adult: {
    level: 'Yetişkin A1',
    units: [
      {
        id: 'a-u1', title: 'Temel İletişim', color: '#58CC02',
        lessons: [
          L('a-u1-l1','Selamlaşma','👋', [
            T('Hello','Merhaba','Genel selamlama','Hello'),
            T('Nice to meet you','Tanıştığıma memnun oldum','İlk tanışmada','Nice to meet you'),
            T('How are you?','Nasılsın?','Hal sormak için','How are you?'),
            T('I am fine','İyiyim','Cevap olarak','I am fine'),
            T('Goodbye','Hoşça kal','Ayrılırken','Goodbye')
          ], [
            Q('choice','"Nasılsın?" nasıl söylenir?','How are you?',['Hello','How are you?','I am fine','Goodbye']),
            Q('listen','Duyduğun ifadeyi seç','Nice to meet you',['Goodbye','Nice to meet you','Hello','I am fine'],'Nice to meet you'),
            Q('translate','"İyiyim" nasıl söylenir?','I am fine',['I am fine','How are you?','Hello','Goodbye']),
            Q('choice','"Goodbye" ne demek?','Hoşça kal',['Merhaba','İyiyim','Hoşça kal','Nasılsın?']),
            Q('listen','Sesli soruyu dinle','How are you?',['How are you?','Hello','Goodbye','I am fine'],'How are you?')
          ]),
          L('a-u1-l2','Tanışma','🤝', [
            T('My name is...','Benim adım...','Kendini tanıt','My name is'),
            T('I am from Turkey','Türkiye\'denim','Nereli olduğunu söyle','I am from Turkey'),
            T('What is your name?','Adın ne?','Karşıdakine sor','What is your name?'),
            T('I am learning English','İngilizce öğreniyorum','Hedefini söyle','I am learning English'),
            T('See you later','Sonra görüşürüz','Kapanış','See you later')
          ], [
            Q('choice','"Adın ne?" nasıl söylenir?','What is your name?',['My name is','What is your name?','See you later','I am fine']),
            Q('listen','Duyduğun cümleyi seç','My name is',['My name is','I am from Turkey','See you later','Hello'],'My name is'),
            Q('translate','"Sonra görüşürüz" nedir?','See you later',['Goodbye','See you later','Nice to meet you','Hello']),
            Q('choice','"I am from Turkey" ne demek?','Türkiye\'denim',['Adım ...','Türkiye\'denim','Öğreniyorum','Görüşürüz']),
            Q('listen','Dinle ve seç','See you later',['My name is','See you later','Hello','I am from Turkey'],'See you later')
          ]),
          L('a-u1-l3','Günlük Kelimeler','📅', [
            T('Yes','Evet','Onay','Yes'),
            T('No','Hayır','Ret','No'),
            T('Today','Bugün','Zaman','Today'),
            T('Tomorrow','Yarın','Zaman','Tomorrow'),
            T('Thank you very much','Çok teşekkür ederim','Nezaket','Thank you very much')
          ], [
            Q('choice','"Yarın" nasıl söylenir?','Tomorrow',['Today','Tomorrow','Yes','No']),
            Q('listen','Hangisini duydun?','Thank you very much',['Yes','Thank you very much','No','Today'],'Thank you very much'),
            Q('translate','"Bugün" nedir?','Today',['Tomorrow','Today','Yes','No']),
            Q('choice','"No" ne demek?','Hayır',['Evet','Bugün','Hayır','Yarın']),
            Q('listen','Dinle ve seç','Yes',['No','Yes','Today','Tomorrow'],'Yes')
          ])
        ]
      },
      {
        id: 'a-u2', title: 'Günlük Hayat', color: '#1CB0F6',
        lessons: [
          L('a-u2-l1','Kafede','☕', [
            T('Water','Su','İçecek','Water'),
            T('Coffee','Kahve','Sıcak içecek','Coffee'),
            T('Tea','Çay','Sıcak içecek','Tea'),
            T('The bill, please','Hesap lütfen','Kafede ödeme','The bill, please'),
            T('I would like...','... istiyorum','Sipariş verirken','I would like')
          ], [
            Q('choice','"Su" nasıl söylenir?','Water',['Coffee','Tea','Water','Milk']),
            Q('listen','Hangisini duydun?','Coffee',['Tea','Water','Coffee','Juice'],'Coffee'),
            Q('translate','"Hesap lütfen" nedir?','The bill, please',['I would like','The bill, please','Water','Coffee']),
            Q('choice','"Tea" ne demek?','Çay',['Su','Kahve','Çay','Süt']),
            Q('listen','Dinle ve seç','I would like',['I would like','The bill, please','Coffee','Water'],'I would like')
          ]),
          L('a-u2-l2','Alışveriş','🛍️', [
            T('How much is it?','Ne kadar?','Fiyat sormak','How much is it?'),
            T('Too expensive','Çok pahalı','Fiyat yüksek','Too expensive'),
            T('I want this','Bunu istiyorum','Seçim yapmak','I want this'),
            T('Money','Para','Ödeme','Money'),
            T('Help me','Bana yardım et','Yardım istemek','Help me')
          ], [
            Q('choice','"Ne kadar?" nasıl söylenir?','How much is it?',['Too expensive','How much is it?','Money','Help me']),
            Q('listen','Hangisini duydun?','Too expensive',['I want this','Too expensive','Money','Help me'],'Too expensive'),
            Q('translate','"Bana yardım et" nedir?','Help me',['Money','Help me','I want this','Too expensive']),
            Q('choice','"Money" ne demek?','Para',['Yardım','Fiyat','Para','Pahalı']),
            Q('listen','Dinle ve seç','I want this',['Help me','Money','I want this','Too expensive'],'I want this')
          ]),
          L('a-u2-l3','Yol Tarifi','🗺️', [
            T('Where is...?','... nerede?','Yer sormak','Where is'),
            T('Left','Sol','Yön','Left'),
            T('Right','Sağ','Yön','Right'),
            T('Straight','Düz','Yön','Straight'),
            T('Bus stop','Otobüs durağı','Ulaşım','Bus stop')
          ], [
            Q('choice','"Sağ" nasıl söylenir?','Right',['Left','Right','Straight','Stop']),
            Q('listen','Hangisini duydun?','Left',['Right','Left','Straight','Bus stop'],'Left'),
            Q('translate','"Otobüs durağı" nedir?','Bus stop',['Bus stop','Right','Where is','Left']),
            Q('choice','"Straight" ne demek?','Düz',['Sol','Sağ','Düz','Durak']),
            Q('listen','Dinle ve seç','Where is',['Where is','Left','Right','Straight'],'Where is')
          ])
        ]
      }
    ]
  }
};
// ---- Translations for supported languages ----
// Each key is the English base word/phrase used in COURSE.teach[].word (or .say).
// Values map language id -> translation.
const TRANSLATIONS = {
  // Greetings
  'Hello':                      { de:'Hallo', fr:'Bonjour', ru:'Привет', ar:'مرحبا' },
  'Good morning':               { de:'Guten Morgen', fr:'Bonjour', ru:'Доброе утро', ar:'صباح الخير' },
  'Goodbye':                    { de:'Auf Wiedersehen', fr:'Au revoir', ru:'До свидания', ar:'مع السلامة' },
  'Please':                     { de:'Bitte', fr:"S'il vous plaît", ru:'Пожалуйста', ar:'من فضلك' },
  'Thank you':                  { de:'Danke', fr:'Merci', ru:'Спасибо', ar:'شكرا' },
  'Thank you very much':        { de:'Vielen Dank', fr:'Merci beaucoup', ru:'Большое спасибо', ar:'شكرا جزيلا' },
  'Nice to meet you':           { de:'Freut mich', fr:'Enchanté', ru:'Приятно познакомиться', ar:'تشرفت بلقائك' },
  'How are you?':               { de:'Wie geht es dir?', fr:'Comment ça va ?', ru:'Как дела?', ar:'كيف حالك؟' },
  'I am fine':                  { de:'Mir geht es gut', fr:'Je vais bien', ru:'У меня всё хорошо', ar:'أنا بخير' },
  'See you later':              { de:'Bis später', fr:'À plus tard', ru:'Увидимся позже', ar:'أراك لاحقا' },
  // Intro
  'My name is...':              { de:'Ich heiße...', fr:"Je m'appelle...", ru:'Меня зовут...', ar:'اسمي...' },
  'My name is':                 { de:'Ich heiße', fr:"Je m'appelle", ru:'Меня зовут', ar:'اسمي' },
  'I am from Turkey':           { de:'Ich komme aus der Türkei', fr:'Je viens de Turquie', ru:'Я из Турции', ar:'أنا من تركيا' },
  'What is your name?':         { de:'Wie heißt du?', fr:'Comment tu t\'appelles ?', ru:'Как тебя зовут?', ar:'ما اسمك؟' },
  'I am learning English':      { de:'Ich lerne Deutsch', fr:"J'apprends le français", ru:'Я учу русский', ar:'أنا أتعلم العربية' },
  // Basics
  'Yes':                        { de:'Ja', fr:'Oui', ru:'Да', ar:'نعم' },
  'No':                         { de:'Nein', fr:'Non', ru:'Нет', ar:'لا' },
  'Today':                      { de:'Heute', fr:"Aujourd'hui", ru:'Сегодня', ar:'اليوم' },
  'Tomorrow':                   { de:'Morgen', fr:'Demain', ru:'Завтра', ar:'غدا' },
  // Numbers
  'One':                        { de:'Eins', fr:'Un', ru:'Один', ar:'واحد' },
  'Two':                        { de:'Zwei', fr:'Deux', ru:'Два', ar:'اثنان' },
  'Three':                      { de:'Drei', fr:'Trois', ru:'Три', ar:'ثلاثة' },
  'Four':                       { de:'Vier', fr:'Quatre', ru:'Четыре', ar:'أربعة' },
  'Five':                       { de:'Fünf', fr:'Cinq', ru:'Пять', ar:'خمسة' },
  // Colors
  'Red':                        { de:'Rot', fr:'Rouge', ru:'Красный', ar:'أحمر' },
  'Blue':                       { de:'Blau', fr:'Bleu', ru:'Синий', ar:'أزرق' },
  'Green':                      { de:'Grün', fr:'Vert', ru:'Зелёный', ar:'أخضر' },
  'Yellow':                     { de:'Gelb', fr:'Jaune', ru:'Жёлтый', ar:'أصفر' },
  'Pink':                       { de:'Rosa', fr:'Rose', ru:'Розовый', ar:'وردي' },
  // Animals
  'Cat':                        { de:'Katze', fr:'Chat', ru:'Кошка', ar:'قطة' },
  'Dog':                        { de:'Hund', fr:'Chien', ru:'Собака', ar:'كلب' },
  'Bird':                       { de:'Vogel', fr:'Oiseau', ru:'Птица', ar:'طائر' },
  'Fish':                       { de:'Fisch', fr:'Poisson', ru:'Рыба', ar:'سمكة' },
  'Horse':                      { de:'Pferd', fr:'Cheval', ru:'Лошадь', ar:'حصان' },
  // Family
  'Mother':                     { de:'Mutter', fr:'Mère', ru:'Мама', ar:'أم' },
  'Father':                     { de:'Vater', fr:'Père', ru:'Папа', ar:'أب' },
  'Sister':                     { de:'Schwester', fr:'Sœur', ru:'Сестра', ar:'أخت' },
  'Brother':                    { de:'Bruder', fr:'Frère', ru:'Брат', ar:'أخ' },
  'Family':                     { de:'Familie', fr:'Famille', ru:'Семья', ar:'عائلة' },
  // School
  'Book':                       { de:'Buch', fr:'Livre', ru:'Книга', ar:'كتاب' },
  'Pencil':                     { de:'Bleistift', fr:'Crayon', ru:'Карандаш', ar:'قلم رصاص' },
  'Teacher':                    { de:'Lehrer', fr:'Professeur', ru:'Учитель', ar:'معلم' },
  'School':                     { de:'Schule', fr:'École', ru:'Школа', ar:'مدرسة' },
  'Friend':                     { de:'Freund', fr:'Ami', ru:'Друг', ar:'صديق' },
  // Cafe
  'Water':                      { de:'Wasser', fr:'Eau', ru:'Вода', ar:'ماء' },
  'Coffee':                     { de:'Kaffee', fr:'Café', ru:'Кофе', ar:'قهوة' },
  'Tea':                        { de:'Tee', fr:'Thé', ru:'Чай', ar:'شاي' },
  'The bill, please':           { de:'Die Rechnung, bitte', fr:"L'addition, s'il vous plaît", ru:'Счёт, пожалуйста', ar:'الحساب من فضلك' },
  'I would like...':            { de:'Ich möchte...', fr:"Je voudrais...", ru:'Я хотел бы...', ar:'أود...' },
  'I would like':               { de:'Ich möchte', fr:'Je voudrais', ru:'Я хотел бы', ar:'أود' },
  // Shopping
  'How much is it?':            { de:'Wie viel kostet das?', fr:"C'est combien ?", ru:'Сколько это стоит?', ar:'كم سعر هذا؟' },
  'Too expensive':              { de:'Zu teuer', fr:'Trop cher', ru:'Слишком дорого', ar:'غالي جدا' },
  'I want this':                { de:'Ich möchte das', fr:'Je veux ceci', ru:'Я хочу это', ar:'أريد هذا' },
  'Money':                      { de:'Geld', fr:'Argent', ru:'Деньги', ar:'مال' },
  'Help me':                    { de:'Hilf mir', fr:"Aide-moi", ru:'Помоги мне', ar:'ساعدني' },
  // Directions
  'Where is...?':               { de:'Wo ist...?', fr:'Où est... ?', ru:'Где...?', ar:'أين...؟' },
  'Where is':                   { de:'Wo ist', fr:'Où est', ru:'Где', ar:'أين' },
  'Left':                       { de:'Links', fr:'Gauche', ru:'Налево', ar:'يسار' },
  'Right':                      { de:'Rechts', fr:'Droite', ru:'Направо', ar:'يمين' },
  'Straight':                   { de:'Geradeaus', fr:'Tout droit', ru:'Прямо', ar:'مستقيم' },
  'Bus stop':                   { de:'Bushaltestelle', fr:"Arrêt de bus", ru:'Автобусная остановка', ar:'موقف الحافلات' }
};

// Video scenes (language-agnostic structure; text resolved at runtime)
const VIDEO_SCENES = [
  { id:'v1', icon:'👋', chars:['🧑','👋','🧒'], sky:'☀️', word:'Hello', tr:'Merhaba', hint:'Birisiyle karşılaştığında ilk söylediğin kelime.' },
  { id:'v2', icon:'☕', chars:['🧑','☕','😊'], sky:'🌤️', word:'Coffee', tr:'Kahve', hint:'Kafede sipariş verebilirsin: "Coffee, please."' },
  { id:'v3', icon:'🗺️', chars:['🧑','🗺️','🚌'], sky:'🌈', word:'Bus stop', tr:'Otobüs durağı', hint:'Yol sorarken işe yarar: "Where is the bus stop?"' },
  { id:'v4', icon:'🎨', chars:['🧒','🎨','🖼️'], sky:'☀️', word:'Red', tr:'Kırmızı', hint:'Renkleri öğrenmek eğlencelidir!' },
  { id:'v5', icon:'🤝', chars:['🧑','🤝','🧑‍🦱'], sky:'🌤️', word:'Nice to meet you', tr:'Tanıştığıma memnun oldum', hint:'Yeni biriyle tanışınca kullan.' },
  { id:'v6', icon:'🛍️', chars:['🧑','🛍️','💳'], sky:'🌈', word:'How much is it?', tr:'Ne kadar?', hint:'Alışverişte fiyat sormak için.' }
];

// Phrase chips for translate page
const QUICK_PHRASES = [
  'Merhaba', 'Teşekkür ederim', 'Lütfen', 'Nasılsın?', 'İyiyim',
  'Su', 'Kahve', 'Ne kadar?', 'Yardım et', 'Hoşça kal'
];
