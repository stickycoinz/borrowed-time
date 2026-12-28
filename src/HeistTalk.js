// Living Ship. Pure dialogue decisions. Empty effect means a conversational answer only.
export const phase = r => r.icebergHit || r.clockSec >= 150 ? 2 : r.clockSec >= 90 ? 1 : 0;
export const cover = role => ['guard','officer'].includes(role) ? 'Officer' :
  ['steward','waiter','cook','purser','crew','staff'].includes(role) ? 'Steward' : 'Guest';
const ONES = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];
// 14 -> 'fourteen', 42 -> 'forty-two', for spoken clues.
export function numberWord(n) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
}
// Once the strongbox is open or the key is gone, that is what people talk about, by phase: before the shudder,
// after it, and once the boats are loading. [what they say, what you ask, what they answer]
const news={
 empty:[
 [['Somebody has emptied a strongbox at Reception. Did you see who?','No. Is the purser looking for him?','Every steward aboard is watching for him. Where can a thief go in the middle of the ocean?'],
  ['They say Ashworth’s diamonds have vanished. Is your own cabin locked?','It is. Who told you that?','A steward. He asked me not to repeat it, so naturally I’ve told everyone.'],
  ['The purser has gone as white as his ledger. Have you heard about the strongbox?','Only a rumour. What was in it?','Diamonds, they say. Lady Ashworth has taken to her bed.'],
  ['Have they caught that thief yet? I shan’t enjoy my supper until they do.','Not that I’ve heard. What does he look like?','That’s the dreadful part. Like any of us, they say. Well dressed.']],
 [['First that shudder, now a robbery at Reception. What sort of crossing is this?','What was the shudder?','A steward says we’ve thrown a propeller blade. He didn’t look worried.'],
  ['Did you feel that? The engines have stopped. And there’s a thief aboard!','They’ll start again. Who was robbed?','Lord Ashworth. The box at Reception was standing open.'],
  ['There’s ice on the forward deck, and Ashworth’s diamonds are gone. Which is worse?','Ice? Where did you hear that?','Some young men were playing football with it. It’s only a little ice.']],
 [['They’ve emptied the strongbox. Are the stairs still clear?','I’m trying to get out too. Which stairs?','ROUTE'],
  ['A steward told me to leave everything. Is it as bad as that?','It is. Go up now.','Then I’ll fetch my wife. Thank you. Go on, don’t wait for me.'],
  ['The thief can keep the diamonds. Have you seen a lifebelt?','On top of your wardrobe. Which way are you going up?','ROUTE'],
  ['The carpet’s wet at the end of the passage. Nobody will tell me why!','She’s taking on water. Where are they sending people?','ROUTE']]
 ],
 key:[
 [['Ashworth’s lost his key. Did you see him go by?','No. Where was he headed?','Back to Reception on D Deck. He wanted to check his strongbox.'],
  ['Lord Ashworth is turning out his pockets in the saloon. Has he lost something?','I couldn’t say. What did he tell you?','A brass key. He swears he had it at dinner.']],
 [['Ashworth’s lost his key. He thinks he dropped it when the ship shook.','Perhaps he did. Where is he now?','On his way to Reception on D Deck, to check his strongbox.'],
  ['Did you feel that jolt? Poor Ashworth is on his knees looking for a key.','What does it open?','His strongbox at Reception. He has talked of nothing else all evening.']],
 [['Ashworth won’t go up without his key. Did you see him go by?','No. Where was he headed?','Back to Reception on D Deck. The fool will drown for a strongbox.'],
  ['They’re calling us to the boats and Ashworth is hunting for a key!','Leave him. Which way are you going?','ROUTE']]
 ]
};
const HURRY=['The boats are leaving! ','They’re loading the boats! ','We’ve struck ice! '];
// On Boat Deck once the boats are loading.
const queue=[
 ['They’re only taking women. My husband is standing over there and won’t look at me.','He’ll find another boat. Are you next?','Two more ahead of me. It’s such a long way down to the water.'],
 ['It’s warmer inside. Surely she can’t sink? She’s bigger than the boat they want me in!','Get in the boat. Where are they loading?','Starboard side, 1 and 2. The officer says there’s room yet.'],
 ['I’ve told my wife I’ll be along on the next one. Tell me there is a next one.','There’s time yet. What does the officer say?','That it’s women first. But I saw a man hand him an envelope, and that man has a seat.'],
 ['Listen. The band is still playing. Doesn’t that mean we’re all right?','Get to a boat. Where are they loading?','Just there, starboard side. They’re half empty and nobody wants to go first.']
];
const officerAtBoats=['Women and children first. Stand back from the rail, please.','And what would a seat cost a man?','Keep your voice down. Come to the side of the boat, and have it in your hand.'];

// Each phase pairs the speaker’s immediate concern with a reply in the same context.
const scenes={
 ash:[
 ['I’m Lord Ashworth. Settle a wager for me. Which did you notice first, my tie or the clasp I wore at dinner?',
 'The clasp. May I see it again?', 'Too late. My wife made me lock it in Reception. See this brass key? She trusts me with that much.'],
 ['Ashworth. I’m looking for a steward. That jolt sent my wife’s jewel case sliding off the table. Have you seen it?',
 'I’ll look. Was there anything in it?', 'Only velvet, thank heaven. Her diamonds are in the Reception strongbox. I kept the key.'],
 ['I’m Ashworth. My wife’s gone up to the boats. Have I time to go back for her diamonds?',
 'She’ll want you alive. Leave them.', 'You’re right. Let the sea have the Reception box. I’ve still got the key in my coat.']
 ],
 host:[
 ['I’m giving the toast at this table. Our guest of honour vanished before I could raise my glass. Did you pass Lord Ashworth?',
 'I’ll look for him. How will I know him?', 'He keeps feeling for a brass key inside his coat. He’s just put his diamonds in the Reception box.'],
 ['I’m trying to settle my dinner bill. That shudder sent our host running. Did you see where Lord Ashworth went?',
 'Was he worried about something?', 'His diamonds. He locked them in Reception, then spent dinner checking his pocket for the key.'],
 ['I’m getting my dinner party out of this saloon. We’re one short. Can you help?',
 'Who’s missing?', 'Ashworth. He turned back for the Reception strongbox. He’s got the key in his coat.']
 ],
 witness:[
 ['I’m waiting here for my receipt. Did the man at the strongbox get served ahead of me?',
 'You were first. Did you catch his name?', 'Ashworth. I watched him lock his diamonds in Reception. He took the key himself.'],
 ['I came back for my pearls after that shudder. Is the queue for the strongbox moving?',
 'I’ll ask. Who was ahead of you?', 'Lord Ashworth. He kept the brass key to his box at Reception.'],
 ['I left my pearls in Reception. They’re clearing the gallery. Do I have time to get them?',
 'Forget the pearls. Who’s still at the desk?', 'Ashworth was the last man I saw there. He kept the key to his strongbox. Get upstairs!']
 ],
 traveller:[
 ['I’m waiting for my employer. He came this way with a velvet case. Have you seen him?',
 'Perhaps. What’s his name?', 'Lord Ashworth. He locked his diamonds in Reception. He won’t even let me carry the key.'],
 ['I’m looking for my employer. When the floor shook, he ran off clutching a brass key. Did he come through here?',
 'I can ask around. Who should I ask for?', 'Lord Ashworth. That key opens the strongbox at Reception on D Deck.'],
 ['I’m trying to get my employer up to the boats. Have you seen a gentleman shouting about his jewels?',
 'I’ll send him up. What’s his name?', 'Ashworth. He has the brass key for the Reception box. Don’t let him go back!']
 ],
 purse:[
 ['I’m minding my sister’s purse. Someone just lifted a wallet here. Would you stand on my blind side?',
 'Of course. How did they manage it?', 'One man asked the time. The other came up behind and slipped a hand into the gentleman’s coat.'],
 ['I came to find my sister. When the ship shook, someone took her purse. Did you see a man run past?',
 'No. How close did he get?', 'Right behind her. She never felt him reach into her pocket.'],
 ['I’m looking for my sister in this crush. Red purse, grey coat. Have you seen her?',
 'Where did you agree to meet?', 'The Grand Staircase on D Deck. I’ll try there. Please let me through!']
 ],
 crew:[
 ['I’m on coat duty here. A gentleman left a glove behind. Were you with the party that just passed?',
 'I can return it. Whose is it?', 'Lord Ashworth’s. He took the coat with his strongbox key and left the glove. Reception will know him.'],
 ['I’m on duty here. After that jolt three people asked for the same strongbox key. Are you with them?',
 'No. Who has it?', 'Lord Ashworth kept it. His diamonds are in the Reception strongbox on D Deck.'],
 ['I’m clearing this section. A passenger keeps turning back for a jewel case. Did he pass you?',
 'I’ll send him up. Who am I looking for?', 'Lord Ashworth. He has the key to the Reception strongbox. Tell him to leave it!']
 ],
 watch:[
 ['I’m on watch here. A passenger just lost his wallet. Is yours still in your pocket?',
 'It is. How did the thief get close?', 'He came up from behind. A hand in a pocket looks like a friendly pat in this crowd.'],
 ['I’m keeping this route clear. Since that jolt, everyone wants their valuables. Are you bound for Reception?',
 'Yes. What’s holding everyone up?', 'A man called Ashworth. He insists on keeping the key to his strongbox on D Deck.'],
 ['I’m directing passengers to the boats. Leave your bags. Can you make the stairs?',
 'I can. Which staircase?', 'Up the Grand Staircase to Boat Deck. The boats are on the starboard side. Go!']
 ]
};

// More to say on a calm evening. Each fits the replies its scene already has below.
const early={
 ash:[
 ['I’m Lord Ashworth. My wife says the clasp was too much for dinner. Be honest. Was it?','Not at all. Where is it now?','Locked in Reception, and she’s glad of it. I keep the brass key, so I still get the last word.'],
 ['Ashworth. You have an honest face. Would you trust a ship’s purser with your wife’s diamonds?','Did you?','They’re in the Reception strongbox. But the only key is the one in my coat.']],
 host:[
 ['I’ve kept a chair for Lord Ashworth and the soup is going cold. Is he still out in the gallery?','I’ll look. What’s keeping him?','He will keep checking his coat for that brass key. His diamonds are in the Reception box and he can’t sit still.'],
 ['Somebody at this table owes me a story. Lord Ashworth promised one about his diamonds. Have you met him?','Not yet. What’s the story?','He won them at cards, he says. Now they’re in the Reception strongbox and the key never leaves his coat.']],
 witness:[
 ['The clerk has sent me to the back of the queue. Was that gentleman with the strongbox before me?','I think so. Who was he?','Ashworth. He locked his diamonds in Reception, tried the lid twice and put the key in his coat.'],
 ['I’ve a ring to leave at the desk. Are those strongboxes really safe?','Safe enough. Who else uses them?','Lord Ashworth. I stood right behind him while he locked his diamonds away. He kept the key himself.']],
 traveller:[
 ['I’ve been valet to that man nine years, and he still won’t hand me the velvet case. Have you seen him?','Who is he?','Lord Ashworth. The diamonds went into the Reception strongbox, and the key went into his own coat.'],
 ['My employer wants the velvet case polished, and now there’s no case to polish. Did he take it to the desk?','He may have. What’s his name?','Lord Ashworth. If his diamonds are in the Reception strongbox, he’ll have the key on him. He always does.']],
 purse:[
 ['Hold your coat shut. My sister’s bracelet went not ten minutes ago, and nobody saw a thing.','How was it done?','He waited until she turned to look at something. He was behind her the whole time.'],
 ['I was told this was the best company afloat. So who took my sister’s purse?','Where was she standing?','In the thick of the crowd, looking the other way. Nobody noticed until he had gone.']],
 crew:[
 ['Is this your glove? It was in the sleeve of a coat I handed back ten minutes ago.','Not mine. Whose coat was it?','Lord Ashworth’s. He was in a hurry for it. The key to his Reception strongbox was in the pocket.'],
 ['I’ve a glove here and no hand to put in it. Did a gentleman pass you pulling his coat on?','One might have. Who was he?','Lord Ashworth. He left the glove but not the coat. He has his Reception key in it.']],
 watch:[
 ['Mind your pockets tonight. There’s a light-fingered gentleman aboard. Have you lost anything?','Not yet. How does he work?','From behind, and never while he’s being watched. Stand in company and you’re safe enough.'],
 ['I’ve had two complaints and no description. Did you see anybody standing too close?','Everyone is standing close. How close?','Near enough to reach a coat. Then he walks off. He never runs. That’s how he gets away with it.']]
};

export function dialogue({target,room,ash,run:r,role,canPay}) {
 const stage=phase(r), mask=cover(role), where=room?.name||'Passage';
 const duty=cover(target.role), guest=mask==='Guest', officer=mask==='Officer';
 const scene=ash?'ash':target.name===(r.tale?.lady||'Lady Evelyn')?'witness':target.name===(r.tale?.gent||'Mr. Sterling')?'purse':duty==='Officer'?'watch':duty==='Steward'?'crew':
  Number(target.id)%3===1?'purse':room?.id==='D.saloon'?'host':room?.id==='D.hall'?'witness':'traveller';
 const address=officer?'Officer! ':guest?(stage===2?'Please! ':'Excuse me. '):'Steward! ';
 const options=[];
 function say(line,reply,tag,effect='',cost=0){options.push({line,reply,tag,effect,cost,ok:effect!=='caught'})}
 const finish=opening=>({opening:address+opening,stage,mask,where,scene,options});
 const urgent=stage===2, pick=(list,salt=0)=>list[(Number(target.id)*7+salt+(r.tale?.k||0))%list.length];
 const route=room?.id?.startsWith('Boat.')?'Lifeboats 1 and 2, just there on the starboard side. Hurry!':'Take the Grand Staircase up to Boat Deck. '+(urgent?'Hurry!':'The lifeboats are on the starboard side.');
 if(urgent&&!ash&&room?.id?.startsWith('Boat.')){
   const [line,ask,reply]=duty==='Officer'?officerAtBoats:pick(queue);
   say(ask,reply,'Ask');
   say('I’m escorting passengers. Who’s next?',guest?'Where’s your uniform? I’ll speak to the officer myself.':'The ladies by the rail. Bless you.','Bluff',guest?'caught':'');
   say('I’ll go first. Out of my way!',duty==='Officer'?'You’ll stand back, or you’ll stay behind.':'We’re all trying to get out. Stop pushing!','Press','caught');
   return {...finish(''),opening:(guest||duty==='Officer'?'':address)+line};
 }
 if(r.safeCracked||r.hasAshworthKey){
   const empty=r.safeCracked;
   if(ash){
     const item=empty?'diamonds':'key';
     say(empty?'No. When did you last see them?':'I’ll look. Where did you last use it?',empty?'I locked them in Reception myself. My wife will never forgive me.':'At the Reception strongbox. I’m going back to check it.','Ask');
     say(officer?'I’ll send the watch. Which desk?':'I’m with the watch. Which desk?',officer?'Reception, Officer. Tell them it’s Lord Ashworth.':'You’re no officer. I’ll find a real one.','Authority',officer?'':'caught');
     say(empty?'Were the two hundred dollars gone too?':'The one for the Reception strongbox?',empty?'I never mentioned the cash. Watch!':'How do you know what it opens? Watch!','Use knowledge','caught');
     return finish((urgent?pick(HURRY):'')+'I’m Ashworth. My '+item+' '+(empty?'are gone! Did you see who opened the box?':'is missing. Did you see it fall?'));
   }
   const [open,ask,reply]=pick(news[empty?'empty':'key'][stage]);
   say(ask,reply==='ROUTE'?route:reply,'Ask');
   say(officer?'I’ll take charge. Where’s the crowd?':'I’m with the watch. Where’s the crowd?',officer?'At Reception. They’re all asking about the box.':'You’re no officer. I’ll find a real one.','Authority',officer?'':'caught');
   say(empty?'Was it the diamond clasp?':'Was it the brass key to the Reception box?','Yes. If the watch asks, I never saw you.','Use knowledge');
   return finish((urgent?pick(HURRY,3):'')+open);
 }
 // Before the shudder everyone has three stories, and tells a different one from voyage to voyage.
 const [opening,question,answer]=stage===0?pick([scenes[scene][0],...early[scene]]):scenes[scene][stage];
 const keyStory=scene!=='purse'&&(scene!=='watch'||stage===1);
 const knows=r.leadTriggered||r.knowsPartialCombo;
 const witness=scene==='witness';
 const first=numberWord(r.combo[0]);
 const dial='Ashworth locked his diamonds in Reception. I saw him turn to '+first+' first. He pocketed the key.';
 const reserved=scene==='crew'&&guest&&!knows&&!urgent;
 say(question,reserved?'I can’t give out a passenger’s name. Ask at Reception.':answer,
   urgent?'Help':'Ask',reserved?'':keyStory?'key':'');
 if(keyStory){
   const request={
    ash:['Was the clasp checked in for safekeeping?','Did you check the jewels in before the jolt?','Where did you leave the diamonds?'],
    host:['Has he checked his coat or any valuables?','Did he go to check on his valuables?','Who went back for valuables?'],
    witness:['What did he put in the box?','Who last used the strongbox?','Who else left valuables there?'],
    traveller:['Did he check the case in?','What does his key open?','Where did he leave his jewels?'],
    crew:['Who collected that coat?','Who signed for that key?','Who turned back for the case?'],
    watch:['Any losses?','Who’s holding up the queue?','Which stairs?']
   }[scene][stage];
   const statement=(officer?(urgent?'Boat orders. ':'Bridge inquiry. '):urgent?'I’m clearing this deck. ':'The purser sent me. ')+request;
   const reply=ash?'My diamonds are in the Reception strongbox. The brass key stays in my coat.':
    'Lord Ashworth locked his diamonds in Reception. He kept the brass key in his coat.';
   const resist=guest?'In those clothes? Send a uniformed member of the crew.':scene==='crew'&&!officer&&!knows&&!urgent?'I work for the purser. He gave no such order.':'';
   const sawDial=witness&&!resist&&(officer||knows);
   say(statement,resist||(sawDial?dial:reply),'Bluff',resist?'caught':sawDial?'dial':'key');
   if(knows){
     if(ash) say(r.knowsPartialCombo?first[0].toUpperCase()+first.slice(1)+' was your first turn, wasn’t it?':'So the brass key never leaves your coat?', 'Who’s been watching me? I’ll have the watch search you.','Use knowledge','caught');
     else if(witness&&!r.knowsPartialCombo)say('Ashworth kept the key. Did you see him turn the dial?',dial,'Use knowledge','dial');
     else say('I heard Ashworth kept the key. Did you see where?', 'Yes. Inside his coat, on the left. He checks it every few minutes.','Use knowledge','key');
   }else if(witness&&canPay&&!urgent){
     say('Fifty dollars for a quiet word about that dial.',dial,'Bribe · $50','dial',50);
   }else if(ash){
     say(['How much would that clasp fetch in London?','I’ll take the case if I find it.','Tell me where they are. I’ll fetch them alone.'][stage],
       ['Pricing my jewellery already? How very forward.','You’ll bring it straight to me, or I’ll call the watch.','Trust a stranger with my wife’s diamonds? Stand aside!'][stage],'Press','caught');
   }else if(witness){
     say('Did you see which way he turned the dial?',guest&&!urgent?'Why are you asking about another passenger’s lock?':dial,'Press',guest&&!urgent?'caught':'dial');
   }else{
     const push={
       host:['Does your guest carry much cash?','Did he leave his wallet behind?','Did anyone leave a purse here?'],
       traveller:['What would you take for that case?','Could you get me that key?','I’ll take those jewels off his hands.'],
       crew:['I’ll take the glove. Was there money in his coat?','Give me the key. I’ll settle it.','Tell me where he left the case. I’ll take it.'],
       watch:['Where’s your wallet?','Who’s leaving the strongbox unattended?','Who’s watching the baggage?']
     }[scene][stage];
     say(push,urgent?'People are trying to get out and you’re after their belongings? Watch!':
       scene==='watch'?'It’s under guard. You’ve just given me a reason to remember your face.':'You sound more interested in his pockets than in helping. I’ll warn him.','Press','caught');
   }
 }else{
   say(urgent?'I’m escorting passengers. Which way out?':'I’m with the watch. Tell me what happened.',guest?'Where’s your uniform? I’ll speak to the watch myself.':urgent?route:'The thief came up behind his victim and slipped a hand into his pocket.','Bluff',guest?'caught':'');
   say(urgent?'I’ll go first. Out of my way!':'Let me hold your valuables for you.',urgent?'We’re all trying to get out. Stop pushing!':'And lose them to you? Keep your hands where I can see them.','Press','caught');
 }
 if(scene==='host'||scene==='crew')options.unshift(options.pop());
 return finish(opening);
}
