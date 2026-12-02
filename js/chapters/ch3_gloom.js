// =====================================================================
//  CHAPTER 3: GLOOM MARSH
//  Same format as js/chapters/ch1_sunny.js (see the notes at the top there).
//
//  The shape of the chapter: you cross the foggy marsh to Gloomwell, where the
//  dramatic Countess Vesper is Champion. Along the way you finally SEE how
//  Shadowing works (Eclipse Lanterns that soak up a Star's glow), Penny gets her
//  proof, Hush returns with Vex's plan, and Vex himself speaks for the first time.
//
//  sceneMusic: the music story scenes in this chapter start with (scenes can still
//  switch with  @music ).
// =====================================================================

const CHAPTER_GLOOM = {
  id: "gloom",
  name: "Gloom Marsh",
  color: "#b14dff",
  blurb: "Fog, pumpkins, a haunted opera house... and the truth about Shadow Stars.",
  wild: { C: 4, B: 7, A: 1 },
  court: "swamp",
  sceneMusic: "spooky",
  battles: [
    // ------------------------------------------------------------------ 1
    {
      id: "ferris", coach: "ferris", name: "Fog Rowers", logo: "drop", color: "#4a6a7a",
      summary: "The marsh ferryman. Lose and you swim.",
      team: { ranks: ["C", "B"], tags: ["water"], need: { receiver: 2, setter: 1 } },
      ult: "fortress",
      scenes: {
        pre: `
@bg marsh
@card Chapter 3 | Gloom Marsh
> Gloom Marsh. The fog is so thick you can barely see your own feet.
@left penny excited
penny(excited): Isn't it GREAT? Perfect weather for a scoop!
@right player surprised
player(surprised): Penny? What are you doing all the way out here?
penny: Following the story! Stars vanished in Thornwood, and now there are rumours of shadows in the marsh.
penny(determined): My editor STILL thinks I made Team Eclipse up. This time I'm getting proof.
@leave right
@right ferris
> A flat wooden ferry slides out of the fog. The man poling it doesn't look up.
ferris: Ferry's two coins. Or one match.
penny(surprised): One match?
ferris: Coaches always pay in matches. Coins are boring. Name's Ferris. Rowed this marsh forty years.
ferris: Beat my Fog Rowers and I'll take you to Gloomwell for free. Lose, and you swim.
penny(worried): I can't swim!
ferris: Then I'd tell your friend to play well.
`,
        win: `
@bg marsh
@right ferris
ferris: Hm. Good. The marsh likes you.
player(surprised): The marsh... likes things?
ferris: Everything here has opinions. The fog. The frogs. The Countess. Especially the Countess.
ferris: Lately the marsh has gone quiet, though. Too quiet. Stars stop glowing. Stop playing. Just... sit there.
@left penny determined
penny(determined): Shadow Stars. I KNEW it. *scribbles furiously*
> The ferry bumps against a dock. Through the fog you can see the lights of Gloomwell, and an enormous old opera house on the hill.
`,
        lose: `
@right ferris
ferris: Swimming lessons are on Tuesdays. Try again.
`,
      },
      lines: {
        start: ["Mind the fog."],
        scoreYou: ["Hm."],
        scoreThem: ["The marsh takes another."],
        leadYou: ["Well. Row harder, then."],
        blockThem: ["Like a wall of reeds."],
        mpYou: ["Huh. Haven't lost a fare in years."],
      },
    },

    // ------------------------------------------------------------------ 2
    {
      id: "dale3", coach: "dale", name: "The Unbeatables III", logo: "bolt", color: "#9a9a3a",
      summary: "Dale's Strategy Number Three: a normal team. It's never been done!",
      team: { ranks: ["C", "B"], copies: 1, need: { setter: 1, spiker: 2, receiver: 3 } },
      ult: "comboStar",
      scenes: {
        pre: `
@bg marsh
@right dale confident
dale(confident): HALT! Who goes there?! ...Oh, it's you. HALT anyway!
player(happy): Hi, Dale. You're really committed to this, huh?
dale(confident): Behold. Strategy Number Three. Diggers. Setters. Hitters. ALL in one team!
dale(thinking): I call it... "a team."
player: That's... that's just a normal team, Dale.
dale(shocked): A NORMAL team? There's nothing normal about it! It's revolutionary!
dale(confident): Nobody has ever thought of this before! Probably!
`,
        win: `
@bg marsh
@right dale thinking
dale(thinking): I lost. But it was CLOSE. Strategy Number Three almost worked!
player(happy): It was way better, Dale. Your Stars actually looked like they were having fun.
dale(shocked): ...They were, weren't they?
dale(thinking): Hm. Maybe the strategy was never the Stars. Maybe it was... the friends we made along the way?
dale(confident): No! It was the strategy! Strategy Number Four is going to be INCREDIBLE!
`,
        lose: `
@right dale confident
dale(confident): A NORMAL TEAM WORKS! Write it down! Tell everyone! I invented teams!
`,
      },
      lines: {
        start: ["(confident) Strategy Number Three: everyone does their job!"],
        scoreYou: ["(thinking) Hmm. Was that in the plan? It's hard to tell with plans."],
        scoreThem: ["(confident) It's working! A team! Working together! Incredible!"],
        leadThem: ["(confident) Why didn't I think of this two strategies ago?!"],
        mpYou: ["(shocked) No no no, Strategy Number Three was supposed to be the one!"],
      },
    },

    // ------------------------------------------------------------------ 3
    {
      id: "mirelle", coach: "mirelle", name: "Crystal Gazers", logo: "eye", color: "#7a4ab0", court: "cavern",
      summary: "A fortune teller who has never once been right.",
      team: { ranks: ["B", "C"], tags: ["spooky", "shadow", "poison"], need: { setter: 1, spiker: 2 } },
      ult: "nuclear",
      scenes: {
        pre: `
@bg marsh
> A tent covered in moons and stars. A sign outside says: MADAME MIRELLE. KNOWS ALL. SEES ALL. NO REFUNDS.
@right mirelle
mirelle: Ahh. I have been expecting you, young coach.
player(surprised): You have?
mirelle: The crystal ball told me. You are... a tall stranger from the north. Who loves soup.
player: I'm from Sunny Shores. It's south. And I'm not that tall.
mirelle: ...The soup part is right, though.
player: I mean, I do like soup.
mirelle: AH-HA! The spirits are never wrong! And the spirits say... I will win this match.
`,
        win: `
@bg marsh
@right mirelle
mirelle: Hm. The spirits must have been... busy.
mirelle: But wait! The crystal shows me something! A great darkness! A lantern that eats the light!
player(surprised): ...Seriously?
mirelle: No. I saw it with my own eyes, last night. Out by Hollow Pond.
mirelle(worried): A figure with a lantern. When they held it up to a Star, the Star stopped glowing. Like blowing out a candle.
mirelle: I did not need a crystal ball to know that was bad. Be careful, young coach. Even I am scared, and I knew it was coming.
mirelle: ...I did not know it was coming.
`,
        lose: `
@right mirelle
mirelle: AS FORETOLD! ...I mean, obviously. I am never wrong. Please ignore the last forty-one predictions.
`,
      },
      lines: {
        start: ["The spirits whisper of victory... mine, specifically."],
        scoreYou: ["The spirits did NOT mention that."],
        scoreThem: ["Foreseen! Totally foreseen!"],
        leadYou: ["The crystal ball is... cloudy today."],
        mpYou: ["I foresee... a rematch."],
      },
    },

    // ------------------------------------------------------------------ 4
    {
      id: "gourd", coach: "gourd", name: "Pumpkin Patch", logo: "pumpkin", color: "#e87a14", court: "candy",
      summary: "The Pumpkin Patch festival. Granny Gourd's pumpkins are undefeated.",
      team: { ranks: ["B", "C"], tags: ["plant", "spooky"], signature: ["snumpkin", "snumpkin"], need: { setter: 1, spiker: 2 } },
      ult: "comboStar",
      scenes: {
        pre: `
@bg festival
@music cheerful
> The Pumpkin Patch festival! Lanterns, candy apples and a court made entirely of frosting.
@right gourd
gourd: Welcome, dearie! Have a pumpkin muffin. Have two. You look thin.
player(happy): Thank you! This festival is amazing!
gourd: Fifty years I've run it. Fifty years my pumpkins have won the Festival Match.
@left gus grumpy
gus(grumpy): And fifty years she's been cheating with frosting.
player(surprised): GUS?!
gus(grumpy): I'm here for the pie. Don't make it a thing.
gourd: Augustus Holloway! You came! You never come!
gus(grumpy): ...The pie's good, Martha.
> Gus is blushing. You have never seen Gus blush. Nobody has ever seen Gus blush.
gourd: Well! Let's see if your little farmer can beat my pumpkins, Augustus!
@leave left
@right vesper happy
> A tall figure in a dramatic cape sweeps out of the crowd. She is wearing a very small fake moustache.
vesper(happy): Good evening, peasants! I am... a mysterious stranger! Who is definitely NOT the Countess of Gloom Marsh!
gourd: Hello, Vesper, dear.
vesper(surprised): WHO is Vesper? Never heard of her! Ha ha! Enjoy your match! *disappears into the fog*
player: ...
gourd: She comes every year. She loves this festival more than anyone. Now! Pumpkins, to your places!
`,
        win: `
@bg festival
@right gourd
gourd: Well, I never! Fifty years, and a farm kid beats my pumpkins!
@left gus happy
gus(happy): HA! That's my kid! ...My coach. That's my team's coach. Hmph.
gourd: Oh, Augustus. You're smiling. You never smile.
gus(grumpy): I'm not smiling. It's the frosting. It gets in your face.
gourd: You can have the last slice of pie, dearie. You've earned it.
gus(sad): ...Kid. Before I go. Penny told me what that fortune teller saw. The lantern.
gus(sad): I've seen one of those lanterns before. Forty years ago. In Vex's hands.
gus(determined): If you see someone holding one... don't let them near your Stars. Promise me.
player(determined): I promise.
`,
        lose: `
@right gourd
gourd: Fifty-one years! Have a muffin, dearie. Losing is easier with muffins.
`,
      },
      lines: {
        start: ["Pumpkins, to your places, dearies!"],
        scoreYou: ["Oh! Well done, dearie! Have a muffin!"],
        scoreThem: ["That's my pumpkins!"],
        leadYou: ["My, my. Augustus taught you well."],
        blockThem: ["The Pumpkin Wall! Fifty years strong!"],
        mpYou: ["Oh dear. Oh dear, oh dear."],
      },
    },

    // ------------------------------------------------------------------ 5  TEAM ECLIPSE
    {
      id: "murk", coach: "murk", name: "Team Eclipse", logo: "moon", color: "#5a2a8a", court: "cavern",
      summary: "A figure with a lantern at Hollow Pond. Now you'll see how Shadowing works.",
      team: { ranks: ["B", "C"], tags: ["water", "spooky", "plant"], need: { setter: 1, spiker: 2 } },
      shadow: true,
      ult: "nuclear",
      draftText: "The freed Stars are shaking, but glowing again. A few of them want to stay close to you.",
      scenes: {
        pre: `
@bg marsh_night
@music mystery
> Hollow Pond, after dark. A soft purple light bobs between the reeds.
@left penny worried
penny(worried): There! See it? Get down! I need a clear shot...
> A figure in an Eclipse uniform holds up a glowing lantern in front of a little Star. The Star's sparkle drifts out of it, like smoke, and into the lantern.
> The Star's colours go dark. It stops wiggling. It just... stares.
penny(surprised): It took its LIGHT. It's putting the Star's light in a JAR.
@right murk
murk: That's right. Agent Murk, Team Eclipse. And you're trespassing on a very important experiment.
player(angry): Give it back! Give them ALL back!
murk: Give back what? Their giggles? Their silly little celebrations?
murk: An Eclipse Lantern takes all of that away. The fear. The fun. The fuss. What's left is a perfect athlete.
murk: Coach Vex calls it Shadowing. I call it an upgrade.
player(determined): Then I'll show you what a team with ALL its light can do.
murk: Cute. Shadows, wipe the court with them.
`,
        win: `
@bg marsh_night
@right murk
murk: No... no, no. The Lantern should make them stronger than THAT.
> Your Stars bounce and cheer after the last point. The lantern in Murk's hand starts to rattle.
> One by one, little sparks of light shoot out of it, and zip back into the Shadow Stars.
@flash
> CRACK. The lantern splits in two.
@music heartfelt
> The Shadow Stars blink. Their colours come back. Then they're jumping, and squeaking, and hugging each other.
murk: You broke it! Do you know how long it took to fill that?!
murk: Coach Vex is not going to like this. Not one bit.
> A puff of purple smoke. Agent Murk is gone.
@left penny excited
penny(excited): I GOT IT. I got ALL of it. The lantern, the light, the crack, everything!
penny(determined): Nobody's going to call this made up now. "Team Eclipse: The Lantern Thieves." Front page.
player(happy): The Stars got their light back... because they saw us having fun?
penny: Looks like joy is catching. Huh. That's actually a lovely headline.
`,
        lose: `
@right murk
murk: Feelings. Such a weakness. My lantern will be full by morning.
> The purple light drifts off across the pond. There's still time to catch up.
`,
      },
      lines: {
        start: ["Shadows. Begin."],
        scoreYou: ["A fluke. Fluke. Flukes don't count."],
        scoreThem: ["See? No celebrating. Just results."],
        leadThem: ["Perfect athletes. No fuss."],
        leadYou: ["Why are they... still smiling?"],
        comeback: ["Stop that. Stop having FUN."],
        ultThem: ["Lantern, full power!"],
        mpYou: ["This isn't how the experiment was supposed to go."],
      },
    },

    // ------------------------------------------------------------------ 6
    {
      id: "sterling3", coach: "sterling", name: "Goldcrest Gilded", logo: "crown", color: "#e0b020",
      summary: "Sterling has a new book. It's about coaching. It's gold-plated.",
      team: { ranks: ["B", "C"], copies: 1, signature: ["desacti"], need: { spiker: 2, setter: 1 } },
      skill: 0.32, // he's actually reading the book
      important: true, // Champion Clash music
      ult: "nuclear",
      noRecruit: "Sterling's Stars stay with Sterling. And for once, a couple of them look happy about it.",
      scenes: {
        pre: `
@bg marsh
> Sterling is sitting on a log, reading a book. The book is called "Coaching for Beginners: Deluxe Gold Edition."
@right sterling surprised
sterling(shocked): Farm Kid! I wasn't reading! This is... a very expensive coaster.
player(happy): It's okay to read about coaching, Sterling.
sterling(angry): I know it's okay! I'm a Goldcrest! Everything I do is okay!
sterling(sad): ...Chapter One says you should know your Stars' names. Their REAL names, not their prices.
sterling(sad): I didn't know any of them. I've been calling them by their prices for two whole regions.
> His Desacti is sitting right next to him. Close. Like it wants to be there.
sterling: This one's name is Prickles. Apparently. I asked it. It nodded.
player(happy): That's a great name.
sterling(smug): It is. I picked it. Well, it picked it. We picked it together.
sterling(determined): Chapter Two says to test your team against a strong opponent. So. You're the strong opponent. Don't let it go to your head.
`,
        win: `
@bg marsh
@right sterling sad
sterling(sad): Lost again. Chapter Three better be good.
> Prickles the Desacti pats Sterling's knee with one spiny arm.
sterling(shocked): Oh. Oh, it's... comforting me. Is that allowed? Is that in the book?
player(happy): I don't think that one's in any book.
sterling(smug): Hmph. Well. Prickles has excellent taste in coaches. Obviously.
sterling: Penny told me about the lanterns. That they steal a Star's light.
sterling(angry): If anyone points one of those things at Prickles, I'll... I'll... I'll be very, very upset!
sterling(determined): ...And I'll fight them. Like a real coach would.
sterling: Jeeves! Pack up the Stars. GENTLY, this time. Chapter Four says gently.
`,
        lose: `
@right sterling smug
sterling(smug): HA! The book WORKS! I'm going to buy a second copy! For Prickles!
`,
      },
      lines: {
        start: ["(determined) Chapter Two, page one: stay calm. I am calm. I am SO calm."],
        scoreYou: ["(angry) That's okay, Prickles! The book says mistakes are... learning!"],
        scoreThem: ["(smug) Did you see that?! That was in the book!"],
        leadYou: ["(sad) I skipped Chapter Five. Why did I skip Chapter Five?"],
        comeback: ["(shocked) Stop coming back! It's not in the book!"],
        ultThem: ["(smug) The Goldcrest Special! Now with feelings!"],
        mpYou: ["(sad) Okay, Prickles. Whatever happens, I'm still proud of you. ...Don't tell anyone I said that."],
      },
    },

    // ------------------------------------------------------------------ 7
    {
      id: "rowan", coach: "rowan", name: "Campfire Club", logo: "flame", color: "#d4692a",
      summary: "A campfire storyteller who knows the legend of the Lantern Man.",
      team: { ranks: ["B", "C"], tags: ["fire", "electric"], need: { spiker: 2, setter: 1 } },
      ult: "nuclear",
      scenes: {
        pre: `
@bg marsh_night
> A campfire crackles in a clearing. A kid sits beside it with a flashlight under his chin.
@right rowan
rowan: Ooooooh. Pull up a log, traveller. Want to hear a scary story?
player: Um... sure?
rowan: Long ago, there was a coach who wanted to win SO badly... he forgot why he ever played at all.
rowan: He made a lantern. A lantern that could swallow a Star's light. Every Star he touched went quiet and grey.
rowan: They call him... the Lantern Man. And he's still out there. Waiting for a team that laughs too loud.
rowan: ...Spooky, right?
player(worried): That's... a little too real right now, honestly.
rowan: Ha! It's just an old marsh legend. My grandma told it to me. Anyway, wanna play? My team's on fire. Literally. Half of them are fire.
`,
        win: `
@bg marsh_night
@right rowan
rowan: Wow. You're good. Like, scary good.
player(determined): Rowan... the Lantern Man. Did your grandma ever say his name?
rowan: Hmm. She said he used to coach here, a long time ago. Before he went "away."
rowan: She called him "Vex." Like the word "vexed." Which means annoyed. Which is a weird name for a guy.
player(surprised): Vex...
rowan: Wait, are you saying the legend is REAL? That's so cool! And terrifying! Mostly cool!
`,
        lose: `
@right rowan
rowan: The End! Ooooooh! ...Come back for another story sometime. And another match.
`,
      },
      lines: {
        start: ["Gather 'round... it's match time."],
        scoreYou: ["Ooooh, a plot twist."],
        scoreThem: ["And then... the ball was never seen again!"],
        leadYou: ["This story is getting scary for ME."],
        ultThem: ["CAMPFIRE FINALE!"],
        mpYou: ["And the moral of the story is... ugh. You win."],
      },
    },

    // ------------------------------------------------------------------ 8  TEAM ECLIPSE: HUSH RETURNS
    {
      id: "hush2", coach: "hush", name: "Team Eclipse", logo: "moon", color: "#5a2a8a", court: "cavern",
      summary: "Agent Hush is back, with a stronger Shadow team and a message from Vex.",
      team: { ranks: ["B", "C"], copies: 1, signature: ["arbur"], need: { setter: 1, spiker: 2, receiver: 2 } },
      shadow: true,
      ult: "fortress",
      draftText: "With the shadows gone, these Stars remember how to play. A few of them choose you.",
      scenes: {
        pre: `
@bg marsh_night
@music mystery
> On the road to the opera house, the fog parts. Someone is waiting.
@right hush
hush: Farm child.
player(determined): Hush.
hush: You broke Agent Murk's lantern. You freed my Thornwood shadows. Coach Vex is... interested in you now.
hush: He has a message. "Tell Holloway's new coach that the Grand Cup is coming."
hush: "By the time it starts, every team in the League will be a Shadow team. Perfect. Silent. Mine."
player(angry): Every team?! That's every Star in the whole League!
hush: Every Star that doesn't get hurt. Doesn't get scared. Doesn't cry when it loses.
hush: ...Isn't that kinder, really?
player(determined): No. Losing is part of it. So is being scared. So is getting back up. You don't get the good parts without them.
hush: ...
hush: That's what my old coach used to say. Before.
hush: It doesn't matter. Shadows. Begin.
`,
        win: `
@bg marsh_night
@right hush
hush: Again. You did it again.
> The Shadow Stars blink and shake. Their light floods back. One of them, an Arbur, runs to Hush... then stops.
> It looks up at Hush. Confused. Like it remembers something.
hush: ...Don't look at me like that.
hush: I'm not your coach anymore. I'm not anyone's coach.
@music heartfelt
player: Hush. Was that Arbur... yours? Before Eclipse?
hush: ...
hush: Coach Vex said feelings were what made us lose. I believed him. I still believe him.
hush: ...I think.
> Hush turns away and walks into the fog. No smoke this time. Just walking.
> The Arbur watches until Hush is gone. Then it looks at you.
`,
        lose: `
@right hush
hush: Go home, farm child. Before the Grand Cup. Before Coach Vex finds you himself.
`,
      },
      lines: {
        start: ["Begin."],
        scoreYou: ["...Again."],
        scoreThem: ["Efficient."],
        leadYou: ["Stop. Smiling."],
        comeback: ["Why does this keep happening?"],
        ultThem: ["Eclipse protocol. Full strength."],
        mpYou: ["...My old team used to play like that."],
      },
    },

    // ------------------------------------------------------------------ 9
    {
      id: "bartholomew", coach: "bartholomew", name: "Stage Crew", logo: "castle", color: "#4a3a5a",
      summary: "Vesper's stage manager. And fog machine operator. And butler.",
      team: { ranks: ["B", "C"], tags: ["rock", "shadow", "ice"], copies: 1, need: { receiver: 2, setter: 1, spiker: 2 } },
      ult: "fortress",
      scenes: {
        pre: `
@bg theater
> The Gloomwell Opera House. Velvet curtains. Cobwebs. A chandelier that definitely shouldn't still be up there.
@right bartholomew
bartholomew: Good evening. I am Bartholomew. Stage manager, lighting director, fog machine operator, and butler to the Countess.
player: That's a lot of jobs.
bartholomew: It is a very small theatre company. It is mostly me.
bartholomew: The Countess does not receive challengers until the second act. And the second act begins... when you defeat me.
bartholomew: I should warn you. I have been playing volleyball in this theatre for thirty-two years. During rehearsals. In the dark.
bartholomew: Places, please.
`,
        win: `
@bg theater
@right bartholomew
bartholomew: Well played. Bravo, even.
bartholomew: The Countess will see you now. Please excuse her if she is... a lot. It is a performance.
bartholomew: She has not slept properly in weeks. Not since the lanterns came to the marsh.
player: Is she okay?
bartholomew: She would want me to say "the Countess fears NOTHING." So. The Countess fears nothing.
bartholomew: ...Please be kind to her.
`,
        lose: `
@right bartholomew
bartholomew: Intermission. The bar is closed. Please try again after the interval.
`,
      },
      lines: {
        start: ["Places, please."],
        scoreYou: ["A missed cue."],
        scoreThem: ["Exactly as rehearsed."],
        leadYou: ["We may need another rehearsal."],
        blockThem: ["Curtain down."],
        mpYou: ["And... scene."],
      },
    },

    // ------------------------------------------------------------------ 10  CHAMPION
    {
      id: "vesper", coach: "vesper", name: "Gloomwell Players", logo: "skull", color: "#9235c8", court: "royal",
      summary: "The Champion. A Countess, a cape, and a VERY dramatic entrance.",
      champion: true,
      team: { ranks: ["B", "A"], tags: ["spooky", "shadow", "electric", "fire"], signature: ["thundroak", "rokanock"], need: { setter: 1, spiker: 2 } },
      ult: "comboStar",
      scenes: {
        pre: `
@bg theater
> The lights go out. Fog pours across the stage. An organ plays three very loud notes.
@shake
@right vesper happy
vesper(happy): AT LAST! The challenger arrives! Welcome... to my STAGE!
vesper: I am Countess Vesper Gloomwell! Champion of Gloom Marsh! Mistress of Mist! Duchess of Drama!
vesper(happy): You may have seen me at the Pumpkin Patch festival. ...You did NOT see me at the Pumpkin Patch festival.
player(happy): Nice moustache, by the way.
vesper(surprised): That was a DISGUISE. A FLAWLESS one.
vesper: My Thundroak brings the THUNDER! My Rokanock brings the FLAMES! Together, we bring... the SHOW!
> She strikes a pose. Then she wobbles. She grabs the curtain to stay upright.
player(worried): Vesper... are you okay?
vesper(sad): ...
vesper(sad): No. I'm not. I'm really, really not.
@music heartfelt
vesper(sad): Behind this curtain, I've got forty-three Stars hiding. From the lanterns. Every team in the marsh brought theirs here.
vesper(sad): I do the big act so nobody knows how scared I am. Not the Stars, not Bartholomew, not anybody.
vesper(sad): Because if the Countess is scared, then everyone is scared.
player(determined): You've been keeping forty-three Stars safe by yourself. That's not scared, Vesper. That's brave.
vesper(surprised): ...Brave?
vesper(determined): ...Brave. Yes. I like that. Brave is very dramatic.
@music cheerful
vesper(happy): Then LET'S give them a show to remember! Places, everyone! CURTAIN UP!
`,
        win: `
@bg theater
@right vesper surprised
vesper(surprised): Defeated! DEFEATED! Oh, cruel fate! *collapses onto the stage*
> She lies there for a moment. Then she sits up, beaming.
vesper(happy): That was WONDERFUL. That was the best match I've ever had!
vesper: Take it, darling. The Gloom Badge. You earned every sparkle of it.
@flash
> You got the Gloom Badge!
vesper: Now. Bartholomew! The curtain, please!
> The curtain rises. Behind it, forty-three Stars are crammed backstage, watching. And they're all... cheering.
vesper(happy): They saw you play. They saw you break the lanterns. For the first time in weeks, they're not scared.
vesper(determined): The marsh teams will take them home tomorrow. But some of them... I think some of them want to come with you.
`,
        lose: `
@right vesper happy
vesper(happy): And the Countess triumphs! ENCORE! Come back tomorrow, darling. Same time. Same fog.
`,
        after: `
@bg marsh_night
@music mystery
> That night, as you leave the opera house, a lantern is sitting on the dock. Nobody is holding it.
> Its purple flame flickers. Then a voice comes out of it. Calm. Quiet. Old.
@right vex
vex: So. You're Augustus's new coach.
player(surprised): Who... are you?
vex: You know who I am. Hush told you. The campfire boy told you. Augustus told you, I'm sure. In his grumbling way.
vex: I'm Vex. And I'm not your enemy, child. I'm the only one telling the truth.
vex: Joy makes Stars sloppy. Fear makes them freeze. Losing breaks their little hearts. I've watched it happen a thousand times.
vex: I'm taking all of that away. No more broken hearts. Only winning.
player(angry): You're taking away everything that makes them THEM!
vex: We'll see. At the Grand Cup. Bring your farm team. Bring Augustus, if his knee can make the trip.
vex: It will be the last match anyone ever plays with feelings.
> The flame goes out.
@leave right
@music heartfelt
@left penny worried
penny(worried): {coach}... did that lantern just TALK to you?
player(determined): Yeah. And now I know exactly who we're up against.
penny(determined): Then the whole League is going to know too. First thing tomorrow.
@card Chapter 3 Complete | Next: Frostwater Bay
`,
      },
      lines: {
        start: ["(happy) LIGHTS! FOG! VOLLEYBALL!"],
        scoreYou: ["(surprised) A point! Against ME! The audacity! I love it!"],
        scoreThem: ["(happy) Did you see that? Somebody throw roses! Bartholomew, ROSES!"],
        leadYou: ["!(determined) The second act is always the most dramatic, darling."],
        leadThem: ["(happy) And the crowd goes WILD!"],
        comeback: ["(surprised) A comeback?! What a TWIST!"],
        ultThem: ["(happy) THUNDER! FLAMES! SPECTACLE!"],
        ultYou: ["(surprised) Oh, that's GOOD. That's very good. I'm stealing that for my next show."],
        blockThem: ["(happy) The curtain falls on your spike!"],
        mpThem: ["!(determined) One more point, my darlings. For everyone hiding backstage."],
        mpYou: ["!(happy) Whatever happens next, {coach}... what a show this has been."],
      },
    },
  ],
};
