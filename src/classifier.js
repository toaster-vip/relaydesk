// RelayDesk deterministic lead classifier: language (EN/FR), urgency, intent.
// Zero-cost, explainable rules — no external AI API call per lead. Every
// decision returns the matched signals so the owner can see *why* a lead was
// triaged the way it was. The architecture leaves a slot for an AI classifier
// later; rules stay as the offline fallback.
const FR_WORDS = ['bonjour','merci','je','vous','nous','pour','avec','besoin','devis','prix','rendez-vous','demain','aujourd','semaine','travaux','réparation','fuite','toit','cuisine','salle de bain','disponible','appelez','téléphone','adresse','soumission','estimation','problème','cassé','ne fonctionne','chauffage','nettoyage','peinture'];
const EN_WORDS = ['hello','hi','thanks','please','need','quote','price','appointment','tomorrow','today','week','repair','leak','roof','kitchen','bathroom','available','call','phone','estimate','broken','not working','asap','cleaning','furnace','heater'];
const URGENT = ['urgent','asap','emergency','urgence','immédiat','right away','today',"aujourd'hui",'leak','fuite','no heat','pas de chauffage','flood','inondation','stopped','right now','ce matin'];
const QUOTE = ['quote','devis','soumission','estimate','estimation','price','prix','cost','combien','how much','gratuit'];

function matched(list, t) {
  return list.filter(w => t.includes(w));
}

export function classify(text = '') {
  const t = ' ' + text.toLowerCase() + ' ';
  const frHits = matched(FR_WORDS, t);
  const enHits = matched(EN_WORDS, t);
  const urgentHits = matched(URGENT, t);
  const quoteHits = matched(QUOTE, t);
  const accentBonus = /[àâéèêëîïôûùç]/.test(t) ? 2 : 0;
  const frScore = frHits.length + accentBonus;
  const enScore = enHits.length;
  const language = frScore > enScore ? 'fr' : 'en';
  const urgency = urgentHits.length ? 'high' : (quoteHits.length ? 'medium' : 'low');
  const intent = quoteHits.length ? 'quote' : (urgency === 'high' ? 'emergency' : 'inquiry');
  // Quotes commit the business to a price, so a human approves those.
  // Urgent callbacks and plain inquiries can go out on the drafted template.
  const needsApproval = intent === 'quote';
  const signals = [
    ...frHits.map(w => `fr:${w}`),
    ...enHits.map(w => `en:${w}`),
    ...(accentBonus ? ['fr:accents'] : []),
    ...urgentHits.map(w => `urgent:${w}`),
    ...quoteHits.map(w => `quote:${w}`),
  ];
  return { language, urgency, intent, needsApproval, frScore, enScore, signals };
}

export function draftReply(lead, c) {
  const name = lead.name?.split(' ')[0] || '';
  if (c.language === 'fr') {
    return c.urgency === 'high'
      ? `Bonjour ${name}, merci de nous avoir contactés. Nous avons bien reçu votre demande urgente et un membre de notre équipe vous rappellera dans l'heure. Pouvez-vous confirmer votre numéro et votre adresse?`
      : `Bonjour ${name}, merci pour votre message. Nous pouvons vous préparer une estimation sans frais. Quel moment vous convient cette semaine pour en discuter?`;
  }
  return c.urgency === 'high'
    ? `Hi ${name}, thanks for reaching out. We got your urgent request and someone from our team will call you back within the hour. Could you confirm your phone number and address?`
    : `Hi ${name}, thanks for your message. We can put together a free estimate for you. What time works this week for a quick call?`;
}
