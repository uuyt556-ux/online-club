/* ============================================================
   FOXY (3D Online Club) v1.0.1 — 한국어(KO) · English(EN)
   t(key, vars) · setLocale · toggleLocale · applyI18n
   ============================================================ */

export const STR = {
  ko: {
    'brand.name': 'FOXY',
    'brand.sub': '3D ONLINE CLUB',
    'brand.tagline': '네온 불빛으로 초대하는 3D 온라인 클럽',
    'splash.sub': '클럽 문을 여는 중',
    'splash.tip': '잠시만 기다려 주세요 — 네온 불빛이 당신을 맞이합니다',
    'splash.brand': '원철프로그램연구소',

    'hud.vibe': '바이브',
    'hud.todayDance': '오늘 춤',
    'hud.vibeTitle': '누적 바이브 포인트',
    'hud.todayDanceTitle': '오늘 춘 횟수',
    'hud.soundOn': 'BGM 끄기',
    'hud.soundOff': 'BGM 켜기',
    'hud.nextTrack': '다음 트랙',
    'hud.deco': '아바타 꾸미기',
    'hud.chat': '채팅',
    'hud.profile': '내 정보 · 설정',
    'hud.trackNow': '지금 트랙: {name}',

    'actions.label': '캐릭터 행동',
    'actions.dance1': '스텝 댄스',
    'actions.dance2': '점프 바이브',
    'actions.dance3': '웨이브',
    'actions.toast': '건배하기',
    'actions.champagne': '샴페인 3,000원',
    'actions.shoutout': 'DJ 샤라웃',
    'actions.vip': 'VIP 테이블',

    'prompt.sit': '🪑 소파 앉기',
    'prompt.stand': '🚶 일어서기',
    'prompt.bar': '🥂 칵테일 바 — 샴페인 주문',
    'prompt.dj': '📢 DJ 샤라웃 신청 · 3,000원',
    'prompt.vip': '👑 VIP 테이블 · 후원',
    'prompt.photo': '📸 포토존에서 인증샷 찍기',
    'prompt.billiards': '🎱 당구 치기',
    'prompt.dart': '🎯 다트 던지기',

    'toast.welcome': '🦊 FOXY에 오신 것을 환영합니다',
    'toast.firstHint': '레드카펫을 따라 클럽 안으로 들어가 보세요 · 다가가면 안내가 나타납니다',
    'toast.dance1': '💃 스텝 댄스! · 바이브 +{n}',
    'toast.dance2': '🙌 점프 바이브! · 바이브 +{n}',
    'toast.dance3': '🪩 웨이브! · 바이브 +{n}',
    'toast.danceToday': '오늘 춤 {n}회',
    'toast.toast': '🥂 건배! · 바이브 +{n}',
    'toast.sit': '🪑 소파에 앉았습니다 — 이동하면 일어납니다',
    'toast.stand': '일어났습니다',
    'toast.billiards': '🎱 당구 브레이크샷! · 바이브 +{n}',
    'toast.dartHit': '🎯 {label} +{score}점! · 바이브 +{n}',
    'toast.dartMiss': '🎯 앗, 빗나갔어요! (0점)',
    'toast.dartDone': '🎯 다트 3발 합계 {total}점! · 바이브 +{n}',
    'dart.bull': '불스아이',
    'dart.outerbull': '불스 아우터',
    'dart.triple': '트리플 {s}',
    'dart.double': '더블 {s}',
    'dart.single': '싱글 {s}',
    'dart.miss': '빗나감',
    'toast.photo': '📸 찰칵! 포토존 인증샷 완료 · 바이브 +{n}',
    'toast.champagne': '🥂 {name}님의 샴페인이 쏟아집니다! · 바이브 +{n}',
    'toast.shoutout': '📢 {name}님의 DJ 샤라웃이 무대 전광판에 떴습니다! · 바이브 +{n}',
    'toast.vip': '👑 {name}님, {type} {amount} 완료! · 바이브 +{n}',
    'toast.saved': '저장되었습니다',
    'toast.reset': '내 기록을 초기화했습니다',
    'toast.motionCancel': '모션을 멈췄습니다',
    'toast.track': '🎵 트랙 전환 — {name}',
    'toast.soundOn': '🔊 BGM을 켰습니다',
    'toast.soundOff': '🔇 BGM을 껐습니다',
    'toast.payDone': '결제가 완료되었습니다',
    'toast.payCancelled': '결제를 취소했습니다',
    'toast.chatSent': '메시지를 보냈습니다',
    'toast.champagneNeedName': '샴페인에 새길 닉네임을 적어 주세요',
    'toast.shoutoutNeedName': '전광판에 띄울 닉네임을 적어 주세요',
    'toast.shoutoutNeedMsg': '신청곡이나 메시지를 적어 주세요',
    'toast.vipBadAmount': '1,000원 이상 1,000,000원 이하로 입력해 주세요',
    'toast.vipNeedName': '이름을 적어 주세요',
    'toast.playOnly': '앱(Google Play) 버전에서 인앱결제로 이용할 수 있습니다',
    'toast.vipWelcome': '👑 VIP 라운지가 열렸습니다 — 소파에 앉아 최고의 밤을 즐겨 보세요',

    'pay.title': '결제 확인',
    'pay.item': '상품',
    'pay.price': '결제 금액',
    'pay.testNote': '테스트 버전에서는 실제 결제가 이루어지지 않습니다. 결제 버튼을 누르면 체험용으로 완료됩니다.',
    'pay.pay': '{price} 결제하기',
    'pay.cancel': '취소',
    'pay.processing': '결제 처리 중...',
    'pay.playNote': 'Google Play 인앱결제로 진행됩니다.',

    'deco.title': '🎨 아바타 꾸미기',
    'deco.lead': '헤어 · 헤어색 · 의상 · 재킷 · 액세서리를 골라 나만의 클러버로 꾸며 보세요. 변경 사항은 바로 캐릭터에 반영됩니다.',
    'deco.done': '꾸미기 완료',
    'deco.tabHair': '헤어',
    'deco.tabHairColor': '헤어색',
    'deco.tabOutfit': '의상',
    'deco.tabJacket': '재킷',
    'deco.tabAccessory': '액세서리',
    'deco.hair.short': '시크한 숏컷',
    'deco.hair.long': '긴 생머리',
    'deco.hair.bob': '트렌디 보브',
    'deco.hair.bun': '업스타일 번',
    'deco.hair.wave': '무대 웨이브',
    'deco.hc.black': '흑발',
    'deco.hc.brown': '밤갈색',
    'deco.hc.auburn': '적갈색',
    'deco.hc.blonde': '금발',
    'deco.hc.silver': '은발',
    'deco.hc.pink': '네온 핑크',
    'deco.hc.cyan': '네온 스카이',
    'deco.of.pink': '핫 핑크',
    'deco.of.blue': '일렉트릭 블루',
    'deco.of.lime': '라임',
    'deco.of.gold': '골드',
    'deco.of.black': '미드나잇 블랙',
    'deco.of.white': '화이트',
    'deco.of.purple': '바이올렛',
    'deco.jk.none': '없음',
    'deco.jk.pink': '핑크 네온 재킷',
    'deco.jk.cyan': '시안 네온 재킷',
    'deco.jk.gold': '골드 재킷',
    'deco.jk.black': '블랙 레더 재킷',
    'deco.acc.none': '없음',
    'deco.acc.shades': '네온 선글라스',
    'deco.acc.headset': '네온 헤드셋',
    'deco.acc.glowstick': '야광봉',
    'deco.acc.visor': 'LED 바이저',
    'deco.acc.crown': 'VIP 왕관',

    'champagne.title': '🥂 샴페인 · 칵테일 쏘기',
    'champagne.lead': '닉네임과 한마디를 적어 주세요. 결제하면 플로어 전체에 불꽃·네온 샴페인이 쏟아지고, 무대 대형 LED와 응원 전광판에 닉네임이 빛납니다.',
    'champagne.name': '닉네임',
    'champagne.namePh': '예) 클럽의밤',
    'champagne.msg': '한마디 (선택)',
    'champagne.msgPh': '예) 오늘 밤 다 같이 신나게 놀자!',
    'champagne.btn': '🥂 샴페인 쏘기 · 3,000원',
    'champagne.btnPlay': '🥂 샴페인 쏘기 · 3,000원 (Google Play 결제)',
    'champagne.listTitle': '내가 쏜 샴페인',
    'champagne.empty': '아직 쏜 샴페인이 없습니다. 첫 샴페인을 터뜨려 보세요!',
    'champagne.note': '🥂 플로어 전체 불꽃·네온 샤워 + 전광판 표시 · 바이브 +25 · 웹에서는 테스트로 체험할 수 있어요',

    'shoutout.title': '📢 DJ 샤라웃 · 신청곡 전광판',
    'shoutout.lead': 'DJ에게 전하고 싶은 말이나 신청곡을 적어 주세요. 무대 대형 LED 전광판에 내 닉네임과 메시지가 10초 동안 빛납니다.',
    'shoutout.name': '닉네임',
    'shoutout.namePh': '예) 비트마스터',
    'shoutout.msg': '메시지 · 신청곡',
    'shoutout.msgPh': '예) 다음 곡은 신나는 하우스로 틀어 주세요!',
    'shoutout.btn': '📢 DJ 샤라웃 보내기 · 3,000원',
    'shoutout.btnPlay': '📢 DJ 샤라웃 보내기 · 3,000원 (Google Play 결제)',
    'shoutout.listTitle': '내가 보낸 DJ 샤라웃',
    'shoutout.empty': '아직 보낸 샤라웃이 없습니다. DJ에게 첫 메시지를 띄워 보세요!',
    'shoutout.note': '📢 무대 LED에 내 닉네임과 메시지가 10초간 표시 · 바이브 +20 · 웹에서는 테스트로 체험할 수 있어요',

    'vip.title': '👑 VIP 테이블 · 후원 박스',
    'vip.lead': 'VIP 라운지 입장과 후원을 보내 보세요. 골든 스포트라이트와 컨페티가 쏟아지고, 응원 전광판에 이름이 등재됩니다.',
    'vip.typeVip': 'VIP 테이블',
    'vip.typeSupport': '후원 박스',
    'vip.typeLabel': '종류',
    'vip.amountLabel': '금액',
    'vip.customPh': '직접 입력 (1,000 ~ 1,000,000원)',
    'vip.name': '이름 · 닉네임',
    'vip.namePh': '예) 클럽의밤',
    'vip.wish': '응원 메시지 (선택)',
    'vip.wishPh': '예) 우리 팀 오늘 밤 최고!',
    'vip.total': '보낼 금액',
    'vip.btn': '{type} 보내기 · {amount}',
    'vip.listTitle': '내 VIP · 후원 내역',
    'vip.empty': '아직 VIP · 후원 내역이 없습니다.',
    'vip.note': '👑 VIP 라운지 골든 스포트라이트 + 전광판 등재 · 바이브 +30 · 웹에서는 테스트로 체험할 수 있어요',
    'vip.playHint': 'Google Play 앱에서는 아래 금액 버튼(1,000원~700,000원) 중에서 선택해 주세요.',

    'chat.title': '실시간 채팅',
    'chat.lead': '지금 이 클럽에 함께한 클러버들과 이야기를 나눠 보세요.',
    'chat.placeholder': '메시지 보내기... (최대 80자)',
    'chat.send': '보내기',
    'chat.empty': '아직 나눈 이야기가 없습니다. 먼저 인사를 건네 보세요 👋',
    'chat.me': '나',
    'chat.systemWelcome': '🦊 FOXY에 오신 것을 환영합니다',
    'chat.note': '이 기기의 다른 탭·창과도 실시간으로 연결됩니다',
    'chat.bot1': '이 비트 미쳤다 🔥',
    'chat.bot2': '미러볼 각도 진짜 예술이다 🪩',
    'chat.bot3': '오늘 플로어 분위기 최고예요!',
    'chat.bot4': '다 같이 점프 바이브 가실 분 🙌',
    'chat.bot5': '칵테일 바 신메뉴 맛있어요 🍸',
    'chat.bot6': 'VIP 소파 자리 잡았어요 👑',
    'chat.bot7': 'DJ님 다음 곡 기대된다 🎧',
    'chat.bot8': '포토존에서 인증샷 찍고 왔어요 📸',
    'chat.botChampagne': '🥂 우와 {name}님 샴페인 쐈다!! 다 같이 건배!',
    'chat.botShoutout': '📢 {name}님 샤라웃 떴다!! DJ님 확인해 주세요!',
    'chat.botVip': '👑 {name}님 VIP 등장!! 멋지다!',

    'settings.title': '내 정보 · 설정',
    'settings.lead': '클럽에서 부를 닉네임과 아바타를 정할 수 있습니다.',
    'settings.name': '닉네임',
    'settings.namePh': '예) 클럽의밤',
    'settings.dice': '닉네임 추천',
    'settings.decoBtn': '🎨 아바타 꾸미기',
    'settings.stats': '바이브 {b} · 오늘 춤 {d}회 · 샴페인 {c}회 · DJ 샤라웃 {s}회 · VIP·후원 {v}건',
    'settings.volume': 'BGM 음량',
    'settings.save': '저장하고 닫기',
    'settings.reset': '내 기록 초기화',
    'settings.resetConfirm': '바이브 · 춤 · 샴페인 · 샤라웃 · VIP · 채팅 기록을 모두 지울까요?',
    'settings.note': 'FOXY는 원철프로그램연구소가 만든 3D 온라인 클럽입니다. 모든 기록은 이 기기에 저장됩니다.',

    'npc.dj': 'DJ 루나',
    'label.me': '나',
    'common.close': '닫기',
    'common.won': '원'
  },

  en: {
    'brand.name': 'FOXY',
    'brand.sub': '3D ONLINE CLUB',
    'brand.tagline': 'A neon-lit 3D online club',
    'splash.sub': 'Opening the club',
    'splash.tip': 'One moment — the neon lights are welcoming you',
    'splash.brand': 'Woncheol Program Lab',

    'hud.vibe': 'Vibe',
    'hud.todayDance': 'Danced today',
    'hud.vibeTitle': 'Total vibe points',
    'hud.todayDanceTitle': 'Dances today',
    'hud.soundOn': 'BGM off',
    'hud.soundOff': 'BGM on',
    'hud.nextTrack': 'Next track',
    'hud.deco': 'Customize avatar',
    'hud.chat': 'Chat',
    'hud.profile': 'Profile · Settings',
    'hud.trackNow': 'Now playing: {name}',

    'actions.label': 'Character actions',
    'actions.dance1': 'Step Dance',
    'actions.dance2': 'Jump Vibe',
    'actions.dance3': 'Wave',
    'actions.toast': 'Cheers!',
    'actions.champagne': 'Champagne ₩3,000',
    'actions.shoutout': 'DJ Shoutout',
    'actions.vip': 'VIP Table',

    'prompt.sit': '🪑 Sit on the sofa',
    'prompt.stand': '🚶 Stand up',
    'prompt.bar': '🥂 Cocktail bar — order champagne',
    'prompt.dj': '📢 Send a DJ shoutout · ₩3,000',
    'prompt.vip': '👑 VIP table · Support',
    'prompt.photo': '📸 Take a photo at the photo zone',
    'prompt.billiards': '🎱 Play billiards',
    'prompt.dart': '🎯 Throw darts',

    'toast.welcome': '🦊 Welcome to FOXY',
    'toast.firstHint': 'Follow the red carpet into the club · prompts appear when you are close',
    'toast.dance1': '💃 Step dance! · Vibe +{n}',
    'toast.dance2': '🙌 Jump vibe! · Vibe +{n}',
    'toast.dance3': '🪩 Wave! · Vibe +{n}',
    'toast.danceToday': '{n} dances today',
    'toast.toast': '🥂 Cheers! · Vibe +{n}',
    'toast.sit': '🪑 Seated on the sofa — move to stand up',
    'toast.stand': 'You stood up',
    'toast.billiards': '🎱 Billiards break shot! · Vibe +{n}',
    'toast.dartHit': '🎯 {label} +{score}! · Vibe +{n}',
    'toast.dartMiss': '🎯 Missed! (0)',
    'toast.dartDone': '🎯 3 darts total {total}! · Vibe +{n}',
    'dart.bull': 'Bullseye',
    'dart.outerbull': 'Outer bull',
    'dart.triple': 'Triple {s}',
    'dart.double': 'Double {s}',
    'dart.single': 'Single {s}',
    'dart.miss': 'Miss',
    'toast.photo': '📸 Click! Photo zone shot done · Vibe +{n}',
    'toast.champagne': '🥂 {name}’s champagne is pouring! · Vibe +{n}',
    'toast.shoutout': '📢 {name}’s DJ shoutout is on the stage screen! · Vibe +{n}',
    'toast.vip': '👑 {name}, {type} {amount} complete! · Vibe +{n}',
    'toast.saved': 'Saved',
    'toast.reset': 'Your records were reset',
    'toast.motionCancel': 'Motion cancelled',
    'toast.track': '🎵 Now playing — {name}',
    'toast.soundOn': '🔊 BGM on',
    'toast.soundOff': '🔇 BGM off',
    'toast.payDone': 'Payment complete',
    'toast.payCancelled': 'Payment cancelled',
    'toast.chatSent': 'Message sent',
    'toast.champagneNeedName': 'Please write a nickname for the champagne',
    'toast.shoutoutNeedName': 'Please write a nickname for the screen',
    'toast.shoutoutNeedMsg': 'Please write a song request or message',
    'toast.vipBadAmount': 'Please enter between ₩1,000 and ₩1,000,000',
    'toast.vipNeedName': 'Please write your name',
    'toast.playOnly': 'Available via in-app purchase in the Google Play app',
    'toast.vipWelcome': '👑 The VIP lounge is open — sit on a sofa and enjoy the night',

    'pay.title': 'Confirm payment',
    'pay.item': 'Item',
    'pay.price': 'Amount',
    'pay.testNote': 'This is a test version — no real payment is made. Pressing Pay completes it as a demo.',
    'pay.pay': 'Pay {price}',
    'pay.cancel': 'Cancel',
    'pay.processing': 'Processing payment...',
    'pay.playNote': 'This will be processed by Google Play in-app billing.',

    'deco.title': '🎨 Customize Avatar',
    'deco.lead': 'Choose hair, hair color, outfit, jacket and accessory to make your own clubber. Changes apply to your character right away.',
    'deco.done': 'Done',
    'deco.tabHair': 'Hair',
    'deco.tabHairColor': 'Hair color',
    'deco.tabOutfit': 'Outfit',
    'deco.tabJacket': 'Jacket',
    'deco.tabAccessory': 'Accessory',
    'deco.hair.short': 'Chic short cut',
    'deco.hair.long': 'Long straight hair',
    'deco.hair.bob': 'Trendy bob',
    'deco.hair.bun': 'Updo bun',
    'deco.hair.wave': 'Stage waves',
    'deco.hc.black': 'Black',
    'deco.hc.brown': 'Chestnut',
    'deco.hc.auburn': 'Auburn',
    'deco.hc.blonde': 'Blonde',
    'deco.hc.silver': 'Silver',
    'deco.hc.pink': 'Neon pink',
    'deco.hc.cyan': 'Neon sky',
    'deco.of.pink': 'Hot pink',
    'deco.of.blue': 'Electric blue',
    'deco.of.lime': 'Lime',
    'deco.of.gold': 'Gold',
    'deco.of.black': 'Midnight black',
    'deco.of.white': 'White',
    'deco.of.purple': 'Violet',
    'deco.jk.none': 'None',
    'deco.jk.pink': 'Pink neon jacket',
    'deco.jk.cyan': 'Cyan neon jacket',
    'deco.jk.gold': 'Gold jacket',
    'deco.jk.black': 'Black leather jacket',
    'deco.acc.none': 'None',
    'deco.acc.shades': 'Neon sunglasses',
    'deco.acc.headset': 'Neon headset',
    'deco.acc.glowstick': 'Glow stick',
    'deco.acc.visor': 'LED visor',
    'deco.acc.crown': 'VIP crown',

    'champagne.title': '🥂 Champagne · Cocktail Blast',
    'champagne.lead': 'Write a nickname and a short message. On purchase, fireworks and a neon champagne shower fill the whole floor, and your name shines on the stage LED and cheer board.',
    'champagne.name': 'Nickname',
    'champagne.namePh': 'e.g. ClubNight',
    'champagne.msg': 'Short message (optional)',
    'champagne.msgPh': 'e.g. Let’s party all night together!',
    'champagne.btn': '🥂 Send champagne · ₩3,000',
    'champagne.btnPlay': '🥂 Send champagne · ₩3,000 (Google Play)',
    'champagne.listTitle': 'My champagnes',
    'champagne.empty': 'No champagne yet. Pop your first bottle!',
    'champagne.note': '🥂 Floor-wide fireworks · neon shower · cheer board · Vibe +25 · Web is a test experience',

    'shoutout.title': '📢 DJ Shoutout · Song Request',
    'shoutout.lead': 'Write a message or song request for the DJ. Your nickname and message will shine on the big stage LED for 10 seconds.',
    'shoutout.name': 'Nickname',
    'shoutout.namePh': 'e.g. BeatMaster',
    'shoutout.msg': 'Message · Song request',
    'shoutout.msgPh': 'e.g. Please play an uplifting house track next!',
    'shoutout.btn': '📢 Send DJ shoutout · ₩3,000',
    'shoutout.btnPlay': '📢 Send DJ shoutout · ₩3,000 (Google Play)',
    'shoutout.listTitle': 'My DJ shoutouts',
    'shoutout.empty': 'No shoutouts yet. Send the first message to the DJ!',
    'shoutout.note': '📢 Shown on the stage LED for 10 seconds · Vibe +20 · Web is a test experience',

    'vip.title': '👑 VIP Table · Support Box',
    'vip.lead': 'Enter the VIP lounge and send support. Golden spotlights and confetti pour down, and your name is listed on the cheer board.',
    'vip.typeVip': 'VIP Table',
    'vip.typeSupport': 'Support Box',
    'vip.typeLabel': 'Type',
    'vip.amountLabel': 'Amount',
    'vip.customPh': 'Enter amount (₩1,000 ~ ₩1,000,000)',
    'vip.name': 'Name · Nickname',
    'vip.namePh': 'e.g. ClubNight',
    'vip.wish': 'Cheer message (optional)',
    'vip.wishPh': 'e.g. Our team is the best tonight!',
    'vip.total': 'Amount to send',
    'vip.btn': 'Send {type} · {amount}',
    'vip.listTitle': 'My VIP · Support history',
    'vip.empty': 'No VIP or support history yet.',
    'vip.note': '👑 VIP lounge golden spotlight + cheer board listing · Vibe +30 · Web is a test experience',
    'vip.playHint': 'In the Google Play app, choose one of the amount buttons below (₩1,000~₩700,000).',

    'chat.title': 'Live Chat',
    'chat.lead': 'Talk with the clubbers in this club right now.',
    'chat.placeholder': 'Write a message... (max 80 chars)',
    'chat.send': 'Send',
    'chat.empty': 'No messages yet. Say hello first 👋',
    'chat.me': 'Me',
    'chat.systemWelcome': '🦊 Welcome to FOXY',
    'chat.note': 'Also connects live with other tabs and windows on this device',
    'chat.bot1': 'This beat is insane 🔥',
    'chat.bot2': 'That mirror ball angle is pure art 🪩',
    'chat.bot3': 'The floor vibe is amazing tonight!',
    'chat.bot4': 'Who is up for a jump vibe together 🙌',
    'chat.bot5': 'The new cocktail is delicious 🍸',
    'chat.bot6': 'I got a VIP sofa seat 👑',
    'chat.bot7': 'Can’t wait for the next track, DJ 🎧',
    'chat.bot8': 'Just took a photo at the photo zone 📸',
    'chat.botChampagne': '🥂 Wow {name} popped champagne!! Cheers everyone!',
    'chat.botShoutout': '📢 {name}’s shoutout is up!! DJ check it out!',
    'chat.botVip': '👑 {name} just went VIP!! Legendary!',

    'settings.title': 'Profile · Settings',
    'settings.lead': 'Set the nickname and avatar to use in the club.',
    'settings.name': 'Nickname',
    'settings.namePh': 'e.g. ClubNight',
    'settings.dice': 'Suggest nickname',
    'settings.decoBtn': '🎨 Customize avatar',
    'settings.stats': 'Vibe {b} · Dances today {d} · Champagne {c} · Shoutouts {s} · VIP·Support {v}',
    'settings.volume': 'BGM volume',
    'settings.save': 'Save and close',
    'settings.reset': 'Reset my records',
    'settings.resetConfirm': 'Delete all vibe, dance, champagne, shoutout, VIP and chat records?',
    'settings.note': 'FOXY is a 3D online club by Woncheol Program Lab. All records are stored on this device.',

    'npc.dj': 'DJ Luna',
    'label.me': 'Me',
    'common.close': 'Close',
    'common.won': 'KRW'
  }
};

let locale = 'ko';
const listeners = new Set();

export function getLocale() { return locale; }

export function detectLocale() {
  try {
    const saved = localStorage.getItem('onlineClub.lang');
    if (saved === 'ko' || saved === 'en') { locale = saved; return locale; }
  } catch (e) {}
  const nav = (navigator.language || 'ko').toLowerCase();
  locale = nav.startsWith('ko') ? 'ko' : 'en';
  return locale;
}

export function setLocale(l) {
  locale = l === 'en' ? 'en' : 'ko';
  try { localStorage.setItem('onlineClub.lang', locale); } catch (e) {}
  document.documentElement.lang = locale;
  applyI18n();
  listeners.forEach((fn) => { try { fn(locale); } catch (e) {} });
}

export function toggleLocale() { setLocale(locale === 'ko' ? 'en' : 'ko'); return locale; }

export function onLocaleChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function t(key, vars) {
  let s = (STR[locale] && STR[locale][key]) ?? STR.ko[key] ?? key;
  if (vars) {
    for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  }
  return s;
}

export function applyI18n(root) {
  const scope = root || document;
  scope.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.getAttribute('data-i18n');
    const v = t(k);
    if (v !== k) el.textContent = v;
  });
  scope.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const k = el.getAttribute('data-i18n-html');
    const v = t(k);
    if (v !== k) el.innerHTML = v;
  });
  scope.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    const k = el.getAttribute('data-i18n-ph');
    const v = t(k);
    if (v !== k) el.setAttribute('placeholder', v);
  });
  scope.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const k = el.getAttribute('data-i18n-aria');
    const v = t(k);
    if (v !== k) el.setAttribute('aria-label', v);
  });
  scope.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const k = el.getAttribute('data-i18n-title');
    const v = t(k);
    if (v !== k) el.setAttribute('title', v);
  });
  /* 언어 토글 버튼의 KO/EN 강조 */
  document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
    btn.querySelectorAll('.lang-opt').forEach((opt, i) => {
      const on = (i === 0 && locale === 'ko') || (i === 1 && locale === 'en');
      opt.classList.toggle('is-on', on);
    });
    btn.setAttribute('aria-label', locale === 'ko' ? 'Switch to English' : '한국어로 전환');
  });
}
