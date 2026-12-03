// =====================================================================
//  CHAPTER 4: FROSTWATER BAY
//  Same format as js/chapters/ch1_sunny.js (see the notes at the top there).
//
//  The shape of the chapter: the bay has frozen early and every ship is stuck...
//  except one black icebreaker, loading Eclipse Lanterns for the Grand Cup.
//  Penny's lantern shard points to Magma Summit, old friends (Sterling, Kai) come
//  north to help, Hush finally walks away from Eclipse, and the Champion,
//  Captain Wren Holloway, turns out to be Gus's sister. She tells the story of how
//  Vex became Vex, forty years ago, on this very bay.
// =====================================================================

const CHAPTER_FROST = {
  id: "frost",
  name: "Frostwater Bay",
  color: "#4fc3ff",
  blurb: "A frozen harbour, a black ship, and an old family story.",
  wild: { C: 2, B: 6, A: 3 },
  court: "ice",
  battles: [
    // ------------------------------------------------------------------ 1
    {
      id: "marlo", coach: "marlo", name: "Ice Fishers", logo: "fish", color: "#5a8aa8",
      summary: "An ice fisher who's been sitting by the same hole for nine days.",
      team: { ranks: ["C", "B"], tags: ["water", "ice"], need: { receiver: 2, setter: 1 } },
      ult: "fortress",
      scenes: {
        pre: `
@bg harbor
@card Chapter 4 | Frostwater Bay
> Frostwater Bay. The whole harbour is frozen solid. Fishing boats sit stuck in the ice like toys in a freezer.
@left penny excited
penny(excited): {coach}! Look! LOOK!
> Penny holds up a newspaper. The front page says: TEAM ECLIPSE: THE LANTERN THIEVES. By Penny.
player(happy): Penny! You did it! Front page!
penny(happy): And THIS time, the League believed me. They've put out a warning to every coach. Watch for purple lanterns!
penny(determined): Which is why we're here. Someone saw a black ship in Frostwater Bay. Moving. Through the ice.
player(surprised): Through the ice? How?
@leave left
@right marlo
> A man in a giant fur hat sits next to a hole in the ice. He has not caught anything. He does not look like he minds.
marlo: Icebreaker. Big one. Black as a crow. Came in two nights ago and just... plowed straight through.
marlo: Every other boat's stuck till spring. Bay froze three weeks early this year. Never seen that before.
marlo: Name's Marlo. Been sitting by this hole nine days. Fish are thinking about it.
player(happy): Want to play a match while they think?
marlo: Sure. Gets the blood moving. Ice Fishers! Up!
`,
        win: `
@bg harbor
@right marlo
marlo: Hah. Good arms on you. Good legs too.
marlo: That black ship's anchored past the old lighthouse. Crew don't come into town. They don't buy fish. Suspicious.
marlo: Who doesn't buy fish?
@left penny determined
penny(determined): Team Eclipse, that's who. *scribbles*
> Something tugs on Marlo's line. He looks at it. He looks at you.
marlo: Huh. Day nine. You're good luck, kid.
`,
        lose: `
@right marlo
marlo: Patience. Same as fishing. Sit back down and try again.
`,
      },
      lines: {
        start: ["Nice and slow now."],
        scoreYou: ["Hm. Nibble."],
        scoreThem: ["Hooked one."],
        leadYou: ["Fish aren't biting today."],
        blockThem: ["Solid as the ice."],
        mpYou: ["Might have to throw this one back."],
      },
    },

    // ------------------------------------------------------------------ 2
    {
      id: "dale4", coach: "dale", name: "The Unbeatables IV", logo: "bolt", color: "#9a9a3a",
      summary: "Dale's Strategy Number Four: let the Stars decide.",
      team: { ranks: ["C", "B"], copies: 1, need: { setter: 1, spiker: 2, receiver: 2 } },
      ult: "comboStar",
      scenes: {
        pre: `
@bg harbor
@right dale confident
dale(confident): HALT! It is I! Dale! Of the Unbeatables! The FOURTH Unbeatables!
player(happy): Hi, Dale. How did you even get up here?
dale(thinking): I followed you. Strategically. From a distance. On a sled.
dale(confident): Behold! Strategy Number Four! It is my greatest strategy yet!
player: What is it?
dale(thinking): ...I asked my Stars what they wanted to do. And then I let them do it.
dale(shocked): I KNOW. It's madness. Total chaos. Nobody has ever been this brave.
player(happy): Dale, that's... actually really nice.
dale(confident): Nice?! It's TERRIFYING! Prepare yourself!
`,
        win: `
@bg harbor
@right dale thinking
dale(thinking): We lost. But my Stars... they're still bouncing. Look at them!
dale(thinking): They don't care about the score. They just liked playing.
player(happy): That's the best strategy there is, Dale.
dale(shocked): ...Is it? Is THAT the strategy? Was it the strategy all along?!
dale(confident): No time to think about it! Strategy Number Five is going to be about FEELINGS! Probably!
`,
        lose: `
@right dale confident
dale(confident): THE STARS HAVE SPOKEN! And they said: we win! Ha!
`,
      },
      lines: {
        start: ["(confident) Do whatever you want, team! That's an order!"],
        scoreYou: ["(thinking) Was that the plan? There IS no plan! It's GREAT!"],
        scoreThem: ["(confident) They did that themselves! I'm so proud!"],
        leadThem: ["(shocked) The chaos is WORKING!"],
        mpYou: ["(thinking) Okay, team. Whatever happens, that was fun, right?"],
      },
    },

    // ------------------------------------------------------------------ 3
    {
      id: "rime", coach: "rime", name: "Deep Blue Lab", logo: "drop", color: "#2a7ab0",
      summary: "A scientist at the Frostwater Aquarium. She wants to see Penny's lantern shard.",
      team: { ranks: ["B", "C"], tags: ["water", "ice", "electric"], need: { setter: 1, spiker: 2 } },
      ult: "nuclear",
      scenes: {
        pre: `
@bg aquarium
> The Frostwater Aquarium. Big blue tanks glow in the dark. Something with a lot of fins swims past the glass.
@left penny determined
penny(determined): Dr. Rime studies everything that glows in the sea. If anyone can tell us what these lanterns are made of, it's her.
> Penny unwraps a cloth. Inside is a piece of the lantern from Hollow Pond, still faintly purple.
@right rime
rime: Oh. OH. Oh, that's fascinating. That's horrible. That's horribly fascinating.
rime: I'm Dr. Isolde Rime. I would very much like to put that under my microscope.
player(happy): Go for it!
rime: I will! After a match. I always think better after a match. Science is mostly waiting, and volleyball is the opposite of waiting.
`,
        win: `
@bg aquarium
@right rime
rime: Excellent match. My brain is fully warmed up. Now, the shard...
> Dr. Rime peers into her microscope for a long time. Nobody says anything. A fish bumps the glass.
rime: It's a crystal. A very rare one. It only grows in one place: deep inside a volcano, where it's hot enough to melt rock.
penny(surprised): A volcano? The only volcano in the League is...
rime: Magma Summit. Yes.
rime: And this crystal does something odd. It pulls in light, and holds it. Like a sponge. Like a very sad sponge.
player(determined): That's how the lanterns take a Star's glow.
rime: Correct. Which means whoever is making them has a mine. On Magma Summit. Where the Grand Cup is held.
penny(worried): ...That's not a coincidence, is it?
rime: In science, we call that "extremely not a coincidence."
`,
        lose: `
@right rime
rime: Data collected! Your Stars are lovely. Try again when you're ready. I'll be here. Waiting. Scientifically.
`,
      },
      lines: {
        start: ["Hypothesis: I win. Let's test it."],
        scoreYou: ["Interesting. Noted."],
        scoreThem: ["Results confirmed!"],
        leadYou: ["My hypothesis may need... revising."],
        ultThem: ["Experiment Number Seven: GO!"],
        mpYou: ["Fascinating. I'm losing. Fascinating."],
      },
    },

    // ------------------------------------------------------------------ 4
    {
      id: "twins", coach: "twins", name: "Glide Twins", logo: "snowflake", color: "#7ad0f0",
      summary: "Ice-skating twins who finish each other's... sentences.",
      team: { ranks: ["B", "C"], tags: ["ice", "electric", "beach"], copies: 2, need: { setter: 2, spiker: 2 } },
      ult: "comboStar",
      scenes: {
        pre: `
@bg rink
@music cheerful
> The town ice rink. Fairy lights, hot cocoa, and two kids in matching sparkly jackets doing a perfect spin.
@right twins
twins: Hi! I'm Liv! And I'm Lars! And we're...
twins: ...the Glide Twins!
player(happy): Wow. You really do that, huh?
twins: Do what? Finish each other's... ...sentences? Yeah. Since we were...
twins: ...babies. It's a twin thing. Want to play? Our Stars can skate...
twins: ...backwards!
player: Can they play volleyball backwards?
twins: ...We've never tried. Let's find out!
`,
        win: `
@bg rink
@right twins
twins: Wow! You're fast! Like, really...
twins: ...really fast.
twins: Hey, are you here about the black ship? The sailors came to the rink last night.
twins: They didn't skate. They just stood by the wall, holding these purple...
twins: ...lamps. And they kept LOOKING at our Stars. It was super...
twins: ...creepy.
player(determined): Keep your Stars close tonight, okay?
twins: Okay! Together. Like always.
`,
        lose: `
@right twins
twins: Double win! Double high-five! Come back and...
twins: ...skate with us again!
`,
      },
      lines: {
        start: ["Ready? ...Set!"],
        scoreYou: ["Wait, that's not... ...fair!"],
        scoreThem: ["Twin power!"],
        leadYou: ["Uh oh. Uh oh."],
        ultThem: ["Double spin...! ...ATTACK!"],
        mpYou: ["We're gonna... ...lose. Aw."],
      },
    },

    // ------------------------------------------------------------------ 5  TEAM ECLIPSE
    {
      id: "sleet", coach: "sleet", name: "Team Eclipse", logo: "moon", color: "#5a2a8a",
      summary: "Crates of lanterns, loaded onto a black ship in the middle of the night.",
      team: { ranks: ["B", "C"], tags: ["ice", "water", "rock"], need: { setter: 1, spiker: 2, receiver: 2 } },
      shadow: true,
      ult: "fortress",
      draftText: "The Shadow Stars shake off the frost and the dark. A few of them waddle over to you.",
      scenes: {
        pre: `
@bg harbor_night
@music mystery
> Midnight at the far end of the docks. A huge black ship sits in a channel of broken ice. Its deck is covered in crates.
> Every crate glows faintly purple.
@left penny worried
penny(worried): {coach}. Those crates. They're full of lanterns. Hundreds of them.
penny(worried): That's enough lanterns to Shadow every Star in the League.
@leave left
@right sleet
sleet: Well, well. Coach Vex said you might turn up. He said you were annoying. He was right.
sleet: Agent Sleet. Team Eclipse. Head of Shipping and Receiving.
player(angry): Where are you taking all those lanterns?
sleet: Magma Summit, of course. The Grand Cup. Every team in the League will be there.
sleet: Very convenient. One big room. All the Stars in one place. And all our lanterns, ready.
player(determined): Not if I stop you first.
sleet: Hah. My Shadows don't feel the cold. Or anything else. Let's see how long your team lasts out here.
`,
        win: `
@bg harbor_night
@right sleet
sleet: ...They're thawing. My Shadows are THAWING. That's not supposed to happen!
> Your Stars huddle together after the last point, bouncing to keep warm. One by one, the Shadow Stars shuffle over to join them.
> Their colours come back, like frost melting off a window.
sleet: Fine! FINE! Keep them! I've got hundreds more lanterns on that ship!
> Agent Sleet runs up the gangplank. The ship's horn blows. But the ice has already closed around it again.
@left penny determined
penny(determined): It's stuck! The ice froze back around it!
penny(determined): They'll need daylight to break out. That gives us until morning.
player(determined): Then we've got until morning to stop that ship.
`,
        lose: `
@right sleet
sleet: Cold, isn't it? Go home and get warm, coach. Leave the shipping to the professionals.
`,
      },
      lines: {
        start: ["Shadows. Ship them out."],
        scoreYou: ["A clerical error."],
        scoreThem: ["Delivered."],
        leadThem: ["Right on schedule."],
        leadYou: ["This is NOT on the schedule."],
        comeback: ["Stop. Stop that. Stop warming UP."],
        ultThem: ["Express delivery!"],
        mpYou: ["Coach Vex is going to dock my pay."],
      },
    },

    // ------------------------------------------------------------------ 6
    {
      id: "sterling4", coach: "sterling", name: "Goldcrest Glacier", logo: "crown", color: "#e0b020",
      summary: "Sterling sails in on a solid-gold yacht. It's stuck in the ice, too.",
      team: { ranks: ["B", "A"], copies: 1, signature: ["desacti"], need: { spiker: 2, setter: 1 } },
      important: true,
      ult: "nuclear",
      noRecruit: "Sterling's Stars stay with Sterling. They wave goodbye. All of them. Even the grumpy ones.",
      scenes: {
        pre: `
@bg harbor
> A golden yacht is frozen into the ice at the edge of the harbour. It has a sign on it: THE GOLDCREST IV.
@right sterling happy
sterling(happy): FARM KID! There you are! I sailed all the way here to find you!
player(surprised): Sterling? Your boat's stuck.
sterling(angry): I KNOW my boat's stuck! Everyone's boat is stuck! It's very rude of the ocean!
sterling: Penny sent me her article. About the lanterns. About the Grand Cup.
sterling(determined): Prickles and I read it together. Twice. Then we decided. We're helping.
player(happy): Really?
sterling(smug): Really. A Goldcrest doesn't let a bunch of lantern-waving creeps ruin the Grand Cup. That's MY tournament to lose. ...To WIN. That's my tournament to win.
sterling(determined): But first, a match. I need to know my team's ready. Chapter Nine says: test your team before the big day.
player(happy): How many chapters does that book have?
sterling(smug): Forty. I'm reading it slowly. On purpose. So it lasts.
`,
        win: `
@bg harbor
@right sterling sad
sterling(sad): Lost again. I'm starting to think you're actually good, Farm Kid.
sterling(happy): ...But look at Prickles. Look how happy Prickles is!
> Prickles the Desacti is doing a little victory dance anyway. It doesn't seem to care who won.
player(happy): You two make a great team.
sterling(smug): We do, don't we? I mean, obviously. Goldcrests only make great things.
sterling(determined): Listen. That black ship's stuck until morning. When you go after it, I'm coming too. So is Prickles.
sterling(determined): Nobody puts a lantern near my Stars. Nobody puts a lantern near ANY Stars. Not while I'm around.
`,
        lose: `
@right sterling smug
sterling(smug): HA! Chapter Nine works! Prickles, we're READY!
`,
      },
      lines: {
        start: ["(determined) Chapter Nine! Test your team! Here we go, Prickles!"],
        scoreYou: ["(angry) That's fine! That's FINE! Prickles still loves me!"],
        scoreThem: ["(smug) The Goldcrest Glacier strikes!"],
        leadYou: ["(sad) Is it cold in here, or am I losing?"],
        comeback: ["(shocked) Not again! How do you KEEP doing that?"],
        ultThem: ["(smug) Goldcrest Special! Frozen edition!"],
        mpYou: ["!(determined) Win or lose, Prickles, we're helping tomorrow. Deal?"],
      },
    },

    // ------------------------------------------------------------------ 7
    {
      id: "kai2", coach: "kai", name: "Sunny Shores Champions", logo: "sun", color: "#ff9a3a",
      summary: "Kai came north. Something happened back at Sunny Shores.",
      team: { ranks: ["B", "A"], tags: ["water", "beach", "electric"], signature: ["ripplet", "aquero"], need: { setter: 1, spiker: 2 } },
      important: true,
      ult: "comboStar",
      noRecruit: "Kai's Stars stay with Kai. One of them gives you a very cold, very soggy high-five.",
      scenes: {
        pre: `
@bg harbor
@right kai serious
> Someone in board shorts is standing on the frozen harbour. He is shivering. A lot.
kai(chill): H-h-hey, little wave.
player(surprised): KAI?! What are you doing here? You're wearing SHORTS!
kai(serious): I d-didn't have time to pack. Eclipse came to Sunny Shores.
kai(serious): Two agents, on the beach, at sunset. With lanterns. They went straight for Coral's Stars.
player(sad): Is Coral okay?!
kai(grin): Coral's fine. Coral threw a sandcastle at one of them. Then she bit the other one. She's terrifying, remember?
kai(serious): But they were there. In MY bay. So I followed them north.
kai(chill): Penny said you'd be here. Said you've been breaking lanterns all over the League.
kai(determined): So let's see how much you've grown, tsunami. No taking it easy this time. For either of us.
`,
        win: `
@bg harbor
@right kai impressed
kai(impressed): Whoa. Okay. You're not a little wave anymore. You're the whole ocean.
player(happy): You weren't taking it easy?
kai(grin): Not even a little. I'm sweating. In the SNOW.
kai(serious): Remember what I told you? The Grand Cup isn't about the trophy.
kai(serious): Gus said that to me when I was, like, twelve. Right after his cows flattened me in a beach match.
kai(chill): I asked him what it WAS about. He said, "It's about who's standing next to you when it's over."
kai(determined): I'm standing next to you tomorrow, {coach}. When you go after that ship.
`,
        lose: `
@right kai chill
kai(chill): Good waves, tsunami. Catch your breath. I'll be here. Shivering.
`,
      },
      lines: {
        start: ["(serious) No naps today."],
        scoreYou: ["(impressed) Nice. Real nice."],
        scoreThem: ["(grin) Surf's up, even in the snow."],
        leadYou: ["(serious) Okay. Okay, you're for real."],
        leadThem: ["(chill) Just like old times, little wave."],
        comeback: ["(impressed) There it is. That's the tsunami."],
        ultThem: ["(grin) BIG WAVE!"],
        mpYou: ["!(grin) Win or lose... this is the most fun I've had all year."],
      },
    },

    // ------------------------------------------------------------------ 8  TEAM ECLIPSE: HUSH CHOOSES
    {
      id: "hush3", coach: "hush", name: "Team Eclipse", logo: "moon", color: "#5a2a8a",
      summary: "Dawn at the lighthouse. Hush is guarding the ship. One last time.",
      team: { ranks: ["B", "A"], copies: 1, signature: ["arbur"], need: { setter: 1, spiker: 2, receiver: 2 } },
      shadow: true,
      important: true,
      ult: "fortress",
      draftText: "The Shadow Stars wake up, blinking in the sunrise. A few of them follow you down the pier.",
      scenes: {
        pre: `
@bg lighthouse
@music mystery
> Dawn. The old lighthouse at the mouth of the bay. The black ship is right below it, crunching at the ice.
> Sterling and Kai sneak up behind you. Prickles is wearing a tiny scarf.
@right hush
hush: Farm child.
player(determined): Hush. Let us onto that ship.
hush: I can't. Coach Vex left me in charge of the cargo. If it doesn't reach Magma Summit...
hush: ...he'll know I failed. Again.
player: Hush. Your Arbur. The one who ran to you in the marsh.
player: Where is it now?
hush: ...
> Hush looks down at the ship. Down at the crates. At one crate in particular, sitting apart from the others.
hush: It's in the hold. Coach Vex said a Star that remembers its old coach is a "liability." He's going to Shadow it again. Properly, this time.
player(determined): Then help us! You don't have to do what he says!
hush: I DO. That's what being on a team IS. You do what the coach says.
player(determined): No. A team isn't something somebody owns. It's something you belong to. And that Arbur still belongs with YOU.
hush: ...
hush: Then prove it. Beat me. One more time. Shadows... begin.
`,
        win: `
@bg lighthouse
@right hush
> The last Shadow Star blinks. Its light comes back. Then it does something none of them have done before.
> It walks over to Hush, and leans against Hush's leg.
hush: ...
@music heartfelt
hush: Why do they keep DOING that?
player(happy): Because you're still their coach, Hush. Whatever Vex says.
> Hush stands very still for a long time. Then Hush pulls a ring of keys out of a coat pocket.
hush: The hold. The crates. Everything.
hush: Go. Break every lantern on that ship.
> And you do. Sterling smashes crates like he's angry at them personally. Kai juggles lanterns into the sea. Penny takes a LOT of photos.
> In the hold, one crate sits apart. Inside, a single Arbur, shaking. Hush opens it.
> The Arbur jumps into Hush's arms so hard they both fall over in the snow.
hush: ...Hi. Hi. I'm sorry. I'm so sorry. I'm here.
@left penny happy
penny(happy): ...I'm not putting that in the paper. Some things are just for us.
@leave left
hush: Coach Vex is at Magma Summit. He built something inside the volcano. The lanterns are just the beginning.
hush: I'm done with Eclipse. But I'll help you finish this. Me and Ember.
player(happy): Ember?
hush: The Arbur. That was always its name. I'd... forgotten.
`,
        lose: `
@right hush
hush: Go home, farm child. Please. Before he makes me do something worse.
`,
      },
      lines: {
        start: ["...Begin."],
        scoreYou: ["...Again. Always again."],
        scoreThem: ["Efficient. That's all."],
        leadYou: ["Stop. Making this. Hard."],
        comeback: ["Why won't you just LOSE?"],
        ultThem: ["Eclipse protocol..."],
        mpYou: ["!...Ember. I'm sorry."],
      },
    },

    // ------------------------------------------------------------------ 9
    {
      id: "olga", coach: "olga", name: "Northstar Deckhands", logo: "shield", color: "#3a5a8a",
      summary: "First mate of the icebreaker Northstar. Nobody boards without her say-so.",
      team: { ranks: ["B", "A"], tags: ["ice", "rock", "water"], copies: 1, need: { receiver: 2, setter: 1, spiker: 2 } },
      ult: "fortress",
      scenes: {
        pre: `
@bg icebreaker
> The Northstar. A huge red icebreaker, the only ship the League trusts in Frostwater Bay. Its Captain is the Frostwater Champion.
@right olga
olga: HALT. State your business.
player(determined): I'm here to challenge the Captain.
olga: Ha! Everyone wants to challenge the Captain. Nobody gets past Bosun Olga.
olga: Thirty years on this deck. I've played volleyball in storms. In blizzards. Once, on an iceberg. Sideways.
player(surprised): Sideways?
olga: The iceberg was sideways. Not me. Don't be ridiculous.
olga: Deckhands! To your stations!
`,
        win: `
@bg icebreaker
@right olga
olga: Hmph. You play like a sailor. That's a compliment. Take it before I change my mind.
olga: The Captain's on the bridge. She's... in a mood today.
player: What kind of mood?
olga: She heard who your coach is. Who TRAINED you, I mean. An old farmer, from Sunny Shores.
olga: She's been staring out the window all morning. Go on up. Mind the stairs. They're icy. Everything's icy.
`,
        lose: `
@right olga
olga: Overboard! Figuratively. Try again, landlubber.
`,
      },
      lines: {
        start: ["All hands! Stations!"],
        scoreYou: ["Man the... the... other thing!"],
        scoreThem: ["Shipshape!"],
        leadYou: ["Choppy waters."],
        blockThem: ["Like hitting a hull!"],
        mpYou: ["Abandon... no. NEVER abandon ship!"],
      },
    },

    // ------------------------------------------------------------------ 10  CHAMPION
    {
      id: "wren", coach: "wren", name: "Northstar Crew", logo: "snowflake", color: "#2a8ad0", court: "ice",
      summary: "The Champion. A ship's captain with a very familiar grumpy face.",
      champion: true,
      team: { ranks: ["A", "B"], tags: ["ice", "water", "rock"], signature: ["cryolith", "aquivern"], need: { setter: 1, spiker: 2 } },
      ult: "fortress",
      scenes: {
        pre: `
@bg icebreaker
> The bridge of the Northstar. A woman in a captain's coat stands at the window, looking out at the ice.
@right wren
wren: So. You're the one.
player: Captain? I'm here to challenge you for the Frost Badge.
wren(neutral): I know why you're here. Everyone in the bay knows. The kid who breaks lanterns.
wren: Your coach. The old farmer in Sunny Shores. What's his name?
player: Gus. Gus Holloway.
wren(sad): ...Augustus.
> She turns around. She has the same eyebrows as Gus. The exact same grumpy eyebrows.
player(surprised): Wait. Your name tag says... Captain Wren HOLLOWAY.
wren(sad): He's my big brother. I haven't spoken to him in forty years.
wren(determined): And I'm not going to talk about why. Not yet. First, show me what he taught you.
wren(determined): Northstar Crew! Battle stations!
`,
        win: `
@bg icebreaker
@right wren sad
wren(sad): Hah. He taught you well. He always was the better coach. Don't tell him I said that.
wren: The Frost Badge. It's yours.
@flash
> You got the Frost Badge!
@music heartfelt
wren(sad): You want to know about Vex. I can see it on your face. Augustus never told you, did he?
player: Only that they knew each other. A long time ago.
wren(sad): They were best friends. Augustus, Vex, and me. The Frostwater Three. We were going to win the Grand Cup together.
wren(sad): Vex had a little Star called Lumen. Tiny thing. Glowed like a candle. He loved it more than anything.
wren(sad): We made the final. And we lost. Badly. And Lumen... Lumen was heartbroken. It ran out onto the ice, crying. Into a blizzard.
wren(sad): We searched for three days. We never found it.
player(sad): ...
wren(sad): Vex blamed the feelings. If Lumen hadn't been so sad, it wouldn't have run. If Stars couldn't feel, they couldn't get hurt.
wren(sad): And Augustus blamed himself. He was the one who said "let's play the final anyway, even in the storm." He never went near the Grand Cup again. Just little beach matches, back home. Stopped talking to me. Stopped talking to most people.
wren(determined): Vex took the wrong lesson from that day. Augustus took the wrong lesson too. Different wrong lessons. Both wrong.
wren(determined): You're the first one to get it right. You don't stop Stars from feeling. You stand next to them while they feel it.
`,
        lose: `
@right wren determined
wren(determined): Not yet. Come back when you're ready. The ice isn't going anywhere.
`,
        after: `
@bg harbor
> Later, on the frozen dock. Everyone is there: Sterling, Prickles, Kai, Penny, Hush and Ember. Even Marlo, still fishing.
> A little old propeller plane bumps down onto the ice. The door opens.
@left gus grumpy
gus(grumpy): Kid. Penny called me. Said you were taking on Eclipse ships now. ARE YOU TRYING TO GIVE ME A HEART ATTACK?
player(happy): Gus!
@right wren sad
wren(sad): ...Augustus.
gus(surprised): ...
gus(sad): Wren.
> Nobody says anything for a long time. The wind blows snow across the ice.
wren(sad): You got old.
gus(sad): You got older.
wren(happy): ...Hah.
gus(happy): Hmph.
> And then they're hugging. Gus Holloway, grumpiest man in Sunny Shores, hugging his little sister on the ice. Penny does not take a photo. She just smiles.
@music cheerful
gus(determined): The kid told you, then. About Vex. About the Grand Cup.
wren(determined): Magma Summit. Inside the volcano. That's where he'll be.
gus(determined): Then that's where we're going. All of us.
gus(proud): Forty years I've been hiding on that farm, kid. I'm done hiding. Let's finish this. Together.
@card Chapter 4 Complete | Next: Magma Summit
`,
      },
      lines: {
        start: ["(determined) Battle stations."],
        scoreYou: ["(surprised) Augustus's trick. I'd know it anywhere."],
        scoreThem: ["(neutral) Steady as she goes."],
        leadYou: ["(sad) You play just like he used to."],
        leadThem: ["(determined) Hold the line, crew."],
        comeback: ["(surprised) Hah! He never gave up either."],
        ultThem: ["(determined) Full steam ahead!"],
        ultYou: ["(happy) Oh, that's good. That's very good."],
        blockThem: ["(neutral) Solid ice."],
        mpThem: ["!(determined) One more point. For the Frostwater Three."],
        mpYou: ["!(sad) Whatever happens, kid... tell him I said hello."],
      },
    },
  ],
};
