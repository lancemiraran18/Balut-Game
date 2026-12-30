// Makes the AI voice pack: one audio file per line in voice/, plus voice/voice.json for the game.
// From the game folder:  node tools/make-voice.mjs YOUR_GEMINI_KEY      (Node 18 or newer)
// Key: https://aistudio.google.com/apikey . Do not put it in the game files.
// Finished lines are skipped, so after a quota stop run it again later. Delete a file to redo that line.
// Your own recording saved as voice/<id>.mp3 wins; run this once (no key needed) to list it.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert';

// speaker (the id up to the first _) -> Gemini voice
const CAST = {
  nanay: 'Sulafat', isko: 'Puck', cust: 'Achird', tanod: 'Orus', engkanto: 'Algieba', multo: 'Enceladus', aswang: 'Algenib', rosa: 'Gacrux',
  radio: 'Fenrir', jenny: 'Aoede', boyet: 'Leda',  narr: 'Charon', suki: 'Leda', lola: 'Gacrux', tsuper: 'Orus', bata: 'Puck', mang: 'Iapetus', ale: 'Sulafat', lasing: 'Umbriel', diwata: 'Vindemiatrix', nuno: 'Rasalgethi', duwende: 'Zephyr', kapre: 'Charon', tikbalang: 'Alnilam', puti: 'Achernar', folk: 'Leda', wakas: 'Charon', balatkayo: 'Algieba',
};
const RADIO = 'old Filipino AM radio horror drama announcer, theatrical and urgent, suspense building to a warning';
// id: [how to act it, what to say]. Most heard first, so a quota stop still leaves the common lines done.
const LINES = {
  isko_kampana: ['anxious, hearing the dawn bells', 'Kampana na. Kailangan ko nang umuwi.'],
  isko_dahon: ['confused and uneasy', 'Bakit tuyong dahon ang mga barya ko?'],
  isko_umaga: ['tired and defeated', 'Inabot ako ng umaga.'],
  nanay_umuwi: ['tender and worried, a mother sending her child into the night, soft and pleading', 'Anak, <short pause> umuwi ka bago sumikat ang araw.'],
  isko_call: ["a balut vendor's street cry, loud and sing-song, the first word stretched long into the quiet night", 'Baluuut! <short pause> Penoy!'],
  cust_pabili: ['relaxed and friendly, calling over a street vendor', 'Pabili nga ng balut.'],
  cust_magkano: ['curious and warm, about to haggle', 'Magkano ang penoy mo, iho?'],
  cust_mainit: ['eager and hungry, smiling', "Isa nga, 'yung mainit pa."],
  cust_salamat: ['cheerful and grateful', 'Salamat, Isko!'],
  nanay_balut: ['warm, loving and unhurried, handing her son a fresh batch', 'Heto ang bagong balut, anak.'],
  radio_manananggal: [RADIO, 'Kapag humina ang tik-tik, nariyan na ang manananggal! Asin at bawang ang pantaboy!'],
  rosa_mata: ['a low, serious warning from a caring neighbor, slow and a little afraid', 'Gabi na, Isko. Dito lang ako sa pinto buong gabi. <short pause> Kapag nakita mo ako sa iba, tingnan mo ang mata.'],
  cust_sungit: ['offended and indignant, scolding', '<pff> Ang sungit mo naman!'],
  isko_ubos: ['polite and apologetic, a bit tired', 'Ubos na po.'],
  isko_wala: ['disappointed, muttering to himself', '<sigh> Wala na akong balut.'],
  isko_takot: ['badly shaken, a terrified trembling whisper', '<gasp> Diyos ko...'],
  tanod_bukas: ['sheepish but cocky, sweet-talking his way out of paying', '<chuckle> Bukas na ang bayad, ha?'],
  engkanto_mabait: ['graceful, otherworldly and pleased, slow and smooth', 'Mabait kang bata.'],
  multo_salamat: ['faint, hollow, sorrowful whisper, fading away', 'Salamat...'],
  aswang_sariwa: ['low guttural hungry growl, savoring every word, terrifying', '<growl> Mas gusto ko ang sariwa.'],
  aswang_susunod: ['slow and sinister, disappointed but patient, a threat', 'Sige... <short pause> sa susunod. <hiss>'],
  engkanto_bastos: ['cold, insulted anger that grows, quiet menace', 'Binabastos mo ba ako?'],
  multo_gutom: ['starving and weak, a drawn-out ghostly moan', '<moan> Gutom na gutom ako...'],
  nanay_nangyari: ['panicked and close to tears, voice shaking, fussing over her hurt child', "<gasp> Anak! Ano'ng nangyari sa 'yo?"],
  rosa_halika: ['overly sweet and inviting, with something unsettling underneath', 'Isko! Ikaw pala. Halika, may ibibigay ako sa nanay mo.'],
  isko_sapat: ['overjoyed and emotional, full of hope, voice catching', "Sapat na 'to sa gamot ni Nanay."],
  isko_layo: ['out of breath, hugely relieved', '<pant> Nakalayo rin...'],
  isko_tabi: ['hushed and respectful, careful not to offend anything unseen', 'Tabi-tabi po.'],
  isko_tabako: ['uneasy, sniffing the air, half whispering', 'Amoy tabako...'],
  kapre_magalang: ["a giant's booming slow rumble, pleased and amused", 'Magalang na bata. <short pause> Ano ang tinda mo?'],
  kapre_salamat: ['generous, deep and satisfied', '<laughter> Heto ang bayad, may sobra pa.'],
  kapre_busog: ['lazy, heavy, contented rumble', 'Busog pa ako, iho.'],
  kapre_bastos: ['thunderous rage, bellowing', '<growl> Walang galang!'],
  isko_asin: ['fierce shout, scared but fighting back', 'Tamaan ka ng asin!'],
  isko_bawang: ['surprised, then triumphant', 'Ayaw niya ng bawang!'],
  nuno_babala: ['grumpy and creaky, muttering a slow warning', '<groan> Hoy... may nakatira rito.'],
  duwende_nakaw: ['mischievous, giggling, taunting in a high sing-song', '<cackle> Hihihi! Akin na ang itlog mo!'],
  diwata_bati: ['serene, gentle and ethereal, unhurried', 'Magandang gabi, <short pause> binata.'],
  diwata_basbas: ['warm, solemn and radiant, giving a blessing', 'Tapat ka sa iyong tinda. <short pause> Tanggapin mo ang basbas ko.'],
  diwata_malamig: ['disappointed and stern but calm', '<sigh> Nagbenta ka ng malamig na itlog. Wala kang basbas sa akin.'],
  isko_ligaw: ['confused, dread slowly creeping in', 'Parang nadaanan ko na ito...'],
  isko_baligtad: ['quick, determined whisper to himself', 'Binaligtad ko ang damit ko.'],
  isko_ayos: ['calmer now, matter of fact', 'Inayos ko ang damit ko.'],
  isko_tikbalang: ['sudden fright turning into amazed awe', '<gasp> Tikbalang! <short pause> Ang gintong buhok niya...'],
  isko_buhok_1: ['quietly thrilled, counting under his breath', 'Isa na.'],
  isko_buhok_2: ['excited, almost there', 'Dalawa na.'],
  tikbalang_sunod: ['proud and wild, giving in with reluctant respect', '<snort> Sa iyo na ako, bata.'],
  isko_iyak: ['worried and hushed, straining to listen', 'May umiiyak na sanggol...?'],
  isko_kawawa: ['soft, heartfelt pity', 'Kawawa naman...'],
  puti_pakiusap: ['soft, sorrowful and faraway, pleading', 'Pwede mo ba akong ihatid sa kabila ng tulay?'],
  puti_mauna: ['faint and grateful, with an eerie calm', 'Salamat. <short pause> Mauna ka.'],
  puti_sige: ['quiet, lonely resignation', '<sigh> Sige... maghihintay ako.'],
  puti_tawag: ['a haunting whisper from right behind, full of longing', '<whispers> Isko... nakalimutan mo na ba ako?'],
  puti_paalam: ['tearful, relieved gratitude, fading into the dark', 'Salamat... <short pause> hindi ka lumingon.'],
  isko_ilaw: ['dreamy and entranced, drifting toward something beautiful', 'May ilaw... <short pause> parang inaaya ako.'],
  isko_lunod: ['gasping for air after nearly drowning', '<cough> <heavy breath> Muntik na akong malunod...'],
  radio_tikbalang: [RADIO, 'Paikot-ikot ka ba sa kawayanan? Baligtarin mo ang damit mo! Tikbalang iyan!'],
  radio_buhok: [RADIO, 'Bunutin mo ang tatlong gintong buhok niya, at pasasakayin ka niya!'],
  radio_kapre: [RADIO, 'Amoy tabako sa akasya? Magsabi muna ng tabi-tabi po bago magbenta. Galante ang kapre sa magalang!'],
  radio_punso: [RADIO, 'May punso sa daan? Magsabi ng tabi-tabi po, kundi lalamig ang itlog mo!'],
  radio_diwata: [RADIO, 'May diwata sa talon. Binabasbasan niya ang tapat. Huwag ibenta ang malamig na itlog na parang mainit!'],
  radio_tiyanak: [RADIO, 'May umiiyak na sanggol sa talahib? Huwag mong pupulutin! Tiyanak iyan!'],
  radio_puti: [RADIO, 'May babaeng nakaputi sa tulay? Kung ihahatid mo siya, huwag na huwag kang lilingon!'],
  radio_santelmo: [RADIO, 'May bolang apoy na nag-aaya sa tabing-ilog? Huwag mong sundan! Santelmo iyan, lulunurin ka!'],
  radio_aswang: [RADIO, 'Ang aswang ay puwedeng magmukhang kapitbahay mo! Tingnan mo ang mata: kung baligtad ka, lumayo ka!'],
  nanay_una: ['a mother reading her old diary, soft and haunted', 'Noong dalaga pa ako, may matandang nagbigay sa akin ng isang itlog.'],
  nanay_dasal: ['a mother reading her old diary, soft and haunted', 'Nagdasal ako sa kapilya, pero hindi ako makapasok kapag gabi.'],
  nanay_aso: ['a mother reading her old diary, soft and haunted', 'Gabi-gabi, hindi ako mapakali kapag tumatahimik ang mga aso.'],
  nanay_takot: ['a mother reading her old diary, soft and haunted', 'Sa ilalim ng balete ko itinago ang takot ko.'],
  nanay_bilin: ['a mother reading her old diary, soft and haunted', 'Anak, kung may itlog na mabigat sa basket, huwag mong ibebenta.'],
  narr_gabi: ['slow cinematic storyteller, hushed and ominous', 'Barangay Malihim. Tuwing hatinggabi, may naglalako ng balut.'],
  narr_isko: ['slow cinematic storyteller, hushed and ominous', 'Kailangan ni Isko ng pera para sa gamot ng kanyang ina.'],
  suki_salamat: ['cheerful regular customer', 'Ang bilis mo! Heto ang bayad, may tip pa.'],
  suki_utos: ['cheerful regular customer', 'Isko, hatiran mo naman ako ng balut!'],
  isko_bente: ['polite young balut vendor naming his price', 'Bente po.'],
  isko_singko: ['polite young balut vendor naming his price', 'Beinte singko po.'],
  isko_trenta: ['polite young balut vendor naming his price', 'Trenta y singko po.'],
  lola_bili: ['sweet frail grandmother', 'Apo, may balut ka pa ba?'],
  tsuper_bili: ['loud friendly jeepney driver', 'Boss, isa ngang pampalakas! Biyahe pa ako.'],
  bata_bili: ['small shy child', 'Kuya, pabili po ng penoy.'],
  mang_bili: ['tired farmer', 'Galing pa ako sa bukid, gutom na gutom.'],
  ale_bili: ['warm market woman', 'Iho, iuuwi ko sa mga anak ko.'],
  lasing_bili: ['slurred and drunk, friendly', 'Pare, balut nga. Pampawala ng lasing.'],
  cust_sige: ['natural Filipino neighbor haggling', 'Sige, isa nga.'],
  cust_mahal: ['natural Filipino neighbor haggling', 'Ang mahal naman! May tawad ba?'],
  cust_ayaw: ['natural Filipino neighbor haggling', 'Huwag na lang, iho.'],
  nanay_kain: ['natural Filipino acting that fits the line, horror story', "Kumain ka muna ng isa, anak."],
  isko_higop: ['natural Filipino acting that fits the line, horror story', "Sabaw muna."],
  isko_timpla: ['natural Filipino acting that fits the line, horror story', "Konting asin."],
  isko_kain: ['natural Filipino acting that fits the line, horror story', "Mainit pa."],
  isko_panalo: ['natural Filipino acting that fits the line, horror story', "Tapos na. Ligtas na ang Malihim."],
  isko_sarado: ['natural Filipino acting that fits the line, horror story', "Bakit hindi ako makapasok?"],
  diwata_tubig: ['natural Filipino acting that fits the line, horror story', "Tumingin ka sa tubig."],
  isko_paa: ['natural Filipino acting that fits the line, horror story', "Wala akong paa. Akin ang mga paang inasinan ko."],
  isko_sisiw: ['natural Filipino acting that fits the line, horror story', "Ang itlog na kinain ko... may itim na sisiw."],
  nanay_sumpa: ['natural Filipino acting that fits the line, horror story', "Ako ang manananggal. Hindi ako mamamatay hangga't walang tumatanggap. Itinago ko sa basket, para sa iba."],
  nanay_hindi: ['natural Filipino acting that fits the line, horror story', "Hindi para sa 'yo ang itlog na 'yon."],
  isko_lipad: ['natural Filipino acting that fits the line, horror story', "Tubig sa bukal, bago sumikat ang araw."],
  diwata_itlog: ['natural Filipino acting that fits the line, horror story', "Ilalagay ko ang sisiw sa bagong itlog. Ikaw ang bahala."],
  cust_takot: ['natural Filipino acting that fits the line, horror story', "Ay! Sa likod mo!"],
  nanay_sige: ['natural Filipino acting that fits the line, horror story', "Sige, anak. Magbenta ka na."],
  nanay_tingin: ['natural Filipino acting that fits the line, horror story', "Tingnan mo muna ang mukha bago ka magbenta."],
  tanod_utos: ['natural Filipino acting that fits the line, horror story', "Isko, patayin mo ang manananggal. Asinan mo ang ibabang katawan niya."],
  isko_mgapaa: ['natural Filipino acting that fits the line, horror story', "Mga paa..."],
  isko_tubig: ['natural Filipino acting that fits the line, horror story', "Nakuha ko na ang tubig."],
  jenny_bati: ['natural Filipino acting that fits the line', "Uy, Isko! Gabi na, bili ka muna."],
  jenny_aso: ['natural Filipino acting that fits the line', "Tatlong gabi nang walang tumatahol na aso. Kinikilabutan ako."],
  jenny_rosa: ['natural Filipino acting that fits the line', "Si Aling Rosa, hindi na lumalabas kapag araw. Nakakapagtaka."],
  jenny_nanay: ['natural Filipino acting that fits the line', "Ang nanay mo ang pinakamaganda noon sa Malihim. Tapos bigla siyang nagbago."],
  jenny_lolo: ['natural Filipino acting that fits the line', "Sabi ng lolo ko, ang sumpa raw ay naipapasa sa pagkain."],
  isko_tsinelas: ['natural Filipino acting that fits the line', "Tsinelas ni Boyet ito. Papunta sa sementeryo ang bakas."],
  isko_bakas: ['natural Filipino acting that fits the line', "Maliliit na yapak, hindi sa tao. Patungo sa balete."],
  boyet_takot: ['natural Filipino acting that fits the line', "Kuya Isko! Ayaw akong pauwiin ng mga maliliit na tao."],
  jenny_boyet: ['natural Filipino acting that fits the line', "Isko, tulungan mo ako! Hindi pa umuuwi ang anak kong si Boyet. Huli siyang nakita sa kapilya."],
  jenny_kulang: ['natural Filipino acting that fits the line', "Kulang ang pera mo, suki. Bawal utang dito."],
  jenny_bili: ['natural Filipino acting that fits the line', "Salamat, suki. Ingat ka sa daan."],
  boyet_uwi: ['natural Filipino acting that fits the line', "Salamat po, kuya. Uwi na po tayo."],
  jenny_salamat: ['natural Filipino acting that fits the line', "Boyet, anak ko! Salamat, Isko. Sa iyo na ang anting-anting ng lola niya."],
  jenny_paalam: ['natural Filipino acting that fits the line', "Balik ka, ha? Huwag kang magpapagabi."],
  narr_dalawa: ['natural Filipino acting that fits the line', "Ikalawang gabi. May bulung-bulungan na sa buong Malihim."],
  narr_tatlo: ['natural Filipino acting that fits the line', "Ikatlong gabi. Bilog ang buwan, at walang tumatahol na aso."],
  mang_hingi: ['worried neighbor asking a favor', 'Nawala ang kampana ng kalabaw ko sa palayan.'],
  mang_tapos: ['relieved and grateful', 'Salamat! Heto, para sa iyo.'],
  bata_hingi: ['worried neighbor asking a favor', 'Kuya, nahulog ang trumpo ko sa tulay!'],
  bata_tapos: ['relieved and grateful', 'Yehey! Ang trumpo ko!'],
  lola_hingi: ['worried neighbor asking a favor', 'Apo, ipagtirik mo ng kandila ang lolo mo.'],
  lola_tapos: ['relieved and grateful', 'Nakita ko siyang ngumiti. Salamat.'],
  folk_takot_0: ['terrified shout', 'Ay! Tikbalang!'],
  folk_takot_1: ['terrified shout', 'Susmaryosep!'],
  folk_takot_2: ['terrified shout', 'Huwag po! Huwag po!'],
  folk_takot_3: ['terrified shout', 'Takbo na!'],
  folk_astig_0: ['amazed and excited', 'Astig! Paano mo nagawa yan?'],
  folk_astig_1: ['amazed and excited', 'Tikbalang mo yan?!'],
  folk_astig_2: ['amazed and excited', 'Pasakay naman!'],
  folk_astig_3: ['amazed and excited', 'Idol na kita, Isko!'],
  isko_tulog: ['rested and calm', 'Nakapagpahinga rin.'],
  wakas_0: ['slow solemn storyteller', 'Buhay ka. Pero gabi-gabi, hati ka.'],
  wakas_1: ['slow solemn storyteller', 'Malaya ka na.'],
  wakas_2: ['slow solemn storyteller', 'Tapos na ang sumpa. Magpahinga ka na, Nanay.'],
  wakas: ['slow solemn storyteller', 'Wakas.'],
  isko_bunggo_aray: ['startled, sudden and a bit funny', 'Aray! Pader pala.'],
  isko_bunggo_itlog: ['startled, sudden and a bit funny', 'Dahan-dahan, baka mabasag ang itlog!'],
  isko_bunggo_dilim: ['startled, sudden and a bit funny', 'Ang dilim kasi.'],
  isko_bunggo_noo: ['startled, sudden and a bit funny', 'Bukol na naman ito.'],
  isko_bunggo_pasensya: ['embarrassed quick apology', 'Ay, pasensya na po!'],
  isko_bunggo_tabi: ['embarrassed quick apology', 'Makikiraan po.'],
  isko_bunggo_nabangga: ['embarrassed quick apology', 'Hindi ko po sinasadya.'],
  isko_tubig_lamig: ['surprised and shivering', 'Ang lamig ng tubig!'],
  isko_tubig_putik: ['surprised and shivering', 'Lubog ang tsinelas ko sa putik.'],
  isko_sagot_oo: ['polite young balut vendor', 'Ganoon po ba?'],
  isko_sagot_ingat: ['polite young balut vendor', 'Ingat po kayo sa daan.'],
  isko_sagot_mainit: ['polite young balut vendor', 'Bili na po habang mainit.'],
  lola_chat_0: ['sweet frail grandmother', 'Noong bata ako, piso lang ang balut.'],
  lola_chat_1: ['sweet frail grandmother', 'Huwag kang dadaan sa balete, apo.'],
  tsuper_chat_0: ['loud friendly jeepney driver', 'Matumal ang pasada ngayon.'],
  tsuper_chat_1: ['loud friendly jeepney driver', 'May sumakay sa akin, walang paa.'],
  bata_chat_0: ['small shy child', 'Kuya, totoo po ba ang duwende?'],
  bata_chat_1: ['small shy child', 'Gising pa po si Nanay, huwag kang maingay.'],
  mang_chat_0: ['tired farmer', 'May kumakaluskos sa palayan gabi-gabi.'],
  mang_chat_1: ['tired farmer', 'Sana umulan na.'],
  ale_chat_0: ['warm market woman', 'Tumaas na naman ang bigas.'],
  ale_chat_1: ['warm market woman', 'Kumusta ang nanay mo, iho?'],
  lasing_chat_0: ['slurred and drunk, friendly', 'Pare, dalawa ang buwan, o ako lang?'],
  lasing_chat_1: ['slurred and drunk, friendly', 'Hindi ako lasing, umiikot lang ang daan.'],
  tanod_chat_0: ['sheepish but cocky', 'Curfew na, pero sige, gutom ako.'],
  engkanto_chat_0: ['smooth, otherworldly', 'Ang bango ng gabi, hindi ba?'],
  multo_chat_0: ['faint hollow whisper', 'Anong taon na ba ngayon?'],
  aswang_chat_0: ['low, sinister and hungry', 'Mag-isa ka lang ba umuuwi?'],
  balatkayo_chat_0: ['friendly at first, then unsettling', 'Ang init ng katawan mo... este, ng balut mo.'],
  narr_liwayway: ['slow cinematic storyteller, hushed', 'Tumitilaok na ang manok...'],
  nanay_pahinga: ['warm, loving mother, soft', 'Anak, pahinga ka muna. Ako na ang magluluto.'],
  folk_pandesal: ['early-morning street vendor cry', 'Pandesal! Mainit na pandesal!'],
  nanay_nilaga: ['warm, loving mother, soft', 'Nilaga ko na ang mga balut mo.'],
  nanay_gising: ['warm, loving mother, soft', 'Isko, gising na. Gabi na.'],
  isko_tawad: ['polite young balut vendor giving in to a haggle', 'Sige po, bigay ko na.'],
};

const root = new URL('../', import.meta.url), out = new URL('voice/', root);

// self-check: the audio must say what the subtitles say
const game = readdirSync(new URL('js/', root)).map(f => readFileSync(new URL(`js/${f}`, root), 'utf8')).join();
for (const [id, [, text]] of Object.entries(LINES)) {
  const said = text.replace(/<[^>]+>\s*/g, '').trim();
  assert([`'${said}'`, `"${said}"`, `'Radyo: ${said}'`].some(q => game.includes(q)), `${id}: no longer matches the game text`);
  assert(CAST[id.split('_')[0]], `${id}: speaker missing in CAST`);
}
for (const [, id] of game.matchAll(/'([a-z]+_[a-z0-9_]+)'/g)) assert(id in LINES, `${id}: missing in LINES`);

const key = process.argv[2] ?? process.env.GEMINI_API_KEY;
const file = id => [`${id}.mp3`, `${id}.wav`].find(f => existsSync(new URL(f, out)));
const models = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']; // each has its own daily quota
const sleep = s => new Promise(r => setTimeout(r, s * 1000));

function wav(data) { // headerless 24 kHz mono 16-bit PCM gets a header
  if (data.subarray(0, 4).toString() === 'RIFF') return data;
  const h = Buffer.alloc(44);
  h.write('RIFF'); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

// audio bytes, '' if Gemini returned none for this line, null when no model has quota left
async function speak(voice, style, text) {
  let tries = 0;
  while (models.length) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${models[0]}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text, speechMetadata: { style } }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice } } },
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok) {
      const data = body.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData.data;
      return data ? wav(Buffer.from(data, 'base64')) : '';
    }
    const detail = JSON.stringify(body);
    const busy = res.status === 429 || res.status >= 500;
    if (res.status === 404 || /PerDay/.test(detail) || (busy && ++tries > 3)) {
      console.log(`${models.shift()} stopped: ${body.error?.message ?? res.status}`); tries = 0;
    } else if (busy) {
      const wait = Number(detail.match(/"retryDelay":"(\d+)/)?.[1] ?? 30) + 1;
      console.log(`rate limit, waiting ${wait} s`); await sleep(wait);
    } else throw new Error(`Gemini ${res.status}: ${body.error?.message}`);
  }
  return null;
}

mkdirSync(out, { recursive: true });
try {
  if (key) for (const [id, [style, text]] of Object.entries(LINES)) {
    if (file(id)) continue;
    const audio = await speak(CAST[id.split('_')[0]], style, text);
    if (audio === null) break;
    if (!audio) { console.log(`${id}: no audio returned, run again to retry`); continue; }
    writeFileSync(new URL(`${id}.wav`, out), audio); console.log(`${id} done`);
  }
} finally { // the hash in each address makes the game fetch a redone line again
  const list = {};
  for (const id in LINES) {
    const f = file(id);
    if (f) list[id] = `voice/${f}?v=${createHash('sha1').update(readFileSync(new URL(f, out))).digest('hex').slice(0, 8)}`;
  }
  const count = Object.keys(list).length;
  if (count) writeFileSync(new URL('voice.json', out), JSON.stringify(list, null, 1));
  console.log(`${count} of ${Object.keys(LINES).length} lines in the voice pack`);
  if (!key) console.log('To make the missing lines: node tools/make-voice.mjs YOUR_GEMINI_KEY');
}
