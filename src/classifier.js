// RelayDesk deterministic lead classifier: language (EN/FR), urgency, intent.
// Zero-cost, explainable rules — no external AI API. Architecture leaves an AI slot.
const FR_WORDS = ['bonjour','merci','je','vous','nous','pour','avec','besoin','devis','prix','rendez-vous','urgent','demain','aujourd','semaine','travaux','réparation','fuite','toit','cuisine','salle de bain','disponible','appelez','téléphone','adresse','soumission','estimation','problème','cassé','ne fonctionne'];
const EN_WORDS = ['hello','hi','thanks','please','need','quote','price','appointment','urgent','tomorrow','today','week','repair','leak','roof','kitchen','bathroom','available','call','phone','estimate','broken','not working','asap'];
const URGENT = ['urgent','asap','emergency','urgence','immédiat','right away','today','aujourd\'hui','leak','fuite','no heat','pas de chauffage','flood','inondation'];
const QUOTE = ['quote','devis','soumission','estimate','estimation','price','prix','cost','combien','how much'];

export function classify(text=''){
  const t = ' '+text.toLowerCase()+' ';
  const frScore = FR_WORDS.filter(w=>t.includes(w)).length + (/[àâéèêëîïôûùç]/.test(t)?2:0);
  const enScore = EN_WORDS.filter(w=>t.includes(w)).length;
  const language = frScore>enScore ? 'fr' : 'en';
  const urgency = URGENT.some(w=>t.includes(w)) ? 'high' : (QUOTE.some(w=>t.includes(w)) ? 'medium' : 'low');
  const intent = QUOTE.some(w=>t.includes(w)) ? 'quote' : (urgency==='high' ? 'emergency' : 'inquiry');
  const needsApproval = intent==='quote';
  return {language, urgency, intent, needsApproval, frScore, enScore};
}

export function draftReply(lead, c){
  const name = lead.name?.split(' ')[0] || '';
  if(c.language==='fr'){
    return c.urgency==='high'
      ? `Bonjour ${name}, merci de nous avoir contactés. Nous avons bien reçu votre demande urgente et un membre de notre équipe vous rappellera dans l'heure. Pouvez-vous confirmer votre numéro et votre adresse?`
      : `Bonjour ${name}, merci pour votre message. Nous pouvons vous préparer une estimation sans frais. Quel moment vous convient cette semaine pour en discuter?`;
  }
  return c.urgency==='high'
    ? `Hi ${name}, thanks for reaching out. We got your urgent request and someone from our team will call you back within the hour. Could you confirm your phone number and address?`
    : `Hi ${name}, thanks for your message. We can put together a free estimate for you. What time works this week for a quick call?`;
}
