// =====================================================================
//  CHAPTER 2: THORNWOOD
//  Same format as js/chapters/ch1_sunny.js (see the notes at the top there).
//
//  The shape of the chapter: to challenge Ranger Fern you need three Trail
//  Stamps (Patience, Teamwork, Strength). Meanwhile Stars keep vanishing from
//  forest teams... and you meet Team Eclipse for the first time.
//
//  Extra battle options used here:
//    shadow     true = their whole team are Shadow Stars (or a list of spots, e.g. [2, 4])
//    noRecruit  text shown instead of the Recruit Draft (the coach keeps their Stars)
//    noDraft    Stars that are never offered in the draft (e.g. going home to someone)
//    draftText  custom line above the Recruit Draft
// =====================================================================

const CHAPTER_THORN = {
  id: "thorn",
  name: "Thornwood",
  color: "#7be07b",
  blurb: "Tall trees, scout camps, three Trail Stamps... and Stars that keep disappearing.",
  wild: { D: 2, C: 8, B: 1 },
  court: "grass",
  battles: [
    // ------------------------------------------------------------------ 1
    {
      id: "juniper", coach: "juniper", name: "Trailblazers", logo: "leaf", color: "#5aa04a", court: "forest",
      summary: "A Junior Ranger who needs exactly one more badge.",
      team: { ranks: ["D", "C"], tags: ["forest"], need: { setter: 1 } },
      ult: null,
      scenes: {
        pre: `
@bg forest
@card Chapter 2 | Thornwood
> Thornwood. The trees are so tall the sunlight comes down in stripes.
@left gus grumpy
gus(grumpy): End of the line, kid. My truck doesn't do forests. Or hills. Or Tuesdays.
player(happy): You drove me all the way up here!
gus(grumpy): I was going this way anyway. To buy birdseed.
gus: Listen. Ranger Fern runs this forest. Nobody gets a badge out of her without doing her Trials.
gus(worried): And keep your Stars close. Those rumours Lou mentioned... folks up here aren't laughing about 'em.
@leave left
> Gus's truck backfires twice and rattles off into the trees.
@right juniper excited
> FWEEET! A kid in a ranger sash covered in badges bursts out of a bush.
juniper(excited): A challenger! A real one! Are you here for the Thornwood Trials?!
player(surprised): The what?
juniper: To challenge Ranger Fern, you need three Trail Stamps! Patience, Teamwork and Strength!
juniper(proud): I'm Junior Ranger Juniper. I have forty-one badges. I need ONE more: "Beat a Real Challenger."
juniper(excited): So technically, you're here to help me! Ready?
`,
        win: `
@bg forest
@right juniper sad
juniper(sad): Aww. Still forty-one.
juniper(happy): But that was AWESOME! Here, take a map. The stamps are at Hollow Oak, the Bug Lab and the Lumber Camp.
juniper(worried): Oh, and... stay on the trail after dark, okay? A team at the east camp lost two Stars last week.
juniper(worried): Just gone. No tracks. Nothing.
player(determined): Is anyone looking for them?
juniper: Ranger Fern goes out searching every single night. She says it's under control.
juniper(worried): She looks really, really tired, though.
`,
        lose: `
@right juniper excited
juniper(excited): I WON?! Badge forty-two! ...Wait, does it count if you went easy on me? Rematch! Rematch!
`,
      },
      lines: {
        start: ["(excited) Badge forty-two, here I come!"],
        scoreYou: ["(sad) That's okay! Losing builds character! I have SO much character."],
        scoreThem: ["(excited) Did you see that?! I'm making that into a badge!"],
        leadThem: ["(excited) Is there a badge for winning? There should be!"],
        mpYou: ["(worried) Wait wait wait, I'm not ready for that!"],
      },
    },

    // ------------------------------------------------------------------ 2
    {
      id: "dale2", coach: "dale", name: "The Unbeatables II", logo: "bolt", color: "#9a9a3a", court: "forest",
      summary: "Dale is back, with Strategy Number Two.",
      team: { ranks: ["D", "C"], need: { setter: 4 }, copies: 2 },
      ult: null,
      scenes: {
        pre: `
@bg forest
@right dale confident
dale(confident): AHA! We meet again!
player(surprised): Dale?! You followed me to Thornwood?
dale(thinking): "Followed" is a strong word. I simply anticipated where you'd go. Strategy!
dale(confident): You exposed the flaw in Strategy Number One. Nobody could set the ball.
dale(confident): So behold... Strategy Number Two. ALL. SETTERS.
player: ...Who's going to spike?
dale(thinking): ...
dale(confident): Every set will be PERFECT. The spikes will figure themselves out!
`,
        win: `
@bg forest
@right dale shocked
dale(shocked): Six perfect sets... and nobody hit a single one of them!
dale(thinking): Hmm. Maybe a team needs different kinds of Stars. Diggers. Setters. Hitters...
player(happy): That's kind of the whole point of a team, Dale.
dale(confident): Then Strategy Number Three will have ALL of them! It's never been done before!
> It has been done before. By everyone.
`,
        lose: `
@right dale confident
dale(confident): HA! Two strategies, one win! That's a fifty percent success rate! Write that down!
`,
      },
      lines: {
        start: ["(confident) Strategy Number Two: set, set, SET!"],
        scoreYou: ["(thinking) Hmm. Someone really should have spiked that."],
        scoreThem: ["(confident) A perfect set! And it went over the net! Works every time!"],
        blockYou: ["(thinking) Blocks again. I need to stop forgetting about blocks."],
        mpYou: ["(shocked) Activate Strategy Number Three! ...I don't have a Strategy Number Three yet!"],
      },
    },

    // ------------------------------------------------------------------ 3
    {
      id: "moss", coach: "moss", name: "Hollow Oak", logo: "mushroom", color: "#6a8a3a", court: "forest",
      summary: "Trial of Patience. A hermit who's never been in a hurry.",
      team: { ranks: ["C", "D"], tags: ["forest", "beast"], need: { receiver: 3 } },
      ult: "fortress",
      scenes: {
        pre: `
@bg forest
> Hollow Oak is an enormous tree with a door in it. And a mailbox. And a tiny porch.
@right moss
moss: ...
player: Um. Hello? I'm here for the Trial of Patience?
moss: ...
moss: ...
> A bird lands on his head. He doesn't notice. Or he doesn't mind.
moss: You waited. Good. Most rookies knock twice and leave.
moss: Name's Moss. Lived in this tree thirty years. My Stars don't hurry, and neither do I.
moss: Volleyball is mostly waiting, kid. Waiting for the right ball. The right moment.
moss: Let's see if you can wait for yours.
`,
        win: `
@bg forest
@right moss
moss: Hm. You didn't rush. Not even when you were behind.
> He presses a mossy green stamp onto your map. TRIAL OF PATIENCE.
@music heartfelt
moss: Gus Holloway still kicking? Grumpy fella? Bad knee?
player(surprised): You know Gus?!
moss: Played him in the regionals. Long time ago. He was different then. Laughed a lot.
moss: Hasn't been the same since that Final. Not since his assistant walked out on him.
moss: ...Hmph. Not my story to tell. Go on. The bugs are waiting.
`,
        lose: `
@right moss
moss: ...Too fast. Try again. Slower.
`,
      },
      lines: {
        start: ["Easy now."],
        scoreYou: ["...Patience."],
        scoreThem: ["There it is."],
        leadYou: ["Hm. Hm hm."],
        blockThem: ["Wait for it... there."],
        mpYou: ["...Well. That was quick."],
      },
    },

    // ------------------------------------------------------------------ 4
    {
      id: "hazel", coach: "hazel", name: "Beetle Brigade", logo: "beetle", color: "#7a4fd0",
      summary: "Trial of Teamwork. A bug scientist and her hive-mind beetles.",
      team: { ranks: ["C", "D"], tags: ["bug", "forest"], signature: ["carabix"], need: { spiker: 2, setter: 1 } },
      ult: "nuclear",
      scenes: {
        pre: `
@bg camp
> The Bug Lab is a tent full of jars, notebooks and one extremely loud fan.
@right hazel excited
hazel(excited): Don't touch the jars! Or the other jars! Hi! I'm Hazel. I study beetles.
hazel: Did you know a beetle colony can move a leaf ten times its weight just by working together?
hazel(excited): That's the Trial of Teamwork! My Stars pass to each other like a hive mind!
player(determined): My team works together too!
hazel: Hypothesis noted! Let's test it. For SCIENCE!
`,
        win: `
@bg camp
@right hazel surprised
hazel(surprised): Fascinating! Your Stars cover for each other without even looking!
hazel: That Moofle dove for a ball that wasn't even its job. Why would it do that?
player(happy): Because its teammate needed help!
hazel(excited): Writing that down! "A team is Stars who look out for each other." Here's your stamp!
> TRIAL OF TEAMWORK.
hazel(worried): Oh! Before you go... can you look at something?
@music mystery
> She holds up a jar. Inside is a scrap of dark purple cloth. The glass around it is cold, and it's... humming?
hazel(worried): I found it at the east camp, right where those Stars went missing. It's not from any plant or bug I know.
player(surprised): Purple... like the hood I saw on the beach back home.
hazel(worried): You've SEEN whoever's taking them?!
player(determined): I think so. And I think I'm going to see them again.
`,
        lose: `
@right hazel excited
hazel(excited): Hypothesis confirmed: beetles are the best! Come back and test it again sometime!
`,
      },
      lines: {
        start: ["(excited) Commencing experiment!"],
        scoreYou: ["(surprised) Unexpected result!"],
        scoreThem: ["(excited) Hypothesis confirmed!"],
        blockThem: ["(excited) Look at that formation! Textbook beetle behaviour!"],
        mpYou: ["(worried) The data says I'm losing. I reject the data!"],
      },
    },

    // ------------------------------------------------------------------ 5
    {
      id: "sterling2", coach: "sterling", name: "Goldcrest Gilded", logo: "crown", color: "#e0b020",
      summary: "Sterling tried to buy Fern's badge. It didn't work.",
      team: { ranks: ["C", "B"], copies: 1, exclude: ["desacti"], need: { spiker: 2, setter: 1 } },
      skill: 0.22, // still more money than coaching
      important: true, // Champion Clash music
      ult: "nuclear",
      noRecruit: "Jeeves is watching. None of Sterling's Stars are going anywhere near you.",
      scenes: {
        pre: `
@bg camp
> A golden limo is parked in the middle of the campground. It has a flat tyre. And a squirrel on it.
@right sterling angry
sterling(angry): YOU. Farm Kid. Of course you're here.
player: Hi, Sterling. Did you get your Shore Badge?
sterling(angry): ...Kai was napping. And then he wasn't. We don't talk about it.
sterling(smug): Doesn't matter. I came to Thornwood to buy Fern's badge outright. "Name your price," I said.
player: And?
sterling(angry): She gave me a badge for "Asking Politely" and told me to do the Trials like everybody else!
sterling(smug): So I'll just beat you first. As a warm-up.
> Something's off. He keeps glancing at the trees. There's an empty spot on his team's bench.
@music heartfelt
player: Sterling... where's your Desacti?
sterling(shocked): It's—! That's none of your business!
sterling(angry): It wandered off. Two nights ago. Silly thing probably found a cactus it liked better.
sterling(sad): ...Not that I care. It was just expensive. Very, very expensive.
@music cheerful
sterling(angry): Let's PLAY!
`,
        win: `
@bg camp
@right sterling angry
sterling(angry): Fine! You win! AGAIN! Are you happy?!
> His Stars don't look at him. They're staring at the forest too.
@music heartfelt
sterling(sad): Everyone keeps saying Stars are disappearing. I thought it was just a story. To sell newspapers.
sterling(sad): I looked everywhere. I even held the flashlight MYSELF.
player(determined): Then let's look together.
sterling(shocked): Together? With YOU?
sterling(angry): ...I don't need help from a farm kid.
sterling(sad): ...But if you happen to find a very expensive Desacti. You tell me. Immediately.
sterling: Jeeves! The Stars! And not ONE of them goes near the farm kid!
> The butler herds his Stars into the limo. The limo doesn't move. The flat tyre wins.
`,
        lose: `
@right sterling smug
sterling(smug): Hmph. As expected.
sterling(sad): ...You didn't happen to see a Desacti on the way here, did you? No? Doesn't matter.
`,
      },
      lines: {
        start: ["(angry) Let's get this over with!"],
        scoreYou: ["(angry) Focus! Do you know what you COST?!"],
        scoreThem: ["(smug) Money well spent."],
        leadYou: ["(sad) This isn't how it's supposed to go..."],
        comeback: ["(shocked) Stop that! Stop coming back!"],
        ultThem: ["(smug) Behold! The Goldcrest Special!"],
        mpYou: ["(sad) Father's going to hear about this. Again."],
      },
    },

    // ------------------------------------------------------------------ 6  TEAM ECLIPSE
    {
      id: "hush", coach: "hush", name: "Team Eclipse", logo: "moon", color: "#5a2a8a", court: "forest",
      summary: "Purple lights in the woods at night. Somebody's taking Stars.",
      team: { ranks: ["C"], tags: ["forest", "bug", "plant"], signature: ["desacti"], need: { setter: 1, spiker: 2 } },
      shadow: true,
      important: true, // Champion Clash music
      ult: "fortress",
      noDraft: ["desacti"], // it goes home to Sterling
      draftText: "The freed Stars are a long way from home. A few of them want to come with you.",
      scenes: {
        pre: `
@music mystery
@bg forest_night
> That night, you can't sleep. Neither can your Stars.
> A purple light flickers between the trees, out by the east camp.
@left player determined
player(determined): Come on, everyone. Quietly.
@right stranger neutral
> A figure in a dark hood. Behind them, a line of Stars marching in perfect step. Their colours are wrong. Their eyes glow.
> One of them is a Desacti.
player(angry): Hey! Those Stars aren't yours!
stranger: ...They are now.
@leave right
@right hush
hush: Agent Hush. Team Eclipse. You must be the farm child. Coach Vex said you might be trouble.
player(surprised): Coach... Vex?
hush: These Stars were being wasted. Laughing. Playing. Losing. Now they are Shadow Stars.
hush: They don't get tired. They don't get scared. They don't celebrate. They just win.
player(angry): That's not winning! They look miserable!
hush: Miserable is a feeling. They don't have those anymore.
hush: Go back to bed, child. Or I'll show you what a perfect team looks like.
player(determined): Show me, then.
`,
        win: `
@music mystery
@bg forest_night
@right hush
hush: ...Impossible. Shadow Stars do not lose.
> One of the Shadow Stars blinks. Then another. The purple glow around them starts to flicker.
> Your Moofle walks right up to the shadowed Desacti... and boops it on the nose.
@flash
> The shadows crack like ice and blow away. The Stars shake themselves off, look around... and start bouncing.
@music heartfelt
hush: Unacceptable. Coach Vex will hear about this.
> A puff of purple smoke. When it clears, Agent Hush is gone.
@leave right
@right sterling shocked
sterling(shocked): I heard yelling! I brought my flashlight! I—
> The Desacti sees him. It stops. Then it waddles straight over to Sterling and leans against his leg.
sterling(shocked): You... came back? To ME?
sterling(sad): I'm sorry I called you silly. You're not silly. You're a very good Desacti.
sterling(angry): ...Nobody saw that! Farm Kid, you saw NOTHING.
player(happy): Saw what?
> The other freed Stars huddle together. Their old teams are a long way away. A few of them are looking at you.
`,
        lose: `
@right hush
@music mystery
hush: As expected. Feelings are a weakness, child.
> The Shadow Stars march deeper into the dark. You can still catch up. You have to.
`,
      },
      lines: {
        start: ["Begin."],
        scoreYou: ["...An error. It will not happen again."],
        scoreThem: ["Efficient."],
        leadThem: ["This is what a perfect team looks like."],
        leadYou: ["Why are your Stars... smiling?"],
        comeback: ["Stop. Smiling."],
        ultThem: ["Eclipse protocol."],
        mpYou: ["This is not possible. Shadow Stars do not lose."],
      },
    },

    // ------------------------------------------------------------------ 7
    {
      id: "milo", coach: "milo", name: "Moofle Fan Club", logo: "heart", color: "#e86aa0",
      summary: "Your number one fan. Possibly your only fan.",
      team: { ranks: ["D", "C"], tags: ["farm", "beast"], signature: ["moofle", "moofle"], need: { setter: 1 } },
      ult: "comboStar",
      scenes: {
        pre: `
@bg camp
> News travels fast in Thornwood. By morning, everyone's heard about the farm kid who fought a shadow.
@right milo excited
milo(excited): IT'S THEM! IT'S REALLY THEM!
> A kid in a pink hoodie with a Moofle face on it sprints at you, waving a notebook.
milo(excited): I'm Milo! President of the Official Moofle Fan Club! Members: me! And my mom!
milo: I read about you in Penny's paper! Your Moofle BOOPED a shadow away!
milo(excited): Can you sign my hoodie? Can your MOOFLE sign my hoodie?! Can we PLAY?!
player(happy): Sure! ...To all three!
milo: My team is all cows and fuzzy Stars! Prepare to be gently headbutted!
`,
        win: `
@bg camp
@right milo excited
milo(excited): THAT WAS THE BEST DAY OF MY ENTIRE LIFE.
milo: I lost, but your Moofle LOOKED at me! The club has three members now! Me, my mom, and your Moofle!
@left penny excited
penny(excited): "Farm Kid Frees Forest Stars!" Front page! Milo, any quote for the paper?
milo(excited): MOOFLES RULE!
penny: Perfect. Not changing a word.
penny(surprised): {coach}, seriously, though. Team Eclipse? Shadow Stars? Nobody's ever heard of them. My editor thinks I made it up.
player(determined): It's real. I saw it.
penny: Then I'll keep digging. Somebody's taking Stars, and somebody's going to have to stop them.
`,
        lose: `
@right milo excited
milo(excited): I BEAT THE MOOFLE CHAMPION?! Wait, no, I don't want that. Can we undo it?
`,
      },
      lines: {
        start: ["(excited) MOO-FLES! MOO-FLES!"],
        scoreYou: ["(excited) Even your points are adorable!"],
        scoreThem: ["(excited) Was that a Moofle?! Tell me it was a Moofle!"],
        blockThem: ["(excited) THE MOO WALL!"],
        mpYou: ["(sad) Okay, but can I keep the ball afterwards?"],
      },
    },

    // ------------------------------------------------------------------ 8
    {
      id: "bruno", coach: "bruno", name: "Lumber Camp", logo: "paw", color: "#b03a2e", court: "forest",
      summary: "Trial of Strength. A lumberjack who also makes pancakes.",
      team: { ranks: ["C"], tags: ["forest", "beast"], need: { spiker: 3, setter: 1 } },
      ult: "nuclear",
      scenes: {
        pre: `
@bg forest
> THWACK. THWACK. THWACK. Somebody's chopping wood. Somebody very, very large.
@right bruno laughing
bruno(laughing): HO HO! A visitor! Welcome to the Lumber Camp!
bruno: I am Bruno. Counsellor of the Trial of Strength. Also lumberjack. Also I make pancakes.
player: Is the trial... chopping wood?
bruno(laughing): HO HO HO! No! The trial is my Stars spiking volleyballs at you VERY HARD.
bruno: But! Strength is not only hitting hard. Strength is getting back up after you get knocked down.
bruno(laughing): Let us see you get back up!
`,
        win: `
@bg forest
@right bruno laughing
bruno(laughing): HO HO! You got up every time! Like a stubborn little mushroom!
> He thumps an axe-shaped stamp onto your map. TRIAL OF STRENGTH.
bruno: Three stamps! Go see Willow at the Ranger Station. She will check them. Twice. She checks everything twice.
bruno(worried): And... thank you. For the east camp Stars. Two of them were mine.
bruno(worried): Fern has not slept in a week. She thinks it is all her fault. Maybe you tell her it is not, yes?
`,
        lose: `
@right bruno laughing
bruno(laughing): HO HO! Get back up, little mushroom! Pancakes first, then try again!
`,
      },
      lines: {
        start: ["(laughing) TIMBERRRR!"],
        scoreYou: ["(laughing) HO HO! Good one!"],
        scoreThem: ["(laughing) Like splitting a log!"],
        comeback: ["(laughing) You got back up! I knew you would!"],
        ultThem: ["(laughing) MIGHTY SWING!"],
        mpYou: ["(laughing) HO HO... ho... oh no."],
      },
    },

    // ------------------------------------------------------------------ 9
    {
      id: "willow", coach: "willow", name: "Ranger Station", logo: "shield", color: "#3a7a5a",
      summary: "Fern's second-in-command checks your stamps. Twice.",
      team: { ranks: ["C", "B"], tags: ["forest", "plant"], copies: 1, need: { setter: 1, spiker: 2, receiver: 2 } },
      ult: "comboStar",
      scenes: {
        pre: `
@bg camp
> The Ranger Station is spotless. Every pinecone is in a labelled box.
@right willow
willow: Stop. Name?
player: {coach}.
willow: Purpose of visit?
player(determined): To challenge Ranger Fern!
willow: Trail Stamps, please.
> Willow inspects each stamp with a magnifying glass. Then she does it again.
willow: Patience. Teamwork. Strength. ...All valid.
willow: Assistant Ranger Willow. Fern's second-in-command. Nobody reaches Fern without going through me.
willow(worried): She's exhausted. She's been out every night looking for those Stars. If you're going to waste her time, I'd rather know now.
player(determined): I won't waste it.
willow: We'll see. By the book, then.
`,
        win: `
@bg camp
@right willow
willow: ...You play like Fern does. Everyone covering everyone.
willow: Fine. You've earned it. She's at the Great Grove, through the old gate.
willow(worried): The Stars you freed... Fern doesn't know yet. She's been too busy searching to read the paper.
willow: Tell her yourself. I think she needs to hear it from someone.
`,
        lose: `
@right willow
willow: Not today. Come back when you're ready. I'll check your stamps again. Twice.
`,
      },
      lines: {
        start: ["By the book."],
        scoreYou: ["Noted."],
        scoreThem: ["As planned."],
        leadYou: ["...Hm. Recalculating."],
        blockThem: ["Section four: blocking. Textbook."],
        mpYou: ["This was not in the book."],
      },
    },

    // ------------------------------------------------------------------ 10  CHAMPION
    {
      id: "fern", coach: "fern", name: "Thornwood Guardians", logo: "leaf", color: "#2a7a46", court: "festival",
      summary: "The Champion. Three hundred and twelve merit badges.",
      champion: true,
      team: { ranks: ["C", "B"], tags: ["forest", "plant", "bug"], signature: ["bramblet", "felimelon"], need: { setter: 1, spiker: 2 } },
      ult: "fortress",
      scenes: {
        pre: `
@bg grove
> The Great Grove. A clearing ringed by enormous trees, with a court in the middle. There's a badge pinned to every tree.
@right fern stern
fern(stern): HALT! FWEEEEEET!
fern(cheerful): Welcome, challenger! Ranger Fern Bramblewood! Thornwood Champion! Three hundred and twelve merit badges!
fern(cheerful): Did you stretch? Hydrate? Tie both shoes with a double knot?
player(surprised): ...Mostly?
fern(cheerful): Badge for Honesty! *pins it on you*
> She looks like she hasn't slept in a week. There are leaves in her hair. She doesn't seem to notice.
fern(stern): I'll keep this quick. Stars have gone missing on my watch. I should be out there looking, not playing matches.
player(determined): That's why I came. Fern, we found them. At the east camp. Team Eclipse had them.
fern(shocked): You... found them?
player: They're free now. Some went home, some came with me. Sterling's Desacti is back with him.
fern(shocked): ...
@music heartfelt
fern(sad): I've been out there alone every night. It never even occurred to me to ask anyone for help.
fern(sad): Some ranger I am. Three hundred badges, and I forgot the very first one. "Ask for Help."
fern(determined): Okay. Okay! Thank you, {coach}. Truly.
fern(stern): But a Champion doesn't hand out badges for being nice. Well, there IS a badge for being nice. But not THAT badge.
@music cheerful
fern(cheerful): Guardians! Formation! Let's show {coach} what a real team looks like!
`,
        win: `
@bg grove
@right fern proud
fern(proud): FWEEEEEEEEEEEET! What a match!
fern(cheerful): Badge for Spiking! Badge for Digging! Badge for Never Giving Up! Badge for... oh. I'm out of pins.
fern(proud): And this one. The real one. The Grove Badge.
@flash
> You got the Grove Badge!
fern: Your Stars don't play FOR you, {coach}. They play WITH you. Every one of them, looking out for the others.
fern(proud): That's what a team is. I forgot that for a little while.
@left gus grumpy
gus(grumpy): Told you she was a lot.
player(surprised): GUS?! You came all the way up here?
gus(grumpy): Heard it on the radio. Shadow Stars. Team Eclipse. Thought I'd... check on the birdseed situation.
fern(cheerful): Coach Holloway! Badge for Showing Up!
gus(grumpy): Don't you DARE pin that on me.
> She pins it on him.
`,
        lose: `
@right fern cheerful
fern(cheerful): Good effort! Badge for Participation! Now go get some sleep. ...I should probably get some too.
`,
        after: `
@bg forest
@left gus grumpy
@music heartfelt
gus(grumpy): Kid. That agent in the woods. Did they say a name?
player: Hush called their boss "Coach Vex."
gus(sad): ...
gus(sad): Vex Morrow was my assistant coach. Forty years ago. The year we made the Grand Cup Final.
gus(sad): We lost. And Vex decided it was the Stars' fault. Said they cared too much. Played with their hearts instead of their heads.
gus(grumpy): He left. I figured he'd grow out of it. Looks like he grew into it instead.
player(determined): Then we stop him. Together.
gus(grumpy): "We." Hmph.
gus(proud): ...Yeah. We.
gus: Gloom Marsh is next. Foggy, spooky, and Countess Vesper runs the place. She's... dramatic. Bring a jacket.
@card Chapter 2 Complete | Next: Gloom Marsh
`,
      },
      lines: {
        start: ["(cheerful) FWEEET! Formation drills, everybody!"],
        scoreYou: ["(cheerful) Badge for Excellent Spiking! Now please stop."],
        scoreThem: ["(proud) THAT'S teamwork!"],
        leadYou: ["!(stern) Okay. Scout's honour, I'm trying now."],
        leadThem: ["(cheerful) Badge for Being Behind! It builds character!"],
        comeback: ["(shocked) A comeback?! There's a badge for that! Here!"],
        ultThem: ["(stern) Everybody together! Thornwood Wall!"],
        ultYou: ["(shocked) Now THAT deserves a badge!"],
        blockThem: ["(proud) Nobody gets through the Grove!"],
        mpThem: ["!(determined) One more, team. Just like we practised."],
        mpYou: ["!(proud) Whatever happens next... that was a great match, {coach}."],
      },
    },
  ],
};
