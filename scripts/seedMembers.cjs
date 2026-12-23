const admin = require('../functions/node_modules/firebase-admin');

admin.initializeApp({ projectId: 'iic-oneview' });
const db = admin.firestore();

const DOMAINS = [
  { id: 'iic-board', code: 'BOARD', name: 'IIC Board (Secretaries & Heads)', status: 'active' },
  { id: 'startup', code: 'STARTUP', name: 'Startup', status: 'active' },
  { id: 'innovations', code: 'INNOV', name: 'Innovations', status: 'active' },
  { id: 'external-affairs', code: 'EXT', name: 'External Affairs', status: 'active' },
  { id: 'events', code: 'EVENTS', name: 'Events', status: 'active' },
  { id: 'design-social-media', code: 'DESIGN', name: 'Design & Social Media', status: 'active' },
  { id: 'editorial', code: 'EDIT', name: 'Editorial', status: 'active' },
];

const MEMBERS = [
  // IIC Board
  { regNo: '24BEE0173', name: 'Naman Agarwal', designation: 'Secretary of Startups', domainId: 'iic-board', role: 'secretary' },
  { regNo: '24BCI0212', name: 'Lakshya Mehrotra', designation: 'Secretary of Innovation', domainId: 'iic-board', role: 'secretary' },
  { regNo: '24BIT0124', name: 'Shivam Sharma', designation: 'Secretary of External Affairs', domainId: 'iic-board', role: 'secretary' },
  { regNo: '24BME0325', name: 'Devashish Mahale', designation: 'Secretary of Management', domainId: 'iic-board', role: 'secretary' },
  { regNo: '24BCE0591', name: 'Saswat Balyan', designation: 'Startup Head', domainId: 'startup', role: 'domain_head' },
  { regNo: '24BME0038', name: 'Raamachandiran', designation: 'Hardware Innovation Head', domainId: 'innovations', role: 'domain_head' },
  { regNo: '25BCE2259', name: 'Yuvraj Singh Jakhar', designation: 'Software Innovation Head', domainId: 'innovations', role: 'domain_head' },
  { regNo: '24MID0227', name: 'Kashikaa', designation: 'IPR Head', domainId: 'innovations', role: 'domain_head' },
  { regNo: '24BBS0030', name: 'Avishi Gupta', designation: 'Alumni Connect Head', domainId: 'external-affairs', role: 'domain_head' },
  { regNo: '24BBA0112', name: 'Nikhil Samson R', designation: 'Industry Head', domainId: 'external-affairs', role: 'domain_head' },
  { regNo: '24BIT0279', name: 'Apurv Kahalekar', designation: 'Internships Head', domainId: 'external-affairs', role: 'domain_head' },
  { regNo: '25BEC0343', name: 'Sugandha Gupta', designation: 'Events Head', domainId: 'events', role: 'domain_head' },
  { regNo: '24BCL0042', name: 'Tanishq Daga', designation: 'Editorial Head', domainId: 'editorial', role: 'domain_head' },
  { regNo: '24BDE0093', name: 'Satya Dayashankar', designation: 'Design Head', domainId: 'design-social-media', role: 'domain_head' },
  { regNo: '24BDE0125', name: 'Viswapranesh T A', designation: 'Social Media Head', domainId: 'design-social-media', role: 'domain_head' },

  // Innovations (including 24MIS0319)
  { regNo: '24MIS0319', name: 'Nithesh Kumar T', designation: 'Member', domainId: 'innovations', role: 'member' },
  { regNo: '24MIS0478', name: 'Dhanvanth S K', designation: 'Member', domainId: 'innovations', role: 'member' },
  { regNo: '24MIS0513', name: 'Jeevika S', designation: 'Member', domainId: 'innovations', role: 'member' },
  { regNo: '24MIS0217', name: 'Mahesh P', designation: 'Member', domainId: 'innovations', role: 'member' },
  { regNo: '24MIS0529', name: 'Dhuvarakesh T', designation: 'Member', domainId: 'innovations', role: 'member' },
  { regNo: '24MIS0461', name: 'Sanjay Guptha R S', designation: 'Member', domainId: 'innovations', role: 'member' },
  { regNo: '24MIS0462', name: 'Sai Sanjay Suresh', designation: 'Member', domainId: 'innovations', role: 'member' },
  { regNo: '24MIS0172', name: 'Madhan Kumaran R', designation: 'Member', domainId: 'innovations', role: 'member' },
  { regNo: '24MIS0085', name: 'Lakshmanan M', designation: 'Member', domainId: 'innovations', role: 'member' },
  { regNo: '24MIS0482', name: 'Harshini J', designation: 'Member', domainId: 'innovations', role: 'member' },
];

async function run() {
  const batch = db.batch();
  for (const d of DOMAINS) {
    batch.set(db.collection('domains').doc(d.id), {
      ...d,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
  }
  for (const m of MEMBERS) {
    batch.set(db.collection('members').doc(m.regNo), {
      ...m,
      status: 'pending',
      email: '',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
  }
  await batch.commit();
  console.log(`Seeded ${DOMAINS.length} domains and ${MEMBERS.length} members.`);
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
