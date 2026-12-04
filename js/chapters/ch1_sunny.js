// =====================================================================
//  CHAPTER 1: SUNNY SHORES
//  Everything for this chapter lives here: battles, coaches, their teams,
//  story scenes and what they shout during matches. Edit freely.
//
//  Each battle:
//    id        short unique name (used for saves: don't rename once released)
//    coach     who you're playing (see js/cast.js)
//    name      their team name · logo/color: team badge
//    summary   one line shown on the Story map
//    court     floor design (js/courts.js)
//    team      rules for their Stars (see js/storyteams.js)
//    skill     optional CPU skill override 0-1 (otherwise it rises through the story)
//    ult       their ultimate (null, "comboStar", "nuclear", "fortress")
//    champion  true for the Regional Championship (first to 7, Royal court unless court is set)
//    scenes    pre  = before the first try · win = after winning the first time
//              lose = after the first loss · after = back on the map after the win
//    lines     in-match one-liners (one picked at random, each moment at most once):
//              start, scoreYou, scoreThem, leadYou, leadThem, comeback,
//              mpYou (you're at match point), mpThem, ultYou, ultThem, blockYou, blockThem
//              Start a line with (expression) to change their face.
//              Champions can mark lines with ! to pause the match and say it big.
// =====================================================================

const CHAPTER_SUNNY = {
  id: "sunny",
  name: "Sunny Shores",
  color: "#ffcc66",
  blurb: "A sleepy fishing village, warm sand, and the coach who's handing you his team.",
  wild: { D: 10, C: 1 },
  court: "beach",          // default floor for this chapter's battles
  battles: [
    // ------------------------------------------------------------------ 1
    {
      id: "pip", coach: "pip", name: "Tide Pool Tots", logo: "drop", color: "#3fb3e0", court: "classic",
      summary: "Pip's first match ever. Yours too.",
      team: { ranks: ["D"], tags: ["water", "beach"], need: { setter: 1 } },
      ult: null,
      scenes: {
        pre: `
@music heartfelt
@bg village
@card Chapter 1 | Sunny Shores
> Sunny Shores. A sleepy fishing village where nothing much happens.
> You grew up here, watching every Grand Cup on the fuzzy TV at the bait shop.
> Today, you're holding a flyer you tore off the bulletin board.
@music cheerful
@bg farm
@left player determined
player: "COACH WANTED. TEAM INCLUDED. NO WHINERS."
player(happy): This has to be the place!
@right gus grumpy
gus(grumpy): You're late.
player(surprised): The flyer didn't say a time!
gus: Then you should've come earlier. Name?
player(happy): {coach}! I'm going to win the Star League Grand Cup!
gus(laughing): HA! Everybody says that, kid.
gus(grumpy): I said it too. Forty years ago.
gus: Look. My knee's shot, my back's shot, and my Stars think I'm boring.
gus: I'm retiring. They need a coach who still has some fire in 'em.
@shake
> A Moofle headbutts Gus gently in the leg.
gus(grumpy): Yeah, yeah. I'll miss you too, you big lug.
gus: Two Moofles, two Frillets, a Snumpkin and a hotheaded little Embake. They're yours now.
gus: Feed 'em, train 'em, and don't you DARE make 'em sad.
player(determined): I won't let you down!
gus(proud): ...Hmph. We'll see. You've got a match today, down at the old gym.
gus: Kid named Pip. It's her first match too. Go easy on her. Or don't. I'm retired.
@bg village
@leave all
@right pip nervous
pip(nervous): H-hi! Are you the new coach from Gus's farm?
pip(nervous): I've never coached a real match before. My Stars are really little.
player(happy): That's okay, it's my first match too!
pip(happy): Really?! Okay! Let's both do our best!
`,
        win: `
@bg village
@right pip crying
pip(crying): We lost... but that was SO much fun!
pip(happy): My Frillets have never jumped that high! Can we play again sometime?
player(happy): Anytime, Pip!
@left gus proud
gus(proud): Not bad, kid. Not good either. But not bad.
gus(grumpy): Now. Some of Pip's Stars took a shine to you.
gus: When you beat a team, a Star might want to join you. Treat 'em right.
`,
        lose: `
@right pip happy
pip(happy): We won?! We actually WON?!
@left gus grumpy
gus(grumpy): ...Change your lineup and try again. And stop looking at me like that.
`,
      },
      lines: {
        start: ["(nervous) Okay Frillets... just like we practiced!"],
        scoreYou: ["(nervous) Eek! That was fast!"],
        scoreThem: ["(happy) We scored! Did everyone see that?!"],
        leadThem: ["(happy) Is this what winning feels like?!"],
        mpYou: ["(nervous) One more point and... oh no."],
      },
    },

    // ------------------------------------------------------------------ 2
    {
      id: "dale", coach: "dale", name: "The Unbeatables", logo: "bolt", color: "#9a9a3a",
      summary: "Dale has a foolproof strategy. Allegedly.",
      team: { ranks: ["D"], need: { spiker: 4 }, copies: 2 },
      ult: null,
      scenes: {
        pre: `
@bg beach
@right dale confident
dale(confident): Halt! You must be the rookie everyone's talking about.
player(surprised): People are talking about me?
dale(thinking): Well, Gus is. He says you're "fine." That's high praise from Gus.
dale(confident): I am Dale. Master strategist. And today I unveil... Strategy Number One!
dale(confident): ALL. SPIKERS.
player: ...Who's going to dig?
dale(thinking): ...
dale(confident): Nobody digs if WE score first! Prepare yourself!
`,
        win: `
@bg beach
@right dale shocked
dale(shocked): Impossible! Strategy Number One was flawless!
player: Your Stars kept running into each other.
dale(thinking): A minor flaw. Strategy Number Two will fix it. You haven't seen the last of Dale!
> Somehow, you believe him.
`,
        lose: `
@right dale confident
dale(confident): Ha HA! Strategy Number One works! Write that down somewhere!
`,
      },
      lines: {
        start: ["(confident) Spikers! Spike!", "(confident) Strategy Number One: engage!"],
        scoreYou: ["(shocked) Wait, you can just... dig it?"],
        scoreThem: ["(confident) Exactly as planned!"],
        blockYou: ["(thinking) Hmm. Blocks. I didn't plan for blocks."],
        mpYou: ["(shocked) Time out! Can I call a time out? No? Okay."],
      },
    },

    // ------------------------------------------------------------------ 3
    {
      id: "sandy", coach: "sandy", name: "Sandcastle Crew", logo: "castle", color: "#c9973f",
      summary: "A wall of diggers, and the fanciest sandcastle on the beach.",
      team: { ranks: ["D"], tags: ["beach", "water"], need: { receiver: 4 } },
      ult: null,
      scenes: {
        pre: `
@bg beach
@right sandy proud
sandy(proud): Careful where you step! This is my masterpiece.
> It's a sandcastle. It's... honestly incredible. It has a drawbridge.
sandy: I build my teams like I build my castles. Strong walls. Nothing gets through.
sandy(proud): You can spike all day. My Stars will dig every single one.
player(determined): We'll see about that!
`,
        win: `
@bg beach
@right sandy upset
sandy(upset): My walls! You found the cracks!
sandy(neutral): ...Okay. That was a good match. Every castle needs a few repairs.
@left penny excited
penny(excited): Excuse me! Penny Scoop, Star League Weekly! Are you the farm-team rookie?
player(surprised): Um, I guess that's me?
penny(excited): A kid with hand-me-down Stars, taking on the whole League? Readers will EAT this up.
penny: Mind if I follow your season? I smell a story.
`,
        lose: `
@right sandy proud
sandy(proud): Not a single crack! Come back when you've found a way through.
`,
      },
      lines: {
        start: ["(proud) Walls up, everyone!"],
        scoreYou: ["(upset) A breach! Patch it, patch it!"],
        leadThem: ["(proud) Nothing gets past my walls!"],
        comeback: ["(upset) How are you still standing?!"],
        mpYou: ["(upset) Not my drawbridge!"],
      },
    },

    // ------------------------------------------------------------------ 4
    {
      id: "mullet", coach: "mullet", name: "Old Salts", logo: "fish", color: "#2b6f96",
      summary: "Gus's oldest rival wants to see what the new kid's got.",
      team: { ranks: ["D", "C"], tags: ["water"], need: { setter: 1, spiker: 1 } },
      ult: null,
      scenes: {
        pre: `
@bg village
@right mullet neutral
mullet(laughing): HAR! So you're the one Gus handed his cows to!
mullet: I've been losing to that grumpy old goat for forty years.
mullet(stern): If I beat his team, I'm counting it. Forty years of losing, ERASED.
@left gus grumpy
gus(grumpy): It doesn't count, Mullet. It's not my team anymore.
mullet(laughing): It counts a little!
gus(grumpy): Kid. Beat him. Please.
`,
        win: `
@bg village
@right mullet laughing
mullet(laughing): HAR HAR! Beaten by the farm team again! Some things never change.
mullet(neutral): You coach like Gus did, back when he was young. Before the Final.
player(surprised): The Final?
@left gus grumpy
gus(grumpy): That's enough storytime, Mullet.
mullet(stern): ...Right. Ancient history. Good luck, kid. You'll need it up north.
`,
        lose: `
@right mullet laughing
mullet(laughing): HAR! It counts! I'm counting it! GUS! IT COUNTS!
@left gus grumpy
gus(grumpy): It doesn't count.
`,
      },
      lines: {
        start: ["(laughing) Forty years of losing ends TODAY!"],
        scoreYou: ["(stern) Hmph. Gus taught you that one, didn't he?"],
        scoreThem: ["(laughing) HAR! Did you see that, Gus?!"],
        leadYou: ["(stern) Same old story..."],
        mpThem: ["(laughing) One more! ONE MORE!"],
        mpYou: ["(stern) Don't you dare, kid."],
      },
    },

    // ------------------------------------------------------------------ 5
    {
      id: "sterling", coach: "sterling", name: "Goldcrest Gilded", logo: "crown", color: "#e0b020",
      summary: "A rich kid with the best Stars money can buy.",
      team: { ranks: ["C", "B"], copies: 1, need: { spiker: 2, setter: 1 } },
      skill: 0.02, // his Stars are great; his coaching is not
      clumsy: 0.5, // ...and his team fumbles: passes flop over, spikes and serves get mistimed
      important: true, // Champion Clash music
      ult: "nuclear",
      noRecruit: "Sterling's butler scooped up every one of his Stars before you could blink.",
      scenes: {
        pre: `
@bg beach
> A golden limo pulls up. On the beach.
@right sterling smug
sterling(smug): Well, well. You must be the "Farm Kid" the reporter keeps writing about.
player: It's {coach}, actually.
sterling(smug): Sterling Goldcrest. The THIRD. I started coaching the same day as you.
sterling(smug): Father bought me the finest Stars in the League. Look at them. Gorgeous.
> His Stars are looking at the ocean. One is asleep.
player: Do they... like volleyball?
sterling(angry): They like WINNING. Everyone likes winning. Let's get this over with.
`,
        win: `
@bg beach
@right sterling shocked
sterling(shocked): This is unacceptable! Do you know how much these Stars COST?!
sterling(angry): You lot! What was that?! I told you to win!
> His Stars don't look at him.
player: Maybe they'd play better if you, um... talked to them?
sterling(angry): I don't need advice from a farm kid! This was a fluke!
> One of his Stars wanders toward you, curious.
sterling(shocked): HEY! Hands off! Those are GOLDCREST Stars!
@shake
sterling(angry): Jeeves! The Stars! Into the limo! ALL of them!
> A butler appears out of nowhere, scoops up every single Star, and the limo peels off down the beach.
sterling(smug): I'll see you at Kai's stadium, Farm Kid! I'll have my Shore Badge before you even get there!
> The limo gets stuck in the sand. It takes him ten minutes to leave.
`,
        lose: `
@right sterling smug
sterling(smug): As expected. Money wins, Farm Kid. Maybe buy some real Stars.
`,
      },
      lines: {
        start: ["(smug) Try not to cry, Farm Kid."],
        scoreYou: ["(angry) Hey! You're supposed to WIN! I paid for you!"],
        scoreThem: ["(smug) Naturally."],
        leadYou: ["(angry) Why are you all so SLOW today?!"],
        comeback: ["(shocked) This isn't in the brochure!"],
        ultThem: ["(smug) Behold! The most expensive spike in Sunny Shores!"],
        mpYou: ["(shocked) No no no no no. Father's going to hear about this."],
      },
    },

    // ------------------------------------------------------------------ 6
    {
      id: "lou", coach: "lou", name: "Baywatch Whistlers", logo: "wave", color: "#d93a3a",
      summary: "The lifeguard who takes safety very, very seriously.",
      team: { ranks: ["D", "C"], tags: ["water", "beach"], need: { setter: 1 } },
      ult: "fortress",
      scenes: {
        pre: `
@bg beach
@right lou whistle
> FWEEEEEET!
lou(whistle): Hold it right there! No running on the beach!
player(surprised): I was walking!
lou(neutral): Briskly. I'm Lou. Head lifeguard. Safety first, volleyball second.
lou(worried): Have you stretched? Hydrated? Applied sunscreen to your Stars?
player: ...Should I have?
lou(whistle): FWEEEET! Five minutes of stretches, then we play!
`,
        win: `
@bg beach
@right lou neutral
lou(neutral): Good game. Very safe. Excellent form on those landings.
lou(worried): Say... have you heard the rumors from up north? In Thornwood?
lou(worried): Stars going missing from their teams. Just... gone. No one knows where.
@left penny surprised
penny(surprised): Missing Stars? Oh, that's a story. That's a BIG story.
lou(whistle): Stay safe out there, kid. And hydrate!
`,
        lose: `
@right lou whistle
lou(whistle): Good effort! Now. Stretches. All of you.
`,
      },
      lines: {
        start: ["(whistle) FWEEEET! Play safe, everyone!"],
        scoreYou: ["(worried) Watch the landing! ...Nice landing."],
        blockThem: ["(whistle) Safety wall! FWEEET!"],
        ultThem: ["(whistle) Fortress formation! Maximum safety!"],
        mpYou: ["(worried) Stay calm. Breathe. Don't panic. I'm panicking."],
      },
    },

    // ------------------------------------------------------------------ 7
    {
      id: "brick", coach: "brick", name: "Muscle Beach", logo: "flame", color: "#c8612c",
      summary: "Brick only believes in one thing: hitting harder.",
      team: { ranks: ["D", "C"], need: { spiker: 3 } },
      ult: "nuclear",
      scenes: {
        pre: `
@bg beach
@right brick flex
brick(flex): HRRRNNGH! *flex*
brick(flex): You! Little coach! Do you lift?
player: ...Volleyballs?
brick(flex): HA! GOOD ANSWER! I'm Brick! My Stars hit HARD! Volleyball is simple!
brick(flex): Hit ball. Hit ball HARDER. Win!
player(determined): There's a little more to it than that!
brick(flex): Then SHOW ME, little coach!
`,
        win: `
@bg beach
@right brick crying
brick(crying): You... you beat us with... with TEAMWORK?!
brick(crying): That's beautiful, man. That's so beautiful.
@leave right
@music mystery
> As you head back up the beach, something moves on the dunes.
@right stranger neutral
> A figure in a dark hood. Next to them, a Star... but its colours are wrong. Dark. Its eyes glow.
stranger: ...
> The Star doesn't move. Doesn't blink. Then they're gone.
@left gus shocked
gus(shocked): ...
player(surprised): Gus? You saw that too, right?
gus(grumpy): Saw nothing. Go home, kid. Big match tomorrow.
> He doesn't sound grumpy. He sounds worried.
`,
        lose: `
@right brick flex
brick(flex): HARDER WINS! Come back stronger, little coach!
`,
      },
      lines: {
        start: ["(flex) HIT IT HARD!"],
        scoreYou: ["(shocked) Not hard enough! HARDER!"],
        scoreThem: ["(flex) YEAH! THAT'S WHAT I'M TALKING ABOUT!"],
        blockYou: ["(shocked) A wall?! How do you lift a wall?!"],
        ultThem: ["(flex) MAXIMUM POWER!!"],
        mpYou: ["(crying) My protein shake can't save me now..."],
      },
    },

    // ------------------------------------------------------------------ 8
    {
      id: "coral", coach: "coral", name: "Sunset Surfers", logo: "sun", color: "#ff7a5a", court: "sunset",
      summary: "Kai's little sister guards the way to the Champion.",
      team: { ranks: ["C", "D"], tags: ["water", "beach", "electric"], need: { setter: 1, spiker: 2 } },
      ult: "comboStar",
      scenes: {
        pre: `
@bg sunset
@right coral smirk
coral(smirk): So YOU'RE the farm kid. Penny won't shut up about you.
coral(neutral): I'm Coral. My brother Kai is the Sunny Shores Champion.
coral(smirk): Everyone wants a match with him. But he's lazy, so I handle the riff-raff.
player(determined): Then I'll beat you, and then I'll beat him!
coral(angry): Ha! You sound like every other rookie. Let's see if you play like one.
`,
        win: `
@bg sunset
@right coral angry
coral(angry): ...Ugh. Fine. You're not riff-raff.
coral(neutral): Kai's at Sunset Stadium. He's probably asleep. He's always asleep.
coral(smirk): Don't let that fool you, though. When my brother wakes up, he's scary.
@left gus proud
gus(proud): One more, kid. Win this, and you've got your first badge.
`,
        lose: `
@right coral smirk
coral(smirk): Riff-raff. Come back when you're worth waking my brother up for.
`,
      },
      lines: {
        start: ["(smirk) Let's make this quick, rookie."],
        scoreYou: ["(angry) Lucky shot."],
        leadYou: ["(angry) Okay, you're... actually decent."],
        leadThem: ["(smirk) Told you. Riff-raff."],
        comeback: ["(angry) Stop coming back!"],
        ultThem: ["(smirk) Ride the wave!"],
        mpYou: ["(angry) Kai's gonna laugh at me forever..."],
      },
    },

    // ------------------------------------------------------------------ 9  CHAMPION
    {
      id: "kai", coach: "kai", name: "Sunny Shores Champions", logo: "crown", color: "#ff9a3a", court: "sunset",
      summary: "The Champion. Laid-back, until he isn't.",
      champion: true,
      team: { ranks: ["C", "B"], tags: ["water", "beach", "electric"], signature: ["ripplet", "aquero"], need: { setter: 1, spiker: 2 } },
      ult: "comboStar",
      scenes: {
        pre: `
@bg sunset
> Sunset Stadium. The crowd is buzzing. The Champion is... in a hammock.
@right kai chill
kai(chill): Zzz...
@left player surprised
player(surprised): Um. Excuse me? Champion Kai?
kai(chill): Mmh? Oh. Hey, little wave. You must be the farm kid.
kai(grin): Coral said you beat her. Nobody beats Coral. She's terrifying.
player(determined): I'm here for the Shore Badge!
kai(chill): Sure, sure. Tell you what. I'll take it easy on you. It's a nice day.
@leave left
@left sterling smug
sterling(smug): Don't bother, Farm Kid. He beat me in five minutes. He wasn't even TRYING.
sterling(angry): ...I'll get him next time. Obviously.
@leave left
@left player determined
kai(grin): Alright, little wave. Let's see what Gus's old cows can do.
`,
        win: `
@bg sunset
@right kai impressed
kai(impressed): Whoa. Whoa! Little wave's a TSUNAMI!
kai(grin): I haven't had to actually try in, like, three years. That was awesome.
kai(serious): Here. The Shore Badge. You earned this one, {coach}.
@flash
> You got the Shore Badge!
kai(chill): Hey. Word of advice? The Grand Cup isn't about the trophy.
kai(chill): Gus used to say that. Back when he coached against me. Ask him about it sometime.
@leave right
@right penny excited
penny(excited): The farm team takes the Shore Badge! FRONT PAGE! I'm calling it: "From Pasture to Glory!"
@left gus proud
gus(proud): ...
gus(grumpy): Don't let it go to your head. One badge. Four to go.
gus(proud): ...Good job, kid. Real good.
`,
        lose: `
@right kai grin
kai(grin): Good waves, little wave. Come back anytime. I'll probably be napping.
`,
        after: `
@bg farm
@left gus grumpy
@music heartfelt
gus(grumpy): Thornwood's next. Forest folk. Ranger Fern's their Champion.
gus: She's... a lot. You'll see.
gus(grumpy): And kid. That hooded weirdo on the dunes. If you see 'em again...
gus(grumpy): ...You come find me. Got it?
player(determined): Got it.
@card Chapter 1 Complete | Next: Thornwood
`,
      },
      lines: {
        start: ["(chill) Easy, breezy. Take your time, little wave."],
        scoreYou: ["(chill) Oh, nice one."],
        leadYou: ["!(serious) ...Okay. Nap time's over."],
        leadThem: ["(grin) Still cruisin'."],
        comeback: ["(impressed) Whoa, the tide's turning!"],
        ultThem: ["(serious) Ride it out, everybody!"],
        ultYou: ["(impressed) Now THAT'S a wave!"],
        mpThem: ["!(serious) Last wave, little wave. Make it count."],
        mpYou: ["!(impressed) Huh. You might actually do this."],
      },
    },
  ],
};
