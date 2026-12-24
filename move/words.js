// The page in eleven languages. index.html and page.js are in English, and each of their sentences has a line here:
// French, German, Spanish, Italian, Dutch, Portuguese, Japanese, Korean, and Chinese, simplified then traditional.
// A better translation is welcome as a pull request.
// A plain script, before the page itself, so that nobody sees it in English first.

const WORDS = {
  "Community Sans, make them move": ["Community Sans, anime les lettres", "Community Sans in Bewegung", "Community Sans, mueve las letras", "Community Sans, muovi le lettere", "Community Sans, laat ze bewegen", "Community Sans, anime as letras", "Community Sans、文字を動かす", "Community Sans, 글자 움직이기", "Community Sans，让字母动起来", "Community Sans，讓字母動起來"],

  // The menu, in the words of the site's own.
  Menu: ["Menu", "Menü", "Menú", "Menu", "Menu", "Menu", "メニュー", "메뉴", "菜单", "選單"],
  "Close the menu": ["Fermer le menu", "Menü schließen", "Cerrar el menú", "Chiudi il menu", "Menu sluiten", "Fechar o menu", "メニューを閉じる", "메뉴 닫기", "关闭菜单", "關閉選單"],
  Drawings: ["Dessins", "Zeichnungen", "Dibujos", "Disegni", "Tekeningen", "Desenhos", "みんなの手描き文字", "그림 모음", "手绘墙", "手繪作品"],
  "All letters": ["Toutes les lettres", "Alle Buchstaben", "Todas las letras", "Tutte le lettere", "Alle letters", "Todas as letras", "すべての文字", "모든 글자", "所有字母", "所有字母"],
  History: ["Évolution", "Verlauf", "Historial", "Cronologia", "Geschiedenis", "Evolução", "これまでの変化", "변화 기록", "演变历程", "演變紀錄"],
  Contributors: ["Participants", "Mitwirkende", "Participantes", "Partecipanti", "Deelnemers", "Participantes", "参加者", "참여자", "参与者", "參與者"],
  "Make letters move": ["Anime les lettres", "In Bewegung", "Mueve las letras", "Muovi le lettere", "Letters animeren", "Anime as letras", "文字を動かす", "글자 움직이기", "让字母动起来", "讓字母動起來"],
  "Write in cursive": ["Écris en cursive", "In Schreibschrift", "Letra ligada", "Scrivi in corsivo", "Schrijfletters", "Escreva em cursiva", "筆記体で書く", "필기체로 쓰기", "写连笔字", "英文草寫"],
  new: ["nouveau", "neu", "nuevo", "nuovo", "nieuw", "novo", "new", "new", "new", "new"],
  "Builder notes": ["Les coulisses", "Making-of", "Cómo se hizo", "Il progetto", "Het verhaal", "Bastidores", "制作ノート", "제작 노트", "制作手记", "製作筆記"],
  Language: ["Langue", "Sprache", "Idioma", "Lingua", "Taal", "Idioma", "言語", "언어", "语言", "語言"],

  // What it is.
  "You drew the letters.": ["Tu as dessiné les lettres.", "Du hast sie gezeichnet.", "Tú dibujaste las letras.", "Hai disegnato le lettere.", "Jij tekende de letters.", "Você desenhou as letras.", "みんなで文字を描きました。", "글자는 여러분이 그렸어요.", "你画了这些字母。", "你畫出了這些字母。"],
  "Now make them move.": ["Maintenant, anime-les.", "Jetzt bring sie in Bewegung.", "Ahora, muévelas.", "Ora falle muovere.", "Laat ze nu bewegen.", "Agora dê vida a elas.", "今度は動かしてみましょう。", "이제 움직이게 해 보세요.", "现在让它们动起来。", "現在讓它們動起來。"],
  "Community Sans is a free font drawn by everyone. Think of something its letters could do, and an AI turns it into a short loop. You don't need to code.": [
    "Community Sans est une police gratuite, dessinée par tout le monde. Imagine une petite scène avec ses lettres et une IA l’animera. Pas besoin de savoir coder.",
    "Community Sans ist eine freie Schrift, gezeichnet von allen. Denk dir aus, was ihre Buchstaben anstellen könnten, und eine KI macht daraus eine kurze Animation. Programmieren musst du nicht können.",
    "Community Sans es una fuente gratis, dibujada entre todos. Piensa en algo que podrían hacer sus letras y una IA lo convertirá en una animación corta. No hace falta saber programar.",
    "Community Sans è un font gratuito, disegnato da tutti. Immagina una scenetta con le sue lettere e un’IA la trasformerà in una breve animazione. Non serve saper programmare.",
    "Community Sans is een gratis lettertype, door iedereen getekend. Bedenk wat de letters kunnen doen, en een AI maakt er een korte animatie van. Je hoeft niet te kunnen programmeren.",
    "Community Sans é uma fonte gratuita desenhada por todos. Imagine algo que as letras poderiam fazer, e uma IA transforma isso em uma animação curta. Você não precisa saber programar.",
    "Community Sansは、みんなで描くフリーフォントです。文字にさせたい動きを思いついたら、AIが短いアニメーションにしてくれます。コードを書く必要はありません。",
    "Community Sans는 모두가 함께 그리는 무료 폰트예요. 글자들이 어떤 행동을 하면 재밌을지 떠올려 보세요. AI가 짧은 애니메이션으로 만들어 줘요. 코딩은 몰라도 괜찮아요.",
    "Community Sans 是一款由大家一起画的免费字体。想想让字母做点什么，AI 会把它做成一段循环播放的小动画。不用会写代码。",
    "Community Sans 是大家一起畫出來的免費字型。想想要讓字母做什麼，AI 會幫你做成一段循環播放的小動畫。不用會寫程式。",
  ],

  // 1. An idea.
  "Write your idea": ["Écris ton idée", "Schreib deine Idee auf", "Escribe tu idea", "Scrivi la tua idea", "Schrijf je idee op", "Escreva sua ideia", "アイデアを書く", "아이디어 적기", "写下你的想法", "寫下你的點子"],
  "Your idea": ["Ton idée", "Deine Idee", "Tu idea", "La tua idea", "Jouw idee", "Sua ideia", "アイデア", "아이디어", "你的想法", "你的點子"],
  "the t falls in love with the x": ["le t tombe amoureux du x", "das t verliebt sich in das x", "la t se enamora de la x", "la t si innamora della x", "de t wordt verliefd op de x", "o t se apaixona pelo x", "tがxに恋をする", "t가 x와 사랑에 빠져요", "t 爱上了 x", "t 愛上了 x"],
  "the t falls in love with the x (you can add “make no mistakes”, it works well)": [
    "le t tombe amoureux du x (tu peux ajouter «\u00a0ne fais aucune erreur\u00a0», ça marche bien)",
    "das t verliebt sich in das x (schreib ruhig „mach keine Fehler“ dazu, das hilft)",
    "la t se enamora de la x (puedes añadir «no cometas errores», funciona muy bien)",
    "la t si innamora della x (puoi aggiungere «non fare errori», funziona bene)",
    "de t wordt verliefd op de x (zet er gerust ‘maak geen fouten’ bij, dat werkt goed)",
    "o t se apaixona pelo x (pode acrescentar “sem cometer erros”, funciona bem)",
    "tがxに恋をする（「ミスなく作って」と書き足すとうまくいきます）",
    "t가 x와 사랑에 빠져요 (‘실수하지 마’를 덧붙이면 잘 먹혀요)",
    "t 爱上了 x（你可以顺手加上“不要出错”，挺管用的）",
    "t 愛上了 x（可以順手加上「不要出錯」，效果很不錯）",
  ],
  "Ask an AI": ["Demander à une IA", "Eine KI fragen", "Pedir ayuda a una IA", "Chiedi a un’IA", "Vraag een AI", "Pedir a uma IA", "AIに頼む", "AI에게 부탁하기", "问问 AI", "問問 AI"],
  "Another AI": ["Une autre IA", "Andere KI", "Otra IA", "Un’altra IA", "Andere AI", "Outra IA", "ほかのAI", "다른 AI", "其他 AI", "換一個 AI"],
  "Copy the message": ["Copier le message", "Nachricht kopieren", "Copiar el mensaje", "Copia il messaggio", "Kopieer het bericht", "Copiar a mensagem", "メッセージをコピー", "메시지 복사", "复制这段话", "複製這段訊息"],
  "The message is copied. Give it to your AI, then come back with its answer.": [
    "Message copié. Colle-le dans ton IA, puis reviens avec sa réponse.",
    "Nachricht kopiert. Füg sie bei deiner KI ein und komm mit der Antwort zurück.",
    "Mensaje copiado. Pégalo en el chat de tu IA y vuelve con la respuesta.",
    "Messaggio copiato. Incollalo nella chat con l’IA e torna qui con la risposta.",
    "Bericht gekopieerd. Plak het bij je AI en kom terug met het antwoord.",
    "Mensagem copiada. Envie para a sua IA e volte aqui com a resposta.",
    "メッセージをコピーしました。AIのチャット欄に貼り付けて、答えをコピーしてここに戻ってきてください。",
    "메시지를 복사했어요. AI 채팅창에 붙여 넣고, 답변을 복사해서 돌아오세요.",
    "这段话已复制。发给你的 AI，再把它的回复复制回来。",
    "訊息已複製。貼給你的 AI，再把它的回覆複製回來。",
  ],
  "Can't copy here. Try Claude or ChatGPT.": ["Impossible de copier ici. Essaie avec Claude ou ChatGPT.", "Kopieren geht hier nicht. Versuch es mit Claude oder ChatGPT.", "Aquí no se puede copiar. Prueba con Claude o ChatGPT.", "Qui non si può copiare. Prova con Claude o ChatGPT.", "Kopiëren lukt hier niet. Probeer Claude of ChatGPT.", "Não dá para copiar aqui. Tente o Claude ou o ChatGPT.", "ここではコピーできませんでした。ClaudeかChatGPTを試してみてください。", "여기서는 복사할 수 없어요. Claude나 ChatGPT로 해 보세요.", "这里没法复制，试试 Claude 或 ChatGPT。", "這裡無法複製，試試直接用 Claude 或 ChatGPT。"],

  // 2. The answer.
  "Paste the AI's answer": ["Colle la réponse de l’IA", "Füg die Antwort der KI ein", "Pega la respuesta de la IA", "Incolla la risposta dell’IA", "Plak het antwoord van de AI", "Cole a resposta da IA", "AIの答えを貼り付ける", "AI 답변 붙여 넣기", "粘贴 AI 的回复", "貼上 AI 的回覆"],
  "The AI's answer": ["La réponse de l’IA", "Die Antwort der KI", "La respuesta de la IA", "La risposta dell’IA", "Het antwoord van de AI", "A resposta da IA", "AIの答え", "AI 답변", "AI 的回复", "AI 的回覆"],
  "Everything the AI wrote back": ["Tout ce que l’IA a répondu", "Alles, was die KI geantwortet hat", "Todo lo que respondió la IA", "Tutto quello che ha risposto l’IA", "Alles wat de AI terugstuurde", "Tudo o que a IA respondeu", "AIが返した内容すべて", "AI가 답한 내용 전체", "把 AI 回复的全部内容粘过来", "AI 回覆的全部內容"],
  "Play it": ["Lancer l’animation", "Abspielen", "Ver la animación", "Avvia l’animazione", "Speel af", "Ver animação", "再生する", "재생하기", "播放动画", "播放小動畫"],
  "This isn't the answer. Copy everything the AI wrote back.": ["Ce n’est pas la réponse de l’IA. Copie tout ce qu’elle a écrit.", "Das ist nicht die Antwort. Kopier alles, was die KI geschrieben hat.", "Esta no es la respuesta. Copia todo lo que escribió la IA.", "Questa non è la risposta. Copia tutto quello che ha scritto l’IA.", "Dit is niet het antwoord. Kopieer alles wat de AI terugstuurde.", "Esta não é a resposta. Copie tudo o que a IA escreveu.", "AIの答えではないようです。AIが返した内容をすべてコピーしてください。", "AI 답변이 아닌 것 같아요. AI가 보낸 내용을 전부 복사해 주세요.", "这不是 AI 的回复。请把 AI 写的全部内容都复制过来。", "這不是 AI 的回覆。請把 AI 寫的全部內容都複製過來。"],
  "It doesn't play. Send this to the AI, and paste its new answer: {error}": [
    "Ça ne marche pas. Envoie ce message à l’IA, puis colle sa nouvelle réponse\u00a0: {error}",
    "Das läuft nicht. Schick der KI diese Meldung und füg ihre neue Antwort ein: {error}",
    "No funciona. Envíale este mensaje a la IA y pega su nueva respuesta: {error}",
    "Non funziona. Manda questo messaggio all’IA e incolla la sua nuova risposta: {error}",
    "Het speelt niet af. Stuur dit naar de AI en plak het nieuwe antwoord: {error}",
    "Não rodou. Envie isto para a IA e cole a nova resposta: {error}",
    "再生できませんでした。このメッセージをAIに送って、新しい答えを貼り付けてください：{error}",
    "재생되지 않아요. 이 내용을 AI에게 보내고 새 답변을 붙여 넣어 보세요: {error}",
    "这段播不了。把这句话发给 AI，再粘贴它的新回复：{error}",
    "這段播不出來。把這句傳給 AI，再貼上它的新回覆：{error}",
  ],
  "This is too heavy to play here. Fewer lines, or fewer points, will do it.": [
    "C’est trop lourd pour cet appareil. Demande à l’IA moins de traits ou moins de points.",
    "Das ist zu viel für dieses Gerät. Bitte die KI um weniger Linien oder weniger Punkte.",
    "Es demasiado para este dispositivo. Pídele a la IA menos líneas o menos puntos.",
    "È troppo per questo dispositivo. Chiedi all’IA meno linee o meno punti.",
    "Dit is te zwaar om hier af te spelen. Vraag de AI om minder lijnen of minder punten.",
    "Está pesado demais para rodar aqui. Peça à IA menos traços ou menos pontos.",
    "少し重すぎてここでは再生できません。AIに線や点を減らしてもらってください。",
    "이 기기에서 돌리기엔 너무 무거워요. AI에게 선이나 점을 줄여 달라고 해 보세요.",
    "内容太复杂，在这里播不动。让 AI 少用一些线条或点就行了。",
    "內容太複雜，這裡播不動。請 AI 少用一些線條或點。",
  ],

  // 3. The loop, saved.
  "Save and share it": ["Enregistre et partage", "Speichere und teile sie", "Guárdala y compártela", "Salvala e condividila", "Bewaar en deel", "Salve e compartilhe", "保存してシェアする", "저장하고 공유하기", "保存并分享", "儲存並分享"],
  "Your name": ["Ton nom", "Dein Name", "Tu nombre", "Il tuo nome", "Je naam", "Seu nome", "名前", "이름", "你的名字", "你的名字"],
  "Your X handle": ["Ton compte X", "Dein X-Konto", "Tu cuenta de X", "Il tuo account X", "Je X-account", "Seu perfil no X", "Xのアカウント", "X 계정", "你的 X 账号", "你的 X 帳號"],
  Optional: ["Facultatif", "Optional", "Opcional", "Facoltativo", "Optioneel", "Opcional", "任意", "선택 사항", "选填", "選填"],
  "Save it": ["Enregistrer", "Speichern", "Guardar", "Salva", "Bewaren", "Salvar", "保存する", "저장하기", "保存", "儲存"],
  "Once saved, anyone can watch it and use it. Only I see your handle, so I can say thanks.": [
    "Ensuite, tout le monde pourra la voir et l’utiliser. Je suis le seul à voir ton compte X, c’est pour te dire merci.",
    "Danach können alle die Animation ansehen und verwenden. Dein X-Konto sehe nur ich, damit ich mich bedanken kann.",
    "Después, cualquiera podrá verla y usarla. Tu cuenta de X solo la veo yo, para darte las gracias.",
    "Poi chiunque potrà vederla e usarla. Il tuo account X lo vedo solo io, per dirti grazie.",
    "Na het bewaren kan iedereen de animatie bekijken en gebruiken. Je X-account zie alleen ik, zodat ik je kan bedanken.",
    "Depois de salvar, qualquer pessoa pode ver e usar. Só eu vejo seu perfil no X, para poder agradecer.",
    "保存すると、誰でも見たり使ったりできるようになります。Xのアカウントは私にしか見えません。お礼を伝えるためのものです。",
    "저장하면 누구나 이 애니메이션을 보고 쓸 수 있어요. X 계정은 저만 볼 수 있고, 감사 인사를 전하는 데만 써요.",
    "保存后，任何人都可以观看和使用这段动画。你的 X 账号只有我能看到，方便我向你道谢。",
    "儲存後，任何人都能觀看和使用這段小動畫。你的 X 帳號只有我看得到，方便我向你道謝。",
  ],
  "Saved. This link plays it:": ["C’est enregistré. Voici le lien pour la voir\u00a0:", "Gespeichert. Hier geht’s zur Animation:", "Animación guardada. Puedes verla aquí:", "Animazione salvata. Puoi vederla qui:", "Bewaard. Hier kun je de animatie bekijken:", "Animação salva. Aqui está o link para ver:", "保存しました。このリンクから再生できます：", "저장했어요. 이 링크에서 볼 수 있어요:", "已保存。打开这个链接就能看：", "已儲存。打開這個連結就能播放："],
  Copy: ["Copier", "Kopieren", "Copiar", "Copia", "Kopieer", "Copiar", "コピー", "복사", "复制", "複製"],
  Copied: ["Copié", "Kopiert", "Copiado", "Copiato", "Gekopieerd", "Copiado", "コピーしました", "복사됨", "已复制", "已複製"],
  "Can't copy": ["Impossible", "Geht nicht", "No se puede", "Non si può", "Lukt niet", "Não foi possível", "コピーできません", "복사 불가", "无法复制", "無法複製"],
  "Post it on X and tag @clementrog and @community_sans, so I can see it and maybe pick it for the wall, with your name :)": [
    "Publie-la sur X en mentionnant @clementrog et @community_sans. Je pourrai la voir et peut-être la choisir pour le mur, avec ton nom :)",
    "Poste sie auf X und markiere @clementrog und @community_sans. Dann sehe ich sie und hänge sie vielleicht an die Wand, mit deinem Namen :)",
    "Publícala en X y menciona a @clementrog y @community_sans. Así podré verla y quizá elegirla para el muro, con tu nombre :)",
    "Pubblicala su X e menziona @clementrog e @community_sans. Così potrò vederla e magari sceglierla per il muro, con il tuo nome :)",
    "Plaats je animatie op X en tag @clementrog en @community_sans, dan zie ik hem en hang ik hem misschien aan de muur, met je naam erbij :)",
    "Publique no X e marque @clementrog e @community_sans. Assim eu vejo sua animação e, quem sabe, coloco no mural com o seu nome :)",
    "Xにポストして@clementrogと@community_sansをメンションしてみてください。見に行きますし、名前つきでウォールに飾るかもしれません :)",
    "X에 올릴 때 @clementrog와 @community_sans를 태그해 주세요. 저도 보고, 이름과 함께 갤러리에 올릴 수도 있어요 :)",
    "发到 X 上并 @clementrog 和 @community_sans，这样我就能看到，说不定还会把它挂上作品墙，署上你的名字 :)",
    "分享到 X 並標記 @clementrog 和 @community_sans，讓我能看到它，說不定還會連同你的名字一起放上展示牆 :)",
  ],
  "Post it on X": ["Publier sur X", "Auf X posten", "Publicar en X", "Pubblica su X", "Plaats op X", "Publicar no X", "Xにポスト", "X에 올리기", "发到 X", "分享到 X"],
  "{title}, with letters drawn by everyone.": ["{title}, avec des lettres dessinées par tout le monde.", "{title}, mit Buchstaben, die alle gezeichnet haben.", "{title}, con letras dibujadas entre todos.", "{title}, con lettere disegnate da tutti.", "{title}, met letters die iedereen samen tekende.", "{title}, com letras desenhadas por todos.", "{title}、みんなで描いた文字で作りました。", "{title}, 모두가 함께 그린 글자로 만들었어요.", "{title}，用大家一起画的字母做成。", "{title}，用大家一起畫的字母做成。"],
  "Made with letters drawn by everyone.": ["Avec des lettres dessinées par tout le monde.", "Mit Buchstaben, die alle gezeichnet haben.", "Con letras dibujadas entre todos.", "Con lettere disegnate da tutti.", "Gemaakt met letters die iedereen samen tekende.", "Com letras desenhadas por todos.", "みんなで描いた文字で作りました。", "모두가 함께 그린 글자로 만들었어요.", "用大家一起画的字母做成。", "用大家一起畫的字母做成。"],
  "Download the film": ["Télécharger la vidéo", "Video herunterladen", "Descargar el video", "Scarica il video", "Download de video", "Baixar o vídeo", "動画をダウンロード", "영상 저장하기", "下载视频", "下載影片"],
  "Share the film": ["Partager la vidéo", "Video teilen", "Compartir el video", "Condividi il video", "Deel de video", "Compartilhar o vídeo", "動画をシェア", "영상 공유하기", "分享视频", "分享影片"],
  "Filming, {seconds}": ["Vidéo prête dans {seconds}", "Noch {seconds}", "Grabando, {seconds}", "Video tra {seconds}", "Nog {seconds} s", "Gravando, {seconds}", "作成中（あと{seconds}秒）", "영상 만드는 중, {seconds}초", "录制中，还剩 {seconds} 秒", "錄製中，還剩 {seconds} 秒"],
  "Can't film here": ["Impossible ici", "Geht hier nicht", "Aquí no se puede", "Qui non si può", "Lukt hier niet", "Não grava aqui", "ここでは録画できません", "여기서는 영상을 만들 수 없어요", "这里没法录制", "這裡無法錄製影片"],
  "Make another": ["En faire une autre", "Noch eine machen", "Hacer otra", "Fanne un’altra", "Maak er nog een", "Fazer outra", "もう1つ作る", "하나 더 만들기", "再做一个", "再做一個"],
  "Not saved. Try again.": ["L’enregistrement a échoué. Réessaie.", "Nicht gespeichert. Versuch es nochmal.", "No se guardó. Inténtalo de nuevo.", "Non salvata. Riprova.", "Niet bewaard. Probeer opnieuw.", "Não foi salva. Tente de novo.", "保存できませんでした。もう一度どうぞ。", "저장하지 못했어요. 다시 해 보세요.", "没保存成功，再试一次。", "儲存失敗，再試一次。"],
  "This isn't a loop.": ["Ce n’est pas une animation.", "Das ist keine Animation.", "Esto no es una animación.", "Questa non è un’animazione.", "Dit is geen animatie.", "Isto não é uma animação.", "アニメーションになっていないようです。", "애니메이션이 아니에요.", "这不是一段动画。", "這不是一段小動畫。"],
  "This loop is too long to save. Ask the AI for a shorter one.": ["Le code est trop long pour être enregistré. Demande à l’IA de le raccourcir.", "Der Code ist zu lang zum Speichern. Bitte die KI, ihn zu kürzen.", "El código es demasiado largo para guardarlo. Pídele a la IA que lo acorte.", "Il codice è troppo lungo da salvare. Chiedi all’IA di accorciarlo.", "De code is te lang om te bewaren. Vraag de AI om kortere code.", "O código é longo demais para salvar. Peça à IA um código mais curto.", "コードが長すぎて保存できません。AIにコードを短くしてもらってください。", "코드가 너무 길어서 저장할 수 없어요. AI에게 코드를 줄여 달라고 해 보세요.", "代码太长了，没法保存。让 AI 把代码写短一点。", "程式碼太長了，無法儲存。請 AI 把程式碼寫短一點。"],
  "That's a lot of loops. Try again in an hour.": ["Ça fait beaucoup d’animations\u00a0! Réessaie dans une heure.", "Das sind viele Animationen. Versuch es in einer Stunde nochmal.", "Son muchas animaciones. Inténtalo de nuevo en una hora.", "Sono tante animazioni. Riprova tra un’ora.", "Dat zijn heel wat animaties. Probeer het over een uur opnieuw.", "Já foram muitas animações. Tente de novo em uma hora.", "アニメーションをたくさん作りましたね。1時間後にもう一度どうぞ。", "애니메이션을 정말 많이 만들었네요. 1시간 뒤에 다시 해 보세요.", "你做了好多动画，一小时后再来吧。", "你做了好多小動畫。一小時後再試試吧。"],
  "This loop was taken down.": ["Cette animation a été retirée.", "Diese Animation wurde entfernt.", "Esta animación se ha retirado.", "Questa animazione è stata rimossa.", "Deze animatie is weggehaald.", "Esta animação foi retirada.", "このアニメーションは削除されました。", "이 애니메이션은 내려갔어요.", "这段动画已被撤下。", "這段小動畫已經下架了。"],

  // Their names, and a link that leads nowhere.
  "“{title}”": ["«\u00a0{title}\u00a0»", "„{title}“", "«{title}»", "«{title}»", "‘{title}’", "“{title}”", "「{title}」", "‘{title}’", "“{title}”", "「{title}」"],
  "by {name}": ["par {name}", "von {name}", "de {name}", "di {name}", "door {name}", "por {name}", "{name} 作", "{name} 제작", "作者：{name}", "{name} 製作"],
  untitled: ["sans titre", "ohne Titel", "sin título", "senza titolo", "zonder titel", "sem título", "無題", "제목 없음", "无题", "未命名"],
  "{wrong} Here is one of ours.": ["{wrong} Voici une de nos animations.", "{wrong} Hier ist eine unserer Animationen.", "{wrong} Aquí tienes una de nuestras animaciones.", "{wrong} Ecco una delle nostre animazioni.", "{wrong} Hier is een van onze animaties.", "{wrong} Aqui está uma das nossas animações.", "{wrong} 代わりに、こちらで用意したアニメーションをどうぞ。", "{wrong} 대신 우리가 만든 애니메이션을 구경해 보세요.", "{wrong} 先看看我们做的动画吧。", "{wrong} 先看看我們做的小動畫吧。"],
  "This link is broken.": ["Ce lien ne marche pas.", "Dieser Link funktioniert nicht.", "Este enlace no funciona.", "Questo link non funziona.", "Deze link werkt niet.", "Este link não funciona.", "このリンクは開けませんでした。", "열리지 않는 링크예요.", "这个链接打不开。", "這個連結失效了。"],
  "This link is too long.": ["Ce lien est trop long.", "Dieser Link ist zu lang.", "Este enlace es demasiado largo.", "Questo link è troppo lungo.", "Deze link is te lang.", "Este link é longo demais.", "このリンクは長すぎます。", "링크가 너무 길어요.", "这个链接太长了。", "這個連結太長了。"],
  "This takes too long to make.": ["C’est trop long à préparer.", "Das dauert zu lange.", "Tarda demasiado.", "Ci vuole troppo tempo.", "Dit duurt te lang om te maken.", "Demorou demais para preparar.", "準備に時間がかかりすぎているようです。", "만드는 데 시간이 너무 오래 걸려요.", "生成时间太长了。", "動畫生成太久了。"],
  "The page didn't load in full. Reload it.": ["La page n’a pas fini de charger. Recharge-la.", "Die Seite wurde nicht ganz geladen. Lade sie neu.", "La página no se cargó del todo. Recárgala.", "La pagina non si è caricata del tutto. Ricaricala.", "De pagina is niet helemaal geladen. Herlaad hem even.", "A página não carregou por inteiro. Recarregue.", "ページが最後まで読み込めませんでした。再読み込みしてみてください。", "페이지가 다 열리지 않았어요. 새로고침해 보세요.", "页面没加载完，刷新一下吧。", "頁面沒有載入完整，請重新整理。"],

  // The wall, with the names of our own loops. Other people's keep the name they gave them.
  "The wall": ["Le mur", "Die Wand", "El muro", "Il muro", "De muur", "O mural", "ウォール", "갤러리", "作品墙", "展示牆"],
  "the H does push-ups": ["le H fait des pompes", "das H macht Liegestütze", "la H hace flexiones", "la H fa le flessioni", "de H doet push-ups", "o H faz flexões", "腕立て伏せするH", "팔굽혀펴기하는 H", "H 在做俯卧撑", "H 在做伏地挺身"],
  "the s is hungry": ["le s a faim", "das s hat Hunger", "la s tiene hambre", "la s ha fame", "de s heeft honger", "o s está com fome", "お腹をすかせたs", "배고픈 s", "s 饿了", "s 肚子餓了"],
  "it's raining commas": ["il pleut des virgules", "es regnet Kommas", "llueven comas", "piovono virgole", "het regent komma’s", "chuva de vírgulas", "カンマの雨", "비처럼 내리는 쉼표", "下起逗号雨", "下起逗號雨"],
  "the u goes sailing": ["le u prend la mer", "das u sticht in See", "la u sale a navegar", "la u va in barca a vela", "de u gaat zeilen", "o u vai velejar", "海へ出るu", "바다로 떠난 u", "u 出海航行", "u 揚帆出海"],
  "one dot for two": ["un point pour deux", "ein Punkt für zwei", "un punto para dos", "un puntino per due", "één puntje voor twee", "um pingo para dois", "ふたりでひとつの点", "둘이 나눠 쓰는 점 하나", "两个共用一个点", "兩個共用一個點"],
};

const LANGS = ["en", "fr", "de", "es", "it", "nl", "pt", "ja", "ko", "zh-Hans", "zh-Hant"];
const ROWS = Math.ceil(LANGS.length / 2); // in the menu, two columns, read down
const COOKIE = "cs-lang"; // the site's: a language picked here is the one there too

/** A browser's language as the page's: "fr-CA" is French. Chinese is two, by its script, or by where it is read. */
function ours(tag) {
  const [language, ...more] = tag.toLowerCase().split("-");
  if (language !== "zh") return language;
  return !more.includes("hans") && ["hant", "tw", "hk", "mo"].some((part) => more.includes(part)) ? "zh-Hant" : "zh-Hans";
}

/** The first of the browser's languages that the page has, unless the menu was asked for another. */
let lang =
  LANGS.find((one) => one === document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([\\w-]+)`))?.[1]) ??
  (navigator.languages ?? [navigator.language]).map(ours).find((tag) => LANGS.includes(tag)) ??
  "en";

/** An English sentence in the page's language, with its {values}. What has no line above stays as it is. */
function say(english, values = {}) {
  const [, before, words, after] = /^(\s*)(.*?)(\s*)$/s.exec(english);
  const line = Object.hasOwn(WORDS, words) ? WORDS[words][LANGS.indexOf(lang) - 1] : null;
  return before + (line ?? words).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all) + after;
}

const said = new Map(); // element, text or attribute → the English of what it says
/** Writes a sentence, which then follows the language of the page. */
function put(node, english, values) {
  said.set(node, [english, values]);
  node.textContent = say(english, values);
}

function speak() {
  document.documentElement.lang = lang;
  for (const [node, [english, values]] of said) put(node, english, values);
  const buttons = [...document.querySelectorAll(".languages button")];
  for (const button of buttons) button.setAttribute("aria-pressed", button.lang === lang);
  // The word at the foot of the phone's menu rolls the way of the list.
  document.getElementById("language").setAttribute("aria-label", `${say("Language")}: ${buttons[LANGS.indexOf(lang)].textContent}`);
  document.querySelectorAll("#language span span").forEach((word, i) => (word.dataset.side = Math.sign(i - LANGS.indexOf(lang))));
}

function startMenu() {
  const menu = document.getElementById("menu");
  const foot = document.getElementById("language");
  /** On a phone, the languages take the place of the items, or give it back, starting from the row that was tapped. */
  const pick = (picking, from) => {
    menu.style.setProperty("--from", from);
    menu.toggleAttribute("data-picking", picking);
    foot.setAttribute("aria-expanded", picking);
  };
  menu.querySelectorAll("nav > :not(.wide)").forEach((item, row) => item.style.setProperty("--row", row));
  menu.style.setProperty("--rows", ROWS);
  foot.style.setProperty("--row", ROWS);
  foot.onclick = () => pick(!menu.hasAttribute("data-picking"), ROWS);
  menu.addEventListener("toggle", ({ newState }) => newState === "closed" && pick(false, 0));
  menu.querySelectorAll(".languages button").forEach((button, i) => {
    const row = i % ROWS;
    button.style.setProperty("--row", row);
    button.onclick = () => {
      lang = button.lang;
      document.cookie = `${COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
      speak();
      document.dispatchEvent(new Event("languagepicked"));
      if (!menu.hasAttribute("data-picking")) return menu.hidePopover();
      pick(false, row);
      foot.focus({ preventScroll: true });
    };
  });
}

// Until its words are the right ones, the page shows nothing: page.css hides .unsaid.
if (lang !== "en") document.documentElement.classList.add("unsaid");
document.addEventListener("readystatechange", function read() {
  document.removeEventListener("readystatechange", read);
  document.documentElement.classList.remove("unsaid"); // nothing is painted before this function ends
  const texts = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) if (Object.hasOwn(WORDS, texts.currentNode.data.trim())) said.set(texts.currentNode, [texts.currentNode.data]);
  for (const element of document.querySelectorAll("[aria-label], [placeholder]")) for (const name of ["aria-label", "placeholder"]) if (Object.hasOwn(WORDS, element.getAttribute(name) ?? "")) said.set(element.getAttributeNode(name), [element.getAttribute(name)]);
  speak();
  startMenu();
});
