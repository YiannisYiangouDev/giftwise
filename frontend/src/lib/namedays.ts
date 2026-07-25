/**
 * Greek & International Name Day Database for GiftWise
 * Maps recipient names to celebration dates (month-day, e.g. "01-07" for 7 Jan).
 */

export interface NameDayEntry {
  name: string
  greekName: string
  date: string // "MM-DD"
  description: string
  isGreek?: boolean
  isInternational?: boolean
}

export const GREEK_NAMEDAYS: NameDayEntry[] = [
  // Greek & International Shared Celebrations
  { name: 'Yiannis', greekName: 'Ιωάννης / Ιωάννα', date: '01-07', description: 'St. John the Baptist (Αγίου Ιωάννου Προδρόμου)', isGreek: true, isInternational: true },
  { name: 'John', greekName: 'Ιωάννης', date: '01-07', description: 'St. John the Baptist (Αγίου Ιωάννου)', isGreek: true, isInternational: true },
  { name: 'Ioannis', greekName: 'Ιωάννης', date: '01-07', description: 'St. John the Baptist (Αγίου Ιωάννου)', isGreek: true, isInternational: true },
  { name: 'Vasilis', greekName: 'Βασίλειος / Βασιλική', date: '01-01', description: 'St. Basil (Αγίου Βασιλείου)', isGreek: true, isInternational: true },
  { name: 'Bill', greekName: 'Βασίλειος', date: '01-01', description: 'St. Basil (Αγίου Βασιλείου)', isGreek: true, isInternational: true },
  { name: 'Anthony', greekName: 'Αντώνιος / Αντωνία', date: '01-17', description: 'St. Anthony the Great (Αγίου Αντωνίου)', isGreek: true, isInternational: true },
  { name: 'Antonis', greekName: 'Αντώνιος', date: '01-17', description: 'St. Anthony the Great (Αγίου Αντωνίου)', isGreek: true, isInternational: true },
  { name: 'Athanasios', greekName: 'Αθανάσιος / Αθανασία', date: '01-18', description: 'St. Athanasius (Αγίου Αθανασίου)', isGreek: true, isInternational: true },
  { name: 'Thanasis', greekName: 'Αθανάσιος', date: '01-18', description: 'St. Athanasius (Αγίου Αθανασίου)', isGreek: true, isInternational: true },
  { name: 'Gregory', greekName: 'Γρηγόριος', date: '01-25', description: 'St. Gregory (Αγίου Γρηγορίου)', isGreek: true, isInternational: true },
  { name: 'Haralambos', greekName: 'Χαράλαμπος / Χαρά', date: '02-10', description: 'St. Haralambos (Αγίου Χαραλάμπους)', isGreek: true, isInternational: true },
  { name: 'Babis', greekName: 'Χαράλαμπος', date: '02-10', description: 'St. Haralambos (Αγίου Χαραλάμπους)', isGreek: true, isInternational: true },
  { name: 'George', greekName: 'Γεώργιος / Γεωργία', date: '04-23', description: 'St. George (Αγίου Γεωργίου)', isGreek: true, isInternational: true },
  { name: 'Yiorgos', greekName: 'Γεώργιος', date: '04-23', description: 'St. George (Αγίου Γεωργίου)', isGreek: true, isInternational: true },
  { name: 'Giorgos', greekName: 'Γεώργιος', date: '04-23', description: 'St. George (Αγίου Γεωργίου)', isGreek: true, isInternational: true },
  { name: 'Konstantinos', greekName: 'Κωνσταντίνος / Ελένη', date: '05-21', description: 'Sts. Constantine & Helen (Κωνσταντίνου & Ελένης)', isGreek: true, isInternational: true },
  { name: 'Kostas', greekName: 'Κωνσταντίνος', date: '05-21', description: 'Sts. Constantine & Helen (Κωνσταντίνου & Ελένης)', isGreek: true, isInternational: true },
  { name: 'Gus', greekName: 'Κωνσταντίνος', date: '05-21', description: 'Sts. Constantine & Helen (Κωνσταντίνου & Ελένης)', isGreek: true, isInternational: true },
  { name: 'Eleni', greekName: 'Ελένη', date: '05-21', description: 'Sts. Constantine & Helen (Κωνσταντίνου & Ελένης)', isGreek: true, isInternational: true },
  { name: 'Helen', greekName: 'Ελένη', date: '05-21', description: 'Sts. Constantine & Helen (Κωνσταντίνου & Ελένης)', isGreek: true, isInternational: true },
  { name: 'Elena', greekName: 'Ελένη', date: '05-21', description: 'Sts. Constantine & Helen (Κωνσταντίνου & Ελένης)', isGreek: true, isInternational: true },
  { name: 'Peter', greekName: 'Πέτρος / Παύλος', date: '06-29', description: 'Sts. Peter & Paul (Πέτρου & Παύλου)', isGreek: true, isInternational: true },
  { name: 'Petros', greekName: 'Πέτρος', date: '06-29', description: 'Sts. Peter & Paul (Πέτρου & Παύλου)', isGreek: true, isInternational: true },
  { name: 'Paul', greekName: 'Παύλος', date: '06-29', description: 'Sts. Peter & Paul (Πέτρου & Παύλου)', isGreek: true, isInternational: true },
  { name: 'Pavlos', greekName: 'Παύλος', date: '06-29', description: 'Sts. Peter & Paul (Πέτρου & Παύλου)', isGreek: true, isInternational: true },
  { name: 'Ilias', greekName: 'Ηλίας', date: '07-20', description: 'Prophet Elias (Προφήτη Ηλία)', isGreek: true, isInternational: true },
  { name: 'Elias', greekName: 'Ηλίας', date: '07-20', description: 'Prophet Elias (Προφήτη Ηλία)', isGreek: true, isInternational: true },
  { name: 'Christina', greekName: 'Χριστίνα', date: '07-24', description: 'St. Christina (Αγίας Χριστίνας)', isGreek: true, isInternational: true },
  { name: 'Paraskevi', greekName: 'Παρασκευή', date: '07-26', description: 'St. Paraskevi (Αγίας Παρασκευής)', isGreek: true, isInternational: false },
  { name: 'Voula', greekName: 'Παρασκευή', date: '07-26', description: 'St. Paraskevi (Αγίας Παρασκευής)', isGreek: true, isInternational: false },
  { name: 'Panteleimon', greekName: 'Παντελεήμων', date: '07-27', description: 'St. Panteleimon (Αγίου Παντελεήμονος)', isGreek: true, isInternational: false },
  { name: 'Maria', greekName: 'Μαρία / Παναγιώτης', date: '08-15', description: 'Dormition of the Virgin Mary (Κοίμηση της Θεοτόκου)', isGreek: true, isInternational: true },
  { name: 'Panagiotis', greekName: 'Παναγιώτης', date: '08-15', description: 'Dormition of the Virgin Mary (Κοίμηση της Θεοτόκου)', isGreek: true, isInternational: false },
  { name: 'Panos', greekName: 'Παναγιώτης', date: '08-15', description: 'Dormition of the Virgin Mary (Κοίμηση της Θεοτόκου)', isGreek: true, isInternational: false },
  { name: 'Despina', greekName: 'Δέσποινα', date: '08-15', description: 'Dormition of the Virgin Mary (Κοίμηση της Θεοτόκου)', isGreek: true, isInternational: false },
  { name: 'Alexander', greekName: 'Αλέξανδρος / Αλεξάνδρα', date: '08-30', description: 'St. Alexander (Αγίου Αλεξάνδρου)', isGreek: true, isInternational: true },
  { name: 'Alex', greekName: 'Αλέξανδρος', date: '08-30', description: 'St. Alexander (Αγίου Αλεξάνδρου)', isGreek: true, isInternational: true },
  { name: 'Alexandros', greekName: 'Αλέξανδρος', date: '08-30', description: 'St. Alexander (Αγίου Αλεξάνδρου)', isGreek: true, isInternational: true },
  { name: 'Sophia', greekName: 'Σοφία / Πίστη / Ελπίδα / Αγάπη', date: '09-17', description: 'St. Sophia & daughters (Αγίας Σοφίας)', isGreek: true, isInternational: true },
  { name: 'Sofia', greekName: 'Σοφία', date: '09-17', description: 'St. Sophia & daughters (Αγίας Σοφίας)', isGreek: true, isInternational: true },
  { name: 'Dimitris', greekName: 'Δημήτριος / Δήμητρα', date: '10-26', description: 'St. Demetrius (Αγίου Δημητρίου)', isGreek: true, isInternational: true },
  { name: 'Dimitrios', greekName: 'Δημήτριος', date: '10-26', description: 'St. Demetrius (Αγίου Δημητρίου)', isGreek: true, isInternational: true },
  { name: 'Jim', greekName: 'Δημήτριος', date: '10-26', description: 'St. Demetrius (Αγίου Δημητρίου)', isGreek: true, isInternational: true },
  { name: 'Michael', greekName: 'Μιχαήλ / Γαβριήλ / Άγγελος', date: '11-08', description: 'Archangels Michael & Gabriel (Παμμεγίστων Ταξιαρχών)', isGreek: true, isInternational: true },
  { name: 'Michalis', greekName: 'Μιχαήλ', date: '11-08', description: 'Archangels Michael & Gabriel (Παμμεγίστων Ταξιαρχών)', isGreek: true, isInternational: true },
  { name: 'Mike', greekName: 'Μιχαήλ', date: '11-08', description: 'Archangels Michael & Gabriel (Παμμεγίστων Ταξιαρχών)', isGreek: true, isInternational: true },
  { name: 'Gabriel', greekName: 'Γαβριήλ', date: '11-08', description: 'Archangels Michael & Gabriel (Παμμεγίστων Ταξιαρχών)', isGreek: true, isInternational: true },
  { name: 'Angelos', greekName: 'Άγγελος', date: '11-08', description: 'Archangels Michael & Gabriel (Παμμεγίστων Ταξιαρχών)', isGreek: true, isInternational: true },
  { name: 'Katerina', greekName: 'Αικατερίνη', date: '11-25', description: 'St. Catherine (Αγίας Αικατερίνης)', isGreek: true, isInternational: true },
  { name: 'Catherine', greekName: 'Αικατερίνη', date: '11-25', description: 'St. Catherine (Αγίας Αικατερίνης)', isGreek: true, isInternational: true },
  { name: 'Kate', greekName: 'Αικατερίνη', date: '11-25', description: 'St. Catherine (Αγίας Αικατερίνης)', isGreek: true, isInternational: true },
  { name: 'Stelios', greekName: 'Στυλιανός / Στυλιανή', date: '11-26', description: 'St. Stylianos (Αγίου Στυλιανού)', isGreek: true, isInternational: false },
  { name: 'Stella', greekName: 'Στυλιανή', date: '11-26', description: 'St. Stylianos (Αγίου Στυλιανού)', isGreek: true, isInternational: false },
  { name: 'Andrew', greekName: 'Ανδρέας / Ανδριάνα', date: '11-30', description: 'St. Andrew (Αγίου Ανδρέου)', isGreek: true, isInternational: true },
  { name: 'Andreas', greekName: 'Ανδρέας', date: '11-30', description: 'St. Andrew (Αγίου Ανδρέου)', isGreek: true, isInternational: true },
  { name: 'Barbara', greekName: 'Βαρβάρα', date: '12-04', description: 'St. Barbara (Αγίας Βαρβάρας)', isGreek: true, isInternational: true },
  { name: 'Nikos', greekName: 'Νικόλαος / Νικολέτα', date: '12-06', description: 'St. Nicholas (Αγίου Νικολάου)', isGreek: true, isInternational: true },
  { name: 'Nicholas', greekName: 'Νικόλαος', date: '12-06', description: 'St. Nicholas (Αγίου Νικολάου)', isGreek: true, isInternational: true },
  { name: 'Nick', greekName: 'Νικόλαος', date: '12-06', description: 'St. Nicholas (Αγίου Νικολάου)', isGreek: true, isInternational: true },
  { name: 'Spyridon', greekName: 'Σπυρίδων / Σπυριδούλα', date: '12-12', description: 'St. Spyridon (Αγίου Σπυρίδωνος)', isGreek: true, isInternational: false },
  { name: 'Spiros', greekName: 'Σπυρίδων', date: '12-12', description: 'St. Spyridon (Αγίου Σπυρίδωνος)', isGreek: true, isInternational: false },
  { name: 'Manolis', greekName: 'Εμμανουήλ / Εμμανουέλα', date: '12-25', description: 'Nativity of Christ (Χριστούγεννα)', isGreek: true, isInternational: true },
  { name: 'Emmanuel', greekName: 'Εμμανουήλ', date: '12-25', description: 'Nativity of Christ (Χριστούγεννα)', isGreek: true, isInternational: true },
  { name: 'Stefanos', greekName: 'Στέφανος / Στεφανία', date: '12-27', description: 'St. Stephen (Αγίου Στεφάνου)', isGreek: true, isInternational: true },
  { name: 'Stephen', greekName: 'Στέφανος', date: '12-27', description: 'St. Stephen (Αγίου Στεφάνου)', isGreek: true, isInternational: true },
  { name: 'Mary', greekName: 'Μαρία', date: '08-15', description: 'Dormition of the Virgin Mary (Κοίμηση της Θεοτόκου)', isGreek: true, isInternational: true },
  { name: 'Anna', greekName: 'Άννα', date: '12-09', description: 'St. Anne (Αγίας Άννης)', isGreek: true, isInternational: true },
  { name: 'Anne', greekName: 'Άννα', date: '12-09', description: 'St. Anne (Αγίας Άννης)', isGreek: true, isInternational: true },
  { name: 'Christopher', greekName: 'Χριστόφορος', date: '05-09', description: 'St. Christopher (Αγίου Χριστοφόρου)', isGreek: true, isInternational: true },
  { name: 'Chris', greekName: 'Χριστόφορος / Χριστίνα', date: '05-09', description: 'St. Christopher / St. Christina', isGreek: true, isInternational: true },
  { name: 'Thomas', greekName: 'Θωμάς', date: '10-06', description: 'Apostle Thomas (Αποστόλου Θωμά)', isGreek: true, isInternational: true },
  { name: 'Tom', greekName: 'Θωμάς', date: '10-06', description: 'Apostle Thomas (Αποστόλου Θωμά)', isGreek: true, isInternational: true },
  { name: 'Joseph', greekName: 'Ιωσήφ', date: '12-18', description: 'St. Joseph the Betrothed (Αγίου Ιωσήφ του Μνήστορος)', isGreek: true, isInternational: true },
  { name: 'Joe', greekName: 'Ιωσήφ', date: '12-18', description: 'St. Joseph (Αγίου Ιωσήφ)', isGreek: true, isInternational: true },
  { name: 'Daniel', greekName: 'Δανιήλ', date: '12-17', description: 'Prophet Daniel (Προφήτου Δανιήλ)', isGreek: true, isInternational: true },
  { name: 'Elizabeth', greekName: 'Ελισάβετ', date: '09-05', description: 'St. Elizabeth (Αγίας Ελισάβετ)', isGreek: true, isInternational: true },
  { name: 'Luke', greekName: 'Λουκάς', date: '10-18', description: 'Apostle & Evangelist Luke (Αποστόλου & Ευαγγελιστού Λουκά)', isGreek: true, isInternational: true },
  { name: 'Mark', greekName: 'Μάρκος', date: '04-25', description: 'Apostle & Evangelist Mark (Αποστόλου & Ευαγγελιστού Μάρκου)', isGreek: true, isInternational: true },
  { name: 'Matthew', greekName: 'Ματθαίος', date: '11-16', description: 'Apostle & Evangelist Matthew (Αποστόλου & Ευαγγελιστού Ματθαίου)', isGreek: true, isInternational: true },
  { name: 'Sarah', greekName: 'Σάρρα', date: '12-18', description: 'Feast of Righteous Sarah (Δικαίας Σάρρας)', isGreek: true, isInternational: true },
  { name: 'Rachel', greekName: 'Ραχήλ', date: '12-18', description: 'Feast of Righteous Rachel (Δικαίας Ραχήλ)', isGreek: true, isInternational: true },

  // Purely International Name Days / Celebrations
  { name: 'Valentine', greekName: 'Βαλεντίνος', date: '02-14', description: 'St. Valentine (Αγίου Βαλεντίνου)', isGreek: false, isInternational: true },
  { name: 'Patrick', greekName: 'Πατρίκιος', date: '03-17', description: 'St. Patrick of Ireland (Αγίου Πατρικίου)', isGreek: false, isInternational: true },
  { name: 'David', greekName: 'Δαβίδ', date: '12-25', description: 'King David the Prophet', isGreek: false, isInternational: true },
  { name: 'Emily', greekName: 'Αιμιλία', date: '06-02', description: 'St. Emily / Emma', isGreek: false, isInternational: true },
  { name: 'Emma', greekName: 'Έμμα', date: '06-02', description: 'St. Emma', isGreek: false, isInternational: true },
  { name: 'Olivia', greekName: 'Ολίβια', date: '06-03', description: 'St. Olivia of Palermo', isGreek: false, isInternational: true },
  { name: 'Lucy', greekName: 'Λουκία', date: '12-13', description: 'St. Lucy (Αγίας Λουκίας)', isGreek: false, isInternational: true },
  { name: 'Martin', greekName: 'Μαρτίνος', date: '11-11', description: 'St. Martin of Tours (Αγίου Μαρτίνου)', isGreek: false, isInternational: true },
  { name: 'Francis', greekName: 'Φραγκίσκος', date: '10-04', description: 'St. Francis of Assisi (Αγίου Φραγκίσκου)', isGreek: false, isInternational: true },
  { name: 'Clara', greekName: 'Κλάρα', date: '08-11', description: 'St. Clare of Assisi (Αγίας Κλάρας)', isGreek: false, isInternational: true },
  { name: 'Teresa', greekName: 'Τερέζα', date: '10-15', description: 'St. Teresa of Avila', isGreek: false, isInternational: true },
  { name: 'Jude', greekName: 'Ιούδας', date: '10-28', description: 'Apostle Jude (Αποστόλου Ιούδα)', isGreek: false, isInternational: true },
  { name: 'Simon', greekName: 'Σίμων', date: '10-28', description: 'Apostle Simon (Αποστόλου Σίμωνος)', isGreek: false, isInternational: true },
  { name: 'Vincent', greekName: 'Βικέντιος', date: '09-27', description: 'St. Vincent de Paul', isGreek: false, isInternational: true },
  { name: 'Sebastian', greekName: 'Σεβαστιανός', date: '01-20', description: 'St. Sebastian (Αγίου Σεβαστιανού)', isGreek: false, isInternational: true },
  { name: 'Louis', greekName: 'Λουδοβίκος', date: '08-25', description: 'St. Louis IX', isGreek: false, isInternational: true },
  { name: 'Philip', greekName: 'Φίλιππος', date: '11-14', description: 'St. Philip (Αγίου Φιλίππου)', isGreek: false, isInternational: true },
  { name: 'Albert', greekName: 'Αλβέρτος', date: '11-15', description: 'St. Albert the Great', isGreek: false, isInternational: true },
  { name: 'Bernard', greekName: 'Βερνάρδος', date: '08-20', description: 'St. Bernard of Clairvaux', isGreek: false, isInternational: true },
  { name: 'Denis', greekName: 'Διονύσιος', date: '10-09', description: 'St. Denis (Αγίου Διονυσίου)', isGreek: false, isInternational: true },
  { name: 'Dominic', greekName: 'Δομίνικος', date: '08-08', description: 'St. Dominic', isGreek: false, isInternational: true },
  { name: 'Alice', greekName: 'Αλίκη', date: '06-15', description: 'St. Alice', isGreek: false, isInternational: true },
  { name: 'Beatrice', greekName: 'Βεατρίκη', date: '07-29', description: 'St. Beatrice', isGreek: false, isInternational: true },
  { name: 'Dorothy', greekName: 'Δωροθέα', date: '02-06', description: 'St. Dorothy (Αγίας Δωροθέας)', isGreek: false, isInternational: true },
  { name: 'Genevieve', greekName: 'Γενεβιέβη', date: '01-03', description: 'St. Genevieve (Αγίας Γενεβιέβης)', isGreek: false, isInternational: true },
  { name: 'Joan', greekName: 'Ιωάννα', date: '05-30', description: 'St. Joan of Arc (Ιωάννας της Λωραίνης)', isGreek: false, isInternational: true },
  { name: 'Margaret', greekName: 'Μαργαρίτα', date: '07-20', description: 'St. Margaret', isGreek: false, isInternational: true },
  { name: 'Rose', greekName: 'Ρόζα', date: '08-23', description: 'St. Rose of Lima', isGreek: false, isInternational: true },
  { name: 'Ursula', greekName: 'Ούρσουλα', date: '10-21', description: 'St. Ursula (Αγίας Ούρσουλας)', isGreek: false, isInternational: true },
]

export function matchNameDay(recipientName: string): NameDayEntry | null {
  if (!recipientName) return null
  const clean = recipientName.trim().toLowerCase()
  
  return GREEK_NAMEDAYS.find(entry => {
    const nameMatch = clean.includes(entry.name.toLowerCase()) || entry.name.toLowerCase().includes(clean)
    const greekMatch = clean.includes(entry.greekName.toLowerCase()) || entry.greekName.toLowerCase().includes(clean)
    return nameMatch || greekMatch
  }) || null
}
