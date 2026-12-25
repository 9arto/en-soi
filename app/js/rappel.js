/* En soi — rappel du soir par le calendrier de l'iPhone (v0.14.0).
   L'appli ne peut pas envoyer de notification sans serveur : on crée un fichier .ics (un événement qui revient chaque jour,
   avec une alerte à l'heure dite) que l'iPhone ajoute à son Calendrier. Le titre ne parle pas du journal : il s'affiche sur l'écran verrouillé. */
window.App = window.App || {};
App.rappel = {
  HEURE: '21:00',
  /* Texte du fichier. heure = 'HH:MM', jour = 'AAAA-MM-JJ' (premier rappel). Heure « flottante » : 21 h reste 21 h en voyage. */
  ics(heure, jour, maintenant) {
    const h = /^([01]\d|2[0-3]):[0-5]\d$/.test(heure) ? heure : this.HEURE;
    const stamp = new Date(maintenant || Date.now()).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//En soi//Rappel//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', 'UID:rappel-du-soir@en-soi', 'DTSTAMP:' + stamp, 'DTSTART:' + jour.replace(/-/g, '') + 'T' + h.replace(':', '') + '00', 'DURATION:PT5M',
      'RRULE:FREQ=DAILY', 'SUMMARY:Un moment pour moi', 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Un moment pour moi', 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  },
  creer() {
    const el = document.getElementById('rapH'), a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([this.ics(el && el.value, App.ui.today())], { type: 'text/calendar;charset=utf-8' }));
    a.href = url; a.download = 'rappel-en-soi.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    App.ui.toast(App.voix.t('{Ouvre|Ouvrez} le fichier, puis « Ajouter ».'), 5000);
  }
};
App.actions['rappel.creer'] = () => App.rappel.creer();
